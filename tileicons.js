/**
 * Render small canvas icons from in-game tile sprites (buildings + units).
 * Cached as data-URL <img> elements so HUD buttons can display them.
 *
 * Approach: draw the same symbols the game uses on the battlefield, but at
 * icon size (~20px). Buildings reuse the color palette from BUILDINGS
 * definitions; units reuse the tank hull/barrel + plane sprites.
 *
 * Icons are generated lazily on first access (not at import time), so sprite
 * assets may still be loading. Fallback glyphs are drawn when sprites are
 * unavailable, then the real sprite is used once assets finish preloading.
 */
import { BUILDINGS, FACTION_META } from "./game.js";
import { planeSprite, tankBarrel, tankHull } from "./assets.js";

const ICON_SIZE = 20;
const cx = ICON_SIZE / 2;

/** @type {Map<string, HTMLImageElement>} */
const cache = new Map();

function imgFromCanvas(canvas) {
  const img = new Image();
  img.src = canvas.toDataURL("image/png");
  return img;
}

function newCanvas() {
  const canvas = document.createElement("canvas");
  canvas.width = ICON_SIZE;
  canvas.height = ICON_SIZE;
  return canvas;
}

function buildDef(kind) {
  return BUILDINGS[kind] || BUILDINGS.turret;
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

/**
 * Draw a building symbol at icon size.
 * @param {BuildingKind} kind
 * @returns {HTMLImageElement}
 */
function buildingTileIcon(kind) {
  const key = `b:${kind}`;
  if (cache.has(key)) return cache.get(key);

  const def = buildDef(kind);
  const accent = def.color;
  const accent2 = def.color2;

  const canvas = newCanvas();
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "rgba(40, 28, 16, 0.28)";
  ctx.beginPath();
  ctx.ellipse(cx, cx + 1, 9, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = accent2;
  roundRect(ctx, cx - 11, cx - 9, 22, 16, 3);
  ctx.fill();

  ctx.fillStyle = accent;
  roundRect(ctx, cx - 8, cx - 7, 16, 12, 2);
  ctx.fill();

  if (kind === "hq") {
    ctx.fillStyle = "#3a342c";
    roundRect(ctx, cx - 6, cx - 9, 12, 6, 1);
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cx - 9);
    ctx.lineTo(cx, cx - 16);
    ctx.stroke();
    ctx.fillStyle = "#fde68a";
    ctx.beginPath();
    ctx.arc(cx, cx - 17, 2.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === "extractor") {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cx + 2, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.save();
    ctx.translate(cx, cx + 2);
    ctx.beginPath();
    ctx.moveTo(-9, 0);
    ctx.lineTo(9, 0);
    ctx.moveTo(0, -9);
    ctx.lineTo(0, 9);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = accent;
    roundRect(ctx, cx - 3, cx - 13, 6, 8, 2);
    ctx.fill();
  } else if (kind === "turret") {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cx + 1, 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.save();
    ctx.translate(cx, cx + 1);
    ctx.rotate(-0.4);
    ctx.fillStyle = accent2;
    roundRect(ctx, 0, -2.5, 11, 5, 1);
    ctx.fill();
    ctx.restore();
  } else if (kind === "silo") {
    ctx.fillStyle = accent;
    roundRect(ctx, cx - 3, cx - 13, 6, 10, 1);
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cx - 9, 5, 0, Math.PI * 2);
    ctx.stroke();
  } else if (kind === "barracks") {
    ctx.fillStyle = accent;
    roundRect(ctx, cx - 5, cx - 6, 10, 10, 1);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.3)";
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - 5, cx - 6, 10, 10);
  }

  const img = imgFromCanvas(canvas);
  cache.set(key, img);
  return img;
}

/**
 * Draw a unit symbol at icon size.
 * @param {RaidIntent} intent
 * @returns {HTMLImageElement}
 */
