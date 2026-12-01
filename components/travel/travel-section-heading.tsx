import type { ReactNode } from "react";
import { SectionMark } from "@/components/layout/section-mark";

export function TravelSectionHeading({ id, children }: { id: string; children: ReactNode }) {
  return (
    <div className="mb-6 border-b border-line pb-3" data-travel-section-heading>
      <h2 id={id} className="flex scroll-mt-28 items-center gap-3.5 text-2xl font-semibold tracking-tight">
        <SectionMark id={id} />
        {children}
      </h2>
    </div>
  );
}
