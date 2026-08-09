/**
 * Desert battlefield drawing — large world + camera viewport.
 */

import {
  BUILDINGS,
  CELL,
  COLS,
  HUD_H,
  ROWS,
  WORLD_H,
  WORLD_W,
} from "./game.js";

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('./game.js').SandFrontGame} game
 */
export function drawBackground(ctx, game) {
  const vw = game.viewW;
  const vh = game.viewMapH;

  // HUD strip (screen space)
  ctx.fillStyle = "rgba(40, 28, 16, 0.72)";
  ctx.fillRect(0, 0, vw, HUD_H);
  ctx.fillStyle = "#f5e6c8";
  ctx.font = "600 12px system-ui, sans-serif";
  ctx.textAlign = "left";
  const alive = game.factions.filter((f) => f.alive).length;
  ctx.fillText(`香料 ${Math.floor(game.spice)} · 分 ${game.score}`, 8, 24);
  ctx.textAlign = "right";
  ctx.fillText(`${alive}/${game.playerCount}方`, vw - 8, 24);

  // Clip map viewport
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, HUD_H, vw, vh);
  ctx.clip();

  // Camera transform
  ctx.translate(-game.camX, HUD_H - game.camY);

  // Desert fill (visible world pad)
  const g = ctx.createLinearGradient(0, 0, 0, WORLD_H);
  g.addColorStop(0, "#c4a574");
  g.addColorStop(0.45, "#d2b48c");
  g.addColorStop(1, "#b8956a");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  // Sparse dunes (world-anchored)
  ctx.fillStyle = "rgba(140, 100, 60, 0.16)";
  for (let i = 0; i < 18; i++) {
    const y = ((i * 97) % WORLD_H) + Math.sin(game.time * 0.15 + i) * 6;
    const x0 = (i * 131) % WORLD_W;
    ctx.beginPath();
    ctx.moveTo(x0 - 80, y);
    ctx.quadraticCurveTo(x0 + 120, y - 36, x0 + 280, y + 8);
    ctx.quadraticCurveTo(x0 + 400, y + 40, x0 + 520, y);
    ctx.lineTo(x0 + 520, y + 50);
    ctx.lineTo(x0 - 80, y + 50);
    ctx.fill();
  }

  const c0 = Math.max(0, Math.floor(game.camX / CELL) - 1);
  const r0 = Math.max(0, Math.floor(game.camY / CELL) - 1);
  const c1 = Math.min(COLS - 1, Math.ceil((game.camX + vw) / CELL) + 1);
  const r1 = Math.min(ROWS - 1, Math.ceil((game.camY + vh) / CELL) + 1);

  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      const owner = game.ownerAt(c, r);
      const x = c * CELL;
      const y = r * CELL;
      if (owner >= 0) {
        const f = game.factions[owner];
        if (f) {
          ctx.fillStyle = hexAlpha(f.ink, owner === game.you ? 0.14 : 0.09);
          ctx.fillRect(x, y, CELL, CELL);
        }
      } else {
        ctx.fillStyle = "rgba(90, 60, 30, 0.06)";
        ctx.fillRect(x, y, CELL, CELL);
      }
    }
  }

  ctx.strokeStyle = "rgba(80, 50, 20, 0.1)";
  ctx.lineWidth = 1;
  for (let c = c0; c <= c1 + 1; c++) {
    const x = c * CELL;
    ctx.beginPath();
    ctx.moveTo(x, r0 * CELL);
    ctx.lineTo(x, (r1 + 1) * CELL);
    ctx.stroke();
  }
  for (let r = r0; r <= r1 + 1; r++) {
    const y = r * CELL;
    ctx.beginPath();
    ctx.moveTo(c0 * CELL, y);
    ctx.lineTo((c1 + 1) * CELL, y);
    ctx.stroke();
  }

  // Zone labels (only if near view)
  ctx.font = "700 13px system-ui, sans-serif";
  ctx.textAlign = "center";
  for (const f of game.factions) {
    const z = game.zones[f.id];
    if (!z) continue;
    const cx = ((z.c0 + z.c1 + 1) / 2) * CELL;
    const cy = ((z.r0 + z.r1 + 1) / 2) * CELL;
    if (cx < game.camX - 40 || cx > game.camX + vw + 40) continue;
    if (cy < game.camY - 40 || cy > game.camY + vh + 40) continue;
    ctx.fillStyle = hexAlpha(f.inkDark, f.alive ? 0.7 : 0.3);
    ctx.fillText(f.alive ? f.name : `${f.name}×`, cx, cy);
  }

  ctx.restore();

  // Minimap (screen space)
  drawMinimap(ctx, game);
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('./game.js').SandFrontGame} game
 */
