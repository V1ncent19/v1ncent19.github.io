import { sourceBounds } from "./louvre-panel.mjs";

// Source bounds are measured just inside each illustration's painted border.
// Coordinates follow the original image pixels, from top to bottom.
const portoBounds = [
  [40, 439, 504], [100, 365, 579], [175, 294, 648], [275, 221, 717],
  [375, 169, 766], [475, 134, 804], [575, 113, 829], [700, 106, 837],
  [1100, 106, 838], [1596, 106, 838],
];
const fuegoBounds = [
  [40, 355, 452], [125, 249, 550], [225, 165, 630], [325, 105, 690],
  [425, 65, 731], [525, 44, 753], [625, 28, 766], [750, 22, 771],
  [1100, 21, 772], [1650, 21, 774], [1900, 21, 774],
];
const stationBounds = [
  [40, 400, 481], [125, 300, 577], [225, 220, 656], [325, 153, 717],
  [425, 106, 765], [525, 70, 801], [625, 45, 828], [750, 27, 850],
  [900, 22, 859], [1300, 22, 861], [1734, 22, 862],
];
// Approved honey/teal Nile artwork. Samples sit inside the painted perimeter,
// so the source's metal rim does not become a second line over the 3D reveal.
const nileBounds = [
  [39, 409, 470], [60, 379, 498], [100, 332, 543], [150, 285, 591],
  [200, 245, 630], [250, 211, 663], [300, 182, 691], [350, 159, 714],
  [400, 139, 734], [450, 123, 749], [500, 113, 761], [550, 105, 769],
  [600, 102, 772], [650, 101, 773], [750, 100, 774], [900, 101, 775],
  [1200, 100, 776], [1500, 100, 776], [1700, 100, 777], [1732, 100, 777],
];

/** @param {number[][]} rows @param {number} y */
function interpolateBounds(rows, y) {
  const upperIndex = rows.findIndex(([at]) => at >= y);
  if (upperIndex <= 0) return rows[upperIndex === 0 ? 0 : rows.length - 1].slice(1);
  const [y0, left0, right0] = rows[upperIndex - 1];
  const [y1, left1, right1] = rows[upperIndex];
  const t = (y - y0) / (y1 - y0);
  return [left0 + (left1 - left0) * t, right0 + (right1 - right0) * t];
}

export const windows = [
  {
    id: "france",
    file: "france-louvre-a.png", top: 39, bottom: 1732, bounds: sourceBounds,
  },
  {
    id: "ptes",
    file: "ptes-porto.png", top: 40, bottom: 1596, bounds: (y) => interpolateBounds(portoBounds, y),
  },
  {
    id: "guatemala",
    file: "guatemala-fuego-b.png", top: 40, bottom: 1900, bounds: (y) => interpolateBounds(fuegoBounds, y),
  },
  {
    id: "anitabi",
    file: "anitabi-station.png", top: 40, bottom: 1734, bounds: (y) => interpolateBounds(stationBounds, y),
  },
  {
    id: "egypt",
    file: "egypt-nile.png", top: 39, bottom: 1732, bounds: (y) => interpolateBounds(nileBounds, y),
  },
];

