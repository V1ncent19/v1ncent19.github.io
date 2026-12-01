/** Spherical flight geometry shared by the offline builder and the map. */
const RAD = Math.PI / 180;

/** @param {{lon: number, lat: number}} point */
function vector(point) {
  const lon = point.lon * RAD, lat = point.lat * RAD;
  return [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)];
}

/**
 * @param {{lon: number, lat: number}} from
 * @param {{lon: number, lat: number}} to
 * @param {number} fraction
 */
export function greatCirclePoint(from, to, fraction) {
  const f = Math.min(1, Math.max(0, fraction));
  if (f === 0) return { lon: from.lon, lat: from.lat };
  if (f === 1) return { lon: to.lon, lat: to.lat };
  const a = vector(from), b = vector(to);
  const angle = Math.acos(Math.min(1, Math.max(-1, a.reduce((sum, value, i) => sum + value * b[i], 0))));
  if (angle < 1e-8) return { lon: from.lon, lat: from.lat };
  // An antipodal pair has no unique shortest arc; trip airport pairs must not use one.
  if (Math.PI - angle < 1e-8) throw new Error("Ambiguous antipodal flight endpoints");
  const left = Math.sin((1 - f) * angle) / Math.sin(angle);
  const right = Math.sin(f * angle) / Math.sin(angle);
  const [x, y, z] = a.map((value, i) => value * left + b[i] * right);
  return { lon: Math.atan2(y, x) / RAD, lat: Math.atan2(z, Math.hypot(x, y)) / RAD };
}

/** Local forward tangent, clockwise from north; Mercator preserves this angle.
 * @param {{lon: number, lat: number}} from
 * @param {{lon: number, lat: number}} to
 * @param {{lon: number, lat: number}} position
 * @returns {number | null}
 */
export function greatCircleHeading(from, to, position) {
  const a = vector(from), b = vector(to), p = vector(position);
  const normal = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const tangent = [normal[1] * p[2] - normal[2] * p[1], normal[2] * p[0] - normal[0] * p[2], normal[0] * p[1] - normal[1] * p[0]];
  if (Math.hypot(...tangent) < 1e-12) return null;
  const lon = position.lon * RAD, lat = position.lat * RAD;
  const east = -Math.sin(lon) * tangent[0] + Math.cos(lon) * tangent[1];
  const north = -Math.sin(lat) * Math.cos(lon) * tangent[0] - Math.sin(lat) * Math.sin(lon) * tangent[1] + Math.cos(lat) * tangent[2];
  return (Math.atan2(east, north) / RAD + 360) % 360;
}
