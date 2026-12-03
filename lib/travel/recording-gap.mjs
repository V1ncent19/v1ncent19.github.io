/** A recording hole is sparse sampling with displacement, not fast travel.
 * Continuous high-speed rail fixes remain recorded ground links. */
export function recordedLinkKind(seconds, meters) {
  return seconds > 120 && meters > 300 ? "gap" : "ground";
}
