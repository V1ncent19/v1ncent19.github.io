"use client";

import { useCallback, useState } from "react";
import type { LogLang, PlacesDefinition } from "@/lib/travel/log/types";
import type { LogMapPhase } from "@/lib/travel/log/map-preparation";
import TravelLogShell from "./log/TravelLogShell";
import PlaceRecordMap from "./PlaceRecordMap";
import PlaceRecordStory from "./PlaceRecordStory";

export default function PlaceRecordLog({ log, lang }: { log: PlacesDefinition; lang: LogLang }) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [activeRegionId, setActiveRegionId] = useState<string | null>(null);
  const [mapPhase, reportMap] = useState<LogMapPhase>("loading");
  const [focus, setFocus] = useState<{ id: string; nonce: number } | null>(null);
  const navigate = useCallback((id: string) => {
    const place = log.data.places.find(place => place.id === id);
    const regionId = place?.regionId ?? log.data.regions.find(region => `region-${region.id}` === id)?.id;
    if (!regionId) return;
    setActiveId(place?.id ?? null);
    setActiveRegionId(regionId);
    setFocus(previous => ({ id, nonce: (previous?.nonce ?? 0) + 1 }));
  }, [log.data]);
  const read = useCallback((id: string | null, regionId: string | null) => {
    setActiveId(id);
    setActiveRegionId(regionId);
  }, []);

  return <TravelLogShell kind="places" id={log.id} wordmark={log.wordmark} lang={lang}
    dataReady mapPhase={mapPhase}
    map={<PlaceRecordMap places={log.data.places} regions={log.data.regions} regionId={activeRegionId} activeId={activeId} lang={lang} onNavigate={navigate} onMapPrepared={reportMap} />}
    story={<PlaceRecordStory data={log.data} activeId={activeId} activeRegionId={activeRegionId} lang={lang} onReading={read} onNavigate={navigate} focus={focus} />}
  />;
}
