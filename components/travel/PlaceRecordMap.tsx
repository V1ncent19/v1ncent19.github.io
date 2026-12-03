"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Map as MLMap, Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { Maximize, Mountain, Satellite } from "lucide-react";
import type { PlaceRecord, PlaceRecordBounds, PlaceRecordRegion } from "@/lib/travel/place-records";
import type { LogLang } from "@/lib/travel/log/types";
import { whenInitialTravelMapPaints, type ReportLogMap } from "@/lib/travel/log/map-preparation";
import { BASEMAP_KEY, BASEMAP_CREDITS, readSavedSpecial, resolveStyle, type SpecialBasemap } from "@/lib/travel/log/basemaps";
import { useMapSplit, MAP_SPLIT_EVENT } from "@/lib/travel/map-split";
import { applyTheme, getThemeSnapshot, subscribeTheme, THEME_SERVER_SNAPSHOT } from "@/lib/theme";
import MapToolbar from "./log/MapToolbar";

function showAll(map: MLMap, places: PlaceRecord[], duration: number) {
  if (!places.length) return;
  const lons = places.map(place => place.coordinates[0]);
  const lats = places.map(place => place.coordinates[1]);
  frameBounds(map, [[Math.min(...lons), Math.min(...lats)], [Math.max(...lons), Math.max(...lats)]], duration);
}

function frameBounds(map: MLMap, bounds: PlaceRecordBounds, duration: number) {
  map.fitBounds(bounds, { padding: { top: 80, bottom: 85, left: 32, right: 32 }, maxZoom: 11,
    bearing: 0, pitch: 0, linear: true, duration, easing: t => t * t * (3 - 2 * t) });
}

