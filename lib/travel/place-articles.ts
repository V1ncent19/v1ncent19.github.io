import type { PlaceRecord, PlaceRecordArticles, PlaceRecordParagraph } from "./place-records";

/** Fail at build time rather than ship a comparison with a missing destination. */
export function validatePlaceArticles(content: PlaceRecordArticles, places: PlaceRecord[]) {
  const placeById = new Map(places.map(place => [place.id, place]));
  const ids = new Set(places.map(place => place.id));
  const paragraphs = new Map<string, PlaceRecordParagraph>();
  const ownArticles = new Set<string>();
  const addId = (id: string) => {
    if (!/^[a-z0-9-]+$/.test(id) || ids.has(id)) throw new Error(`Invalid or duplicate place article anchor: ${id}`);
    ids.add(id);
  };
  const link = (href: string) => {
    if (!/^https:\/\//.test(href)) throw new Error(`Place article requires an HTTPS link: ${href}`);
  };
  for (const article of content.articles) {
    addId(article.id);
    const regionIds = new Set(article.placeIds.map(id => placeById.get(id)?.regionId));
    if (!article.placeIds.length || new Set(article.placeIds).size !== article.placeIds.length ||
        article.placeIds.some(id => !placeById.has(id)) || regionIds.size !== 1 ||
        !article.placeIds.includes(article.placement.placeId) || !["place", "before", "after"].includes(article.placement.kind)) {
      throw new Error(`Invalid place article membership: ${article.id}`);
    }
    if (article.placement.kind === "place") {
      if (ownArticles.has(article.placement.placeId)) throw new Error(`Duplicate place body: ${article.id}`);
      ownArticles.add(article.placement.placeId);
    }
    for (const section of article.sections) {
      addId(section.id);
      for (const block of section.blocks) {
        if (block.type === "paragraph") {
          addId(block.id);
          if (!block.text.trim()) throw new Error(`Empty place paragraph: ${block.id}`);
          paragraphs.set(block.id, block);
          for (const item of block.links ?? []) {
            link(item.href);
            if (!block.text.includes(item.text)) throw new Error(`Missing inline link text: ${block.id}`);
          }
        } else if (block.type === "link") link(block.href);
        else if (block.type === "photo") {
          if (!/^\/assets\/photos\/[a-z0-9/-]+\.webp$/.test(block.src) || !block.alt.trim() || block.width <= 0 || block.height <= 0) {
            throw new Error(`Invalid place article photo: ${article.id}`);
          }
        }
      }
    }
  }
  // Shared reviews keep one source paragraph and distinct regional anchors.
  // References can only target concrete paragraphs, so cycles are impossible.
  for (const article of content.articles) for (const section of article.sections) for (const block of section.blocks) {
    if (block.type === "reference" && !paragraphs.has(block.paragraphId)) {
      throw new Error(`Missing shared review paragraph: ${block.paragraphId}`);
    }
  }
  const markers = new Map<string, Set<string>>();
  for (const comparison of content.comparisons) {
    addId(comparison.id);
    if (markers.has(comparison.marker) || comparison.earlier.paragraphId === comparison.later.paragraphId) {
      throw new Error(`Duplicate comparison marker or endpoint: ${comparison.id}`);
    }
    const endpoints = new Set([comparison.earlier.paragraphId, comparison.later.paragraphId]);
    for (const id of endpoints) {
      const text = paragraphs.get(id)?.text;
      if (!text || text.split(comparison.marker).length !== 2) throw new Error(`Missing comparison endpoint: ${comparison.id} / ${id}`);
    }
    markers.set(comparison.marker, endpoints);
  }
  for (const paragraph of paragraphs.values()) {
    for (const marker of paragraph.text.match(/【\d+】/g) ?? []) {
      if (!markers.get(marker)?.has(paragraph.id)) throw new Error(`Unpaired comparison in ${paragraph.id}`);
    }
  }
  return content;
}
