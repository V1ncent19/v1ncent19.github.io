import assert from "node:assert/strict";
import fs from "node:fs";
import { buildFlightMapData, collectHistoricalFlightLegs } from "../lib/travel/flight-map-data.mjs";

const directory = new URL("../content/travel/flights/", import.meta.url);
const read = name => JSON.parse(fs.readFileSync(new URL(name, directory), "utf8"));
const archives = read("index.json").trips.map(entry => read(entry.file));
const registry = read("airports.json");
const land = JSON.parse(fs.readFileSync(new URL("../public/data/vendor/land-110m.json", import.meta.url), "utf8"));
const asOf = "2026-12-01";
const legs = collectHistoricalFlightLegs(archives, asOf);
const data = buildFlightMapData(archives, registry, land, asOf);
assert.equal(legs.length, 81);
assert.equal(data.airports.length, 43);
assert.equal(new Set(data.airports.map(airport => airport.code)).size, 42);
assert.equal(data.routes.length, 49);
assert.equal(data.routes.reduce((total, route) => total + route.count, 0), legs.length);
for (const code of ["PTY", "GIG", "IGU", "CGH", "FCO"]) {
  assert(!data.airports.some(airport => airport.code === code), `${code}: scheduled/candidate destinations stay out`);
}
assert.deepEqual(collectHistoricalFlightLegs(archives, "2030-01-01").map(leg => leg.id), legs.map(leg => leg.id),
  "scheduled flights never automatically become history");
assert(data.airports.some(airport => airport.id === "zhanjiang-old"));
assert(data.airports.some(airport => airport.id === "zhanjiang-wuchuan"));
const old = registry.airports.find(airport => airport.id === "zhanjiang-old");
const current = registry.airports.find(airport => airport.id === "zhanjiang-wuchuan");
assert(old.sourceIdent !== current.sourceIdent && Math.hypot(old.lat - current.lat, old.lon - current.lon) > 0.3);
assert.equal(data.routes.find(route => route.id === "CDG--ORD").path.match(/M/g).length, 2);
assert.equal(data.routes.find(route => route.id === "NRT--SEA").path.match(/M/g).length, 1);
assert.deepEqual(buildFlightMapData([...archives].reverse(), registry, land, asOf), data, "stable aggregation independent of archive order");

// Public payload is an exact allowlist, not a blacklist of today's private fields.
assert.deepEqual(Object.keys(data).sort(), ["airports", "height", "landPath", "routes", "width"]);
for (const airport of data.airports) assert.deepEqual(Object.keys(airport).sort(), ["code", "connections", "id", "label", "x", "y"]);
for (const route of data.routes) {
  assert.deepEqual(Object.keys(route).sort(), ["count", "fromId", "id", "path", "toId"]);
  assert(!/NaN|Infinity/.test(route.path));
}

