"use client";

import { useEffect, useId, useLayoutEffect, useRef } from "react";
import { copy } from "@/lib/i18n";
import type { FlightYearSelection } from "@/lib/travel/flight-map-types";
import { flightYearRange } from "@/lib/travel/flight-map-years.mjs";

export function FlightlyYears({ filters, value, onChange, lang }: {
  filters: string[]; value: FlightYearSelection; onChange: (value: FlightYearSelection) => void; lang: "en" | "zh";
}) {
  const words = copy[lang].travel.flightly;
  const hintId = useId();
  const bar = useRef<HTMLDivElement>(null);
  const indicator = useRef<HTMLSpanElement>(null);
  const skipClick = useRef(false);
  const anchor = useRef<string | null>(null);
  const endpoint = useRef<string | null>(null);
  const dragging = useRef(false);
  const selected = value === "all" ? filters : Array.isArray(value) ? value : [value];

  useLayoutEffect(() => {
    const element = bar.current!, pill = indicator.current!;
    const track = element.querySelector<HTMLElement>(".flightly-year-options")!;
    const buttons = [...element.querySelectorAll<HTMLButtonElement>('[aria-pressed="true"]')];
    if (!buttons.length) return;
    function measure() {
      const first = buttons[0].getBoundingClientRect(), last = buttons.at(-1)!.getBoundingClientRect();
      pill.style.width = `${last.right - first.left}px`;
      pill.style.transform = `translateX(${first.left - track.getBoundingClientRect().left}px)`;
      element.dataset.indicatorReady = "true";
      if (dragging.current) return;
      const target = (element.querySelector<HTMLButtonElement>(`[data-flight-year="${endpoint.current}"]`) ?? buttons[0]).getBoundingClientRect();
      const frame = element.getBoundingClientRect();
      const delta = target.left < frame.left ? target.left - frame.left - 4 : target.right > frame.right ? target.right - frame.right + 4 : 0;
      if (delta) element.scrollBy({ left: delta, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    }
    measure();
    const observer = new ResizeObserver(measure);
    [element, track, ...buttons].forEach(node => observer.observe(node));
    return () => observer.disconnect();
  }, [value, filters, lang]);

  useEffect(() => {
    const element = bar.current!;
    const years = filters.filter(id => id !== "all" && id !== "unknown");
    type Gesture = { start: string; end: string; x: number; y: number; originX: number; originY: number; active: boolean; pointer?: number };
    let gesture: Gesture | null = null, timer: number | null = null, animation: number | null = null;
    function buttonAt(target: EventTarget | null) {
      return target instanceof Element ? target.closest<HTMLButtonElement>("[data-flight-year]") : null;
    }
    function clearTimer() { if (timer !== null) window.clearTimeout(timer); timer = null; }
    function finish() {
      clearTimer();
      if (animation !== null) cancelAnimationFrame(animation);
      animation = null; gesture = null; dragging.current = false;
      delete element.dataset.rangeDragging;
    }
    function updateRange() {
      if (!gesture?.active) return;
      const frame = element.getBoundingClientRect();
      const x = Math.max(frame.left + 4, Math.min(frame.right - 4, gesture.x));
      const nearest = years.map(id => {
        const box = element.querySelector(`[data-flight-year="${id}"]`)!.getBoundingClientRect();
        return { id, distance: Math.abs(x - (box.left + box.right) / 2) };
      }).sort((a, b) => a.distance - b.distance)[0]?.id;
      if (!nearest || nearest === gesture.end) return;
      gesture.end = nearest; endpoint.current = nearest;
      onChange(flightYearRange(filters, gesture.start, nearest));
    }
    function autoScroll() {
      if (!gesture?.active) return;
      const frame = element.getBoundingClientRect();
      const delta = gesture.x < frame.left + 20 ? -Math.min(8, (frame.left + 20 - gesture.x) * .4)
        : gesture.x > frame.right - 20 ? Math.min(8, (gesture.x - frame.right + 20) * .4) : 0;
      if (delta) { element.scrollLeft += delta; updateRange(); }
      animation = requestAnimationFrame(autoScroll);
    }
    function activate() {
      if (!gesture) return;
      gesture.active = true; dragging.current = true; skipClick.current = true;
      element.dataset.rangeDragging = "true";
      anchor.current = gesture.start; endpoint.current = gesture.start;
      onChange(gesture.start);
    }
    function pointerDown(event: PointerEvent) {
      element.dataset.pointerFocus = "true";
      skipClick.current = false;
      if (event.pointerType === "touch" || event.button !== 0) return;
      const button = buttonAt(event.target), id = button?.dataset.flightYear;
      if (!id || !years.includes(id)) return;
      event.preventDefault(); button!.focus({ preventScroll: true });
      gesture = { start: id, end: id, x: event.clientX, y: event.clientY, originX: event.clientX, originY: event.clientY, active: false, pointer: event.pointerId };
      element.setPointerCapture(event.pointerId);
      activate();
    }
    function pointerMove(event: PointerEvent) {
      if (gesture?.pointer !== event.pointerId) return;
      gesture.x = event.clientX;
      if (Math.abs(event.clientX - gesture.originX) < 5 && animation === null) return;
      updateRange();
      if (animation === null) animation = requestAnimationFrame(autoScroll);
    }
    function pointerEnd(event: PointerEvent) {
      if (gesture?.pointer !== event.pointerId) return;
      if (element.hasPointerCapture(event.pointerId)) element.releasePointerCapture(event.pointerId);
      finish();
    }
    function touchStart(event: TouchEvent) {
      finish(); skipClick.current = false;
      if (event.touches.length !== 1) return;
      const id = buttonAt(event.target)?.dataset.flightYear;
      if (!id || !years.includes(id)) return;
      const touch = event.touches[0];
      gesture = { start: id, end: id, x: touch.clientX, y: touch.clientY, originX: touch.clientX, originY: touch.clientY, active: false };
      timer = window.setTimeout(activate, 350);
    }
    function touchMove(event: TouchEvent) {
      if (!gesture) return;
      if (event.touches.length !== 1) { finish(); return; }
      const touch = event.touches[0];
      if (!gesture.active) {
        if (Math.hypot(touch.clientX - gesture.originX, touch.clientY - gesture.originY) > 8) finish();
        return; // Ordinary swipes retain native horizontal scrolling.
      }
      event.preventDefault(); gesture.x = touch.clientX;
      updateRange();
      if (animation === null) animation = requestAnimationFrame(autoScroll);
    }
    function touchEnd(event: TouchEvent) {
      if (gesture?.active) event.preventDefault(); // Do not collapse the range via a compatibility click.
      finish();
    }
    function contextMenu(event: Event) { if (dragging.current) event.preventDefault(); }
    function keyboardFocus() { delete element.dataset.pointerFocus; }
    // Capture Tab even when focus starts outside the capsule. Programmatic
    // focus during dragging can otherwise retain the browser's keyboard ring.
    document.addEventListener("keydown", keyboardFocus, true);
    element.addEventListener("pointerdown", pointerDown);
    element.addEventListener("pointermove", pointerMove);
    element.addEventListener("pointerup", pointerEnd);
    element.addEventListener("pointercancel", pointerEnd);
    element.addEventListener("lostpointercapture", pointerEnd);
    element.addEventListener("touchstart", touchStart, { passive: true });
    element.addEventListener("touchmove", touchMove, { passive: false });
    element.addEventListener("touchend", touchEnd, { passive: false });
    element.addEventListener("touchcancel", touchEnd, { passive: false });
    element.addEventListener("contextmenu", contextMenu);
    return () => {
      finish();
      document.removeEventListener("keydown", keyboardFocus, true);
      element.removeEventListener("pointerdown", pointerDown);
      element.removeEventListener("pointermove", pointerMove);
      element.removeEventListener("pointerup", pointerEnd);
      element.removeEventListener("pointercancel", pointerEnd);
      element.removeEventListener("lostpointercapture", pointerEnd);
      element.removeEventListener("touchstart", touchStart);
      element.removeEventListener("touchmove", touchMove);
      element.removeEventListener("touchend", touchEnd);
      element.removeEventListener("touchcancel", touchEnd);
      element.removeEventListener("contextmenu", contextMenu);
    };
  }, [filters, onChange]);

  return <>
    <p id={hintId} className="sr-only">{words.yearInstructions}</p>
    <div ref={bar} className="flightly-year-bar" role="group" aria-label={words.yearFilter} aria-describedby={hintId}>
      <div className="flightly-year-options">
        {filters.map(filter => <button key={filter} type="button" data-flight-year={filter} aria-pressed={selected.includes(filter)}
          onClick={event => {
            if (skipClick.current) { skipClick.current = false; event.preventDefault(); return; }
            anchor.current = filter; endpoint.current = filter; onChange(filter);
          }}
          onKeyDown={event => {
            skipClick.current = false;
            if (event.key === "Escape") {
              event.preventDefault(); anchor.current = null; endpoint.current = null; onChange("all"); return;
            }
            if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
            event.preventDefault();
            const keys = event.shiftKey ? filters.filter(id => id !== "all" && id !== "unknown") : filters;
            const index = keys.indexOf(filter);
            if (index < 0) return;
            const next = keys[event.key === "Home" ? 0 : event.key === "End" ? keys.length - 1
              : Math.max(0, Math.min(keys.length - 1, index + (event.key === "ArrowRight" ? 1 : -1)))];
            if (event.shiftKey) {
              if (!anchor.current || !keys.includes(anchor.current)) anchor.current = filter;
              endpoint.current = next; onChange(flightYearRange(filters, anchor.current, next));
            } else anchor.current = null;
            bar.current!.querySelector<HTMLButtonElement>(`[data-flight-year="${next}"]`)!.focus({ preventScroll: false });
          }}>
          <span>{filter === "before-2019" ? words.before2019
            : filter === "2019-2023" ? "19–23" : filter === "unknown" ? words.unknownYear : filter}</span>
        </button>)}
        <span ref={indicator} className="flightly-year-indicator" aria-hidden="true" />
      </div>
    </div>
  </>;
}
