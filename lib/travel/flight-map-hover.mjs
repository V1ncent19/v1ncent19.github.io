const distanceToSegment = (point, from, to) => {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = dx * dx + dy * dy;
  const t = length ? Math.max(0, Math.min(1, ((point.x - from.x) * dx + (point.y - from.y) * dy) / length)) : 0;
  return Math.hypot(point.x - from.x - t * dx, point.y - from.y - t * dy);
};

/** Nearest actual panel edge, including panels clamped above/below an airport. */
export function airportHoverTriangle(anchor, panel) {
  const { left, right, top, bottom } = panel;
  if (anchor.x >= left && anchor.x <= right && anchor.y >= top && anchor.y <= bottom) return null;
  const edges = [
    [{ x: left, y: top }, { x: left, y: bottom }],
    [{ x: right, y: top }, { x: right, y: bottom }],
    [{ x: left, y: top }, { x: right, y: top }],
    [{ x: left, y: bottom }, { x: right, y: bottom }],
  ];
  edges.sort((a, b) => distanceToSegment(anchor, ...a) - distanceToSegment(anchor, ...b));
  return [anchor, ...edges[0]];
}

/** Union of marker, panel and their triangle, with a small forgiving margin.
 * Coordinates are CSS pixels in one viewport-local frame, never map degrees.
 * This is only hit testing: it must not install a click-blocking SVG overlay. */
export function isInAirportHoverRegion(point, anchor, panel, padding = 8) {
  if (![point?.x, point?.y, anchor?.x, anchor?.y, panel?.left, panel?.right, panel?.top, panel?.bottom, padding].every(Number.isFinite)) return false;
  if (panel.right <= panel.left || panel.bottom <= panel.top || padding < 0) return false;
  if (Math.hypot(point.x - anchor.x, point.y - anchor.y) <= 12) return true;
  if (point.x >= panel.left - padding && point.x <= panel.right + padding &&
      point.y >= panel.top - padding && point.y <= panel.bottom + padding) return true;
  const triangle = airportHoverTriangle(anchor, panel);
  if (!triangle) return false;
  const cross = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  const [a, b, c] = triangle;
  if (Math.abs(cross(a, b, c)) > 1e-6) {
    const signs = [cross(a, b, point), cross(b, c, point), cross(c, a, point)];
    if (signs.every(value => value >= 0) || signs.every(value => value <= 0)) return true;
  }
  return [[a, b], [b, c], [c, a]].some(([from, to]) => distanceToSegment(point, from, to) <= padding);
}
import { isInAirportGroup } from "./flight-map-groups.mjs";


/** Keep the shared region and every airport-to-panel corridor alive. */
export function isInAirportGroupHoverRegion(point, anchors, panel, padding = 8) {
  return isInAirportGroup(point, anchors) || anchors.some(anchor => isInAirportHoverRegion(point, anchor, panel, padding));
}
