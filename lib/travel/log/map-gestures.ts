import type { Map as MLMap, MapWheelEvent } from "maplibre-gl";

/** Transfer camera ownership only for gestures accepted by MapLibre. */
export function onUserMapGesture(map: MLMap, onGesture: () => void) {
  const move = (event: { originalEvent?: Event }) => {
    if (event.originalEvent) onGesture();
  };
  const wheel = (event: MapWheelEvent) => {
    const input = event.originalEvent;
    const cooperative = map.cooperativeGestures;
    // Match ScrollZoomHandler's public cooperative-gesture policy, including
    // trackpad pinch (Ctrl) and the platform-specific Cmd/Ctrl bypass key.
    // Accepted wheel input must pause story jumpTo updates BEFORE MapLibre's
    // delayed first zoom frame, otherwise the story can cancel that gesture.
    if (!event.defaultPrevented && input.deltaY !== 0 && map.scrollZoom.isEnabled() &&
        (!cooperative.isEnabled() || input.ctrlKey || cooperative.isBypassed(input))) onGesture();
  };
  map.on("movestart", move);
  map.on("wheel", wheel);
  return () => {
    map.off("movestart", move);
    map.off("wheel", wheel);
  };
}
