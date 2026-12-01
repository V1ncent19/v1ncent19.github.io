import { geoDistance, geoMercator, geoStream } from "d3-geo";
import { greatCirclePoint } from "./geodesic.mjs";

const RAD = Math.PI / 180;
const POINT_EPSILON = 1e-7;
export const PACIFIC_CENTRAL_MERIDIAN = 150;
export const MERCATOR_LATITUDE_LIMIT = Math.atan(Math.sinh(Math.PI)) / RAD;

/** @typedef {{lon: number, lat: number}} GeographicPoint */
/** @typedef {[number, number]} XY */

/** @param {GeographicPoint} point */
function validatePoint(point) {
  if (!point || !Number.isFinite(point.lon) || !Number.isFinite(point.lat)
    || Math.abs(point.lon) > 180 || Math.abs(point.lat) > 90) {
    throw new RangeError("Flight endpoints require finite longitude [-180, 180] and latitude [-90, 90]");
  }
}

/**
 * A standard, conformal Mercator frame shared by land, routes and markers.
 * Rotate BEFORE spherical clipping: center() or translating finished paths
 * does not move the cut. 150 E puts the cut at 30 W in the Atlantic, so
 * America-Europe flights cross the edges while trans-Pacific flights do not.
 * Latitude bounds crop the view; they never flatten a polar arc onto its top.
 *
 * @param {{width?: number, centralMeridian?: number, north?: number, south?: number, precision?: number}} options
 */
export function createPacificMercator({
  width = 1000,
  centralMeridian = PACIFIC_CENTRAL_MERIDIAN,
  north = 80,
  south = -60,
  precision = 0.2,
} = {}) {
  if (!Number.isFinite(width) || width <= 0
    || !Number.isFinite(centralMeridian)
    || !Number.isFinite(precision) || precision <= 0
    || !Number.isFinite(north) || !Number.isFinite(south)
    || north <= south || north > MERCATOR_LATITUDE_LIMIT || south < -MERCATOR_LATITUDE_LIMIT) {
    throw new RangeError("Invalid Mercator width, longitude, precision or latitude bounds");
  }
  const center = ((centralMeridian + 180) % 360 + 360) % 360 - 180;
  const cutLongitude = ((center - 180 + 180) % 360 + 360) % 360 - 180;
  const mercatorY = latitude => Math.asinh(Math.tan(latitude * RAD));
  const scale = width / (2 * Math.PI);
  const height = scale * (mercatorY(north) - mercatorY(south));
  const projection = geoMercator()
    .rotate([-center, 0, 0])
    .scale(scale)
    .translate([width / 2, scale * mercatorY(north)])
    .precision(precision)
    .clipAngle(null)
    .clipExtent([[0, 0], [width, height]]);
  return { projection, width, height, north, south, centralMeridian: center, cutLongitude };
}

/**
 * Sample the shortest spherical great circle, not a longitude/latitude lerp
 * and not a Bezier curve in screen space. Exact antipodes have no uniquely
 * determined shortest arc, so reject them instead of inventing a route.
 *
 * @param {GeographicPoint} from
 * @param {GeographicPoint} to
 * @param {{maxStepDegrees?: number}} options
 * @returns {XY[]}
 */
export function sampleFlightGreatCircle(from, to, { maxStepDegrees = 1 } = {}) {
  validatePoint(from);
  validatePoint(to);
  if (!Number.isFinite(maxStepDegrees) || maxStepDegrees < 0.01 || maxStepDegrees > 10) {
    throw new RangeError("Great-circle step must be between 0.01 and 10 degrees");
  }
  const distance = geoDistance([from.lon, from.lat], [to.lon, to.lat]);
  if (Math.PI - distance < 1e-8) throw new RangeError("Ambiguous antipodal flight endpoints");
  const count = Math.max(1, Math.ceil(distance / RAD / maxStepDegrees));
  return Array.from({ length: count + 1 }, (_, i) => {
    const point = greatCirclePoint(from, to, i / count);
    return [point.lon, point.lat];
  });
}

