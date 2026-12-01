import TravelLogPage, { logMetadata } from "@/components/travel/log/TravelLogPage";
import { egypt2026 } from "@/lib/travel/log/definitions/egypt-2026";

const log = egypt2026("zh");
export const metadata = { ...logMetadata(log, "zh"), robots: { index: false, follow: false } };

export default function Page() {
  return <TravelLogPage log={log} lang="zh" />;
}