function unitTileIcon(intent) {
  const key = `u:${intent}`;
  if (cache.has(key)) return cache.get(key);

  const canvas = newCanvas();
  const ctx = canvas.getContext("2d");
  const faction = FACTION_META[0];
  const hue = faction.unit;

  if (intent === "air") {
    const plane = planeSprite(0);
    if (plane) {
      const s = Math.min(0.6, ICON_SIZE / (plane.width * 1.2));
      ctx.save();
      ctx.translate(cx, cx);
      ctx.rotate(-0.5);
      ctx.drawImage(plane, (-plane.width * s) / 2, (-plane.height * s) / 2, plane.width * s, plane.height * s);
      ctx.restore();
    } else {
      ctx.fillStyle = hue;
      ctx.beginPath();
      ctx.moveTo(cx, cx - 8);
      ctx.lineTo(cx + 10, cx + 6);
      ctx.lineTo(cx - 10, cx + 6);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    const hull = tankHull(intent);
    const barrel = tankBarrel(intent);
    if (hull) {
      const scout = intent === "scout";
      const s = scout ? 0.55 : 0.6;
      ctx.save();
      ctx.translate(cx, cx);
      ctx.rotate(intent === "scout" ? -0.4 : 0.2);
      ctx.drawImage(hull, (-hull.width * s) / 2, (-hull.height * s) / 2, hull.width * s, hull.height * s);
      if (barrel) {
        ctx.save();
        ctx.rotate(-0.2);
        const bs = scout ? 0.5 : 0.55;
        ctx.drawImage(barrel, (-barrel.width * bs) / 2, (-barrel.height * bs) / 2, barrel.width * bs, barrel.height * bs);
        ctx.restore();
      }
      ctx.restore();
    } else {
      // Fallback — shape varies by intent, neutral color
      ctx.fillStyle = "#777";
      ctx.strokeStyle = "#555";
      ctx.lineWidth = 1;
      if (intent === "assault") {
        // Boxy hull with armor plates
        roundRect(ctx, cx - 8, cx - 6, 16, 12, 1);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#8a8a8a";
        ctx.fillRect(cx - 7, cx - 5, 4, 10);
        ctx.fillRect(cx + 3, cx - 5, 4, 10);
        ctx.fillRect(cx - 3, cx - 4, 6, 8);
        ctx.fillStyle = "#666";
        ctx.beginPath();
        ctx.arc(cx, cx, 4.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (intent === "intercept") {
        // Angular hull with shield fins
        ctx.beginPath();
        ctx.moveTo(cx - 6, cx - 8);
        ctx.lineTo(cx + 6, cx - 8);
        ctx.lineTo(cx + 8, cx);
        ctx.lineTo(cx + 6, cx + 8);
        ctx.lineTo(cx - 6, cx + 8);
        ctx.lineTo(cx - 8, cx);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#8a8a8a";
        ctx.beginPath();
        ctx.moveTo(cx - 8, cx - 3);
        ctx.lineTo(cx - 11, cx);
        ctx.lineTo(cx - 8, cx + 3);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(cx + 8, cx - 3);
        ctx.lineTo(cx + 11, cx);
        ctx.lineTo(cx + 8, cx + 3);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#666";
        ctx.beginPath();
        ctx.arc(cx, cx, 4, 0, Math.PI * 2);
        ctx.fill();
      } else if (intent === "scout") {
        // Small rounded hull with antenna
        roundRect(ctx, cx - 6, cx - 5, 12, 10, 3);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#8a8a8a";
        roundRect(ctx, cx - 4, cx - 3.5, 8, 7, 2);
        ctx.fill();
        ctx.fillStyle = "#666";
        ctx.beginPath();
        ctx.arc(cx, cx, 3.5, 0, Math.PI * 2);
        ctx.fill();
        // Antenna
        ctx.strokeStyle = "#999";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx, cx - 5);
        ctx.lineTo(cx, cx - 10);
        ctx.stroke();
        ctx.fillStyle = "#aaa";
        ctx.beginPath();
        ctx.arc(cx, cx - 10, 1.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        roundRect(ctx, cx - 7, cx - 5, 14, 10, 2);
        ctx.fill();
        ctx.stroke();
      }
    }
  }

  const img = imgFromCanvas(canvas);
  cache.set(key, img);
  return img;
}

/**
 * Building kinds to pre-create icons for.
 */
const BUILDING_KINDS = /** @type {BuildingKind[]} */ ([
  "pad",
  "turret",
  "silo",
  "extractor",
  "barracks",
]);

/**
 * Pre-rendered tile icons for each building kind.
 * Uses lazy getters so icons are generated on first access (after assets may
 * have loaded). @type {Record<string, HTMLImageElement>}
 */
export const buildingTileIcons = {};
for (const kind of BUILDING_KINDS) {
  const k = kind;
  Object.defineProperty(buildingTileIcons, kind, {
    get() {
      return buildingTileIcon(k);
    },
    enumerable: true,
  });
}

/**
 * Pre-rendered tile icons for each raid intent (unit type).
 * @type {Record<string, HTMLImageElement>}
 */
export const unitTileIcons = {};
for (const intent of /** @type {RaidIntent[]} */ (["assault", "intercept", "scout", "air"])) {
  const k = intent;
  Object.defineProperty(unitTileIcons, intent, {
    get() {
      return unitTileIcon(k);
    },
    enumerable: true,
  });
}

/**
 * Call after assets have finished preloading to populate any icons that
 * couldn't be rendered with sprites at first access.
 */
export function refreshTileIcons() {
  cache.clear();
}