const fixture = { journeys: [{ status: "documented_history", legs: [
  { id: "a", originIata: "ORD", destinationIata: "CDG", localDepartureDate: "2024-03-13", bookingReference: "PRIVATE" },
  { id: "b", originIata: "CDG", destinationIata: "ORD", localDepartureDate: "2024-03-25" },
  { id: "future", originIata: "ORD", destinationIata: "CDG", localDepartureDate: "2030-01-01" },
  { id: "cancelled", completionStatus: "cancelled", originIata: "ORD", destinationIata: "CDG" },
] }, { status: "unresolved", legs: [{ id: "candidate", originIata: "FCO", destinationIata: "HKG" }] }],
research: { legs: [{ id: "research", originIata: "FCO", destinationIata: "HKG" }] } };
const result = buildFlightMapData([fixture], registry, land, asOf);
assert.equal(result.routes.length, 1);
assert.equal(result.routes[0].count, 2);
assert(!JSON.stringify(result).includes("PRIVATE"));
const invalid = structuredClone(fixture);
invalid.journeys[0].legs[0].originIata = "UNKNOWN";
assert.throws(() => buildFlightMapData([invalid], registry, land, asOf), /Unknown airport/);
invalid.journeys[0].legs[0].originIata = "ZHA";
assert.throws(() => buildFlightMapData([invalid], registry, land, asOf), /needs airport identity/);
assert.throws(() => collectHistoricalFlightLegs([fixture, fixture], asOf), /Duplicate/);
const memories = read("index.json").routeMemories.map(entry => read(entry.file));
const recalledMap = buildFlightMapData(archives, registry, land, asOf, memories);
assert.equal(memories.flatMap(batch => batch.routes).length, 11);
assert.equal(recalledMap.routes.length, 58);
assert.equal(recalledMap.airports.length, 51);
const hohhot = memories.flatMap(batch => batch.routes).find(route => route.id === "memory-shenzhen-hohhot").destinationPlaceId;
assert.equal(recalledMap.airports.filter(place => place.code === null).length, hohhot === "city-hohhot" ? 1 : 0);
assert.equal(recalledMap.routes.reduce((total, route) => total + route.count, 0), 81, "route memories do not invent flight counts");
assert.equal(recalledMap.routes.filter(route => route.count === 0).length, 9);
for (const id of ["FCO--HKG", "ICN--SZX", "HKG--SIN", "HKG--KUL", "SHE--SZX", "KWE--SZX", "PVG--SZX", "HGH--SZX", ["SZX", hohhot].sort().join("--")]) {
  assert(recalledMap.routes.some(route => route.id === id), `${id}: recalled route is visible`);
}
assert(!recalledMap.airports.some(place => place.id === "city-shanghai"), "documented HKG-PVG covers the city-level memory without another line");
for (const id of ["SHA--SZX", "HKG--PVG"]) assert.deepEqual(recalledMap.routes.find(route => route.id === id), data.routes.find(route => route.id === id));
assert.deepEqual(buildFlightMapData([...archives].reverse(), registry, land, asOf, memories.map(batch => ({ ...batch, routes: [...batch.routes].reverse() }))), recalledMap);
for (const route of memories.flatMap(batch => batch.routes)) for (const field of ["flightNumber", "flightCarrierIata", "localDepartureDate", "localArrivalDate", "scheduledDepartureLocal", "scheduledArrivalLocal", "nonstop"]) {
  assert.equal(route[field], null, `${field} remains unknown`);
}
assert(!JSON.stringify(recalledMap).includes("sourceText"));
for (const code of ["ICN", "FCO", "SIN", "KUL", "SHE", "KWE", "HGH"]) {
  const point = recalledMap.airports.find(place => place.id === code);
  assert(point && point.code === code, `${code} uses the researched airport, not a city point`);
  const source = registry.airports.find(place => place.id === code);
  assert(source.sourceIdent && source.sourceUrl);
}
const seoulMemory = memories.flatMap(batch => batch.routes).find(route => route.id === "memory-shenzhen-seoul");
assert.equal(seoulMemory.fieldStatus.destinationIata, "self_reported_airport");
const oldHohhot = registry.airports.find(place => place.id === "hohhot-baita");
const newHohhot = registry.airports.find(place => place.id === "hohhot-shengle");
assert.equal(oldHohhot.sourceIdent, "ZBHH");
assert.equal(newHohhot.sourceIdent, "CN-0418");
assert(Math.hypot(oldHohhot.lat - newHohhot.lat, oldHohhot.lon - newHohhot.lon) > 0.4, "old/new HET sites remain distinct");
assert.equal(hohhot, "hohhot-baita");
assert.equal(recalledMap.airports.find(place => place.id === hohhot).code, "HET");
assert(!recalledMap.airports.some(place => place.id === "hohhot-shengle"), "historical trip is not placed at the new airport");
assert.equal(memories.flatMap(batch => batch.routes).find(route => route.id === "memory-shenzhen-hohhot").departureDateConstraint.beforeLocalDate, "2026-11-26");
const historyOf = id => recalledMap.airports.find(place => place.id === id).connections;
assert.deepEqual(historyOf("FCO"), ["HKG"]);
assert(historyOf("HKG").includes("FCO"), "arrival records also appear in connected travel history");
assert(historyOf("HKG").includes("KUL"));
assert(historyOf("HKG").includes("SIN"));
assert(historyOf("SZX").includes("ICN"));
assert(historyOf("ICN").includes("SZX"));
assert(historyOf("SZX").includes("SHA"));
assert(historyOf("SZX").includes("PVG"), "an airport pair with unknown direction belongs in the same list");
assert.deepEqual(historyOf("ASW"), ["CAI"], "an arrival-only airport still lists its connected airport");
assert.equal(recalledMap.airports.reduce((sum, place) => sum + place.connections.length, 0), 2 * recalledMap.routes.length);
for (const place of recalledMap.airports) {
  assert.equal(new Set(place.connections).size, place.connections.length);
  assert(!place.connections.includes(place.id));
  for (const id of place.connections) assert(historyOf(id).includes(place.id), "travel history is symmetric");
}
for (const route of memories.flatMap(batch => batch.routes).filter(route => route.tripGroupId === "memory-shenzhen-shanghai")) {
  assert.equal(route.journeyType, "airport_pair");
  assert.equal(route.groupJourneyType, "round_trip");
  assert.equal(route.airportPairDirection, null);
  assert.equal(route.originIata, null);
  assert.equal(route.destinationIata, null);
  assert(route.airportIataPair.includes("SZX"), "Shanghai airports are known but each pair's direction remains unknown");
}
assert.equal(read("2014-europe.json").journeys.find(journey => journey.id === "return").legs, null, "Rome schematic never fabricates a nonstop flight");
console.log("Flight map data: 81 formal historical legs + 11 route recollections → 58 routes / 51 places; unknown flight details and counts preserved.");
