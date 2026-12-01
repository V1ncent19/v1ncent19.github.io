import type { Metadata } from "next";
import PlaygroundExperience from "@/components/playground/PlaygroundExperience";
import { sundialLayout, type TravelWindow } from "@/components/playground/sundial-layout";
import { windows } from "@/assets-src/playground/window-gallery.mjs";
import manifest from "@/content/playground/travelogues.json";
import intro from "@/content/playground/intro.json";
import { pick } from "@/lib/localized";
import { getTripCards } from "@/lib/travel/trips";
import "./playground.css";

export const metadata: Metadata = {
  title: intro.name,
  description: intro.description.en,
};

export default function PlaygroundPage() {
  const tripCards = getTripCards();
  const seen = new Set<string>();
  const entries: TravelWindow[] = manifest.travelogues.map((entry) => {
    const trip = tripCards.find(({ id }) => id === entry.tripId);
    const atlasIndex = windows.findIndex(({ id }) => id === entry.assetId);
    if (!trip || atlasIndex < 0 || seen.has(entry.id)) throw new Error(`Invalid Playground entry: ${entry.id}`);
    seen.add(entry.id);
    return {
      ...entry, atlasIndex,
      title: pick(trip.title, "en"), summary: pick(entry.summary ?? trip.blurb, "en"), href: `/travel/zh/${trip.id}/`,
    };
  });
  const reservations: Array<{ id: string; tripId: string; slotId: string }> = manifest.reservations ?? [];
  for (const reservation of reservations) {
    if (!tripCards.some(({ id }) => id === reservation.tripId) || seen.has(reservation.id)) {
      throw new Error("Invalid Playground reservation: " + reservation.id);
    }
    seen.add(reservation.id);
  }
  sundialLayout([...entries, ...reservations]);
  return <PlaygroundExperience entries={entries} />;
}
