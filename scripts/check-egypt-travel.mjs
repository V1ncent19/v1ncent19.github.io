#!/usr/bin/env node
/** Validate the committed Egypt snapshot without needing the private export. */
import assert from "node:assert/strict";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { greatCircleHeading, greatCirclePoint } from "../lib/travel/geodesic.mjs";

const root = new URL("../", import.meta.url);
const read = file => JSON.parse(fs.readFileSync(new URL(file, root), "utf8"));
const card = read("content/travel/egypt-2026/card.json");
const config = read("content/travel/egypt-2026/gps.json");
const story = read("content/travel/egypt-2026/story.json");
const trip = read("generated/travel/egypt-2026/trip.json");
const track = read("generated/travel/egypt-2026/track.json");
const diagnostics = read("generated/travel/egypt-2026/diagnostics.json");
const from = Date.parse(config.start);
const to = Date.parse(config.end);

assert.equal(card.id, trip.tripId);
assert.equal(track.tripId, trip.tripId);
assert.equal(card.start, trip.start);
assert.equal(card.end, trip.end);
assert.equal(track.timezone, config.timezone);
assert.equal(track.points.length, trip.stats.points);
assert.equal(card.gpsPoints, trip.stats.points);
assert.equal(card.distanceKm, trip.stats.distanceKm);
assert.equal(diagnostics.publishedPoints, track.points.length);
assert.equal(card.days, story.days.length);
assert.equal(card.days, trip.days.length);
assert.equal(new Set(story.days.map(day => day.id)).size, story.days.length);
assert.deepEqual(story.days.map(day => day.date), trip.days.map(day => day.date));
assert.deepEqual(track.days, trip.days);
const reviews = fs.readFileSync(new URL("content/travel/egypt-2026/TIMING_REVIEW.md", root), "utf8");
const reviewIds = new Set([...reviews.matchAll(/^### (T\d+) /gm)].map(match => match[1]));
const sectionIds = new Set();
let periodCount = 0;
let previousEnd = -Infinity;
for (const day of story.days) {
  assert(!("body" in day), "Daily prose has one editable source in sections, not a duplicated body");
  assert(day.sections.length > 0);
  assert.equal(day.sections[0].id, day.id, "Preserve existing day anchors");
  let previousUnit = null;
  for (const section of day.sections) {
    periodCount++;
    assert(["morning", "afternoon", "evening", "transit"].includes(section.unit));
    assert.notEqual(section.unit, previousUnit, "Consecutive matching periods must be merged: " + section.id);
    previousUnit = section.unit;
    assert(!("title" in section) && !("body" in section), "No generated period titles or duplicated prose");
    assert(section.passages?.length && section.passages[0].id === section.id);
    for (const passage of section.passages) {
      assert(!sectionIds.has(passage.id), "Unique reading section IDs");
      sectionIds.add(passage.id);
      assert(passage.body.trim() && !("title" in passage));
      assert(!/(?:\p{Script=Han}[\p{Script=Latin}\p{Number}]|[\p{Script=Latin}\p{Number}]\p{Script=Han})/u.test(passage.body), "Missing CJK spacing: " + passage.id);
      const start = Date.parse(passage.timing.start), end = Date.parse(passage.timing.end);
      assert(start >= previousEnd && end > start, "Narrative time must progress without overlap: " + passage.id);
      assert(start >= Date.parse(track.startTime) && end <= Date.parse(track.endTime));
      assert(passage.timing.basis);
      for (const id of passage.timing.reviewIds) assert(reviewIds.has(id), "Uncertain intervals have review notes");
      previousEnd = end;
    }
  }
}
assert(story.days[5].sections.at(-1).unit === "transit" && story.days[5].sections.at(-1).passages.at(-1).timing.end.startsWith("2026-11-24"), "The overnight bus must extend into the actual arrival morning");
assert(story.days[8].sections.at(-1).passages.at(-1).timing.end.startsWith("2026-11-27"), "Airport waiting crosses midnight before the return flight");

let previousTime = -Infinity;
const flights = diagnostics.flights;
assert.deepEqual(flights.map(flight => [flight.from, flight.to, flight.departureDate]), [
  ["ORD", "CAI", "2026-11-18"], ["CAI", "ASW", "2026-11-20"], ["CAI", "ORD", "2026-11-27"],
]);
const angularDifference = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
const meters = (a, b) => {
  const rad = Math.PI / 180;
  const h = Math.sin((b.lat - a.lat) * rad / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lon - a.lon) * rad / 2) ** 2;
  return 12742000 * Math.asin(Math.min(1, Math.sqrt(h)));
};
for (const point of track.points) {
  assert.deepEqual(Object.keys(point).sort(), ["k", "lat", "lon", "t"]);
  const time = Date.parse(point.t);
  assert(Number.isFinite(time) && time >= from && time < to);
  assert(time > previousTime, "GPS times must be strictly increasing");
  previousTime = time;
  assert(["air", "ground", "gap"].includes(point.k));
  const flight = flights.find(flight => time >= Date.parse(flight.startTime) && time <= Date.parse(flight.endTime));
  assert(flight || config.areas.some(({ bounds: [west, south, east, north] }) =>
    point.lon >= west && point.lon <= east && point.lat >= south && point.lat <= north),
  "Recorded coordinates must remain within the configured trip areas");
  if (flight) {
    const a = config.airports[flight.from], b = config.airports[flight.to];
    const f = (time - Date.parse(flight.startTime)) / (Date.parse(flight.endTime) - Date.parse(flight.startTime));
    assert(meters(point, greatCirclePoint(a, b, f)) < 2, "Flight points follow the airport arc and time fraction");
    assert(Math.abs(meters(a, point) + meters(point, b) - meters(a, b)) < 2, "Flight stays on the shortest spherical arc");
    assert.equal(point.k, time < Date.parse(flight.endTime) ? "air" : "ground");
  } else assert.notEqual(point.k, "air", "No additional GPS-inferred flights");
}
assert.equal(track.points.filter((point, i) => point.k === "air" && track.points[i - 1]?.k !== "air").length, 3);
for (const flight of flights) {
  const a = config.airports[flight.from], b = config.airports[flight.to];
  assert(meters(track.points[flight.startIndex], a) < 2);
  assert(meters(track.points[flight.endIndex], b) < 2);
  for (const f of [.001, .1, .25, .5, .75, .9, .999]) {
    const p = greatCirclePoint(a, b, f);
    const before = greatCirclePoint(a, b, f - .00001), after = greatCirclePoint(a, b, f + .00001);
    const mercatorY = lat => Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360));
    const expected = Math.atan2((after.lon - before.lon) * Math.PI / 180, mercatorY(after.lat) - mercatorY(before.lat)) * 180 / Math.PI;
    assert(angularDifference(greatCircleHeading(a, b, p), expected) < .001, "Plane heading follows the Mercator route tangent");
    assert(angularDifference(greatCircleHeading(b, a, p), expected + 180) < .001, "Return direction reverses the plane heading");
  }
}
const outbound = greatCirclePoint(config.airports.ORD, config.airports.CAI, .5);
assert(outbound.lat > 55, "ORD–CAI visibly bends north rather than using a longitude/latitude chord");
assert.equal(diagnostics.recordedPoints + diagnostics.reconstructedPoints, track.points.length);
assert.equal(diagnostics.coverage[0].last, flights[0].endTime);
assert.equal(diagnostics.coverage[1].first, flights[0].endTime);
let nextIndex = 0;
for (const segment of track.segments) {
  assert.equal(segment.startIndex, nextIndex);
  assert(segment.endIndex >= segment.startIndex && segment.endIndex < track.points.length);
  nextIndex = segment.endIndex + 1;
}
assert.equal(nextIndex, track.points.length);
for (const day of trip.days) {
  assert(day.startIndex >= 0 && day.endIndex < track.points.length);
  assert.equal(track.points[day.startIndex].t.slice(0, 10), day.date);
  assert.equal(track.points[day.endIndex].t.slice(0, 10), day.date);
  assert(day.bounds.length === 4 && day.bounds.every(Number.isFinite));
  assert(Number.isFinite(day.distanceM) && day.distanceM >= 0);
}
execFileSync("git", ["check-ignore", "--quiet", config.source], { cwd: fileURLToPath(root) });
execFileSync("git", ["check-ignore", "--quiet", "public/data/travel/egypt-2026/track.json"], { cwd: fileURLToPath(root) });
console.log(`[egypt] Ten days / ${periodCount} periods / ${sectionIds.size} GPS reading intervals, spacing, review references, three airport great circles, headings and recorded bounds verified.`);
