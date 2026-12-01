import { getFlightMap } from "@/lib/travel/flight-map";
import { FlightlyMap } from "./flightly-map";
import { TravelSectionHeading } from "./travel-section-heading";

export function FlightlySection({ lang }: { lang: "en" | "zh" }) {
  const data = getFlightMap();
  return (
    <section className="mt-12" aria-label="Flightly" data-flightly-section>
      <TravelSectionHeading id="flightly">Flightly</TravelSectionHeading>
      <FlightlyMap data={data} lang={lang} />
      {data.airports.some(place => place.code === null) && <p className="mt-1 text-right font-sans text-xs text-faint">
        <a href="https://www.geonames.org/" className="underline decoration-line underline-offset-2">GeoNames</a>
        {" · "}<a href="https://creativecommons.org/licenses/by/4.0/" className="underline decoration-line underline-offset-2">CC BY 4.0</a>
      </p>}
    </section>
  );
}
