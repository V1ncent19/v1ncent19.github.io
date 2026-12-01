"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Minus, Plus, RotateCcw } from "lucide-react";
import { copy } from "@/lib/i18n";
import type { FlightMapData } from "@/lib/travel/flight-map-types";
import { isInAirportHoverRegion } from "@/lib/travel/flight-map-hover.mjs";
import "./flightly-map.css";

type View = { k: number; x: number; y: number; animate?: boolean };
type Selection = { kind: "airport" | "route"; id: string; anchor?: { x: number; y: number } };
const HOME: View = { k: 1, x: 0, y: 0 };

function constrainView(next: View, height: number): View {
  const k = Math.min(6, Math.max(1, next.k));
  // Longitude repeats indefinitely; latitude still stops at the map edges.
  return { k, x: next.x, y: Math.min(0, Math.max(height * (1 - k), next.y)), animate: next.animate ?? false };
}

function zoomView(current: View, factor: number, x: number, y: number, height: number): View {
  const k = Math.min(6, Math.max(1, current.k * factor));
  const ratio = k / current.k;
  return constrainView({ k, x: x - (x - current.x) * ratio, y: y - (y - current.y) * ratio }, height);
}

export function FlightlyMap({ data, lang }: { data: FlightMapData; lang: "en" | "zh" }) {
  const words = copy[lang].travel.flightly;
  const descriptionId = useId();
  const tooltipId = useId();
  const landId = useId();
  const viewport = useRef<HTMLDivElement>(null);
  const feedback = useRef<HTMLDivElement>(null);
  const lastPointer = useRef<{ clientX: number; clientY: number } | null>(null);
  const [view, setView] = useState<View>(HOME);
  const [unit, setUnit] = useState(1);
  const [hover, setHover] = useState<Selection | null>(null);
  const [pinned, setPinned] = useState<Selection | null>(null);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ pointer: number; x: number; y: number; view: View; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const hoverExit = useRef<number | null>(null);
  const worldIndex = Math.floor((data.width / 2 - view.x) / (data.width * view.k));
  const atHome = view.k === 1 && view.x === 0 && view.y === 0;
  const selection = hover ?? pinned;
  const selectedRoute = selection?.kind === "route" ? data.routes.find(route => route.id === selection.id) : null;
  const selectedAirport = selection?.kind === "airport" ? data.airports.find(airport => airport.id === selection.id) : null;
  const airport = (id: string) => data.airports.find(item => item.id === id)!;
  const name = (id: string) => `${airport(id).label[lang]} · ${airport(id).code ?? words.airportUnknown}`;
  const label = selectedAirport ? name(selectedAirport.id) : selectedRoute
    ? `${selectedRoute.count === 0 ? `${words.routeMemory}: ` : ""}${name(selectedRoute.fromId)} ↔ ${name(selectedRoute.toId)}` : "";
  const byName = (ids: string[]) => ids.map(airport).sort((a, b) => a.label[lang].localeCompare(b.label[lang], lang));
  const destinations = selectedAirport ? byName(selectedAirport.connections) : [];
  const mapWidth = data.width / unit;
  const mapHeight = data.height / unit;
  const panelWidth = Math.min(296, mapWidth - 24);
  const panelHeight = Math.min(340, Math.max(96, mapHeight - 76));
  const anchor = selection?.anchor ?? { x: mapWidth / 2, y: mapHeight / 2 };
  const panelLeft = Math.max(12, Math.min(mapWidth - panelWidth - 12,
    anchor.x + panelWidth + 12 < mapWidth ? anchor.x + 12 : anchor.x - panelWidth - 12));
  const estimatedHeight = Math.min(panelHeight, 72 + destinations.length * 26);
  const panelTop = Math.max(56, Math.min(mapHeight - estimatedHeight - 12, anchor.y - 16));

  function holdHover() {
    if (hoverExit.current !== null) window.clearTimeout(hoverExit.current);
    hoverExit.current = null;
  }
  function inHoverRegion(point: { clientX: number; clientY: number } | null) {
    if (!point || !selectedAirport || !selection?.anchor || !viewport.current || !feedback.current) return false;
    const frame = viewport.current.getBoundingClientRect();
    const panel = feedback.current.getBoundingClientRect();
    return isInAirportHoverRegion({ x: point.clientX - frame.left, y: point.clientY - frame.top }, selection.anchor,
      { left: panel.left - frame.left, right: panel.right - frame.left, top: panel.top - frame.top, bottom: panel.bottom - frame.top });
  }
  function endHover(point?: { clientX: number; clientY: number }) {
    if (inHoverRegion(point ?? lastPointer.current)) { holdHover(); return; }
    if (hover?.kind === "airport") {
      if (hoverExit.current === null) hoverExit.current = window.setTimeout(() => {
        hoverExit.current = null;
        setHover(null);
      }, 200);
    } else { holdHover(); setHover(null); }
  }
  function anchored(next: Selection, element: SVGGElement): Selection {
    if (next.kind !== "airport" || !viewport.current) return next;
    const rect = viewport.current.getBoundingClientRect();
    const point = element.getBoundingClientRect();
    return { ...next, anchor: { x: point.x + point.width / 2 - rect.x, y: point.y + point.height / 2 - rect.y } };
  }

  useEffect(() => () => {
    if (hoverExit.current !== null) window.clearTimeout(hoverExit.current);
  }, []);

  useEffect(() => {
    if (!selectedAirport) return;
    function followPointer(event: PointerEvent) {
      if (event.pointerType === "touch") return;
      lastPointer.current = { clientX: event.clientX, clientY: event.clientY };
      if (inHoverRegion(event)) holdHover();
      else endHover(event);
    }
    window.addEventListener("pointermove", followPointer);
    return () => window.removeEventListener("pointermove", followPointer);
  });

  useEffect(() => {
    if (!selectedAirport) return;
    function dismiss(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (hoverExit.current !== null) window.clearTimeout(hoverExit.current);
      setHover(null); setPinned(null);
    }
    window.addEventListener("keydown", dismiss);
    return () => window.removeEventListener("keydown", dismiss);
  }, [selectedAirport]);

  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setUnit(data.width / entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, [data.width]);

  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const wheelSurface = element.parentElement ?? element;
    function wheel(event: WheelEvent) {
      if (!event.ctrlKey) return;
      // React's wheel listener is passive. A native, non-passive listener is
      // needed to suppress browser page zoom only for Ctrl+wheel over the map.
      event.preventDefault();
      if (drag.current) return;
      const rect = element!.getBoundingClientRect();
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? rect.height : 1);
      const factor = Math.exp(-Math.max(-240, Math.min(240, delta)) * 0.002);
      const x = (event.clientX - rect.left) * data.width / rect.width;
      const y = (event.clientY - rect.top) * data.height / rect.height;
      setHover(null);
      setPinned(current => current?.kind === "airport" ? null : current);
      setView(current => zoomView(current, factor, x, y, data.height));
    }
    wheelSurface.addEventListener("wheel", wheel, { passive: false });
    return () => {
      wheelSurface.removeEventListener("wheel", wheel);
    };
  }, [data.width, data.height]);

  function bounded(next: View): View {
    return constrainView(next, data.height);
  }
  function zoom(factor: number) {
    setView(current => ({ ...zoomView(current, factor, data.width / 2, data.height / 2, data.height), animate: true }));
    setHover(null);
    setPinned(current => current?.kind === "airport" ? null : current);
  }
  function choose(next: Selection, keyboard = false) {
    if (!keyboard && suppressClick.current) return;
    setPinned(current => current?.kind === next.kind && current.id === next.id ? null : next);
  }
  function relatedRoute(from: string, to: string, id: string) {
    return !selection || (selectedRoute ? id === selectedRoute.id : from === selection.id || to === selection.id);
  }
  function relatedAirport(id: string) {
    return !selection || (selectedRoute ? id === selectedRoute.fromId || id === selectedRoute.toId : id === selection.id);
  }
  // One tab stop for map features; arrows traverse the feature names without
  // making visitors Tab through every airport and route before reaching stories.
  const featureIds = [...data.airports.map(item => `airport:${item.id}`), ...data.routes.map(item => `route:${item.id}`)];
  const [focusId, setFocusId] = useState(featureIds[0]);
  function featureKeys(event: React.KeyboardEvent<SVGGElement>, next: Selection) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault(); event.stopPropagation(); choose(anchored(next, event.currentTarget), true);
    } else if (["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home", "End"].includes(event.key)) {
      event.preventDefault(); event.stopPropagation();
      const index = featureIds.indexOf(`${next.kind}:${next.id}`);
      const step = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : -1;
      const id = featureIds[event.key === "Home" ? 0 : event.key === "End" ? featureIds.length - 1
        : (index + step + featureIds.length) % featureIds.length];
      setFocusId(id);
      viewport.current?.querySelector<SVGGElement>(`[data-feature="${id}"]`)?.focus();
    }
  }
  function featureProps(next: Selection, copyOffset: number) {
    const id = `${next.kind}:${next.id}`;
    return {
      "data-feature": copyOffset === 0 ? id : undefined,
      "data-copy-feature": id,
      tabIndex: copyOffset === 0 ? (focusId === id ? 0 : -1) : undefined,
      role: copyOffset === 0 ? "button" as const : undefined,
      "aria-pressed": pinned?.id === next.id && pinned.kind === next.kind,
      onPointerEnter: (event: React.PointerEvent<SVGGElement>) => {
        if (event.pointerType !== "touch" && !drag.current?.moved) {
          lastPointer.current = { clientX: event.clientX, clientY: event.clientY };
          // Crossing another feature inside the corridor must not replace the
          // airport whose history the user is moving towards.
          if (selectedAirport && next.id !== selectedAirport.id && inHoverRegion(event)) { holdHover(); return; }
          holdHover(); setHover(anchored(next, event.currentTarget));
        }
      },
      onPointerLeave: endHover,
      onFocus: (event: React.FocusEvent<SVGGElement>) => {
        if (copyOffset !== 0) return;
        holdHover(); setFocusId(id); setHover(anchored(next, event.currentTarget));
        if (next.kind === "airport") {
          const point = airport(next.id);
          setView(current => {
            const worldX = point.x + worldIndex * data.width;
            const x = worldX * current.k + current.x;
            const y = point.y * current.k + current.y;
            const margin = 20 * unit;
            return bounded({ ...current, animate: false,
              x: x < margin || x > data.width - margin ? data.width / 2 - worldX * current.k : current.x,
              y: y < margin || y > data.height - margin ? data.height / 2 - point.y * current.k : current.y });
          });
        }
      },
      onBlur: () => setHover(null),
      onClick: (event: React.MouseEvent<SVGGElement>) => {
        event.stopPropagation();
        if (suppressClick.current) return;
        const target = anchored(next, event.currentTarget);
        holdHover(); setHover(target); choose(target);
      },
      onKeyDown: (event: React.KeyboardEvent<SVGGElement>) => featureKeys(event, next),
    };
  }

  return (
    <div className="flightly-map" data-flightly-map>
      <p id={descriptionId} className="sr-only">{words.instructions}</p>
      <div
        ref={viewport}
        className="flightly-viewport"
        data-zoomed={view.k > 1}
        data-dragging={dragging}
        data-direct-motion={dragging || !view.animate}
        tabIndex={0}
        role="group"
        aria-label={words.mapLabel}
        aria-describedby={descriptionId}
        style={{ aspectRatio: `${data.width} / ${data.height}` }}
        onKeyDown={event => {
          if (event.key === "Escape") { setHover(null); setPinned(null); event.stopPropagation(); }
          if (event.target !== event.currentTarget) return;
          if (["+", "=", "-", "0", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) event.preventDefault();
          if (event.key === "+" || event.key === "=") zoom(1.5);
          else if (event.key === "-") zoom(1 / 1.5);
          else if (event.key === "0") setView(HOME);
          else if (event.key.startsWith("Arrow")) setView(current => bounded({ ...current, animate: false,
            x: current.x + (event.key === "ArrowLeft" ? 70 : event.key === "ArrowRight" ? -70 : 0),
            y: current.y + (event.key === "ArrowUp" ? 70 : event.key === "ArrowDown" ? -70 : 0) }));
        }}
        onPointerDown={event => {
          suppressClick.current = false;
          if (event.button !== 0 || drag.current) return;
          drag.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY, view, moved: false };
        }}
        onPointerMove={event => {
          const current = drag.current;
          if (!current || current.pointer !== event.pointerId) return;
          const dx = event.clientX - current.x;
          const dy = event.clientY - current.y;
          if (!current.moved && Math.hypot(dx, dy) < 4) return;
          current.moved = true;
          event.currentTarget.setPointerCapture(event.pointerId);
          suppressClick.current = true;
          setDragging(true); setHover(null);
          setPinned(current => current?.kind === "airport" ? null : current);
          setView(bounded({ ...current.view, animate: false, x: current.view.x + dx * unit, y: current.view.y + dy * unit }));
        }}
        onPointerUp={event => {
          if (drag.current?.pointer !== event.pointerId) return;
          drag.current = null; setDragging(false);
          if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
        }}
        onPointerCancel={() => { drag.current = null; setDragging(false); }}
        onLostPointerCapture={event => {
          // Touch starts with implicit capture on the SVG child. Transferring
          // it to the viewport emits a bubbling loss event from that child;
          // only loss of the viewport's own capture should end the drag.
          if (event.target !== event.currentTarget) return;
          drag.current = null; setDragging(false);
        }}
        onPointerLeave={endHover}
        onClick={() => { if (!suppressClick.current) { setPinned(null); setHover(null); } }}
      >
        <svg className="flightly-svg" viewBox={`0 0 ${data.width} ${data.height}`} role="group" aria-label={words.mapLabel}>
          <defs><path id={landId} className="flightly-land" d={data.landPath} /></defs>
          <g className="flightly-world" transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
            {[-1, 0, 1].map(copyOffset => (
              <g key={copyOffset} data-world-copy={copyOffset} transform={`translate(${(worldIndex + copyOffset) * data.width} 0)`}
                aria-hidden={copyOffset !== 0 ? true : undefined}>
                <use href={`#${landId}`} aria-hidden="true" />
                {data.routes.map(route => (
                  <g key={route.id} {...featureProps({ kind: "route", id: route.id }, copyOffset)}
                    className="flightly-route" aria-label={`${name(route.fromId)} ↔ ${name(route.toId)}`}
                    data-active={Boolean(selection) && relatedRoute(route.fromId, route.toId, route.id)}
                    data-muted={!relatedRoute(route.fromId, route.toId, route.id)}>
                    <path className="flightly-route-ink" d={route.path} vectorEffect="non-scaling-stroke"
                      style={{ strokeWidth: 1.3 + Math.min(4, Math.max(0, route.count - 1)) * 0.18 }} />
                    <path className="flightly-route-hit" d={route.path} vectorEffect="non-scaling-stroke" />
                  </g>
                ))}
                {data.airports.map(item => (
                  <g key={item.id} {...featureProps({ kind: "airport", id: item.id }, copyOffset)}
                    className="flightly-airport" aria-label={name(item.id)} transform={`translate(${item.x} ${item.y})`}
                    data-active={Boolean(selection) && relatedAirport(item.id)} data-muted={!relatedAirport(item.id)}>
                    <circle className="flightly-airport-hit" r={10 * unit / view.k} />
                    <circle className="flightly-airport-dot" r={2.4 * unit / view.k} vectorEffect="non-scaling-stroke" />
                  </g>
                ))}
              </g>
            ))}
          </g>
        </svg>
      </div>
      <div className="flightly-tools" role="group" aria-label={words.mapLabel}>
        <button type="button" aria-label={words.zoomIn} title={words.zoomIn} disabled={view.k >= 6} onClick={() => zoom(1.5)}><Plus size={17} aria-hidden="true" /></button>
        <button type="button" aria-label={words.zoomOut} title={words.zoomOut} disabled={view.k === 1} onClick={() => zoom(1 / 1.5)}><Minus size={17} aria-hidden="true" /></button>
        <button type="button" aria-label={words.reset} title={words.reset} disabled={atHome} onClick={() => { setView(HOME); setHover(null); setPinned(null); }}><RotateCcw size={16} aria-hidden="true" /></button>
      </div>
      <div ref={feedback} id={tooltipId} className={`flightly-caption${selectedAirport ? " flightly-airport-panel" : ""}`}
        role={selectedAirport ? "region" : "status"} aria-label={selectedAirport ? label : undefined}
        aria-live={selectedAirport ? "off" : "polite"} aria-atomic="true" data-visible={Boolean(label)}
        style={selectedAirport ? { left: panelLeft, top: panelTop, width: panelWidth, maxHeight: panelHeight } : undefined}
        onPointerEnter={holdHover} onPointerLeave={endHover} onFocus={holdHover}
        onKeyDown={event => {
          if (event.key === "Escape") { setHover(null); setPinned(null); viewport.current?.focus({ preventScroll: true }); }
        }}>
        {selectedAirport ? <>
          <div className="flightly-airport-panel-heading">{label}</div>
          <div key={selectedAirport.id} className="flightly-airport-panel-body" tabIndex={0} aria-label={words.travelHistory}>
            {destinations.length > 0 && <section>
              <h3>{words.travelHistory}</h3>
              <ul>{destinations.map(place => <li key={place.id} data-destination-id={place.id}>
                <span>{place.label[lang]}</span><span className="flightly-destination-code">{place.code ?? words.airportUnknown}</span>
              </li>)}</ul>
            </section>}
            {destinations.length === 0 && <p>{words.noConnections}</p>}
          </div>
        </> : label}
      </div>
    </div>
  );
}
