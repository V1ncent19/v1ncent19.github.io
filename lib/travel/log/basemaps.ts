// Shared map styles and preference storage; access browser state only in client effects.
const LIGHT_STYLE = "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json";
const DARK_STYLE = "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";
const ESRI_STYLE = {
  version: 8 as const,
  sources: { esri: { type: "raster" as const,
    tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"],
    tileSize: 256, attribution: "Tiles © Esri — Source: Esri, Maxar, Earthstar Geographics" } },
  layers: [{ id: "esri", type: "raster" as const, source: "esri" }],
};
const TOPO_STYLE = {
  version: 8 as const,
  sources: { otm: { type: "raster" as const,
    tiles: ["https://a.tile.opentopomap.org/{z}/{x}/{y}.png", "https://b.tile.opentopomap.org/{z}/{x}/{y}.png", "https://c.tile.opentopomap.org/{z}/{x}/{y}.png"],
    tileSize: 256, attribution: "© OpenStreetMap contributors, SRTM | style: © OpenTopoMap (CC-BY-SA)" } },
  layers: [{ id: "otm", type: "raster" as const, source: "otm" }],
};
export type SpecialBasemap = "" | "sat" | "topo";
export const BASEMAP_KEY = "travel-basemap";
export const BASEMAP_CREDITS: Record<"vector" | Exclude<SpecialBasemap, "">, string> = {
  vector: "Map Data © OpenStreetMap contributors · CARTO",
  sat: "Tiles © Esri — Source: Esri, Maxar, Earthstar Geographics",
  topo: "© OpenStreetMap contributors, SRTM | style: © OpenTopoMap (CC-BY-SA)",
};
export function readSavedSpecial(): SpecialBasemap {
  try { const value = localStorage.getItem(BASEMAP_KEY); return value === "sat" || value === "topo" ? value : ""; }
  catch { return ""; }
}
export function resolveStyle(special: SpecialBasemap) {
  if (special === "sat") return ESRI_STYLE;
  if (special === "topo") return TOPO_STYLE;
  return document.documentElement.classList.contains("dark") ? DARK_STYLE : LIGHT_STYLE;
}
