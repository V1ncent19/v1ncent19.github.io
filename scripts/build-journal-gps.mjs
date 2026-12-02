#!/usr/bin/env node
/** Extract a configured journal from an ignored GPS export. Run explicitly, never in CI. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { greatCirclePoint } from "../lib/travel/geodesic.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tripId = process.argv[2];
if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(tripId ?? "")) throw new Error("Usage: node scripts/build-journal-gps.mjs <trip-id>");
const config = JSON.parse(fs.readFileSync(path.join(root, "content/travel", tripId, "gps.json"), "utf8"));
const output = path.join(root, "generated/travel", tripId);
const from = Date.parse(config.start) / 1000;
const to = Date.parse(config.end) / 1000;
const clock = new Intl.DateTimeFormat("sv-SE", {
  timeZone: config.timezone, year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  timeZoneName: "longOffset",
});

function localTime(seconds) {
  const p = Object.fromEntries(clock.formatToParts(new Date(seconds * 1000)).map(part => [part.type, part.value]));
  const offset = p.timeZoneName.replace("GMT", "") || "+00:00";
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}${offset}`;
}

function distance(a, b) {
  const rad = Math.PI / 180;
  const lat = (b.lat - a.lat) * rad;
  const lon = (b.lon - a.lon) * rad;
  const h = Math.sin(lat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(lon / 2) ** 2;
  return 6371000 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}

function bounds(points) {
  return points.reduce((box, point) => [
    Math.min(box[0], point.lon), Math.min(box[1], point.lat),
    Math.max(box[2], point.lon), Math.max(box[3], point.lat),
  ], [Infinity, Infinity, -Infinity, -Infinity]);
}

function areaFor(lon, lat) {
  return config.areas.find(({ bounds: [west, south, east, north] }) =>
    lon >= west && lon <= east && lat >= south && lat <= north);
}

function linkKind(a, b) {
  const seconds = b.time - a.time;
  const meters = distance(a, b);
  if ((seconds > 900 && meters > 1000) || meters / seconds > 60) return "gap";
  return "ground";
}

if (!Number.isFinite(from) || !Number.isFinite(to) || from >= to || !config.areas.length ||
    !(config.airportRadiusM > 0) || !(config.flightStepM > 0)) {
  throw new Error("Invalid journal GPS extraction window or areas");
}
const lines = fs.readFileSync(path.resolve(root, config.source), "utf8").trim().split(/\r?\n/);
const columns = lines.shift().replace(/^\uFEFF/, "").split(",");
for (const key of ["dataTime", "longitude", "latitude", "accuracy"]) {
  if (!columns.includes(key)) throw new Error("GPS export is missing " + key);
}
const indexes = Object.fromEntries(columns.map((key, index) => [key, index]));
const raw = [];
let excludedAccuracy = 0;
let excludedArea = 0;
for (const line of lines) {
  const row = line.split(",");
  const time = Number(row[indexes.dataTime]);
  if (!Number.isFinite(time) || time < from || time >= to) continue;
  const lon = Number(row[indexes.longitude]);
  const lat = Number(row[indexes.latitude]);
  const accuracy = Number(row[indexes.accuracy]);
  if (![lon, lat].every(Number.isFinite) || Math.abs(lon) > 180 || Math.abs(lat) > 90) continue;
  const area = areaFor(lon, lat);
  if (!area) { excludedArea++; continue; }
  if (Number.isFinite(accuracy) && accuracy > config.maxAccuracyM) { excludedAccuracy++; continue; }
  raw.push({ time, lon, lat, accuracy, area: area.id, date: localTime(time).slice(0, 10) });
}
raw.sort((a, b) => a.time - b.time || a.accuracy - b.accuracy);
const deduplicated = raw.filter((point, index) => !index || point.time !== raw[index - 1].time);
let excludedSpikes = 0;
const unique = deduplicated.filter((point, i) => {
  const a = deduplicated[i - 1], b = deduplicated[i + 1];
  if (!a || !b || a.date !== point.date || b.date !== point.date || a.area !== point.area || b.area !== point.area) return true;
  const outgoing = distance(point, b) / (b.time - point.time);
  const incoming = distance(a, point) / (point.time - a.time);
  const direct = distance(a, b) / (b.time - a.time);
  if (incoming > 60 && outgoing > 60 && direct <= 60) { excludedSpikes++; return false; }
  return true;
});
if (unique.length < 2) throw new Error("No usable journal GPS coverage in the configured window");

const kept = [];
for (let i = 0; i < unique.length; i++) {
  const point = unique[i];
  const previous = kept.at(-1);
  const next = unique[i + 1];
  const boundary = !next || point.date !== next.date || point.area !== next.area;
  if (!previous || boundary || point.date !== previous.date || point.area !== previous.area ||
      point.time - previous.time >= config.maxIntervalS ||
      (point.time - previous.time >= config.minIntervalS && distance(previous, point) >= config.minDistanceM)) {
    kept.push(point);
  }
}

// Confirmed airport pairs replace unreliable airborne GPS. Times bracket the
// missing recording, not verified takeoff/landing times or a filed flight path.
const flights = config.flights.map(flight => {
  const departure = config.airports[flight.from], arrival = config.airports[flight.to];
  if (!departure || !arrival) throw new Error("Unknown airport for " + flight.id);
  const departing = unique.filter(point => point.date === flight.departureDate && distance(point, departure) <= config.airportRadiusM).at(-1);
  const arriving = unique.find(point => point.date === flight.arrivalDate && point.time > (departing?.time ?? Infinity) && distance(point, arrival) <= config.airportRadiusM);
  if (!departing || !arriving) throw new Error("Missing airport time anchors for " + flight.id);
  return { ...flight, departure, arrival, start: departing.time, end: arriving.time };
});
for (let i = 1; i < flights.length; i++) {
  if (flights[i].start <= flights[i - 1].end) throw new Error("Overlapping journal flights");
}
const ground = kept.filter(point => !flights.some(flight => point.time >= flight.start && point.time <= flight.end));
const reconstructed = flights.flatMap(flight => {
  const steps = Math.ceil(distance(flight.departure, flight.arrival) / config.flightStepM);
  return Array.from({ length: steps + 1 }, (_, i) => {
    const time = Math.round(flight.start + (flight.end - flight.start) * i / steps);
    return { time, ...greatCirclePoint(flight.departure, flight.arrival, (time - flight.start) / (flight.end - flight.start)),
      date: localTime(time).slice(0, 10), reconstructed: true,
      flightId: i < steps ? flight.id : null };
  });
});
const points = [...ground, ...reconstructed].sort((a, b) => a.time - b.time);
const links = points.slice(0, -1).map((point, i) => ({
  kind: point.flightId ? "air" : linkKind(point, points[i + 1]),
  flightId: point.flightId ?? null,
  meters: distance(point, points[i + 1]),
  seconds: points[i + 1].time - point.time,
}));
const published = points.map((point, i) => ({
  t: localTime(point.time), lon: Number(point.lon.toFixed(5)), lat: Number(point.lat.toFixed(5)),
  k: links[i]?.kind ?? "ground",
}));
const segments = [];
let startIndex = 0;
for (let i = 0; i < links.length; i++) {
  if (links[i].kind !== "gap") continue;
  segments.push({ startIndex, endIndex: i });
  startIndex = i + 1;
}
segments.push({ startIndex, endIndex: points.length - 1 });

const dates = [...new Set(points.map(point => point.date))];
const narrativeDays = new Map();
const days = dates.map(date => {
  const first = points.findIndex(point => point.date === date);
  let last = first;
  while (last + 1 < points.length && points[last + 1].date === date) last++;
  // Overnight flights stay with the departure chapter, including their full arc
  // and arrival. The following chapter begins on the ground at the destination.
  const dayPoints = points.filter(point => point.flightId
    ? flights.find(flight => flight.id === point.flightId).departureDate === date : point.date === date);
  for (const flight of flights.filter(flight => flight.departureDate === date)) {
    if (!dayPoints.some(point => point.time === flight.end)) dayPoints.push(points.find(point => point.time === flight.end));
  }
  dayPoints.sort((a, b) => a.time - b.time);
  narrativeDays.set(date, dayPoints);
  const dayLinks = links.filter((link, index) => link.flightId
    ? flights.find(flight => flight.id === link.flightId).departureDate === date : points[index].date === date);
  return {
    date, label: date, startIndex: first, endIndex: last, bounds: bounds(dayPoints),
    distanceM: Math.round(dayLinks.filter(link => link.kind !== "gap").reduce((sum, link) => sum + link.meters, 0)),
    flightM: Math.round(dayLinks.filter(link => link.kind === "air").reduce((sum, link) => sum + link.meters, 0)),
  };
});
const stats = {
  points: published.length,
  distanceKm: Number((days.reduce((sum, day) => sum + day.distanceM, 0) / 1000).toFixed(1)),
  segments: segments.length,
};
const trip = {
  tripId, title: config.title ?? tripId, timezone: config.timezone,
  start: config.start.slice(0, 10), end: localTime(to - 1).slice(0, 10),
  days, bounds: bounds(points), stats,
};
const track = {
  tripId, timezone: config.timezone,
  startTime: published[0].t, endTime: published.at(-1).t,
  points: published, segments, days, bounds: trip.bounds,
};
const diagnostics = {
  source: config.source, window: { from: config.start, toExclusive: config.end, timezone: config.timezone },
  acceptedRawPoints: unique.length, publishedPoints: points.length,
  recordedPoints: ground.length, reconstructedPoints: reconstructed.length, excludedArea, excludedAccuracy, excludedSpikes,
  areas: config.areas.map(area => ({ id: area.id, points: ground.filter(point => point.area === area.id).length })),
  coverage: days.map(day => ({
    date: day.date, points: narrativeDays.get(day.date).length,
    first: localTime(narrativeDays.get(day.date)[0].time), last: localTime(narrativeDays.get(day.date).at(-1).time),
  })),
  flights: flights.map(flight => ({
    id: flight.id, from: flight.from, to: flight.to, departureDate: flight.departureDate,
    startTime: localTime(flight.start), endTime: localTime(flight.end),
    startIndex: points.findIndex(point => point.time === flight.start),
    endIndex: points.findIndex(point => point.time === flight.end),
    shape: "great-circle", timeBasis: "last departure-airport fix to first arrival-airport fix",
  })),
  gaps: links.flatMap((link, i) => link.kind === "gap" ? [{
    from: published[i].t, to: published[i + 1].t, kind: link.kind,
    minutes: Number((link.seconds / 60).toFixed(1)), distanceKm: Number((link.meters / 1000).toFixed(1)),
  }] : []),
  notes: config.notes ?? [],
};

fs.mkdirSync(output, { recursive: true });
for (const [name, value] of Object.entries({ trip, track, diagnostics })) {
  fs.writeFileSync(path.join(output, name + ".json"), JSON.stringify(value, null, name === "track" ? 0 : 2) + "\n");
}
console.log(`[${tripId}] ` + JSON.stringify({ ...stats, days: days.length, acceptedRawPoints: unique.length }));
console.log(`[${tripId}] Wrote generated/travel/${tripId}/{trip,track,diagnostics}.json`);
