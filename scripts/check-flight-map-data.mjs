import assert from "node:assert/strict";
import fs from "node:fs";
import { buildFlightMapData, collectHistoricalFlightLegs } from "../lib/travel/flight-map-data.mjs";
import { filterFlightMapYears, flightYear, flightYearFilters, flightYearRange, matchesFlightYear } from "../lib/travel/flight-map-years.mjs";

const directory = new URL("../content/travel/flights/", import.meta.url);
const read = name => JSON.parse(fs.readFileSync(new URL(name, directory), "utf8"));
const archives = read("index.json").trips.map(entry => read(entry.file));
const registry = read("airports.json");
const land = JSON.parse(fs.readFileSync(new URL("../public/data/vendor/land-110m.json", import.meta.url), "utf8"));
const asOf = "2026-12-02";
const legs = collectHistoricalFlightLegs(archives, asOf);
const data = buildFlightMapData(archives, registry, land, asOf);
assert(data.width / data.height > 1.8 && data.width / data.height < 2.2, "Desktop framing reduces unused southern ocean while preserving Mercator scale");
const southernRegistry = structuredClone(registry);
southernRegistry.airports.push({ id: "ZZZ", iata: "ZZZ", lon: -65, lat: -55, label: { en: "Southern test", zh: "南方测试" } });
const southernMap = buildFlightMapData([{ journeys: [{ status: "documented_history", legs: [{ id: "southern-test", originIata: "ORD", destinationIata: "ZZZ", localDepartureDate: "2024-01-01" }] }] }], southernRegistry, land, asOf);
assert(southernMap.height > data.height, "Southern records automatically expand the map rather than cropping the route");
assert(southernMap.airports.every(airport => airport.y > 0 && airport.y < southernMap.height));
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
  assert.deepEqual(Object.keys(route).sort(), ["count", "fromId", "id", "path", "periods", "toId"]);
  for (const period of route.periods) assert.deepEqual(Object.keys(period).sort(), ["count", "year"]);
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
assert.equal(memories.flatMap(batch => batch.routes).length, 12);
assert.equal(recalledMap.routes.length, 57);
assert.equal(recalledMap.airports.length, 51);
const hohhot = memories.flatMap(batch => batch.routes).find(route => route.id === "memory-shenzhen-hohhot").destinationPlaceId;
assert.equal(recalledMap.airports.filter(place => place.code === null).length, hohhot === "city-hohhot" ? 1 : 0);
assert.equal(recalledMap.routes.reduce((total, route) => total + route.count, 0), 81, "route memories do not invent flight counts");
assert.equal(recalledMap.routes.filter(route => route.count === 0).length, 8);
assert(!recalledMap.routes.some(route => route.id === "PVG--SZX"), "Retracted Shenzhen–Pudong memory is removed");
for (const id of ["FCO--HKG", "ICN--SZX", "HKG--SIN", "HKG--KUL", "SHE--SZX", "KWE--SZX", "HGH--SZX", ["SZX", hohhot].sort().join("--")]) {
  assert(recalledMap.routes.some(route => route.id === id), `${id}: recalled route is visible`);
}
assert(!recalledMap.airports.some(place => place.id === "city-shanghai"), "documented HKG-PVG covers the city-level memory without another line");
for (const id of ["SHA--SZX", "HKG--PVG"]) {
  const { periods, ...route } = recalledMap.routes.find(route => route.id === id);
  const { periods: documentedPeriods, ...documentedRoute } = data.routes.find(route => route.id === id);
  assert.deepEqual(route, documentedRoute);
  assert.deepEqual(periods, id === "SHA--SZX" ? [{ year: 2009, count: 0 }, ...documentedPeriods] : documentedPeriods);
}
assert.deepEqual(buildFlightMapData([...archives].reverse(), registry, land, asOf, memories.map(batch => ({ ...batch, routes: [...batch.routes].reverse() }))), recalledMap);
for (const route of memories.flatMap(batch => batch.routes)) for (const field of ["flightNumber", "flightCarrierIata", "localDepartureDate", "localArrivalDate", "scheduledDepartureLocal", "scheduledArrivalLocal", "nonstop"]) {
  assert.equal(route[field], field === "flightCarrierIata" && ["memory-hong-kong-taipei-2017", "memory-kaohsiung-hong-kong-2017"].includes(route.id) ? "KA" : null, `${field} only changes with explicit evidence`);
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
assert(!historyOf("SZX").includes("PVG"), "Retracted destination is also removed from travel history");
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
assert.deepEqual(flightYearFilters(recalledMap), ["2026", "2025", "2024", "2019-2023", "before-2019"]);
for (const [year, filter] of [[2018, "before-2019"], [2019, "2019-2023"], [2023, "2019-2023"], [2024, "2024"], [2025, "2025"], [2026, "2026"], [null, "unknown"]]) {
  assert(matchesFlightYear(year, filter));
  for (const other of flightYearFilters(recalledMap).filter(id => id !== "all" && id !== filter)) assert(!matchesFlightYear(year, other));
}
assert.equal(flightYear({ departureYear: 2014 }), 2014);
assert.equal(flightYear({}, { date: { year: 2014 } }), 2014);
assert.throws(() => flightYear({ departureYear: "2014" }), /Invalid flight year/);
for (const [id, year] of [["FCO--HKG", 2014], ["HKG--SVO", 2014], ["CDG--SVO", 2014], ["ICN--SZX", 2015], ["HKG--SIN", 2010], ["HKG--KUL", 2010], ["SHE--SZX", 2012], ["KWE--SZX", 2016], ["HGH--SZX", 2013], ["SZX--hohhot-baita", 2014]]) {
  assert.deepEqual(recalledMap.routes.find(route => route.id === id).periods.map(period => period.year), [year]);
}
const unknown = filterFlightMapYears(recalledMap, "unknown");
assert.deepEqual(unknown.routes, []);
const shanghaiMemory = memories.flatMap(batch => batch.routes).find(route => route.id === "memory-hong-kong-shanghai");
assert.equal(shanghaiMemory.destinationIata, "PVG");
assert.equal(shanghaiMemory.departureYear, 2026);
assert.deepEqual(shanghaiMemory.relatedLegIds.sort(), ["umetrip-2026-07-29-mu510-hkg-pvg", "umetrip-2026-08-02-mu509-pvg-hkg"]);
for (const [number, from, to, date] of [["MU510", "HKG", "PVG", "2026-07-29"], ["MU509", "PVG", "HKG", "2026-08-02"]]) {
  const matches = legs.filter(leg => leg.flightNumber === number && leg.localDepartureDate === date);
  assert.equal(matches.length, 1);
  assert.equal(matches[0].originIata, from);
  assert.equal(matches[0].destinationIata, to);
}
assert.equal(recalledMap.routes.find(route => route.id === "SHA--SZX").periods[0].year, 2009);
assert(unknown.routes.every(route => route.count === 0), "Undated memories never acquire dated flight counts");
assert.deepEqual(filterFlightMapYears(recalledMap, "all"), recalledMap);
for (const filter of flightYearFilters(recalledMap)) {
  const filtered = filterFlightMapYears(recalledMap, filter);
  const ids = new Set(filtered.airports.map(airport => airport.id));
  assert.equal(filtered.airports.reduce((sum, airport) => sum + airport.connections.length, 0), filtered.routes.length * 2);
  for (const route of filtered.routes) {
    assert(ids.has(route.fromId) && ids.has(route.toId));
    assert.equal(route.count, route.periods.filter(period => matchesFlightYear(period.year, filter)).reduce((sum, period) => sum + period.count, 0));
  }
}
const future = { ...recalledMap, routes: [{ ...recalledMap.routes[0], periods: [{ year: 2028, count: 1 }, { year: 2027, count: 1 }] }] };
assert.deepEqual(flightYearFilters(future), ["2028", "2027", "2026", "2025", "2024", "2019-2023", "before-2019"]);
const unknownFixture = { ...recalledMap, routes: [{ ...recalledMap.routes[0], periods: [{ year: null, count: 0 }] }] };
assert.equal(flightYearFilters(unknownFixture).at(-1), "unknown");
assert.equal(filterFlightMapYears(unknownFixture, "unknown").routes.length, 1);
assert.equal(filterFlightMapYears(recalledMap, "2030").routes.length, 0);
const filters = flightYearFilters(recalledMap);
assert.deepEqual(flightYearRange(filters, "2026", "2024"), ["2026", "2025", "2024"]);
assert.deepEqual(flightYearRange(filters, "2024", "2026"), ["2026", "2025", "2024"]);
assert.deepEqual(flightYearRange(filters, "all", "2024"), []);
assert.deepEqual(flightYearRange(filters, "2019-2023", "before-2019"), ["2019-2023", "before-2019"]);
const range = filterFlightMapYears(recalledMap, ["2026", "2025", "2024"]);
const union = [...new Set(["2026", "2025", "2024"].flatMap(year => filterFlightMapYears(recalledMap, year).routes.map(route => route.id)))].sort();
assert.deepEqual(range.routes.map(route => route.id), union);
assert.equal(range.routes.reduce((sum, route) => sum + route.count, 0),
  ["2026", "2025", "2024"].reduce((sum, year) => sum + filterFlightMapYears(recalledMap, year).routes.reduce((total, route) => total + route.count, 0), 0), "Range counts include each formal leg exactly once");
for (const id of ["HKG--TPE", "HKG--KHH"]) {
  const route = recalledMap.routes.find(route => route.id === id);
  assert(route.periods.some(period => period.year === 2017 && period.count === 0));
  assert(filterFlightMapYears(recalledMap, "before-2019").routes.some(route => route.id === id));
  assert.equal(route.count, data.routes.find(route => route.id === id).count, "Earlier recollections never invent formal flight counts");
}
assert.deepEqual(filterFlightMapYears(recalledMap, flightYearFilters(recalledMap)), recalledMap, "Selecting every year restores all routes, airports and counts");
console.log("Flight map data: 81 historical legs + 12 recollections → 57 routes / 51 places; year filters, unknown dates and counts verified.");
