import "server-only";
import fs from "node:fs";
import path from "node:path";
import { cache } from "react";
import { buildFlightMapData } from "./flight-map-data.mjs";
import type { FlightMapData } from "./flight-map-types";

// The browser receives display geometry and year aggregates, never raw records.
export const getFlightMap = cache((): FlightMapData => {
  const directory = path.join(process.cwd(), "content/travel/flights");
  const read = (name: string) => JSON.parse(fs.readFileSync(path.join(directory, name), "utf8"));
  const index = read("index.json");
  const archives = index.trips.map((entry: { file: string }) => read(entry.file));
  const routeMemories = (index.routeMemories ?? []).map((entry: { file: string }) => read(entry.file));
  const land = JSON.parse(fs.readFileSync(path.join(process.cwd(), "public/data/vendor/land-110m.json"), "utf8"));
  // Advance with the archive snapshot, never with the viewer's clock: a booking
  // does not turn into a flown record just because its departure date passed.
  const asOf = [...archives, ...routeMemories].map((archive: { updatedOn: string }) => archive.updatedOn).sort().at(-1);
  return buildFlightMapData(archives, read("airports.json"), land, asOf, routeMemories);
});
