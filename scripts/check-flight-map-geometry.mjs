import assert from "node:assert/strict";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { geoDistance, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import { createPacificMercator, projectFlightRoute, sampleFlightGreatCircle } from "../lib/travel/flight-map-geometry.mjs";

// Approximate airport fixtures for geometry checks, not a published airport registry.
const airports = {
  ORD: { lon: -87.9, lat: 41.98 }, CDG: { lon: 2.55, lat: 49.01 },
  LIS: { lon: -9.13, lat: 38.77 }, HKG: { lon: 113.91, lat: 22.31 },
  NRT: { lon: 140.39, lat: 35.77 }, PEK: { lon: 116.6, lat: 40.08 },
  SZX: { lon: 113.81, lat: 22.64 }, CAI: { lon: 31.41, lat: 30.12 },
};
const frame = createPacificMercator();
const near = (a, b, epsilon = 1e-6) => assert(Math.abs(a - b) <= epsilon, `${a} ≈ ${b}`);
near(frame.cutLongitude, -30);
near(frame.projection([150, 0])[0], frame.width / 2);
near(frame.projection([-30, 0])[0], 0);
near(frame.projection([0, frame.north])[1], 0);
near(frame.projection([0, frame.south])[1], frame.height);

function checkRoute(from, to, map = frame) {
  const route = projectFlightRoute(from, to, map);
  const a = [from.lon, from.lat], b = [to.lon, to.lat];
  for (const point of route.coordinates) {
    near(geoDistance(a, point) + geoDistance(point, b), route.distanceRadians, 1e-7);
  }
  assert.equal((route.path.match(/M/g) ?? []).length, route.segments.length);
  assert(!/NaN|Infinity|Z/.test(route.path));
  for (const segment of route.segments) {
    assert(segment.length > 1);
    for (let i = 0; i < segment.length; i++) {
      const [x, y] = segment[i];
      assert(Number.isFinite(x) && Number.isFinite(y));
      assert(x >= 0 && x <= map.width && y >= 0 && y <= map.height);
      if (i) assert(Math.abs(x - segment[i - 1][0]) < map.width / 2,
        "No same-piece line jumps horizontally across the map");
    }
  }
  return route;
}

function checkSeam(route, from, to, map = frame) {
  assert.equal(route.segments.length, 2);
  const exit = route.segments[0].at(-1), enter = route.segments[1][0];
  near(Math.abs(exit[0] - enter[0]), map.width);
  near(exit[1], enter[1], 1e-5);
  const intersection = map.projection.invert(exit);
  near(geoDistance([from.lon, from.lat], intersection) + geoDistance(intersection, [to.lon, to.lat]),
    route.distanceRadians, 1e-7);
  // Check against the independently solved great-circle plane at the cut,
  // rather than accepting a screen-space interpolation of the intersection.
  const v = ({lon, lat}) => {
    const l = lon * Math.PI / 180, p = lat * Math.PI / 180;
    return [Math.cos(p) * Math.cos(l), Math.cos(p) * Math.sin(l), Math.sin(p)];
  };
  const a = v(from), b = v(to);
  const normal = [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
  const longitude = map.cutLongitude * Math.PI / 180;
  const latitude = Math.atan(-(normal[0] * Math.cos(longitude) + normal[1] * Math.sin(longitude)) / normal[2]) * 180 / Math.PI;
  near(intersection[1], latitude, 1e-6);
}

for (const [from, to] of [[airports.ORD, airports.CDG], [airports.ORD, airports.LIS], [airports.ORD, airports.CAI]]) {
  const route = checkRoute(from, to);
  checkSeam(route, from, to);
  const reverse = checkRoute(to, from);
  checkSeam(reverse, to, from);
  near(route.distanceRadians, reverse.distanceRadians);
}
for (const [from, to] of [[airports.HKG, airports.ORD], [airports.NRT, airports.ORD], [airports.SZX, airports.PEK]]) {
  assert.equal(checkRoute(from, to).segments.length, 1);
  assert.equal(checkRoute(to, from).segments.length, 1);
}
// The seam follows rotation, not an assumed ±180-degree longitude test.
const centered180 = createPacificMercator({ centralMeridian: 180 });
near(centered180.cutLongitude, 0);
assert.equal(checkRoute(airports.ORD, airports.LIS, centered180).segments.length, 1);
checkSeam(checkRoute(airports.ORD, airports.CDG, centered180), airports.ORD, airports.CDG, centered180);
const atlantic = createPacificMercator({ centralMeridian: 0 });
assert.equal(checkRoute(airports.ORD, airports.CDG, atlantic).segments.length, 1);
checkSeam(checkRoute(airports.HKG, airports.ORD, atlantic), airports.HKG, airports.ORD, atlantic);

// Exact sample/endpoints on the seam must not create tiny extra pieces or a bridge.
for (const [a, b, count] of [
  [{lon:-40,lat:0},{lon:-20,lat:0},2],
  [{lon:-30,lat:20},{lon:-70,lat:30},1],
  [{lon:-30,lat:20},{lon:20,lat:30},1],
  [{lon:-30,lat:-20},{lon:-30,lat:40},1],
]) {
  assert.equal(checkRoute(a,b).segments.length,count);
  assert.equal(checkRoute(b,a).segments.length,count);
}
assert.equal(checkRoute(airports.ORD,airports.ORD).path, "");
assert.equal(checkRoute({lon:180,lat:0},{lon:-180,lat:0}).path, "");
assert.throws(() => projectFlightRoute({lon:0,lat:0},{lon:180,lat:0},frame), /antipodal/);
for (const invalid of [{lon:NaN,lat:0},{lon:0,lat:91},{lon:181,lat:0}]) {
  assert.throws(() => projectFlightRoute(invalid,airports.ORD,frame), RangeError);
}
assert.throws(() => createPacificMercator({north:90}),RangeError);
assert.throws(() => createPacificMercator({width:0}),RangeError);
assert.throws(() => sampleFlightGreatCircle(airports.ORD,airports.CDG,{maxStepDegrees:0}),RangeError);

// An arc through the pole exits the viewport twice; do not flatten or join
// the invisible part along the top edge of the Mercator map.
const polar = checkRoute({lon:0,lat:70},{lon:180,lat:70});
assert.equal(polar.segments.length,2);
assert(polar.segments.every(points => points.filter(([,y]) => y < 1e-6).length <= 1));
assert.equal(checkRoute({lon:10,lat:86},{lon:20,lat:86}).segments.length,0);
checkRoute({lon:0,lat:90},airports.ORD);
checkRoute({lon:0,lat:0},{lon:179.9999,lat:0.001});

// Reproducible general coverage, including southern, polar and near-seam arcs.
let state = 19327;
const random = () => ((state = (Math.imul(state,1664525)+1013904223) >>> 0) / 2**32);
for (let i=0;i<250;i++) {
  const from={lon:random()*360-180,lat:random()*170-85};
  const to={lon:random()*360-180,lat:random()*170-85};
  checkRoute(from,to,createPacificMercator({centralMeridian:[0,150,180][i%3]}));
}

const previewIndex=process.argv.indexOf("--preview");
if (previewIndex>=0) {
  const target=process.argv[previewIndex+1];
  assert(target,"Pass an SVG path after --preview");
  const topology=JSON.parse(readFileSync(new URL("../public/data/vendor/land-110m.json",import.meta.url),"utf8"));
  const land=geoPath(frame.projection)(feature(topology,topology.objects.land));
  const routes=[["ORD", "CDG"],["ORD","LIS"],["HKG","ORD"],["NRT","ORD"]];
  const paths=routes.map(([a,b])=>`<path d="${projectFlightRoute(airports[a],airports[b],frame).path}"/>`).join("");
  const labels=Object.entries(airports).filter(([id])=>routes.some(pair=>pair.includes(id))).map(([id,p])=>{
    const [x,y]=frame.projection([p.lon,p.lat]);
    return `<circle cx="${x}" cy="${y}" r="3"/><text x="${x+7}" y="${y-7}">${id}</text>`;
  }).join("");
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -35 ${frame.width} ${frame.height+65}"><style>:root{--paper:#f8fafb;--land:#e1e7ea;--line:#169bbd;--ink:#26333b;--font:Arial,sans-serif}svg{background:var(--paper)}.land{fill:var(--land)}.routes{fill:none;stroke:var(--line);stroke-width:1.8}.labels circle{fill:var(--ink)}text{fill:var(--ink);font-family:var(--font);font-size:12px}.boundary{fill:none;stroke:var(--ink);stroke-width:.5}</style><text x="0" y="-15">Geometry check: Pacific Mercator / Atlantic cut 30 W / approximate airport fixtures</text><path class="land" d="${land}"/><g class="routes">${paths}</g><g class="labels">${labels}</g><rect class="boundary" width="${frame.width}" height="${frame.height}"/><text x="0" y="${frame.height+22}">Atlantic edge</text><text x="${frame.width}" y="${frame.height+22}" text-anchor="end">Atlantic edge</text></svg>`;
  mkdirSync(dirname(target),{recursive:true});
  writeFileSync(target,svg);
}
console.log("[flight-map] Great circles, Atlantic edge intersections, reverse directions, rotated seams, polar clipping and 250 seeded routes verified.");
