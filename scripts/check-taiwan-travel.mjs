#!/usr/bin/env node
/** Verify the sanitized snapshot and editorial timeline without private GPS. */
import assert from "node:assert/strict";
import fs from "node:fs";
import { greatCirclePoint } from "../lib/travel/geodesic.mjs";
import { recordedLinkKind } from "../lib/travel/recording-gap.mjs";

const read = file => JSON.parse(fs.readFileSync(new URL(`../${file}`, import.meta.url), "utf8"));
const content = "content/travel/taiwan-2026/", output = "generated/travel/taiwan-2026/";
const card = read(content + "card.json"), story = read(content + "story.json"), config = read(content + "gps.json");
const trip = read(output + "trip.json"), track = read(output + "track.json"), diagnostics = read(output + "diagnostics.json");
assert.equal(trip.tripId, "taiwan-2026");
assert.equal(track.tripId, trip.tripId);
assert.equal(track.timezone, "Asia/Taipei");
assert.equal(card.start, trip.start);
assert.equal(card.end, trip.end);
assert.equal(card.days, 11);
assert.equal(trip.days.length, 11);
assert.equal(story.days.length, 11);
assert.equal(card.gpsPoints, track.points.length);
assert.equal(card.distanceKm, trip.stats.distanceKm);
assert.equal(diagnostics.recordedPoints + diagnostics.reconstructedPoints, track.points.length);
assert.equal(trip.stats.points, track.points.length);
assert.equal(trip.stats.distanceKm, Number((trip.days.reduce((sum, day) => sum + day.distanceM, 0) / 1000).toFixed(1)));
// Continuous 300 km/h rail is still recorded GPS. Sparse displaced fixes are not.
assert.equal(recordedLinkKind(6, 500), "ground");
assert.equal(recordedLinkKind(8, 700), "ground");
assert.equal(recordedLinkKind(120, 1000), "ground");
assert.equal(recordedLinkKind(121, 300), "ground");
assert.equal(recordedLinkKind(121, 301), "gap");
assert.equal(recordedLinkKind(3600, 100), "ground");
const metersBetween = (a, b) => {
  const rad = Math.PI / 180;
  const h = Math.sin((b.lat - a.lat) * rad / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lon - a.lon) * rad / 2) ** 2;
  return 12742000 * Math.asin(Math.min(1, Math.sqrt(h)));
};
let fastRailLinks = 0;
for (let i = 0; i < track.points.length - 1; i++) {
  const a = track.points[i], b = track.points[i + 1];
  if (a.k === "air") continue;
  const seconds = (Date.parse(b.t) - Date.parse(a.t)) / 1000, meters = metersBetween(a, b);
  assert.equal(a.k, recordedLinkKind(seconds, meters), `Stored and displayed gap rules agree at ${a.t}`);
  if (["2026-08-11", "2026-08-14"].includes(a.t.slice(0, 10)) && seconds <= 120 && meters / seconds > 60) {
    assert.equal(a.k, "ground", "Continuous rail must draw solid"); fastRailLinks++;
  }
}
assert(fastRailLinks > 100, "Regression covers actual fast rail fixes");
assert.equal(track.segments.length, diagnostics.gaps.length + 1);
let prior = -Infinity;
for (const p of track.points) {
  const time = Date.parse(p.t);
  assert(time > prior && time >= Date.parse(config.start) && time < Date.parse(config.end));
  assert(Number.isFinite(p.lon) && Number.isFinite(p.lat));
  assert(["ground", "air", "gap"].includes(p.k));
  if (p.k !== "air") assert(config.areas.some(({ bounds: [w, s, e, n] }) => p.lon >= w && p.lon <= e && p.lat >= s && p.lat <= n));
  prior = time;
}
let next = 0;
for (const run of track.segments) {
  assert.equal(run.startIndex, next);
  assert(run.endIndex >= next && run.endIndex < track.points.length);
  next = run.endIndex + 1;
}
assert.equal(next, track.points.length);
const ids = new Set(); let passages = 0, periods = 0, previousEnd = -Infinity, bodies = "";
for (const [i, day] of story.days.entries()) {
  assert.equal(day.dayNo, i);
  assert.equal(day.date, `2026-08-${String(i + 7).padStart(2, "0")}`);
  const meta = trip.days[i];
  assert.equal(meta.date, day.date);
  assert.equal(track.points[meta.startIndex].t.slice(0, 10), day.date);
  assert.equal(track.points[meta.endIndex].t.slice(0, 10), day.date);
  for (const section of day.sections) {
    periods++;
    assert.equal(section.id, section.passages[0].id);
    for (const passage of section.passages) {
      passages++;
      assert(!ids.has(passage.id)); ids.add(passage.id);
      const { start, end } = passage.timing;
      assert(Date.parse(start) >= previousEnd && Date.parse(start) < Date.parse(end));
      assert(Date.parse(start) >= Date.parse(track.startTime) && Date.parse(end) <= Date.parse(track.endTime));
      assert.equal(start.slice(0, 10), day.date);
      assert.equal(end.slice(0, 10), day.date);
      if (section.unit === "transit" && passage.id !== "day-07-02") assert.equal(passage.body, "", `Transit has no prose: ${passage.id}`);
      else assert(passage.body.trim().length > 0);
      assert(!/[\u3400-\u9fff][A-Za-z0-9]|[A-Za-z0-9][\u3400-\u9fff]/u.test(passage.body), `Mixed spacing: ${passage.id}`);
      assert(!/\S[+&/]\S/u.test(passage.body));
      previousEnd = Date.parse(end); bodies += passage.body;
    }
  }
}
assert.equal(periods, 35);
assert.equal(passages, 42);
const chiayi = story.days[7].sections.find(section => section.id === "day-07-02");
assert.equal(chiayi.unit, "transit");
assert.equal(chiayi.passages.length, 1);
assert(chiayi.passages[0].body.includes("故宮南院"));
assert(!ids.has("day-07-03") && !ids.has("day-07-04"));
assert.equal(story.days[7].sections.at(-1).unit, "evening");
const returnLeg = story.days[8].sections.find(section => section.id === "day-08-return");
assert.equal(returnLeg.unit, "transit");
assert.equal(returnLeg.passages[0].timing.start, "2026-08-15T18:10:00+08:00");
const airportStart = story.days[10].sections.at(-1).passages[0].timing.start;
assert.equal(airportStart, "2026-08-17T15:16:27+08:00");
assert(track.points.some(point => point.t === airportStart && point.lon > 120.33 && point.lat < 22.58));
assert(bodies.includes("壽山 LOVE 觀景臺") && !bodies.includes("象山觀景臺"));
assert(bodies.includes("叉燒") && bodies.includes("圖書館") && bodies.includes("鳳梨酥"), "Traditional Chinese stays intact");
assert(bodies.includes("Kyra") && bodies.includes("溝槽的 OA") && bodies.includes("Bocchi"), "Author voice stays intact");
assert.equal(diagnostics.flights.length, 2);
for (const [i, flight] of diagnostics.flights.entries()) {
  const definition = config.flights[i], a = config.airports[definition.from], b = config.airports[definition.to];
  const points = track.points.slice(flight.startIndex, flight.endIndex + 1);
  const begin = Date.parse(flight.startTime), end = Date.parse(flight.endTime);
  assert.equal(flight.from, definition.from); assert.equal(flight.to, definition.to);
  assert.equal(points[0].lon, a.lon.toFixed(5) * 1); assert.equal(points.at(-1).lon, b.lon.toFixed(5) * 1);
  for (const [j, point] of points.entries()) {
    const expected = greatCirclePoint(a, b, (Date.parse(point.t) - begin) / (end - begin));
    assert(Math.abs(point.lon - expected.lon) < .000011 && Math.abs(point.lat - expected.lat) < .000011);
    if (j < points.length - 1) assert.equal(point.k, "air");
  }
}
assert(track.points.filter(p => p.k === "air").length > 100);
console.log(`[taiwan] 11 days, ${periods} periods, ${passages} passages, ${track.points.length} points; chronology, spacing, traditional text, bounds and two great circles verified.`);
