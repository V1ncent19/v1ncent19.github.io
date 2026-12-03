import assert from "node:assert/strict";
import { airportHoverTriangle, isInAirportHoverRegion, isInAirportGroupHoverRegion } from "../lib/travel/flight-map-hover.mjs";
import { airportHoverMembers, createAirportHoverGroups, isInAirportGroup, hoverHull } from "../lib/travel/flight-map-groups.mjs";

const panel = { left: 200, right: 400, top: 100, bottom: 400 };
for (const anchor of [{ x: 80, y: 220 }, { x: 520, y: 220 }, { x: 300, y: 10 }, { x: 300, y: 500 }]) {
  const triangle = airportHoverTriangle(anchor, panel);
  const edge = triangle.slice(1);
  // Interior points along both sides and the middle remain safe, regardless
  // of transfer speed. Edge length is deliberately larger than the marker.
  for (const fraction of [0.1, 0.3, 0.6, 0.9]) for (const along of [0.1, 0.5, 0.9]) {
    const base = { x: edge[0].x * (1 - along) + edge[1].x * along, y: edge[0].y * (1 - along) + edge[1].y * along };
    const point = { x: anchor.x * (1 - fraction) + base.x * fraction, y: anchor.y * (1 - fraction) + base.y * fraction };
    assert(isInAirportHoverRegion(point, anchor, panel, 0));
  }
  assert(isInAirportHoverRegion({ x: 250, y: 120 }, anchor, panel));
  assert(!isInAirportHoverRegion({ x: -200, y: 700 }, anchor, panel));
}
assert.deepEqual(airportHoverTriangle({ x: 80, y: 220 }, panel).slice(1), [{ x: 200, y: 100 }, { x: 200, y: 400 }]);
assert.deepEqual(airportHoverTriangle({ x: 520, y: 220 }, panel).slice(1), [{ x: 400, y: 100 }, { x: 400, y: 400 }]);
assert.equal(airportHoverTriangle({ x: 250, y: 200 }, panel), null);
assert(!isInAirportHoverRegion({ x: 500, y: 500 }, { x: 250, y: 200 }, panel));
assert(!isInAirportHoverRegion({ x: NaN, y: 100 }, { x: 80, y: 220 }, panel));
assert(!isInAirportHoverRegion({ x: 100, y: 100 }, { x: 80, y: 220 }, { ...panel, right: 200 }));
const group = [{ x: 40, y: 220 }, { x: 90, y: 170 }, { x: 100, y: 260 }];
assert(isInAirportGroup({ x: 80, y: 220 }, group));
assert(!isInAirportGroup({ x: 0, y: 50 }, group));
assert(isInAirportGroup({ x: 95, y: 270 }, group));
assert(isInAirportGroup({ x: 50, y: 8 }, [{ x: 0, y: 0 }, { x: 100, y: 0 }]));
assert(!isInAirportGroup({ x: 50, y: 30 }, [{ x: 0, y: 0 }, { x: 100, y: 0 }]));
assert(!isInAirportGroup({ x: NaN, y: 0 }, group));
assert.equal(hoverHull([...group, group[0], { x: 80, y: 220 }]).length, 3);
for (const anchor of group) assert(isInAirportGroupHoverRegion({ x: (anchor.x + panel.left) / 2, y: (anchor.y + panel.top) / 2 }, group, panel));
assert.deepEqual(airportHoverMembers("SZX", ["HKG", "SZX", "CAN", "SHA"]), ["SZX", "HKG", "CAN"]);
assert.deepEqual(airportHoverMembers("HKG", ["HKG", "SZX"]), ["HKG", "SZX"]);
assert.deepEqual(airportHoverMembers("FCO", ["FCO", "HKG"]), ["FCO"]);
const fixture = ["HKG", "SZX", "CAN", "ORD", "MDW", "JFK", "LGA", "EWR", "PEK", "PKX", "SHA", "PVG", "HND", "NRT", "FCO"].map((id, i) => ({ id, x: i * 10, y: i % 3 }));
assert.equal(createAirportHoverGroups(fixture).length, 6);
assert(!createAirportHoverGroups(fixture).some(group => group.ids.includes("FCO")));
console.log("Airport hover: nearest edge, all four triangle orientations, tolerance and outside dismissal verified.");
