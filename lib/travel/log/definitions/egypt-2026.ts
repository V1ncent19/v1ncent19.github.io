import card from "@/content/travel/egypt-2026/card.json";
import story from "@/content/travel/egypt-2026/story.json";
import mapViews from "@/content/travel/egypt-2026/map-views.json";
import generated from "@/generated/travel/egypt-2026/trip.json";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pick } from "@/lib/localized";
import { indexAtTime, interpolatePosition } from "@/lib/travel/gps";
import type { Bounds, TrackPoint, TravelScene, TripInfo, TripTrack } from "@/lib/travel/types";
import type { JournalDefinition, LogLang } from "../types";
import { loadJournal } from "../validate";
import { applyJournalMapViews } from "../journal-map-views";

/** Server-only extraction: the full track stays out of the initial client payload. */
function frameForInterval(points: TrackPoint[], start: string, end: string) {
  const from = Date.parse(start), to = Date.parse(end);
  if (!(from < to) || from < points[0].ts || to > points.at(-1)!.ts) {
    throw new Error("Egypt narrative interval outside the recorded trip: " + start + " – " + end);
  }
  const firstIndex = indexAtTime(points, from), lastIndex = indexAtTime(points, to);
  const frame = [
    { ...interpolatePosition(points, from), k: points[firstIndex].k },
    ...points.slice(firstIndex + 1, lastIndex + 1).filter(point => point.ts < to),
    interpolatePosition(points, to),
  ];
  const bounds = frame.reduce<Bounds>((box, point) => [
    Math.min(box[0], point.lon), Math.min(box[1], point.lat),
    Math.max(box[2], point.lon), Math.max(box[3], point.lat),
  ], [Infinity, Infinity, -Infinity, -Infinity]);
  let distanceM = 0;
  for (let i = 1; i < frame.length; i++) {
    const a = frame[i - 1], b = frame[i];
    if ("k" in a && a.k === "gap") continue;
    const rad = Math.PI / 180;
    const h = Math.sin((b.lat - a.lat) * rad / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lon - a.lon) * rad / 2) ** 2;
    distanceM += 12742000 * Math.asin(Math.min(1, Math.sqrt(h)));
  }
  return { bounds, center: [(bounds[0] + bounds[2]) / 2, (bounds[1] + bounds[3]) / 2] as [number, number],
    start: [frame[0].lon, frame[0].lat] as [number, number], distanceM: Math.round(distanceM),
    firstT: start, lastT: end };
}

/** Narrative and timing stay editable in content/; coordinates stay generated. */
export function egypt2026(lang: LogLang = "en"): JournalDefinition {
  const track = JSON.parse(readFileSync(join(process.cwd(), "generated/travel/egypt-2026/track.json"), "utf8")) as TripTrack;
  const points = track.points.map(point => ({ ...point, ts: Date.parse(point.t) }));
  const locale = lang === "zh" ? "zh-CN" : "en-US";
  const dateLabel = new Intl.DateTimeFormat(locale, { timeZone: "UTC", month: "short", day: "numeric" });
  const weekdayLabel = new Intl.DateTimeFormat(locale, { timeZone: "UTC", weekday: "short" });
  const trip: TripInfo = {
    ...generated,
    title: pick(card.title, lang),
    bounds: generated.bounds as TripInfo["bounds"],
    openingBounds: mapViews.openingBounds as Bounds,
    days: generated.days.map(day => {
      const date = new Date(day.date + "T12:00:00Z");
      return { ...day, bounds: day.bounds as TripInfo["bounds"],
        label: `${lang === "zh" ? `${date.getUTCMonth() + 1} 月 ${date.getUTCDate()} 日` : dateLabel.format(date)} (${weekdayLabel.format(date)})` };
    }),
  };
  const scenes: TravelScene[] = story.days.flatMap((day, index) => day.sections.flatMap(section => {
    const startTime = section.passages[0].timing.start;
    const endTime = section.passages.at(-1)!.timing.end;
    const period = { id: section.id, startTime, endTime,
      distanceM: frameForInterval(points, startTime, endTime).distanceM };
    return section.passages.map(passage => ({
      id: passage.id, day: day.date, dayNo: index + 1, dayTitle: pick(day.title, lang),
      title: "", body: passage.body, period,
      segment: section.unit,
      unit: section.unit as TravelScene["unit"],
      startTime: passage.timing.start, endTime: passage.timing.end, approximateTime: true,
      confidence: "journal + GPS", attractions: [],
      gpsPointCount: indexAtTime(points, Date.parse(passage.timing.end)) - indexAtTime(points, Date.parse(passage.timing.start)) + 1,
      gps: frameForInterval(points, passage.timing.start, passage.timing.end),
    }));
  }));
  return {
    kind: "journal", id: card.id, card, wordmark: "Egypt 2026",
    ...loadJournal(trip, { scenes: applyJournalMapViews(scenes, mapViews) }, { attractions: [] }),
    trackUrl: "/data/travel/egypt-2026/track.json",
    ending: { title: pick(story.ending.title, lang), body: pick(story.ending.body, lang) },
  };
}
