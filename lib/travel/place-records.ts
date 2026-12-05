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

export interface PlaceRecordParagraph {
  type: "paragraph";
  id: string;
  text: string;
  links?: { text: string; href: string }[];
}

export type PlaceRecordBlock = PlaceRecordParagraph
  | { type: "reference"; paragraphId: string }
  | { type: "photo"; src: string; alt: string; caption: string; width: number; height: number }
  | { type: "note"; text: string }
  | { type: "link"; text: string; href: string };

export interface PlaceRecordArticle {
  id: string;
  placeIds: string[];
  placement: { kind: "place" | "before" | "after"; placeId: string };
  title?: string;
  sections: { id: string; title?: string; blocks: PlaceRecordBlock[] }[];
}

export interface PlaceRecordComparison {
  id: string;
  marker: string;
  title: string;
  earlier: { paragraphId: string; label: string };
  later: { paragraphId: string; label: string };
}

export interface PlaceRecordArticles {
  articles: PlaceRecordArticle[];
  comparisons: PlaceRecordComparison[];
}

/** Shared sections and visit subsections select places without adding map pins. */
export function articleTargets(content: PlaceRecordArticles) {
  return new Map(content.articles.flatMap(article => [
    [article.id, article.placeIds] as const,
    ...article.sections.flatMap(section => [
      [section.id, article.placeIds] as const,
      ...section.blocks.filter((block): block is PlaceRecordParagraph => block.type === "paragraph")
        .map(block => [block.id, article.placeIds] as const),
    ]),
  ]));
}

export interface PlaceRecordData {
  title: { en: string; zh: string };
  intro: string;
  places: PlaceRecord[];
  regions: PlaceRecordRegion[];
  content: PlaceRecordArticles;
}