export default function PlaceRecordMap({ places, regions, regionId, activeId, lang, onNavigate, onMapPrepared }: {
  places: PlaceRecord[]; regions: PlaceRecordRegion[]; regionId: string | null; activeId: string | null; lang: LogLang;
  onNavigate: (id: string) => void; onMapPrepared: ReportLogMap;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MLMap | null>(null);
  const markersRef = useRef<Marker[]>([]);
  const specialRef = useRef<SpecialBasemap>("");
  const requestedRegionRef = useRef<PlaceRecordRegion | null>(null);
  const cameraRegionRef = useRef<string | null>(null);
  const [special, setSpecial] = useState<SpecialBasemap>("");
  const [visualReady, setVisualReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const { mountColumn, renderHandle } = useMapSplit();
  const theme = useSyncExternalStore(subscribeTheme, getThemeSnapshot, () => THEME_SERVER_SNAPSHOT);

  useEffect(() => {
    let removed = false;
    let painted = false;
    let map: MLMap | null = null;
    const fail = () => {
      if (removed || painted) return;
      setFailed(true);
      onMapPrepared("failed");
    };
    const timer = window.setTimeout(fail, 15000);
    const start = async () => {
      try {
        const maplibre = (await import("maplibre-gl")).default;
        if (removed || !containerRef.current) return;
        const initialStyle = readSavedSpecial();
        specialRef.current = initialStyle;
        setSpecial(initialStyle);
        map = new maplibre.Map({ container: containerRef.current, style: resolveStyle(initialStyle),
          center: [138.3, 35.5], zoom: 6, attributionControl: false, cooperativeGestures: true });
        const current = map;
        mapRef.current = current;
        current.once("load", () => {
          if (removed) return;
          for (const place of places) {
            const button = document.createElement("button");
            button.type = "button";
            button.className = `place-record-marker ${place.status}`;
            button.dataset.placeRecordId = place.id;
            button.title = place.name;
            button.setAttribute("aria-label", `${place.status === "visited" ? lang === "zh" ? "去过" : "Visited" : lang === "zh" ? "想去" : "To visit"} · ${place.name}`);
            button.setAttribute("aria-pressed", "false");
            const label = document.createElement("span");
            label.className = "place-record-marker-label";
            label.textContent = place.name;
            label.setAttribute("aria-hidden", "true");
            button.append(label);
            button.addEventListener("click", event => { event.stopPropagation(); onNavigate(place.id); });
            markersRef.current.push(new maplibre.Marker({ element: button, anchor: "center" }).setLngLat(place.coordinates).addTo(current));
          }
          const initialRegion = requestedRegionRef.current;
          if (initialRegion) frameBounds(current, initialRegion.bounds, 0);
          else showAll(current, places, 0);
          cameraRegionRef.current = initialRegion?.id ?? "overview";
          whenInitialTravelMapPaints(current, () => {
            if (removed) return;
            painted = true;
            window.clearTimeout(timer);
            setVisualReady(true);
            setFailed(false);
            onMapPrepared("ready");
          });
        });
      } catch (cause) {
        console.error("Place record map setup failed", cause);
        fail();
      }
    };
    void start();
    return () => {
      removed = true;
      window.clearTimeout(timer);
      markersRef.current.forEach(marker => marker.remove());
      markersRef.current = [];
      map?.remove();
      mapRef.current = null;
      cameraRegionRef.current = null;
    };
  }, [places, lang, onNavigate, onMapPrepared]);

  // Individual places only change highlighting; camera framing follows regions.
  useEffect(() => {
    for (const marker of markersRef.current) {
      const element = marker.getElement();
      const selected = element.dataset.placeRecordId === activeId;
      element.classList.toggle("active", selected);
      element.setAttribute("aria-pressed", String(selected));
    }
  }, [activeId, visualReady]);

  useEffect(() => {
    const region = regions.find(region => region.id === regionId) ?? null;
    requestedRegionRef.current = region;
    const key = region?.id ?? "overview";
    const map = mapRef.current;
    if (!map || !visualReady || cameraRegionRef.current === key) return;
    cameraRegionRef.current = key;
    const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1100;
    // Ease directly between regional frames, without an intermediate fly-out.
    map.stop();
    if (region) frameBounds(map, region.bounds, duration);
    else showAll(map, places, duration);
  }, [regionId, regions, places, visualReady]);

  useEffect(() => {
    const observer = new MutationObserver(() => {
      if (!specialRef.current) mapRef.current?.setStyle(resolveStyle(""));
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    const resize = () => mapRef.current?.resize();
    window.addEventListener("resize", resize);
    window.addEventListener(MAP_SPLIT_EVENT, resize);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener(MAP_SPLIT_EVENT, resize);
    };
  }, []);

  const changeStyle = useCallback((value: Exclude<SpecialBasemap, "">) => {
    const next = specialRef.current === value ? "" : value;
    specialRef.current = next;
    setSpecial(next);
    try { localStorage.setItem(BASEMAP_KEY, next); } catch { /* storage unavailable */ }
    mapRef.current?.setStyle(resolveStyle(next));
  }, []);
  const overview = () => {
    if (mapRef.current) showAll(mapRef.current, places, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 600);
  };

  return <div className="map-pane place-record-map" ref={mountColumn} data-map-visual-ready={visualReady} data-reading-region={regionId ?? "overview"}>
    <div className="map-container" ref={containerRef} aria-label={lang === "zh" ? "日本见学场所地图" : "Places to visit in Japan"} />
    {!visualReady && <div className="place-record-map-state" role="status">{failed
      ? lang === "zh" ? "地图暂不可用，正文与预约链接仍可阅读。" : "Map unavailable. Notes and official links remain available."
      : lang === "zh" ? "正在加载地点地图…" : "Loading the places map…"}</div>}
    <MapToolbar mode={theme} onTheme={applyTheme} lang={lang} className="basemap-ctl" groupClass="bm-group" buttonClass="bm-btn">
      <div className="bm-group" role="group" aria-label={lang === "zh" ? "地图显示" : "Map view"}>
        <button type="button" className={`travel-log-icon-btn bm-btn${special === "sat" ? " on" : ""}`} onClick={() => changeStyle("sat")} aria-pressed={special === "sat"} aria-label={lang === "zh" ? "卫星影像" : "Satellite"} data-tooltip={lang === "zh" ? "卫星影像" : "Satellite"}><Satellite aria-hidden="true" /></button>
        <button type="button" className={`travel-log-icon-btn bm-btn${special === "topo" ? " on" : ""}`} onClick={() => changeStyle("topo")} aria-pressed={special === "topo"} aria-label={lang === "zh" ? "地形图" : "Topographic map"} data-tooltip={lang === "zh" ? "地形图" : "Topographic map"}><Mountain aria-hidden="true" /></button>
        <button type="button" className="travel-log-icon-btn bm-btn" onClick={overview} aria-label={lang === "zh" ? "查看全部地点" : "Show all places"} data-tooltip={lang === "zh" ? "查看全部地点" : "Show all places"}><Maximize aria-hidden="true" /></button>
      </div>
    </MapToolbar>
    <div className="place-record-map-legend" aria-label={lang === "zh" ? "地图图例" : "Map legend"}>
      <span><i className="place-record-dot visited" aria-hidden="true" />{lang === "zh" ? "去过" : "Visited"}</span>
      <span><i className="place-record-dot wishlist" aria-hidden="true" />{lang === "zh" ? "想去" : "To visit"}</span>
    </div>
    {renderHandle({ className: "map-attrib", children: <span>{BASEMAP_CREDITS[special || "vector"]} · {lang === "zh" ? "地点：国土地理院、OSM" : "Locations: GSI, OSM"}</span> })}
  </div>;
}
