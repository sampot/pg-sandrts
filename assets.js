/**
 * Lazy-load Kenney top-down tank／FX sprites (CC0 — see ATTRIBUTION.md).
 */

/** @type {Map<string, HTMLImageElement>} */
const cache = new Map();
let ready = false;
/** @type {Promise<void> | null} */
let loading = null;

const PATHS = [
  "tanks/hull0.png",
  "tanks/hull1.png",
  "tanks/hull2.png",
  "tanks/hull3.png",
  "tanks/barrel0.png",
  "tanks/barrel1.png",
  "tanks/barrel2.png",
  "tanks/barrel3.png",
  "tanks/tracks.png",
  "fx/bullet.png",
  "fx/bulletRed.png",
  "fx/missile.png",
  "fx/missile2.png",
  "fx/smokeWhite0.png",
  "fx/smokeWhite1.png",
  "fx/smokeWhite2.png",
  "fx/smokeWhite3.png",
  "fx/smokeWhite4.png",
  "fx/smokeWhite5.png",
  "fx/smokeOrange0.png",
  "fx/smokeOrange1.png",
  "fx/smokeOrange2.png",
  "fx/smokeOrange3.png",
  "fx/smokeYellow0.png",
  "fx/smokeYellow1.png",
  "fx/smokeYellow2.png",
  "buildings/sandbagBeige.png",
  "buildings/barrelRed_up.png",
  "planes/p0.png",
  "planes/p1.png",
  "planes/p2.png",
  "planes/p3.png",
  "obstacles/dirt.png",
  "obstacles/tree.png",
  "obstacles/treeSmall.png",
];

/**
 * @param {string} rel
 */
function loadOne(rel) {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      cache.set(rel, img);
      resolve();
    };
    img.onerror = () => resolve();
    
    // Get base path from script URL to handle subdirectory deployments
    const scriptUrl = (typeof document !== "undefined" && document.currentScript)
      ? document.currentScript.src
      : "";
    const basePath = scriptUrl ? new URL(".", scriptUrl).href : "./";
    
    img.src = `${basePath}assets/${rel}`;
  });
}

export function preloadAssets() {
  if (loading) return loading;
  loading = Promise.all(PATHS.map(loadOne)).then(() => {
    ready = cache.size > 0;
  });
  return loading;
}

export function assetsReady() {
  return ready;
}

/**
 * @param {string} rel
 * @returns {HTMLImageElement | null}
 */
export function getAsset(rel) {
  return cache.get(rel) || null;
}

/**
 * @param {number} side
 */
export function tankHull(side) {
  return getAsset(`tanks/hull${side % 4}.png`);
}

/**
 * @param {number} side
 */
export function tankBarrel(side) {
  return getAsset(`tanks/barrel${side % 4}.png`);
}

/**
 * @param {'white'|'orange'|'yellow'} kind
 * @param {number} frame
 */
export function smokeSprite(kind, frame) {
  if (kind === "orange") {
    return getAsset(`fx/smokeOrange${Math.max(0, Math.min(3, frame | 0))}.png`);
  }
  if (kind === "yellow") {
    return getAsset(`fx/smokeYellow${Math.max(0, Math.min(2, frame | 0))}.png`);
  }
  return getAsset(`fx/smokeWhite${Math.max(0, Math.min(5, frame | 0))}.png`);
}

/**
 * @param {number} side
 */
export function planeSprite(side) {
  return getAsset(`planes/p${side % 4}.png`);
}
