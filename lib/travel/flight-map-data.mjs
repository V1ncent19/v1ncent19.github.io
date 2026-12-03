import { geoPath } from "d3-geo";
import { feature } from "topojson-client";
import { createPacificMercator, projectFlightRoute, sampleFlightGreatCircle, MERCATOR_LATITUDE_LIMIT } from "./flight-map-geometry.mjs";
import { flightYear } from "./flight-map-years.mjs";

// Only formal journey legs are eligible. Research candidates, unresolved
// journeys, cancelled tickets and scheduled flights must never become routes.
const HISTORY_STATUSES = new Set([
  "accepted_reconstruction", "documented_activity", "documented_history", "documented_itinerary",
]);

export function collectHistoricalFlightLegs(archives, asOf) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(asOf)) throw new Error("A dated flight snapshot is required");
  const seen = new Set();
  return archives.flatMap(archive => (archive.journeys ?? []).flatMap(journey => {
    if (!HISTORY_STATUSES.has(journey.status)) return [];
    return (journey.legs ?? []).filter(leg => {
      if (["scheduled", "cancelled", "refunded", "invalid"].includes(leg.completionStatus)) return false;
      if (leg.localDepartureDate && leg.localDepartureDate > asOf) return false;
      if (!leg.id || seen.has(leg.id)) throw new Error(`Duplicate or missing flight ID: ${leg.id}`);
      seen.add(leg.id);
      return true;
    });
  }));
}

/** Produce an explicit public allowlist; only year aggregates, no full dates,
 * source metadata, local paths or raw archive objects reach client props. */
export function buildFlightMapData(archives, registry, landTopology, asOf, routeArchives = []) {
  const placesById = new Map([...registry.airports, ...(registry.cities ?? [])].map(place => [place.id, place]));
  const used = new Map();
  const pairs = new Map();
  function placeFor(id) {
    const place = placesById.get(id);
    if (!place) throw new Error(`Unknown airport or city: ${id}`);
    if (!Number.isFinite(place.lon) || Math.abs(place.lon) > 180 ||
        !Number.isFinite(place.lat) || Math.abs(place.lat) > 90) throw new Error(`Invalid coordinates: ${id}`);
    return place;
  }
  function airportFor(leg, end) {
    const code = leg[`${end}Iata`];
    const identity = leg[`${end}AirportIdentity`];
    if (["ZHA", "HET"].includes(code) && !identity) throw new Error(`Historical ${code} needs airport identity: ${leg.id}`);
    const airport = placesById.get(identity ?? code);
    if (!airport || airport.iata !== code) throw new Error(`Unknown airport: ${identity ?? code} (${leg.id})`);
    return placeFor(airport.id);
  }
  function addPair(from, to, count, year) {
    if (from.id === to.id) return;
    used.set(from.id, from);
    used.set(to.id, to);
    const ids = [from.id, to.id].sort();
    const id = ids.join("--");
    const pair = pairs.get(id) ?? { id, fromId: ids[0], toId: ids[1], count: 0, periods: [] };
    pair.count += count;
    const period = pair.periods.find(period => period.year === year);
    if (period) period.count += count;
    else pair.periods.push({ year, count });
    pair.periods.sort((a, b) => (a.year ?? Infinity) - (b.year ?? Infinity));
    pairs.set(id, pair);
  }
  for (const leg of collectHistoricalFlightLegs(archives, asOf)) {
    const from = airportFor(leg, "origin");
    const to = airportFor(leg, "destination");
    const archive = archives.find(archive => archive.journeys?.some(journey => journey.legs?.includes(leg)));
    addPair(from, to, 1, flightYear(leg, archive));
  }
  const cityPairId = (from, to) => [from.cityId ?? from.id, to.cityId ?? to.id].sort().join("--");
  const documentedPairs = [...pairs.values()];
  const seenMemories = new Set();
  for (const batch of routeArchives) for (const memory of batch.routes ?? []) {
    if (memory.status !== "self_reported" || memory.completionStatus !== "user_confirmed_flown") continue;
    if (memory.localDepartureDate && memory.localDepartureDate > asOf) continue;
    if (!memory.id || seenMemories.has(memory.id)) throw new Error(`Duplicate or missing route memory ID: ${memory.id}`);
    seenMemories.add(memory.id);
    const from = placeFor(memory.originPlaceId);
    const to = placeFor(memory.destinationPlaceId);
    const year = flightYear(memory, archives.find(archive => archive.id === memory.relatedTripId));
    // An unspecified Shanghai airport can corroborate a documented city pair;
    // it cannot silently become a new PVG/SHA flight or duplicate the map line.
    if (!from.iata || !to.iata) {
      const existing = documentedPairs.filter(pair => cityPairId(used.get(pair.fromId), used.get(pair.toId)) === cityPairId(from, to));
      if (existing.length) {
        // Reuse the existing schematic coverage, including its unknown-year
        // membership, without inventing an airport-specific flight or count.
        for (const pair of existing) addPair(used.get(pair.fromId), used.get(pair.toId), 0, year);
        continue;
      }
    }
    // A recollection records route coverage, never an invented flight count.
    addPair(from, to, 0, year);
  }
  // Travel history describes connected places, independently of flight
  // direction. The source records retain their original direction and status.
  const connections = new Map([...used.keys()].map(id => [id, new Set()]));
  for (const pair of pairs.values()) {
    connections.get(pair.fromId).add(pair.toId);
    connections.get(pair.toId).add(pair.fromId);
  }
  // Tighten unvisited southern ocean without stretching Mercator. Expand the
  // frame automatically if a recorded great circle needs more southern room.
  const southernRoute = Math.min(0, ...[...pairs.values()].flatMap(pair =>
    sampleFlightGreatCircle(used.get(pair.fromId), used.get(pair.toId)).map(point => point[1])));
  const frame = createPacificMercator({ south: Math.max(-MERCATOR_LATITUDE_LIMIT, Math.min(-40, southernRoute - 8)) });
  return {
    width: frame.width,
    height: frame.height,
    landPath: geoPath(frame.projection)(feature(landTopology, landTopology.objects.land)) ?? "",
    airports: [...used.values()].sort((a, b) => a.id.localeCompare(b.id)).map(airport => {
      const point = frame.projection([airport.lon, airport.lat]);
      if (!point || point[1] < 0 || point[1] > frame.height) throw new Error(`Airport outside frame: ${airport.id}`);
      return { id: airport.id, code: airport.iata, label: { en: airport.label.en, zh: airport.label.zh }, x: point[0], y: point[1],
        connections: [...connections.get(airport.id)].sort(),
      };
    }),
    routes: [...pairs.values()].sort((a, b) => a.id.localeCompare(b.id)).map(pair => ({
      ...pair,
      path: projectFlightRoute(used.get(pair.fromId), used.get(pair.toId), frame).path,
    })),
  };
}
