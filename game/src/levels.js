// The five charts of the atlas. Each is larger, darker and less
// forgiving than the last, and wears its own palette so a screenshot
// of level five never looks like level one.

export const LEVELS = [
  {
    name: "Mossgate",
    cols: 15, rows: 13, keys: 2, shades: 0, flares: 3,
    braid: 0.10, lantern: 3.4, shadeSpeed: 0,
    palette: {
      floorA: "#33401f", floorB: "#2b371b", wall: "#5d7a35", wallTop: "#86a84e",
      wallSide: "#42571f", fog: "#0c1206", glow: "255,196,86", accent: "#ffc93c",
    },
  },
  {
    name: "Violet Hollow",
    cols: 19, rows: 15, keys: 3, shades: 1, flares: 3,
    braid: 0.08, lantern: 3.2, shadeSpeed: 2.1,
    palette: {
      floorA: "#2e2440", floorB: "#271e36", wall: "#5a4480", wallTop: "#8668b8",
      wallSide: "#3d2c5c", fog: "#0d0818", glow: "255,190,110", accent: "#c9a2ff",
    },
  },
  {
    name: "Ember Vault",
    cols: 23, rows: 17, keys: 3, shades: 2, flares: 3,
    braid: 0.07, lantern: 3.1, shadeSpeed: 2.4,
    palette: {
      floorA: "#3d2417", floorB: "#33200f", wall: "#8a4d22", wallTop: "#c07a38",
      wallSide: "#5f3312", fog: "#140a04", glow: "255,176,64", accent: "#ffb02e",
    },
  },
  {
    name: "Tideglass Deep",
    cols: 27, rows: 19, keys: 4, shades: 2, flares: 4,
    braid: 0.06, lantern: 3.0, shadeSpeed: 2.7,
    palette: {
      floorA: "#12333a", floorB: "#0e2a31", wall: "#1f6a72", wallTop: "#35a3a8",
      wallSide: "#144a52", fog: "#04141a", glow: "255,214,130", accent: "#5fe8dd",
    },
  },
  {
    name: "The Gilded Dark",
    cols: 31, rows: 21, keys: 4, shades: 3, flares: 4,
    braid: 0.05, lantern: 2.9, shadeSpeed: 3.0,
    palette: {
      floorA: "#2a2113", floorB: "#211a0f", wall: "#7a5c1e", wallTop: "#c49a35",
      wallSide: "#52400f", fog: "#0a0703", glow: "255,205,92", accent: "#ffd24a",
    },
  },
];

export function levelSeed(levelIndex, baseSeed) {
  return (baseSeed * 1000003 + (levelIndex + 1) * 7919) >>> 0;
}