function drawMinimap(ctx, game) {
  const scale = Math.min(1, game.viewW / 360);
  const mw = Math.round(72 * Math.min(1.35, 0.85 + scale * 0.5));
  const mh = mw;
  const mx = game.viewW - mw - 8;
  const my = HUD_H + 8;
  const sx = mw / WORLD_W;
  const sy = mh / WORLD_H;

  ctx.fillStyle = "rgba(30, 22, 14, 0.72)";
  ctx.fillRect(mx - 2, my - 2, mw + 4, mh + 4);
  ctx.fillStyle = "#c4a574";
  ctx.fillRect(mx, my, mw, mh);

  for (const f of game.factions) {
    const z = game.zones[f.id];
    if (!z) continue;
    ctx.fillStyle = hexAlpha(f.ink, f.alive ? 0.85 : 0.3);
    ctx.fillRect(
      mx + z.c0 * CELL * sx,
      my + z.r0 * CELL * sy,
      ZONE_PX(z) * sx,
      ZONE_PY(z) * sy,
    );
  }

  // camera rect
  ctx.strokeStyle = "#fff8";
  ctx.lineWidth = 1;
  ctx.strokeRect(
    mx + game.camX * sx,
    my + game.camY * sy,
    game.viewW * sx,
    game.viewMapH * sy,
  );
}

/**
 * @param {import('./game.js').Zone} z
 */
function ZONE_PX(z) {
  return (z.c1 - z.c0 + 1) * CELL;
}
/**
 * @param {import('./game.js').Zone} z
 */
function ZONE_PY(z) {
  return (z.r1 - z.r0 + 1) * CELL;
}

/**
 * @param {string} hex
 * @param {number} a
 */
