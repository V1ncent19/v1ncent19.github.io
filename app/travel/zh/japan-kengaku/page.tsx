import TravelLogPage, { logMetadata } from "@/components/travel/log/TravelLogPage";
import { japanKengaku } from "@/lib/travel/log/definitions/japan-kengaku";

export const metadata = logMetadata(japanKengaku, "zh");

export default function Page() {
  return <TravelLogPage log={japanKengaku} lang="zh" />;
}
