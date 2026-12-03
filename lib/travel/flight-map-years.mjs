/** Only public year-level aggregates cross the server/client boundary. */
export function flightYear(record, archive) {
  const year = record.localDepartureDate ? Number(record.localDepartureDate.slice(0, 4))
    : record.departureYear ?? archive?.date?.year ?? null;
  if (year !== null && (!Number.isInteger(year) || year < 1900 || year > 9999))
    throw new Error(`Invalid flight year: ${record.id}`);
  return year;
}

export function flightYearFilters(data) {
  const later = [...new Set(data.routes.flatMap(route => route.periods.map(period => period.year)))]
    .filter(year => year !== null && year > 2026).sort((a, b) => b - a).map(String);
  return [...later, '2026', '2025', '2024', '2019-2023', 'before-2019',
    ...(data.routes.some(route => route.periods.some(period => period.year === null)) ? ['unknown'] : [])];
}

export function matchesFlightYear(year, filter) {
  if (Array.isArray(filter)) return filter.some(item => matchesFlightYear(year, item));
  if (filter === 'all') return true;
  if (filter === 'unknown') return year === null;
  if (year === null) return false;
  if (filter === 'before-2019') return year < 2019;
  if (filter === '2019-2023') return year >= 2019 && year <= 2023;
  return year === Number(filter);
}

export function flightYearRange(filters, from, to) {
  const years = filters.filter(filter => filter !== 'all' && filter !== 'unknown');
  const start = years.indexOf(from), end = years.indexOf(to);
  return start < 0 || end < 0 ? [] : years.slice(Math.min(start, end), Math.max(start, end) + 1);
}

/** Rebuild connections from the visible routes, so popups match the map. */
export function filterFlightMapYears(data, filter) {
  if (filter === 'all') return data;
  const routes = data.routes.flatMap(route => {
    const periods = route.periods.filter(period => matchesFlightYear(period.year, filter));
    return periods.length ? [{ ...route, count: periods.reduce((sum, period) => sum + period.count, 0) }] : [];
  });
  const connections = new Map();
  for (const route of routes) for (const [from, to] of [[route.fromId, route.toId], [route.toId, route.fromId]]) {
    if (!connections.has(from)) connections.set(from, new Set());
    connections.get(from).add(to);
  }
  const airports = data.airports.filter(airport => connections.has(airport.id))
    .map(airport => ({ ...airport, connections: [...connections.get(airport.id)].sort() }));
  return { ...data, airports, routes };
}
