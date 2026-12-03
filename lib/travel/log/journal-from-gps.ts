import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pick } from "@/lib/localized";
import type { TripCard } from "@/lib/travel/trips";
import { indexAtTime, interpolatePosition } from "@/lib/travel/gps";
import type { Bounds, TrackPoint, TravelScene, TripInfo, TripTrack } from "@/lib/travel/types";
import type { JournalDefinition, LogLang } from "./types";
import { loadJournal } from "./validate";
import { applyJournalMapViews, type JournalMapViews } from "./journal-map-views";

interface GpsStory {
  days: {
    id: string; date: string; dayNo: number; title: { en: string; zh: string };
    sections: {
      id: string; unit: string;
      passages: { id: string; body: string; timing: { start: string; end: string } }[];
    }[];
  }[];
}

/** Small server-derived scene frames; the large sanitized track is fetched separately. */
function frameForInterval(points: TrackPoint[], start: string, end: string) {
  const from = Date.parse(start), to = Date.parse(end);
  if (!(from < to) || from < points[0].ts || to > points.at(-1)!.ts) {
    throw new Error(`Journal interval outside GPS coverage: ${start} – ${end}`);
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
    start: [frame[0].lon, frame[0].lat] as [number, number], distanceM: Math.round(distanceM), firstT: start, lastT: end };
}

export function journalFromGps(card: TripCard, story: GpsStory, generated: unknown, lang: LogLang,
  mapViews?: JournalMapViews): JournalDefinition {
  const track = JSON.parse(readFileSync(join(process.cwd(), "generated/travel", card.id, "track.json"), "utf8")) as TripTrack;
  const points = track.points.map(point => ({ ...point, ts: Date.parse(point.t) }));
  const snapshot = generated as TripInfo;
  const dates = new Intl.DateTimeFormat(lang === "zh" ? "zh-TW" : "en-US", {
    timeZone: "UTC", month: "short", day: "numeric", weekday: "short",
  });
  const trip: TripInfo = { ...snapshot, title: pick(card.title, lang),
    days: snapshot.days.map(day => ({ ...day, label: dates.format(new Date(day.date + "T12:00:00Z")) })) };
  if (mapViews?.openingBounds) {
    const [w, s, e, n] = mapViews.openingBounds;
    if (mapViews.openingBounds.length !== 4 || ![w, s, e, n].every(Number.isFinite) || w >= e || s >= n)
      throw new Error("Invalid journal opening bounds");
    trip.openingBounds = [w, s, e, n];
  }
  const scenes: TravelScene[] = story.days.flatMap(day => day.sections.flatMap(section => {
    const startTime = section.passages[0].timing.start, endTime = section.passages.at(-1)!.timing.end;
    const period = { id: section.id, startTime, endTime, distanceM: frameForInterval(points, startTime, endTime).distanceM };
    return section.passages.map(passage => ({
      id: passage.id, day: day.date, dayNo: day.dayNo, dayTitle: pick(day.title, lang),
      title: "", body: passage.body, period, segment: section.unit, unit: section.unit as TravelScene["unit"],
      startTime: passage.timing.start, endTime: passage.timing.end, approximateTime: true,
      confidence: "journal + GPS", attractions: [],
      gpsPointCount: indexAtTime(points, Date.parse(passage.timing.end)) - indexAtTime(points, Date.parse(passage.timing.start)) + 1,
      gps: frameForInterval(points, passage.timing.start, passage.timing.end),
    }));
  }));
  return { kind: "journal", id: card.id, card, wordmark: pick(card.title, "en"),
    ...loadJournal(trip, { scenes: mapViews ? applyJournalMapViews(scenes, mapViews) : scenes }, { attractions: [] }),
    trackUrl: `/data/travel/${card.id}/track.json` };
}
