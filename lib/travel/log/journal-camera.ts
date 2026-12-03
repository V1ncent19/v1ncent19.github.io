import type { Bounds } from "../types";

interface CameraFrame { lng: number; lat: number; zoom: number }

const smooth = (value: number) => {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
};
const mercatorY = (latitude: number) => {
  const phi = Math.max(-85.05, Math.min(85.05, latitude)) * Math.PI / 180;
  return (1 - Math.log(Math.tan(phi) + 1 / Math.cos(phi)) / Math.PI) / 2;
};

/** A protected visit finishes before its departure transition can begin. */
export function journalCameraWindows<T extends { y: number; holdUntilEnd?: boolean }>(keys: T[], height: number) {
  return keys.map((key, i) => {
    const gapUp = i > 0 ? key.y - keys[i - 1].y : Infinity;
    const gapDown = i < keys.length - 1 ? keys[i + 1].y - key.y : Infinity;
    let h = Math.min(.35 * height, .45 * Math.min(gapUp, gapDown), 600);
    if (keys[i - 1]?.holdUntilEnd) {
      // Keep the complete window after the visit's boundary, without
      // overlapping the following key's ordinary approach window.
      h = Math.min(h, .225 * gapDown);
      return { ...key, y: key.y + h, h };
    }
    return { ...key, h };
  });
}

/** Fit a route envelope about a specified center, rather than its midpoint. */
function zoomAround(bounds: Bounds, center: CameraFrame, width: number, height: number) {
  const dx = Math.max(Math.abs(bounds[0] - center.lng), Math.abs(bounds[2] - center.lng)) / 360;
  const cy = mercatorY(center.lat);
  const dy = Math.max(Math.abs(mercatorY(bounds[1]) - cy), Math.abs(mercatorY(bounds[3]) - cy));
  return Math.log2(Math.min(
    Math.max(1, width - 100) / (1024 * Math.max(dx, 1e-9)),
    Math.max(1, height - 100) / (1024 * Math.max(dy, 1e-9)),
  ));
}

/**
 * A bounded scene never chases the live GPS marker. Nearby frames blend
 * normally; distant frames first reveal both route footprints, then pan and
 * tighten. This also covers time gaps with no intervening text (e.g. Tainan
 * to Kaohsiung), where the marker can cross cities at a single reading edge.
 */
export function blendJournalFrames(
  from: CameraFrame,
  to: CameraFrame,
  fromBounds: Bounds,
  toBounds: Bounds,
  progress: number,
  width: number,
  height: number,
): CameraFrame {
  const t = Math.max(0, Math.min(1, progress));
  const blend = smooth(t);
  const contains = (outer: Bounds, inner: Bounds) => outer[0] <= inner[0] && outer[1] <= inner[1]
    && outer[2] >= inner[2] && outer[3] >= inner[3];
  // A transport overview already enclosing the destination needs only one
  // zoom-in. Do not pull back again just to keep the old route origin visible.
  const approaching = from.zoom <= to.zoom && contains(fromBounds, toBounds);
  const departing = to.zoom <= from.zoom && contains(toBounds, fromBounds);
  const overlapping = Math.max(fromBounds[0], toBounds[0]) <= Math.min(fromBounds[2], toBounds[2])
    && Math.max(fromBounds[1], toBounds[1]) <= Math.min(fromBounds[3], toBounds[3]);
  if (approaching || departing || overlapping) {
    // Overlapping airport/city frames already share geographic context;
    // pulling back to a distant-journey overview causes a needless zoom pulse.
    const zoomIn = to.zoom >= from.zoom;
    const pan = smooth(zoomIn ? t / .58 : (t - .42) / .58);
    const zoom = smooth(zoomIn ? (t - .42) / .58 : t / .58);
    return {
      lng: from.lng + (to.lng - from.lng) * pan,
      lat: from.lat + (to.lat - from.lat) * pan,
      zoom: from.zoom + (to.zoom - from.zoom) * zoom,
    };
  }
  // Judge distance in the tighter view. A city-to-flight transition can
  // look close at the flight's zoom while spanning thousands of city pixels.
  const scale = 512 * 2 ** Math.max(from.zoom, to.zoom);
  const distance = Math.hypot(
    (to.lng - from.lng) / 360 * scale,
    (mercatorY(to.lat) - mercatorY(from.lat)) * scale,
  );
  if (distance <= .28 * Math.min(width, height)) {
    return {
      lng: from.lng + (to.lng - from.lng) * blend,
      lat: from.lat + (to.lat - from.lat) * blend,
      zoom: from.zoom + (to.zoom - from.zoom) * blend,
    };
  }

  const envelope: Bounds = [
    Math.min(fromBounds[0], toBounds[0]), Math.min(fromBounds[1], toBounds[1]),
    Math.max(fromBounds[2], toBounds[2]), Math.max(fromBounds[3], toBounds[3]),
  ];
  // Both endpoint centers must fit the union. During the middle pan that
  // same zoom therefore keeps both footprints visible, with no marker clamp.
  const bridgeZoom = Math.min(from.zoom, to.zoom,
    zoomAround(envelope, from, width, height), zoomAround(envelope, to, width, height));
  const pan = smooth((t - .3) / .4);
  const zoom = t < .3
    ? from.zoom + (bridgeZoom - from.zoom) * smooth(t / .3)
    : t <= .7 ? bridgeZoom
      : bridgeZoom + (to.zoom - bridgeZoom) * smooth((t - .7) / .3);
  return {
    lng: from.lng + (to.lng - from.lng) * pan,
    lat: from.lat + (to.lat - from.lat) * pan,
    zoom,
  };
}
