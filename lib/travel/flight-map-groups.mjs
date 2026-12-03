// Presentation-only hit regions. Airport nodes, route endpoints and histories
// retain their own identities; proximity never changes the flight records.
const GROUPS = [
  ["HKG", "SZX", "CAN"], ["ORD", "MDW"], ["JFK", "LGA", "EWR"],
  ["PEK", "PKX"], ["SHA", "PVG"], ["HND", "NRT"],
];

export function airportHoverMembers(id, availableIds) {
  const group = GROUPS.find(ids => ids.includes(id)) ?? [id];
  const available = new Set(availableIds);
  return [id, ...group.filter(other => other !== id)].filter(other => available.has(other));
}

/** Monotone convex hull; supports singleton and two-airport regions too. */
export function hoverHull(points) {
  const sorted = [...new Map(points.map(p => [p.x + ":" + p.y, p])).values()]
    .sort((a, b) => a.x - b.x || a.y - b.y);
  if (sorted.length < 3) return sorted;
  const cross = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  const half = input => {
    const result = [];
    for (const point of input) {
      while (result.length > 1 && cross(result.at(-2), result.at(-1), point) <= 0) result.pop();
      result.push(point);
    }
    return result;
  };
  return [...half(sorted).slice(0, -1), ...half([...sorted].reverse()).slice(0, -1)];
}

export function createAirportHoverGroups(airports) {
  return GROUPS.map(ids => ids.filter(id => airports.some(airport => airport.id === id)))
    .filter(ids => ids.length > 1).map(ids => {
      const hull = hoverHull(ids.map(id => airports.find(airport => airport.id === id)));
      return { id: ids.join("--"), ids,
        path: hull.map((p, i) => `${i ? "L" : "M"}${p.x},${p.y}`).join("") + (hull.length > 2 ? "Z" : "") };
    });
}

export function isInAirportGroup(point, anchors, padding = 12) {
  if (!anchors.length || ![point?.x, point?.y, padding, ...anchors.flatMap(p => [p.x, p.y])].every(Number.isFinite) || padding < 0) return false;
  const hull = hoverHull(anchors);
  if (hull.length === 1) return Math.hypot(point.x - hull[0].x, point.y - hull[0].y) <= padding;
  const distance = (a, b) => {
    const dx = b.x - a.x, dy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(point.x - a.x - t * dx, point.y - a.y - t * dy);
  };
  if (hull.some((a, i) => distance(a, hull[(i + 1) % hull.length]) <= padding)) return true;
  return hull.length > 2 && hull.every((a, i) => {
    const b = hull[(i + 1) % hull.length];
    return (b.x - a.x) * (point.y - a.y) - (b.y - a.y) * (point.x - a.x) >= 0;
  });
}