function hexAlpha(hex, a) {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r},${g},${b},${a})`;
}

/**
 * Apply camera transform for world entities.
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('./game.js').SandFrontGame} game
 * @param {() => void} drawFn
 */
export function withCamera(ctx, game, drawFn) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, HUD_H, game.viewW, game.viewMapH);
  ctx.clip();
  ctx.translate(-game.camX, HUD_H - game.camY);
  drawFn();
  ctx.restore();
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('./game.js').SandFrontGame} game
 */
export function drawGhost(ctx, game) {
  const g = game.ghost;
  if (!g) return;
  withCamera(ctx, game, () => {
    const x = g.col * CELL;
    const y = g.row * CELL;
    ctx.fillStyle = g.ok ? "rgba(80, 180, 120, 0.35)" : "rgba(200, 60, 40, 0.35)";
    ctx.fillRect(x + 2, y + 2, CELL - 4, CELL - 4);
    ctx.strokeStyle = g.ok ? "rgba(40, 120, 80, 0.8)" : "rgba(160, 40, 30, 0.8)";
    ctx.strokeRect(x + 2.5, y + 2.5, CELL - 5, CELL - 5);
  });
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('./game.js').Building} b
 * @param {import('./game.js').SandFrontGame} [game]
 */
export function drawBuilding(ctx, b, game) {
  const def = BUILDINGS[b.kind];
  const flash = b.flash > 0;
  const faction = game?.factions[b.side];
  const accent = faction?.ink ?? def.color;
  const accent2 = faction?.inkDark ?? def.color2;
  ctx.save();
  ctx.translate(b.x, b.y);

  if (b.kind === "hq") {
    ctx.fillStyle = flash ? "#fff" : accent2;
    roundRect(ctx, -14, -12, 28, 24, 3);
    ctx.fill();
    ctx.fillStyle = flash ? "#ffe" : accent;
    roundRect(ctx, -10, -16, 20, 10, 2);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.fillRect(-3, -22, 6, 8);
  } else if (b.kind === "extractor") {
    ctx.fillStyle = flash ? "#fff" : def.color2;
    ctx.beginPath();
    ctx.arc(0, 2, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = flash ? "#ffe" : def.color;
    ctx.fillRect(-4, -14, 8, 16);
    ctx.strokeStyle = accent2;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 2, 12, 0, Math.PI * 2);
    ctx.stroke();
  } else if (b.kind === "turret") {
    ctx.fillStyle = flash ? "#fff" : accent2;
    roundRect(ctx, -11, -9, 22, 18, 2);
    ctx.fill();
    ctx.fillStyle = flash ? "#efe" : accent;
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#222";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -14);
    ctx.stroke();
  } else {
    ctx.fillStyle = flash ? "#fff" : accent2;
    roundRect(ctx, -13, -11, 26, 22, 2);
    ctx.fill();
    ctx.fillStyle = flash ? "#eef" : accent;
    roundRect(ctx, -9, -7, 18, 14, 1);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.fillRect(-6, -4, 4, 8);
    ctx.fillRect(2, -4, 4, 8);
  }

  const ratio = Math.max(0, b.hp / b.maxHp);
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.fillRect(-12, 14, 24, 3);
  ctx.fillStyle = ratio > 0.35 ? "#6ee7a8" : "#f87171";
  ctx.fillRect(-12, 14, 24 * ratio, 3);

  ctx.restore();
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('./game.js').Unit} u
 * @param {import('./game.js').SandFrontGame} [game]
 */
export function drawUnit(ctx, u, game) {
  const faction = game?.factions[u.side];
  const body = faction?.unit ?? "#888";
  const dark = faction?.inkDark ?? "#444";
  ctx.save();
  ctx.translate(u.x, u.y);
  ctx.fillStyle = u.flash > 0 ? "#fff" : dark;
  roundRect(ctx, -8, -6, 16, 12, 2);
  ctx.fill();
  ctx.fillStyle = u.flash > 0 ? "#efe" : body;
  roundRect(ctx, -6, -4, 12, 8, 1.5);
  ctx.fill();
  ctx.fillStyle = "#222";
  ctx.fillRect(-1.5, -10, 3, 6);
  const ratio = Math.max(0, u.hp / u.maxHp);
  if (ratio < 0.99) {
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.fillRect(-7, 8, 14, 2);
    ctx.fillStyle = "#86efac";
    ctx.fillRect(-7, 8, 14 * ratio, 2);
  }
  ctx.restore();
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('./game.js').Shot} s
 */
export function drawShot(ctx, s) {
  ctx.fillStyle = s.color;
  ctx.beginPath();
  ctx.arc(s.x, s.y, 2.5, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('./game.js').Boom} b
 */
export function drawBoom(ctx, b) {
  const a = Math.max(0, b.t / 0.35);
  ctx.strokeStyle = `rgba(255, 180, 60, ${a})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.r * (1.2 - a), 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = `rgba(255, 220, 120, ${a * 0.45})`;
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.r * 0.5 * (1.1 - a), 0, Math.PI * 2);
  ctx.fill();
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ x: number, y: number, life: number, color: string }} p
 */
export function drawParticle(ctx, p) {
  ctx.globalAlpha = Math.max(0, p.life * 2);
  ctx.fillStyle = p.color;
  ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
  ctx.globalAlpha = 1;
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('./game.js').SandFrontGame} game
 * @param {string} title
 * @param {string} sub
 */
export function drawBanner(ctx, game, title, sub) {
  const vw = game.viewW;
  const vh = game.viewH;
  ctx.fillStyle = "rgba(20, 14, 8, 0.62)";
  ctx.fillRect(0, 0, vw, vh);
  ctx.fillStyle = "#f5e6c8";
  ctx.font = "700 26px 'Iowan Old Style', Palatino, 'Songti TC', serif";
  ctx.textAlign = "center";
  ctx.fillText(title, vw / 2, vh * 0.42);
  ctx.font = "500 13px system-ui, sans-serif";
  ctx.fillStyle = "#e8d5b0";
  ctx.fillText(sub, vw / 2, vh * 0.42 + 28);
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x
 * @param {number} y
 * @param {number} w
 * @param {number} h
 * @param {number} r
 */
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