/** @param {XY[][]} segments */
function svgPath(segments) {
  const number = value => String(Math.round(value * 1000) / 1000);
  // Every independent piece MUST begin with M; joining a flattened point
  // array with L would draw the erroneous line right across the world.
  return segments.map(points => points.map(([x, y], i) =>
    `${i === 0 ? "M" : "L"}${number(x)},${number(y)}`).join("")).join("");
}

/**
 * Emit separate, viewport-clipped screen polylines. D3's projection stream
 * rotates the sphere, intersects the great circle with the rotated cut,
 * emits the SAME intersection latitude at opposite edges, then adaptively
 * projects and clips each piece. Never just drop a long segment: that loses
 * the edge intersections and leaves gaps, especially when zooming.
 *
 * @param {GeographicPoint} from
 * @param {GeographicPoint} to
 * @param {ReturnType<typeof createPacificMercator>} frame
 * @param {{maxStepDegrees?: number}} options
 */
export function projectFlightRoute(from, to, frame, options = {}) {
  const coordinates = sampleFlightGreatCircle(from, to, options);
  const distanceRadians = geoDistance(coordinates[0], coordinates.at(-1));
  /** @type {XY[][]} */
  const segments = [];
  if (distanceRadians < 1e-12) return { coordinates, segments, path: "", distanceRadians };
  /** @type {XY[] | null} */
  let current = null;
  const sink = {
    lineStart() { current = []; },
    point(x, y) {
      if (!current || !Number.isFinite(x) || !Number.isFinite(y)) return;
      // Clip-roundoff may be a few ulps outside the viewport. No geographic
      // latitude is clamped here: the projection stream has already clipped.
      /** @type {XY} */
      const point = [Math.max(0, Math.min(frame.width, x)), Math.max(0, Math.min(frame.height, y))];
      const previous = current.at(-1);
      if (!previous || Math.hypot(point[0] - previous[0], point[1] - previous[1]) > POINT_EPSILON) {
        current.push(point);
      }
    },
    lineEnd() {
      if (current && current.length > 1) segments.push(current);
      current = null;
    },
    polygonStart() {},
    polygonEnd() {},
    sphere() {},
  };
  geoStream({ type: "LineString", coordinates }, frame.projection.stream(sink));
  const onCut = point => Math.abs(((point.lon - frame.cutLongitude + 540) % 360) - 180) < 1e-10;
  const tinyBoundaryPiece = points => {
    const boundary = points[0][0] < frame.width / 2 ? 0 : frame.width;
    const length = points.slice(1).reduce((sum, point, i) =>
      sum + Math.hypot(point[0] - points[i][0], point[1] - points[i][1]), 0);
    return length < frame.width * 1e-5
      && points.every(([x]) => Math.abs(x - boundary) < frame.width * 1e-6);
  };
  // D3 perturbs an exact cut endpoint by epsilon radians. Remove only the
  // resulting subpixel orphan, never a genuine cross-cut piece. Then restore
  // the exact endpoint latitude on whichever edge its visible arc occupies.
  if (onCut(from) && segments.length > 1 && tinyBoundaryPiece(segments[0])) segments.shift();
  if (onCut(to) && segments.length > 1 && tinyBoundaryPiece(segments.at(-1))) segments.pop();
  for (const [point, segment, index] of [
    [from, segments[0], 0], [to, segments.at(-1), -1],
  ]) {
    if (segment && onCut(point) && point.lat >= frame.south && point.lat <= frame.north) {
      const vertex = segment.at(index);
      vertex[0] = vertex[0] < frame.width / 2 ? 0 : frame.width;
      vertex[1] = frame.projection([point.lon, point.lat])[1];
    }
  }
  return { coordinates, segments, path: svgPath(segments), distanceRadians };
}
