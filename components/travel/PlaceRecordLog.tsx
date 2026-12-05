"use client";

import { useCallback, useState } from "react";
import type { LogLang, PlacesDefinition } from "@/lib/travel/log/types";
import type { LogMapPhase } from "@/lib/travel/log/map-preparation";
import { articleTargets } from "@/lib/travel/place-records";
import TravelLogShell from "./log/TravelLogShell";
import PlaceRecordMap from "./PlaceRecordMap";
import PlaceRecordStory from "./PlaceRecordStory";

export default function PlaceRecordLog({ log, lang }: { log: PlacesDefinition; lang: LogLang }) {
  const [activeIds, setActiveIds] = useState<string[]>([]);
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
  const [activeRegionId, setActiveRegionId] = useState<string | null>(null);
  const [mapPhase, reportMap] = useState<LogMapPhase>("loading");
  const [focus, setFocus] = useState<{ id: string; nonce: number } | null>(null);
  const navigate = useCallback((id: string) => {
    const place = log.data.places.find(place => place.id === id);
    const relatedIds = place ? [place.id] : articleTargets(log.data.content).get(id) ?? [];
    const article = log.data.content.articles.find(article => article.id === id || article.sections.some(section =>
      section.id === id || section.blocks.some(block => block.type === "paragraph" && block.id === id)));
    const regionId = place?.regionId ?? log.data.places.find(place => place.id === relatedIds[0])?.regionId
      ?? log.data.regions.find(region => `region-${region.id}` === id)?.id;
    if (!regionId) return;
    setActiveIds(relatedIds);
    setActiveSectionId(place?.id ?? (article ? article.placement.kind === "place" ? article.placement.placeId : article.id : null));
    setActiveRegionId(regionId);
    setFocus(previous => ({ id, nonce: (previous?.nonce ?? 0) + 1 }));
  }, [log.data]);
  const read = useCallback((ids: string[], regionId: string | null, sectionId: string | null) => {
    setActiveIds(ids);
    setActiveSectionId(sectionId);
    setActiveRegionId(regionId);
  }, []);

  return <TravelLogShell kind="places" id={log.id} wordmark={log.wordmark} lang={lang}
    dataReady mapPhase={mapPhase}
    map={<PlaceRecordMap places={log.data.places} regions={log.data.regions} regionId={activeRegionId} activeIds={activeIds} lang={lang} onNavigate={navigate} onMapPrepared={reportMap} />}
    story={<PlaceRecordStory data={log.data} activeSectionId={activeSectionId} activeRegionId={activeRegionId} lang={lang} onReading={read} onNavigate={navigate} focus={focus} />}
  />;
}
