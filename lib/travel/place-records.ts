/** Public reading data, deliberately separate from the larger research ledger. */
export interface PlaceRecord {
  id: string;
  name: string;
  region: string;
  regionId: string;
  coordinates: [number, number];
  status: "visited" | "wishlist";
  review: string | null;
  recommendation: string | null;
  program: string | null;
  language: string | null;
  officialUrl: string;
  accessNotes: string[];
}

export type PlaceRecordBounds = [[number, number], [number, number]];

export interface PlaceRecordRegion {
  id: string;
  title: { en: string; zh: string };
  bounds: PlaceRecordBounds;
}

export interface PlaceRecordData {
  title: { en: string; zh: string };
  intro: string;
  places: PlaceRecord[];
  regions: PlaceRecordRegion[];
}
