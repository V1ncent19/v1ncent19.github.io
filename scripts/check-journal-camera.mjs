import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import ts from "typescript";

const read = name => readFile(new URL(`../${name}`, import.meta.url), "utf8");
const moduleUrl = source => `data:text/javascript;base64,${Buffer.from(ts.transpile(source, {
  target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022,
})).toString("base64")}`;
const { blendJournalFrames, journalCameraWindows } = await import(moduleUrl(await read("lib/travel/log/journal-camera.ts")));
const { applyJournalMapViews } = await import(moduleUrl(await read("lib/travel/log/journal-map-views.ts")));
const { padBounds, interpolatePosition, indexAtTime } = await import(moduleUrl(
  (await read("lib/travel/gps.ts")).replace('"./geodesic.mjs"',
    JSON.stringify(new URL("../lib/travel/geodesic.mjs", import.meta.url).href)),
));
const tripId = process.argv[2] ?? "taiwan-2026";
assert(["taiwan-2026", "egypt-2026"].includes(tripId), "Specify a configured journal camera fixture");
const story = JSON.parse(await read(`content/travel/${tripId}/story.json`));
const points = JSON.parse(await read(`generated/travel/${tripId}/track.json`))
  .points.map(point => ({ ...point, ts: Date.parse(point.t) }));
const passages = story.days.flatMap(day => day.sections.flatMap(section =>
  section.passages.map(passage => ({ ...passage, unit: section.unit }))));
const merc = latitude => (1 - Math.log(Math.tan(Math.PI / 4 + latitude * Math.PI / 360)) / Math.PI) / 2;
const close = (a, b) => assert(Math.abs(a - b) < 1e-9, `${a} != ${b}`);

function boundsFor(id) {
  const passage = passages.find(passage => passage.id === id);
  assert(passage, id);
  const start = Date.parse(passage.timing.start), end = Date.parse(passage.timing.end);
  const fixes = [interpolatePosition(points, start),
    ...points.slice(indexAtTime(points, start) + 1, indexAtTime(points, end) + 1).filter(p => p.ts < end),
    interpolatePosition(points, end)];
  return fixes.reduce((b, p) => [Math.min(b[0], p.lon), Math.min(b[1], p.lat),
    Math.max(b[2], p.lon), Math.max(b[3], p.lat)], [Infinity, Infinity, -Infinity, -Infinity]);
}
const config = JSON.parse(await read(`content/travel/${tripId}/map-views.json`));
const sourceScenes = passages.map(p => ({ id: p.id, segment: p.unit, gps: { bounds: boundsFor(p.id) } }));
const scenes = applyJournalMapViews(sourceScenes, config);
const sceneById = new Map(scenes.map(scene => [scene.id, scene]));
assert(scenes.filter(s => s.segment !== "transit").every(s => s.mapView));
assert.throws(() => applyJournalMapViews(sourceScenes, { ...config, regions: config.regions.slice(1) }), /Missing town/);
assert.throws(() => applyJournalMapViews(sourceScenes, { ...config, regions: [...config.regions, config.regions[0]] }), /Invalid map region/);
if (tripId === "taiwan-2026") {
  assert.deepEqual(config.openingBounds, [119.8, 21.8, 122.15, 25.5]);
  for (const id of ["day-07-02", "day-08-02", "day-10-02"]) assert.equal(sceneById.get(id).mapView.holdUntilEnd, true);
  assert(!sceneById.get("day-07").mapView.holdUntilEnd && !sceneById.get("day-09").mapView.holdUntilEnd,
    "Hold only the requested visits; other transport legs still need their departure overview");
  const alishan = sceneById.get("day-07").mapView.bounds;
  assert((alishan[3] - alishan[1]) * 110.574 < 3.5, "Alishan uses the scenic area, not the 6 km city minimum");
  assert((alishan[2] - alishan[0]) * 111.32 * Math.cos(23.5 * Math.PI / 180) < 3.5);

} else {
  assert.deepEqual(config.openingBounds, [24.5, 21.7, 36.8, 32.0]);
  assert.equal(config.regions.length, 8);
  assert.equal(scenes.filter(scene => scene.mapView).length, 32);
  assert.equal(sceneById.get("day-01").mapView.overview, true);
  assert.deepEqual(sceneById.get("day-01").mapView, sceneById.get("day-01-flight").mapView,
    "The short Evanston departure shares the long-haul overview, without a local zoom-in");
  assert.equal(sceneById.get("day-03-boat").mapView.id, sceneById.get("day-03-gallery").mapView.id,
    "GEM's long interior passage must never acquire a separate close-up");
  for (const id of config.holdUntilEndScenes) assert.equal(sceneById.get(id).mapView.holdUntilEnd, true);
  const city = sceneById.get("day-09-market").mapView.bounds;
  const airport = sceneById.get("day-09-mall").mapView.bounds;
  assert(airport[0] <= city[0] && airport[1] <= city[1] && airport[2] >= city[2] && airport[3] >= city[3],
    "Airport overview must include the source city so a sparse drive cannot outrun the departure camera");
  assert(!sceneById.get("day-09-airport").mapView.holdUntilEnd,
    "Airport waiting may prepare the long-haul overview before takeoff");
}
for (const height of [360, 960]) {
  const positions = [{ y: 0 }, { y: 528, holdUntilEnd: true }, { y: 961 }, { y: 1489 }];
  const windows = journalCameraWindows(positions, height);
  close(windows[2].y - windows[2].h, positions[2].y);
  assert(windows[2].y + windows[2].h < windows[3].y - windows[3].h, "Departure and arrival windows must not overlap");
}

