import card from "@/content/travel/taiwan-2026/card.json";
import story from "@/content/travel/taiwan-2026/story.json";
import mapViews from "@/content/travel/taiwan-2026/map-views.json";
import trip from "@/generated/travel/taiwan-2026/trip.json";
import { journalFromGps } from "../journal-from-gps";
import type { LogLang } from "../types";

export function taiwan2026(lang: LogLang = "en") {
  return journalFromGps(card, story, trip, lang, mapViews);
}
