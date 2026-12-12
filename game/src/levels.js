// The five charts of the atlas. Each is larger, darker and less
// forgiving than the last, and wears its own palette so a screenshot
// of level five never looks like level one.

export const LEVELS = [
  {
    name: "Mossgate",
    cols: 15, rows: 13, keys: 2, shades: 0, flares: 3,
    braid: 0.10, lantern: 3.7, shadeSpeed: 0,
    palette: {
      floorA: "#4a5c2a", floorB: "#3f5024", wall: "#7da047", wallTop: "#b5d97a",
      wallSide: "#55702e", fog: "#2a3a1a", glow: "255,196,86", accent: "#ffc93c",
    },
  },
  {
    name: "Violet Hollow",
    cols: 19, rows: 15, keys: 3, shades: 1, flares: 3,
    braid: 0.08, lantern: 3.5, shadeSpeed: 2.1,
    palette: {
      floorA: "#453461", floorB: "#3a2c54", wall: "#7d5fb0", wallTop: "#b18fe0",
      wallSide: "#553d7d", fog: "#32254d", glow: "255,190,110", accent: "#c9a2ff",
    },
  },
  {
    name: "Ember Vault",
    cols: 23, rows: 17, keys: 3, shades: 2, flares: 3,
    braid: 0.07, lantern: 3.4, shadeSpeed: 2.4,
    palette: {
      floorA: "#5c3820", floorB: "#4e2f1a", wall: "#b06a2e", wallTop: "#e09a4e",
      wallSide: "#7d4a1e", fog: "#3d2812", glow: "255,176,64", accent: "#ffb02e",
    },
  },
  {
    name: "Tideglass Deep",
    cols: 27, rows: 19, keys: 4, shades: 2, flares: 4,
    braid: 0.06, lantern: 3.3, shadeSpeed: 2.7,
    palette: {
      floorA: "#1d4a54", floorB: "#173e47", wall: "#2b8a94", wallTop: "#4fc4c9",
      wallSide: "#1d5f68", fog: "#16414a", glow: "255,214,130", accent: "#5fe8dd",
    },
  },
  {
    name: "The Gilded Dark",
    cols: 31, rows: 21, keys: 4, shades: 3, flares: 4,
    braid: 0.05, lantern: 3.2, shadeSpeed: 3.0,
    palette: {
      floorA: "#45351c", floorB: "#3a2c16", wall: "#a37c28", wallTop: "#dcb44e",
      wallSide: "#6e5418", fog: "#332610", glow: "255,205,92", accent: "#ffd24a",
    },
  },
];

export function levelSeed(levelIndex, baseSeed) {
  return (baseSeed * 1000003 + (levelIndex + 1) * 7919) >>> 0;
}
