import TravelLogPage, { logMetadata } from "@/components/travel/log/TravelLogPage";
import { taiwan2026 } from "@/lib/travel/log/definitions/taiwan-2026";

const log = taiwan2026("en");
export const metadata = { ...logMetadata(log, "en"), robots: { index: false, follow: false } };

export default function Page() {
  return <TravelLogPage log={log} lang="en" />;
}
