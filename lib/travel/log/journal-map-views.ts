import type { Bounds, TravelScene } from "../types";

export interface JournalMapViews {
  minimumSpanKm: number;
  paddingRatio: number;
  openingBounds?: number[];
  holdUntilEndScenes?: string[];
  regions: { id: string; scenes: string[]; minimumSpanKm?: number; paddingRatio?: number; overview?: boolean }[];
}

/** Authored town membership, with one server-derived footprint for every visit. */
export function applyJournalMapViews(scenes: TravelScene[], config: JournalMapViews): TravelScene[] {
  if (!(config.minimumSpanKm > 0) || !(config.paddingRatio >= 0)) throw new Error("Invalid journal map view scale");
  const byId = new Map(scenes.map(scene => [scene.id, scene]));
  const assigned = new Map<string, NonNullable<TravelScene["mapView"]>>();
  const claimed = new Set<string>();
  const regionIds = new Set<string>();
  for (const region of config.regions) {
    if (!region.id || regionIds.has(region.id) || !region.scenes.length) throw new Error(`Invalid map region: ${region.id}`);
    regionIds.add(region.id);
    const minimumSpanKm = region.minimumSpanKm ?? config.minimumSpanKm;
    const paddingRatio = region.paddingRatio ?? config.paddingRatio;
    if (!(minimumSpanKm > 0) || !Number.isFinite(minimumSpanKm) || !(paddingRatio >= 0) || !Number.isFinite(paddingRatio))
      throw new Error(`Invalid map region scale: ${region.id}`);
    const box: Bounds = [Infinity, Infinity, -Infinity, -Infinity];
    for (const id of region.scenes) {
      const scene = byId.get(id);
      if (!scene?.gps || claimed.has(id)) throw new Error(`Unknown or repeated map view scene: ${id}`);
      claimed.add(id);
      const [w, s, e, n] = scene.gps.bounds;
      box[0] = Math.min(box[0], w); box[1] = Math.min(box[1], s);
      box[2] = Math.max(box[2], e); box[3] = Math.max(box[3], n);
    }
    const lon = (box[0] + box[2]) / 2, lat = (box[1] + box[3]) / 2;
    const halfLat = Math.max((box[3] - box[1]) / 2, minimumSpanKm / 2 / 110.574);
    const halfLon = Math.max((box[2] - box[0]) / 2,
      minimumSpanKm / 2 / (111.32 * Math.max(.01, Math.cos(lat * Math.PI / 180))));
    const padding = 1 + 2 * paddingRatio;
    const bounds: Bounds = [lon - halfLon * padding, lat - halfLat * padding,
      lon + halfLon * padding, lat + halfLat * padding];
    const view = { id: region.id, bounds, ...(region.overview ? { overview: true } : {}) };
    for (const id of region.scenes) assigned.set(id, view);
  }
  const protectedScenes = new Set(config.holdUntilEndScenes ?? []);
  for (const id of protectedScenes) if (!assigned.has(id)) throw new Error(`Unknown protected map scene: ${id}`);
  return scenes.map(scene => {
    const mapView = assigned.get(scene.id);
    if (scene.gps && scene.segment !== "transit" && !mapView) throw new Error(`Missing town map view: ${scene.id}`);
    return mapView ? { ...scene, mapView: protectedScenes.has(scene.id) ? { ...mapView, holdUntilEnd: true } : mapView } : scene;
  });
}