function frame(id, width, height) {
  const scene = sceneById.get(id);
  assert(scene);
  const transit = scene.mapView?.overview || (scene.segment === "transit" && !scene.mapView);
  const bounds = scene.mapView?.bounds ?? padBounds(scene.gps.bounds, transit ? .3 : .18);
  const padding = transit ? 40 : 50;
  const fit = Math.log2(Math.min(
    (width - 2 * padding) * 360 / (512 * (bounds[2] - bounds[0])),
    (height - 2 * padding) / (512 * Math.abs(merc(bounds[3]) - merc(bounds[1]))),
  ));
  const zoom = transit ? Math.max(0, Math.min(11.5, fit)) : Math.min(14.5, Math.max(7, fit));
  return { bounds, lng: (bounds[0] + bounds[2]) / 2, lat: (bounds[1] + bounds[3]) / 2, zoom };
}
function projected(point, camera, width, height) {
  const scale = 512 * 2 ** camera.zoom;
  return [width / 2 + (point[0] - camera.lng) / 360 * scale,
    height / 2 + (merc(point[1]) - merc(camera.lat)) * scale];
}

let largestStep = 0;
for (const [width, height] of [[640, 960], [720, 960], [390, 384], [1023, 360]]) {
  if (tripId === "taiwan-2026") {
    const flight = frame("day-00", width, height), arrival = frame("day-00-02", width, height), taipei = frame("day-00-03", width, height);
    assert(flight.zoom <= arrival.zoom && arrival.zoom <= taipei.zoom,
      "Flight → arrival → Taipei must not overshoot city zoom, including wide, shallow map viewports");
  } else {
    for (const [arrivalId, cityId] of [["day-02", "day-02-giza"], ["day-03-aswan", "day-04"]]) {
      assert(frame(arrivalId, width, height).zoom <= frame(cityId, width, height).zoom,
        "Airport arrivals must not zoom past the destination city frame");
    }
    assert(frame("day-09-mall", width, height).zoom <= frame("day-09-market", width, height).zoom,
      "The airport transfer must not create a short-lived close-up");
  }
  for (const region of config.regions) {
    const first = frame(region.scenes[0], width, height);
    for (const id of region.scenes) assert.deepEqual(frame(id, width, height), first,
      `Same town must keep exactly the same camera: ${region.id}/${id}`);
  }
  for (const [fromId, toId] of passages.slice(1).map((p, i) => [passages[i].id, p.id])) {
    const a = frame(fromId, width, height), b = frame(toId, width, height);
    const blend = progress => blendJournalFrames(a, b, a.bounds, b.bounds, progress, width, height);
    const start = blend(0), end = blend(1);
    for (const key of ["lng", "lat", "zoom"]) { close(start[key], a[key]); close(end[key], b[key]); }
    let previous = start;
    for (let i = 1; i <= 400; i++) {
      const t = i / 400, current = blend(t);
      const displacement = projected([current.lng, current.lat], previous, width, height);
      largestStep = Math.max(largestStep, Math.hypot(displacement[0] - width / 2, displacement[1] - height / 2));
      assert(Number.isFinite(current.zoom));
      const reverse = blendJournalFrames(b, a, b.bounds, a.bounds, 1 - t, width, height);
      for (const key of ["lng", "lat", "zoom"]) close(current[key], reverse[key]);
      if (tripId === "taiwan-2026" && fromId === "day-00-02") assert((current.zoom - previous.zoom) * Math.sign(b.zoom - a.zoom) >= -1e-9,
        "Arrival may adjust once to fit the viewport, but must never reverse zoom direction");
      if (tripId === "taiwan-2026" && ["day-08-02", "day-10-02"].includes(fromId))
        assert(current.zoom <= previous.zoom + 1e-9, "Departure must never zoom back in during its zoom-out");
      if (tripId === "egypt-2026" && fromId === "day-09-market")
        assert(current.zoom <= previous.zoom + 1e-9, "Cairo's airport handoff only zooms out");
      const disjoint = a.bounds[2] < b.bounds[0] || b.bounds[2] < a.bounds[0]
        || a.bounds[3] < b.bounds[1] || b.bounds[3] < a.bounds[1];
      if (disjoint && t >= .3 && t <= .7) {
        // Genuinely separate route footprints need a visible common overview.
        for (const box of [a.bounds, b.bounds]) for (const lon of [box[0], box[2]]) for (const lat of [box[1], box[3]]) {
          const [x, y] = projected([lon, lat], current, width, height);
          assert(x >= 49 && x <= width - 49 && y >= 49 && y <= height - 49,
            `${fromId} → ${toId}, ${width}px, t=${t}: point left viewport`);
        }
      }
      previous = current;
    }
  }
}
assert(largestStep < 25, `No discontinuous city handoffs: ${largestStep}px`);
console.log(`[journal camera] ${tripId}: shared city frames, handoffs, reverse reading and narrow viewports verified; max sampled step ${largestStep.toFixed(2)}px.`);
