import card from "@/content/travel/japan-kengaku/card.json";
import index from "@/content/travel/japan-kengaku/index.json";
import research from "@/content/travel/japan-kengaku/places.json";
import hangarArticles from "@/content/travel/japan-kengaku/hangar-articles.json";
import type { PlaceRecord, PlaceRecordArticles, PlaceRecordBounds, PlaceRecordData, PlaceRecordRegion } from "@/lib/travel/place-records";
import { validatePlaceArticles } from "@/lib/travel/place-articles";
import type { PlacesDefinition } from "../types";

interface ResearchPlace {
  id: string;
  nameJa: string;
  visitStatus: "visited" | "wishlist";
  articleProgramId?: string;
  location: { region: string; coordinates: number[] };
  official: { bookingGuideUrl: string };
  programs: { id: string; name: string }[];
  review: {
    shortReview: string | null;
    overallRecommendation: string | null;
    visits: { programId: string; language: string | null }[];
  };
  accessNotes?: { text: string }[];
}

const source = research.places as ResearchPlace[];
const byId = new Map(source.map(place => [place.id, place]));
interface RegionSource {
  id: string;
  title: { en: string; zh: string };
  placeIds: string[];
  mapBounds?: number[][];
  mapIncludes?: string[];
}
const regionSources: RegionSource[] = index.regions;
const regionById = new Map(regionSources.map(region => [region.id, region]));
const placeOrder = regionSources.flatMap(region => region.placeIds);
if (!regionSources.length || regionById.size !== regionSources.length ||
    regionSources.some(region => !/^[a-z0-9-]+$/.test(region.id) || !region.placeIds.length || !region.title.en.trim() || !region.title.zh.trim()) ||
    byId.size !== source.length || placeOrder.length !== source.length || new Set(placeOrder).size !== source.length) {
  throw new Error("Japan Kengaku regions and places must be unique and complete");
}
const membership = new Map(regionSources.flatMap(region => region.placeIds.map(id => [id, region.id] as const)));

const places: PlaceRecord[] = placeOrder.map(id => {
  const place = byId.get(id);
  if (!place) throw new Error(`Japan Tour has no place for ${id}`);
  const coordinates = place.location.coordinates;
  if (!/^[a-z0-9-]+$/.test(id) || coordinates.length !== 2 ||
      coordinates.some(value => !Number.isFinite(value)) ||
      coordinates[0] < 122 || coordinates[0] > 146 || coordinates[1] < 24 || coordinates[1] > 46 ||
      !["visited", "wishlist"].includes(place.visitStatus) ||
      !place.nameJa.trim() || !/^https:\/\//.test(place.official.bookingGuideUrl)) {
    throw new Error(`Japan Tour has invalid public place data: ${id}`);
  }
  for (const value of [place.review.shortReview, place.review.overallRecommendation]) {
    if (value !== null && typeof value !== "string") throw new Error(`Japan Tour review must be text: ${id}`);
  }
  const visit = place.review.visits[0];
  const programId = place.articleProgramId ?? visit?.programId;
  const program = place.programs.find(item => item.id === programId);
  if (programId && !program) throw new Error(`Japan Tour has no program ${programId}: ${id}`);
  return {
    id, name: place.nameJa, region: place.location.region, regionId: membership.get(id)!,
    coordinates: [coordinates[0], coordinates[1]], status: place.visitStatus,
    review: place.review.shortReview,
    recommendation: place.visitStatus === "visited" ? place.review.overallRecommendation : null,
    program: program?.name ?? null, language: visit?.language ?? null,
    officialUrl: place.official.bookingGuideUrl,
    accessNotes: place.accessNotes?.map(note => note.text) ?? [],
  };
});

// A chapter owns its prose once; its map frame can include other chapters.
function regionBounds(id: string, ancestors = new Set<string>()): PlaceRecordBounds {
  const region = regionById.get(id);
  if (!region || ancestors.has(id)) throw new Error(`Japan Kengaku has an invalid map region reference: ${id}`);
  const chain = new Set(ancestors).add(id);
  const points: number[][] = places.filter(place => place.regionId === id).map(place => place.coordinates);
  if (region.mapBounds) {
    const bounds = region.mapBounds;
    if (bounds.length !== 2 || bounds.some(point => point.length !== 2 || point.some(value => !Number.isFinite(value))) ||
        bounds[0][0] >= bounds[1][0] || bounds[0][1] >= bounds[1][1]) {
      throw new Error(`Japan Kengaku has invalid map bounds: ${id}`);
    }
    points.push(...bounds);
  }
  for (const included of region.mapIncludes ?? []) points.push(...regionBounds(included, chain));
  return [
    [Math.min(...points.map(point => point[0])), Math.min(...points.map(point => point[1]))],
    [Math.max(...points.map(point => point[0])), Math.max(...points.map(point => point[1]))],
  ];
}
const regions: PlaceRecordRegion[] = regionSources.map(region => ({ id: region.id, title: region.title, bounds: regionBounds(region.id) }));
const title = card.title;
const content = validatePlaceArticles(hangarArticles as PlaceRecordArticles, places);
const data: PlaceRecordData = { title, intro: index.intro, places, regions, content };

// The card's date is the author's first visit, not a continuous trip window.
export const japanKengaku: PlacesDefinition = {
  kind: "places", id: index.id, wordmark: "JAPAN · KENGAKU",
  card,
  data,
};
