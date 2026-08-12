/**
 * Desert battlefield — sand palette; tech comes from units／buildings／FX.
 * Units: Kenney tanks + Space Shooter ships; buildings painted.
 */

import {
  getAsset,
  planeSprite,
  smokeSprite,
  tankBarrel,
  tankHull,
} from "./assets.js";
import {
  BUILDINGS,
  CELL,
  COLS,
  HUD_H,
  ROWS,
  SILO_MAX_RANGE,
  SILO_MIN_RANGE,
  TURRET_RANGE,
  WORLD_H,
  WORLD_W,
  unitTaskLabel,
} from "./game.js";

/**
 * Tiny task chip above a unit (world space; caller already at unit origin or absolute).
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('./game.js').Unit} u
 * @param {import('./game.js').SandFrontGame | undefined} game
 * @param {number} [yOff] offset above the hull
 */
function drawUnitTaskTag(ctx, u, game, yOff = -16) {
  if (!game || u.side !== game.you) return;
  const label = unitTaskLabel(u);
  const ink = game.factions[u.side]?.ink ?? "#e8d5a8";
  ctx.save();
  ctx.font = "600 8px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const tw = Math.max(18, ctx.measureText(label).width + 6);
  const th = 10;
  const x = 0;
  const y = yOff;
  ctx.fillStyle = "rgba(18, 12, 6, 0.72)";
  roundRect(ctx, x - tw / 2, y - th / 2, tw, th, 2);
  ctx.fill();
  ctx.fillStyle = ink;
  ctx.fillText(label, x, y + 0.5);
  ctx.restore();
}

/**
 * Top status bar — drawn in screen space, outside camera shake.
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('./game.js').SandFrontGame} game
 */
export function drawHudChrome(ctx, game) {
  const vw = game.viewW;
  const padX = 14; // clear of stage border-radius clip
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "rgba(40, 28, 16, 0.78)";
  ctx.fillRect(0, 0, vw, HUD_H);
  ctx.fillStyle = "rgba(212, 163, 90, 0.35)";
  ctx.fillRect(0, HUD_H - 1, vw, 1);

  const alive = game.factions.filter((f) => f.alive).length;
  const halfH = HUD_H * 0.5;
  ctx.fillStyle = "#f5e6c8";
  ctx.textBaseline = "middle";

  // Left: spice + score (proportional)
  ctx.textAlign = "left";
  ctx.font = "600 12px system-ui, sans-serif";
  ctx.fillText(`香料 ${Math.floor(game.spice)} · 分 ${game.score}`, padX, halfH);

  // Right: timer in monospace, zero-padded → digits never jump.
  // Fixed right edge at vw - padX; emoji sits left of the constant-width digits.
  const t = Math.max(0, Math.floor(game.playTime));
  const mm = String(Math.floor(t / 60)).padStart(2, "0");
  const ss = String(t % 60).padStart(2, "0");
  const timeStr = `⏱ ${mm}:${ss}`;
  ctx.textAlign = "right";
  ctx.font = "600 12px ui-monospace, monospace";
  ctx.fillText(timeStr, vw - padX, halfH);

  // Alive count: right-aligned just left of the timer with a stable gap
  const timerW = ctx.measureText(timeStr).width;
  const aliveStr = `${alive}/${game.playerCount}方`;
  ctx.font = "600 12px system-ui, sans-serif";
  ctx.fillText(aliveStr, vw - padX - timerW - 8, halfH);

  ctx.restore();
}

export function drawBackground(ctx, game) {
  const vw = game.viewW;
  const vh = game.viewMapH;

  // Clip map viewport (HUD drawn separately so shake／radius don't crop it)
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, HUD_H, vw, vh);
  ctx.clip();

  // Camera transform
  ctx.translate(-game.camX, HUD_H - game.camY);

  const c0 = Math.max(0, Math.floor(game.camX / CELL) - 1);
  const r0 = Math.max(0, Math.floor(game.camY / CELL) - 1);
  const c1 = Math.min(COLS - 1, Math.ceil((game.camX + vw) / CELL) + 1);
  const r1 = Math.min(ROWS - 1, Math.ceil((game.camY + vh) / CELL) + 1);

  // Seamless baked terrain (sand＋shelves＋mesa＋fringe＋AO). Fallback if bake missing.
  if (game.terrainBake) {
    ctx.drawImage(game.terrainBake, 0, 0);
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, WORLD_H);
    g.addColorStop(0, "#c4a574");
    g.addColorStop(0.45, "#d2b48c");
    g.addColorStop(1, "#b8956a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    for (const o of game.obstacles) {
      if (o.col < c0 - 1 || o.col > c1 + 1 || o.row < r0 - 1 || o.row > r1 + 1) continue;
      drawObstacle(ctx, o, game.time);
    }
  }

  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      const owner = game.ownerAt(c, r);
      const x = c * CELL;
      const y = r * CELL;
      const seen = game.isRevealed(c, r);
      if (owner >= 0) {
        const f = game.factions[owner];
        if (f && (seen || owner === game.you)) {
          drawBaseFloor(ctx, x, y, f, owner === game.you, game.isFloorPad(c, r));
        }
      }
      if (seen && game.isSpiceCell(c, r)) {
        const rich =
          typeof game.spiceRichness === "function" ? game.spiceRichness(c, r) : 1;
        const cx = x + CELL / 2;
        const cy = y + CELL / 2;
        const pulse =
          (0.12 + 0.16 * rich) * (0.85 + 0.15 * Math.sin(game.time * 3 + c * 0.4 + r * 0.3));
        ctx.fillStyle = `rgba(212, 160, 23, ${pulse})`;
        ctx.beginPath();
        ctx.arc(cx, cy, CELL * (0.18 + 0.12 * rich), 0, Math.PI * 2);
        ctx.fill();
        if (rich > 0.35) {
          ctx.fillStyle = `rgba(255, 220, 120, ${0.15 + 0.25 * rich})`;
          ctx.beginPath();
          ctx.arc(cx - 2, cy - 2, CELL * 0.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (!seen) {
        ctx.fillStyle = "rgba(18, 12, 8, 0.62)";
        ctx.fillRect(x, y, CELL, CELL);
      }
    }
  }

  // Floor expand hints: wild cells next to your base
  if (game.buildPick === "pad" && game.status === "playing" && !game.hosted) {
    const pulse = 0.35 + 0.2 * Math.sin(game.time * 4);
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        if (!game.canBuild(game.you, "pad", c, r)) continue;
        const x = c * CELL;
        const y = r * CELL;
        ctx.strokeStyle = `rgba(212, 163, 90, ${pulse})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 3]);
        ctx.strokeRect(x + 3, y + 3, CELL - 6, CELL - 6);
        ctx.setLineDash([]);
        ctx.fillStyle = `rgba(212, 163, 90, ${0.12 + pulse * 0.1})`;
        ctx.fillRect(x + 5, y + 5, CELL - 10, CELL - 10);
      }
    }
  }

  // Soft play-grid only on walkable sand (never cuts raised terrain)
  ctx.strokeStyle = "rgba(80, 50, 20, 0.06)";
  ctx.lineWidth = 1;
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      if (game.height?.[r * COLS + c] >= 1) continue;
      if (!game.isRevealed(c, r)) continue;
      const x = c * CELL;
      const y = r * CELL;
      ctx.strokeRect(x + 0.5, y + 0.5, CELL - 1, CELL - 1);
    }
  }

  // Zone labels (own always; foes only if revealed)
  ctx.font = "700 13px system-ui, sans-serif";
  ctx.textAlign = "center";
  for (const f of game.factions) {
    const z = game.zones[f.id];
    if (!z) continue;
    const cx = ((z.c0 + z.c1 + 1) / 2) * CELL;
    const cy = ((z.r0 + z.r1 + 1) / 2) * CELL;
    if (cx < game.camX - 40 || cx > game.camX + vw + 40) continue;
    if (cy < game.camY - 40 || cy > game.camY + vh + 40) continue;
    const known =
      f.id === game.you ||
      game.isRevealed(Math.floor((z.c0 + z.c1) / 2), Math.floor((z.r0 + z.r1) / 2));
    if (!known) continue;
    ctx.fillStyle = hexAlpha(f.inkDark, f.alive ? 0.7 : 0.3);
    // Offset: down 17px, left 14px from center
    ctx.fillText(f.alive ? f.name : `${f.name}×`, cx - 14, cy + 17);
  }

  ctx.restore();

  // Battle log (screen space, under HUD)
  drawLog(ctx, game);

  // Minimap (screen space)
  drawMinimap(ctx, game);
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('./game.js').SandFrontGame} game
 */
function drawLog(ctx, game) {
  if (!game.logLines?.length || game.status === "ready") return;
  ctx.font = "500 10px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  let y = HUD_H + 12;
  for (let i = 0; i < Math.min(3, game.logLines.length); i++) {
    ctx.fillStyle = `rgba(245, 230, 200, ${0.75 - i * 0.18})`;
    ctx.fillText(game.logLines[i], 14, y);
    y += 13;
  }
}

/**
 * Minimap screen-space layout (shared by draw + hit-test).
 * @param {import('./game.js').SandFrontGame} game
 */
export function getMinimapLayout(game) {
  const scale = Math.min(1, game.viewW / 360);
  const mw = Math.round(72 * Math.min(1.35, 0.85 + scale * 0.5));
  const mh = mw;
  const mx = game.viewW - mw - 8;
  const my = HUD_H + 8;
  const pad = 2;
  return {
    mx,
    my,
    mw,
    mh,
    sx: mw / WORLD_W,
    sy: mh / WORLD_H,
    /** Hit box including border pad */
    x0: mx - pad,
    y0: my - pad,
    x1: mx + mw + pad,
    y1: my + mh + pad,
  };
}

/**
 * @param {number} sx screen x
 * @param {number} sy screen y
 * @param {import('./game.js').SandFrontGame} game
 */
export function hitMinimap(sx, sy, game) {
  const m = getMinimapLayout(game);
  if (sx < m.x0 || sx > m.x1 || sy < m.y0 || sy > m.y1) return null;
  const u = Math.max(0, Math.min(1, (sx - m.mx) / m.mw));
  const v = Math.max(0, Math.min(1, (sy - m.my) / m.mh));
  return { wx: u * WORLD_W, wy: v * WORLD_H, layout: m };
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('./game.js').SandFrontGame} game
 */
function drawMinimap(ctx, game) {
  const { mx, my, mw, mh, sx, sy } = getMinimapLayout(game);

  ctx.fillStyle = "rgba(30, 22, 14, 0.72)";
  ctx.fillRect(mx - 2, my - 2, mw + 4, mh + 4);
  ctx.fillStyle = "#3a2a18";
  ctx.fillRect(mx, my, mw, mh);
  ctx.fillStyle = "#c4a574";
  for (let r = 0; r < ROWS; r += 2) {
    for (let c = 0; c < COLS; c += 2) {
      if (!game.isRevealed(c, r)) continue;
      ctx.fillRect(mx + c * CELL * sx, my + r * CELL * sy, CELL * 2 * sx, CELL * 2 * sy);
    }
  }

  // Claimed base floors (zones + expanded pads)
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const owner = game.ownerAt(c, r);
      if (owner < 0) continue;
      const f = game.factions[owner];
      if (!f) continue;
      if (owner !== game.you && !game.isRevealed(c, r)) continue;
      ctx.fillStyle = hexAlpha(f.ink, f.alive ? 0.85 : 0.3);
      ctx.fillRect(mx + c * CELL * sx, my + r * CELL * sy, Math.max(1, CELL * sx), Math.max(1, CELL * sy));
    }
  }

  ctx.fillStyle = "rgba(40, 28, 16, 0.75)";
  if (game.height) {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (game.height[r * COLS + c] < 1) continue;
        if (!game.isRevealed(c, r)) continue;
        ctx.fillStyle =
          game.height[r * COLS + c] >= 2 ? "rgba(60, 42, 22, 0.9)" : "rgba(40, 28, 16, 0.75)";
        ctx.fillRect(mx + c * CELL * sx, my + r * CELL * sy, Math.max(1, CELL * sx), Math.max(1, CELL * sy));
      }
    }
  } else {
    for (const o of game.obstacles) {
      if (!game.isRevealed(o.col, o.row)) continue;
      ctx.fillRect(mx + o.col * CELL * sx, my + o.row * CELL * sy, Math.max(1, CELL * sx), Math.max(1, CELL * sy));
    }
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
 * Sandcrete base floor plate on claimed cells.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x
 * @param {number} y
 * @param {{ ink: string, inkDark?: string }} faction
 * @param {boolean} own
 * @param {boolean} laidPad newly expanded floor
 */
function drawBaseFloor(ctx, x, y, faction, own, laidPad) {
  const ink = faction.ink;
  const dark = faction.inkDark ?? ink;
  ctx.fillStyle = hexAlpha(ink, own ? (laidPad ? 0.3 : 0.2) : laidPad ? 0.2 : 0.12);
  ctx.fillRect(x + 1, y + 1, CELL - 2, CELL - 2);
  ctx.fillStyle = "rgba(245, 230, 200, 0.08)";
  ctx.fillRect(x + 2, y + 2, CELL - 4, CELL * 0.35);
  ctx.strokeStyle = hexAlpha(dark, own ? 0.42 : 0.25);
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 1.5, y + 1.5, CELL - 3, CELL - 3);
  ctx.strokeStyle = hexAlpha(ink, own ? 0.22 : 0.12);
  ctx.beginPath();
  ctx.moveTo(x + 5, y + CELL / 2);
  ctx.lineTo(x + CELL - 5, y + CELL / 2);
  ctx.moveTo(x + CELL / 2, y + 5);
  ctx.lineTo(x + CELL / 2, y + CELL - 5);
  ctx.stroke();
  if (laidPad) {
    ctx.strokeStyle = hexAlpha(ink, own ? 0.55 : 0.3);
    ctx.strokeRect(x + 3.5, y + 3.5, CELL - 7, CELL - 7);
  }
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
    const cx = x + CELL / 2;
    const cy = y + CELL / 2;
    if (game.buildPick === "pad") {
      ctx.strokeStyle = g.ok ? "rgba(212, 163, 90, 0.9)" : "rgba(160, 40, 30, 0.55)";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(x + 2, y + 2, CELL - 4, CELL - 4);
      ctx.setLineDash([]);
      ctx.fillStyle = g.ok ? "rgba(212, 163, 90, 0.35)" : "rgba(200, 60, 40, 0.28)";
      ctx.fillRect(x + 4, y + 4, CELL - 8, CELL - 8);
      // Plate preview grooves
      ctx.strokeStyle = g.ok ? "rgba(90, 60, 30, 0.45)" : "rgba(80, 30, 20, 0.4)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + 8, cy);
      ctx.lineTo(x + CELL - 8, cy);
      ctx.moveTo(cx, y + 8);
      ctx.lineTo(cx, y + CELL - 8);
      ctx.stroke();
      return;
    } else if (game.buildPick === "silo") {
      // Short-range AA envelope
      ctx.beginPath();
      ctx.arc(cx, cy, SILO_MAX_RANGE, 0, Math.PI * 2);
      ctx.fillStyle = g.ok ? "rgba(124, 92, 191, 0.14)" : "rgba(200, 60, 40, 0.1)";
      ctx.fill();
      ctx.strokeStyle = g.ok ? "rgba(167, 139, 250, 0.6)" : "rgba(160, 40, 30, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, SILO_MAX_RANGE, 0, Math.PI * 2);
      ctx.stroke();
      if (SILO_MIN_RANGE > 4) {
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(cx, cy, SILO_MIN_RANGE, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    } else if (game.buildPick === "turret") {
      ctx.beginPath();
      ctx.arc(cx, cy, TURRET_RANGE, 0, Math.PI * 2);
      ctx.strokeStyle = g.ok ? "rgba(80, 160, 100, 0.45)" : "rgba(160, 40, 30, 0.4)";
      ctx.lineWidth = 1.25;
      ctx.stroke();
    }
    ctx.fillStyle = g.ok ? "rgba(80, 180, 120, 0.35)" : "rgba(200, 60, 40, 0.35)";
    ctx.fillRect(x + 2, y + 2, CELL - 4, CELL - 4);
    ctx.strokeStyle = g.ok ? "rgba(40, 120, 80, 0.8)" : "rgba(160, 40, 30, 0.8)";
    ctx.strokeRect(x + 2.5, y + 2.5, CELL - 5, CELL - 5);
  });
}

/**
 * Cardinal autotile bits on Obstacle.mask: N=1 E=2 S=4 W=8 (same-kind neighbor).
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('./game.js').Obstacle} o
 * @param {number} time
 */
function drawObstacle(ctx, o, time) {
  const x = o.col * CELL;
  const y = o.row * CELL;
  const m = o.mask ?? 0;
  const n = (m & 1) !== 0;
  const e = (m & 2) !== 0;
  const s = (m & 4) !== 0;
  const w = (m & 8) !== 0;
  const links = (n ? 1 : 0) + (e ? 1 : 0) + (s ? 1 : 0) + (w ? 1 : 0);
  const insetN = n ? 0 : 3;
  const insetE = e ? 0 : 3;
  const insetS = s ? 0 : 3;
  const insetW = w ? 0 : 3;

  ctx.save();
  if (o.kind === "crater") {
    // Multi-cell depression: shared bowl, rim only on exposed edges
    const pad = 1;
    ctx.fillStyle = links >= 2 ? "rgba(52, 36, 22, 0.62)" : "rgba(60, 42, 28, 0.55)";
    ctx.beginPath();
    ctx.ellipse(
      x + CELL / 2,
      y + CELL / 2 + 1,
      CELL * (0.42 - (links ? 0.04 : 0)),
      CELL * (0.3 - (links ? 0.02 : 0)),
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    ctx.strokeStyle = "rgba(30, 20, 12, 0.45)";
    ctx.lineWidth = 1.5;
    if (!n) {
      ctx.beginPath();
      ctx.moveTo(x + pad + insetW, y + 5);
      ctx.lineTo(x + CELL - pad - insetE, y + 5);
      ctx.stroke();
    }
    if (!s) {
      ctx.beginPath();
      ctx.moveTo(x + pad + insetW, y + CELL - 4);
      ctx.lineTo(x + CELL - pad - insetE, y + CELL - 4);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(20, 12, 8, 0.22)";
    ctx.fillRect(x + 6, y + 7, CELL - 12, CELL - 12);
  } else if (o.kind === "mesa") {
    // Contiguous plateau: fill merges across linked cells; cliffs on open sides
    const bodyX = x + insetW;
    const bodyY = y + insetN;
    const bodyW = CELL - insetW - insetE;
    const bodyH = CELL - insetN - insetS;
    ctx.fillStyle = "#6e5230";
    ctx.fillRect(bodyX, bodyY + 4, bodyW, Math.max(4, bodyH - 4));
    // Plateau top
    ctx.fillStyle = links === 4 ? "#c4a46a" : "#b8955a";
    roundRect(ctx, bodyX, bodyY, bodyW, Math.max(8, bodyH * 0.62), links === 4 ? 0 : 2);
    ctx.fill();
    // Dirt grain on larger interiors
    if (links >= 3) {
      const dirt = getAsset("obstacles/dirt.png");
      if (dirt) {
        ctx.save();
        ctx.globalAlpha = 0.22;
        ctx.drawImage(dirt, bodyX, bodyY, bodyW, Math.max(8, bodyH * 0.62));
        ctx.restore();
      }
    }
    // Cliff faces (only where no same-kind neighbor)
    ctx.fillStyle = "#5a4228";
    if (!s) ctx.fillRect(bodyX, y + CELL - insetS - 5, bodyW, 5);
    if (!e) ctx.fillRect(x + CELL - insetE - 4, bodyY + 3, 4, bodyH - 3);
    if (!w) ctx.fillRect(bodyX, bodyY + 3, 3, bodyH - 3);
    // Top rim highlight on exposed north
    if (!n) {
      ctx.fillStyle = "rgba(255, 230, 180, 0.28)";
      ctx.fillRect(bodyX + 1, bodyY, bodyW - 2, 2);
    }
    // Seam shadow against linked neighbors (reads as one mass, not tile grid)
    ctx.fillStyle = "rgba(40, 28, 14, 0.12)";
    if (e) ctx.fillRect(x + CELL - 1, bodyY + 2, 1, bodyH * 0.55);
    if (s) ctx.fillRect(bodyX + 2, y + CELL - 1, bodyW - 4, 1);
    if (o.variant === 0 && links >= 2 && !n) {
      ctx.strokeStyle = `rgba(255,220,160,${0.07 + 0.05 * Math.sin(time * 2 + o.blobId)})`;
      ctx.beginPath();
      ctx.moveTo(bodyX + 4, bodyY - 2);
      ctx.quadraticCurveTo(x + CELL / 2, bodyY - 7, bodyX + bodyW - 4, bodyY - 2);
      ctx.stroke();
    }
  } else {
    // Rock field: merge into rubble shelves when linked; lone cells stay as piles
    if (links === 0) {
      ctx.translate(x + CELL / 2, y + CELL / 2);
      ctx.fillStyle = "#6b5340";
      ctx.beginPath();
      ctx.moveTo(-10, 6);
      ctx.lineTo(-4, -8);
      ctx.lineTo(6, -6);
      ctx.lineTo(11, 5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#8a7260";
      ctx.beginPath();
      ctx.ellipse(-2 + (o.variant % 3), 1, 6, 4.5, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#5a4638";
      ctx.beginPath();
      ctx.ellipse(5, 3, 5, 3.5, -0.3, 0, Math.PI * 2);
      ctx.fill();
      if (o.variant === 1) {
        const tree = getAsset("obstacles/treeSmall.png");
        if (tree) {
          ctx.globalAlpha = 0.85;
          ctx.drawImage(tree, -6, -14, 14, 16);
          ctx.globalAlpha = 1;
        }
      }
    } else {
      const bx = x + insetW * 0.5;
      const by = y + insetN * 0.5;
      const bw = CELL - insetW * 0.5 - insetE * 0.5;
      const bh = CELL - insetN * 0.5 - insetS * 0.5;
      ctx.fillStyle = "#6b5340";
      roundRect(ctx, bx + 1, by + 3, bw - 2, bh - 4, links >= 3 ? 1 : 3);
      ctx.fill();
      ctx.fillStyle = "#8a7260";
      roundRect(ctx, bx + 2, by + 1, bw - 4, bh * 0.55, 2);
      ctx.fill();
      ctx.fillStyle = "#5a4638";
      if (!s) ctx.fillRect(bx + 2, y + CELL - insetS - 4, bw - 4, 4);
      if (!e) ctx.fillRect(x + CELL - insetE - 3, by + 4, 3, bh - 6);
      // Occasional scrub on blob rim
      if (o.variant === 1 && links <= 2) {
        const tree = getAsset("obstacles/treeSmall.png");
        if (tree) {
          ctx.globalAlpha = 0.8;
          ctx.drawImage(tree, x + CELL / 2 - 6, y + 2, 13, 15);
          ctx.globalAlpha = 1;
        }
      }
    }
  }
  ctx.restore();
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
  const t = game?.time ?? 0;
  const built = !b.buildLeft || b.buildLeft <= 0;
  const buildProg =
    b.buildMax > 0 ? 1 - Math.max(0, b.buildLeft) / b.buildMax : 1;
  ctx.save();
  ctx.translate(b.x, b.y);

  if (b.kind === "pad") {
    ctx.globalAlpha = built ? 1 : 0.55 + buildProg * 0.35;
    drawFloorPlate(ctx, accent, accent2, flash, b.hp / b.maxHp);
    ctx.globalAlpha = 1;
    if (!built) drawBuildMeter(ctx, buildProg, -CELL * 0.38);
    ctx.restore();
    return;
  }

  // Soft ground pad
  ctx.fillStyle = "rgba(40, 28, 16, 0.28)";
  ctx.beginPath();
  ctx.ellipse(0, 6, 16, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Subtle tech plate edge (facility detail, not UI chrome)
  ctx.strokeStyle = hexAlpha(accent, 0.28);
  ctx.lineWidth = 1;
  ctx.strokeRect(-13, -12, 26, 24);

  ctx.globalAlpha = built ? 1 : 0.45 + buildProg * 0.4;
  if (b.kind === "hq") {
    drawHq(ctx, accent, accent2, flash, b.spin, t);
  } else if (b.kind === "extractor") {
    drawExtractor(ctx, accent, accent2, flash, b.spin, t);
  } else if (b.kind === "turret") {
    drawTurret(ctx, accent, accent2, flash, b.aim, b.muzzle);
  } else if (b.kind === "silo") {
    drawSilo(ctx, accent, accent2, flash, b.aim, b.muzzle, b.spin, t);
  } else {
    drawBarracks(ctx, accent, accent2, flash, t);
  }
  ctx.globalAlpha = 1;

  if (!built) {
    // Scaffold hatch
    ctx.strokeStyle = "rgba(245, 230, 200, 0.35)";
    ctx.lineWidth = 1;
    for (let i = -12; i <= 12; i += 5) {
      ctx.beginPath();
      ctx.moveTo(i, -12);
      ctx.lineTo(i + 8, 12);
      ctx.stroke();
    }
    drawBuildMeter(ctx, buildProg, -18);
  }

  const ratio = Math.max(0, b.hp / b.maxHp);
  ctx.fillStyle = "rgba(0,0,0,0.5)";
  ctx.fillRect(-13, 15, 26, 3.5);
  ctx.fillStyle = ratio > 0.4 ? "#6ee7a8" : ratio > 0.2 ? "#fbbf24" : "#f87171";
  ctx.fillRect(-13, 15, 26 * ratio, 3.5);

  ctx.restore();
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} prog 0..1
 * @param {number} y
 */
function drawBuildMeter(ctx, prog, y) {
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  ctx.fillRect(-14, y, 28, 4);
  ctx.fillStyle = "#d4a017";
  ctx.fillRect(-14, y, 28 * Math.max(0, Math.min(1, prog)), 4);
  ctx.strokeStyle = "rgba(245, 230, 200, 0.4)";
  ctx.strokeRect(-14.5, y - 0.5, 29, 5);
}

/**
 * HQ-side unit production rings.
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('./game.js').SandFrontGame} game
 */
export function drawProduction(ctx, game) {
  for (const f of game.factions) {
    if (!f.alive || !f.produce) continue;
    const known = f.id === game.you || game.isRevealed(f.produce.col, f.produce.row);
    if (!known) continue;
    const { x, y } = {
      x: f.produce.col * CELL + CELL / 2,
      y: f.produce.row * CELL + CELL / 2,
    };
    const prog = 1 - f.produce.t / f.produce.maxT;
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = hexAlpha(f.ink, 0.55);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 11, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * prog);
    ctx.stroke();
    ctx.strokeStyle = hexAlpha(f.ink, 0.25);
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = hexAlpha(f.ink, 0.2);
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/**
 * Destructible floor plate (low profile).
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} accent
 * @param {string} accent2
 * @param {boolean} flash
 * @param {number} ratio
 */
function drawFloorPlate(ctx, accent, accent2, flash, ratio) {
  const half = CELL * 0.42;
  ctx.fillStyle = flash ? "#fff6" : hexAlpha(accent, 0.35);
  ctx.fillRect(-half, -half, half * 2, half * 2);
  ctx.strokeStyle = hexAlpha(accent2, flash ? 0.9 : 0.55);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-half + 0.5, -half + 0.5, half * 2 - 1, half * 2 - 1);
  ctx.strokeStyle = hexAlpha(accent, 0.25);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-half + 4, 0);
  ctx.lineTo(half - 4, 0);
  ctx.moveTo(0, -half + 4);
  ctx.lineTo(0, half - 4);
  ctx.stroke();
  if (ratio < 0.99 || flash) {
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillRect(-half + 2, half - 5, half * 2 - 4, 3);
    ctx.fillStyle = ratio > 0.4 ? "#6ee7a8" : ratio > 0.2 ? "#fbbf24" : "#f87171";
    ctx.fillRect(-half + 2, half - 5, (half * 2 - 4) * Math.max(0, ratio), 3);
  }
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} accent
 * @param {string} accent2
 * @param {boolean} flash
 * @param {number} spin
 * @param {number} t
 */
function drawHq(ctx, accent, accent2, flash, spin, t) {
  const bags = getAsset("buildings/sandbagBeige.png");
  if (bags) {
    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.drawImage(bags, -18, 2, 14, 10);
    ctx.drawImage(bags, 4, 2, 14, 10);
    ctx.restore();
  }
  // Bunker body
  ctx.fillStyle = flash ? "#fff" : "#3a342c";
  roundRect(ctx, -16, -10, 32, 22, 3);
  ctx.fill();
  const g = ctx.createLinearGradient(-16, -12, 16, 12);
  g.addColorStop(0, flash ? "#fff" : accent2);
  g.addColorStop(1, flash ? "#ffe" : accent);
  ctx.fillStyle = g;
  roundRect(ctx, -13, -14, 26, 16, 2);
  ctx.fill();
  // Antenna blink
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(0, -24);
  ctx.stroke();
  ctx.fillStyle = Math.sin(t * 6 + spin) > 0 ? "#f87171" : "#fde68a";
  ctx.beginPath();
  ctx.arc(0, -25, 2.4, 0, Math.PI * 2);
  ctx.fill();
  // Command dome
  ctx.fillStyle = "rgba(255,255,255,0.2)";
  ctx.beginPath();
  ctx.arc(0, -4, 6, Math.PI, 0);
  ctx.fill();
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} accent
 * @param {string} accent2
 * @param {boolean} flash
 * @param {number} spin
 * @param {number} t
 */
function drawExtractor(ctx, accent, accent2, flash, spin, t) {
  ctx.fillStyle = flash ? "#fff" : "#2f2a22";
  ctx.beginPath();
  ctx.arc(0, 3, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = accent2;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Rotating drill arms
  ctx.save();
  ctx.rotate(spin);
  ctx.strokeStyle = flash ? "#ffe" : "#d4a017";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-11, 0);
  ctx.lineTo(11, 0);
  ctx.moveTo(0, -11);
  ctx.lineTo(0, 11);
  ctx.stroke();
  ctx.restore();
  // Pump head bob
  const bob = Math.sin(t * 4 + spin) * 2;
  ctx.fillStyle = flash ? "#fff" : accent;
  roundRect(ctx, -5, -16 + bob, 10, 14, 2);
  ctx.fill();
  ctx.fillStyle = "#fbbf24";
  ctx.globalAlpha = 0.35 + 0.25 * Math.sin(t * 5);
  ctx.beginPath();
  ctx.arc(0, 3, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} accent
 * @param {string} accent2
 * @param {boolean} flash
 * @param {number} aim
 * @param {number} muzzle
 */
function drawTurret(ctx, accent, accent2, flash, aim, muzzle) {
  ctx.fillStyle = flash ? "#fff" : "#2c2822";
  roundRect(ctx, -12, -8, 24, 18, 3);
  ctx.fill();
  ctx.fillStyle = flash ? "#efe" : accent2;
  ctx.beginPath();
  ctx.arc(0, 1, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(0, 1, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.rotate(aim);
  ctx.fillStyle = "#1a1814";
  roundRect(ctx, 2, -2.5, 16 + (muzzle > 0 ? 2 : 0), 5, 1);
  ctx.fill();
  ctx.fillStyle = accent;
  roundRect(ctx, 2, -1.5, 12, 3, 1);
  ctx.fill();
  if (muzzle > 0) {
    ctx.fillStyle = `rgba(255,230,150,${Math.min(1, muzzle * 12)})`;
    ctx.beginPath();
    ctx.arc(20, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Long-range missile launcher (not a point-defense turret).
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} accent
 * @param {string} accent2
 * @param {boolean} flash
 * @param {number} aim
 * @param {number} muzzle
 * @param {number} spin
 * @param {number} t
 */
function drawSilo(ctx, accent, accent2, flash, aim, muzzle, spin, t) {
  ctx.fillStyle = flash ? "#fff" : "#2a2433";
  roundRect(ctx, -13, -9, 26, 20, 3);
  ctx.fill();
  ctx.fillStyle = flash ? "#efe" : accent2;
  roundRect(ctx, -10, -6, 20, 14, 2);
  ctx.fill();
  // Vertical launch tube
  ctx.fillStyle = accent;
  roundRect(ctx, -4, -18, 8, 16, 1);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.25)";
  ctx.fillRect(-2.5, -16, 2, 10);
  // Radar dish
  ctx.save();
  ctx.rotate(spin * 0.4);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, -2, 7, -0.8, 0.8);
  ctx.stroke();
  ctx.restore();
  // Aim chevron
  ctx.save();
  ctx.rotate(aim);
  ctx.fillStyle = muzzle > 0 ? "#ffe8a0" : "#1a1520";
  ctx.fillRect(6, -2, 10, 4);
  ctx.restore();
  if (muzzle > 0) {
    const a = Math.min(1, muzzle * 6);
    ctx.fillStyle = `rgba(255,200,120,${a})`;
    ctx.beginPath();
    ctx.arc(0, -20, 5 + (1 - a) * 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Idle status blink
  ctx.fillStyle = Math.sin(t * 4 + spin) > 0 ? "#a78bfa" : "#4c1d95";
  ctx.beginPath();
  ctx.arc(8, 6, 1.8, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} accent
 * @param {string} accent2
 * @param {boolean} flash
 * @param {number} t
 */
function drawBarracks(ctx, accent, accent2, flash, t) {
  const barrel = getAsset("buildings/barrelRed_up.png");
  ctx.fillStyle = flash ? "#fff" : accent2;
  roundRect(ctx, -14, -11, 28, 22, 2);
  ctx.fill();
  ctx.fillStyle = flash ? "#eef" : accent;
  roundRect(ctx, -11, -8, 22, 14, 1);
  ctx.fill();
  // Hangar door pulse
  ctx.fillStyle = `rgba(20,20,20,${0.35 + 0.15 * Math.sin(t * 3)})`;
  ctx.fillRect(-7, -5, 14, 10);
  ctx.strokeStyle = "rgba(255,255,255,0.25)";
  ctx.strokeRect(-7.5, -5.5, 15, 11);
  if (barrel) {
    ctx.drawImage(barrel, 8, -4, 9, 12);
    ctx.drawImage(barrel, -17, -4, 9, 12);
  }
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('./game.js').Unit} u
 * @param {import('./game.js').SandFrontGame} [game]
 */
/**
 * High-contrast tread links on hull side rails (Kenney tracks.png is too fine at our scale).
 * `phase` is in screen pixels along the rail.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} s
 * @param {number} hullW
 * @param {number} hullH
 * @param {number} phase
 */
/**
 * Tint a previously-drawn sprite region with faction colors.
 * Uses "color" blend mode to replace the base image color while preserving shape details.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x - sprite top-left x
 * @param {number} y - sprite top-left y
 * @param {number} w - sprite width
 * @param {number} h - sprite height
 * @param {string} color - main faction color (hex)
 * @param {string} dark - dark faction color (hex)
 */
function tintSprite(ctx, x, y, w, h, color, dark) {
  // Use overlay blend mode to apply faction colors that override the base image
  const prevOp = ctx.globalCompositeOperation;
  ctx.globalCompositeOperation = "color";
  try {
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, color);
    grad.addColorStop(1, dark);
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);
  } finally {
    ctx.globalCompositeOperation = prevOp;
  }
}

/**
 * Lighten a hex color by a given amount (0-1).
 * @param {string} hex - hex color (#rrggbb)
 * @param {number} amount - how much to lighten (0-1)
 * @returns {string}
 */
function lightenColor(hex, amount) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const lr = Math.min(255, r + (255 - r) * amount) | 0;
  const lg = Math.min(255, g + (255 - g) * amount) | 0;
  const lb = Math.min(255, b + (255 - b) * amount) | 0;
  return `#${lr.toString(16).padStart(2, "0")}${lg.toString(16).padStart(2, "0")}${lb.toString(16).padStart(2, "0")}`;
}

/**
 * Darken a hex color by a given amount (0-1).
 * @param {string} hex - hex color (#rrggbb)
 * @param {number} amount - how much to darken (0-1)
 * @returns {string}
 */
function darkenColor(hex, amount) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const dr = (r * (1 - amount)) | 0;
  const dg = (g * (1 - amount)) | 0;
  const db = (b * (1 - amount)) | 0;
  return `#${dr.toString(16).padStart(2, "0")}${dg.toString(16).padStart(2, "0")}${db.toString(16).padStart(2, "0")}`;
}

/** Derive dark track rail color from faction ink */
function darkenForTrack(ink) {
  return darkenColor(ink, 0.55);
}

/** Derive light track pad color from faction ink */
function lightenForTrack(ink) {
  return `rgba(${parseInt(lightenColor(ink, 0.5).slice(1, 3), 16)}, ${parseInt(lightenColor(ink, 0.5).slice(3, 5), 16)}, ${parseInt(lightenColor(ink, 0.5).slice(5, 7), 16)}, 0.65)`;
}

/** Derive edge highlight from faction ink */
function edgeForTrack(ink) {
  return `rgba(${parseInt(lightenColor(ink, 0.7).slice(1, 3), 16)}, ${parseInt(lightenColor(ink, 0.7).slice(3, 5), 16)}, ${parseInt(lightenColor(ink, 0.7).slice(5, 7), 16)}, 0.2)`;
}

/**
 * Draw intent-specific shape marker on the hull to identify tank type.
 * Uses neutral colors so faction color is not the differentiator.
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} intent
 * @param {number} s - scale factor
 * @param {number} hullW - sprite width
 * @param {number} hullH - sprite height
 */
function drawIntentMarker(ctx, intent, s, hullW, hullH) {
  const hw = (hullW * s) / 2;
  const hh = (hullH * s) / 2;

  if (intent === "assault") {
    // Heavy armor plates on both sides
    ctx.fillStyle = "rgba(80, 75, 70, 0.55)";
    ctx.strokeStyle = "rgba(50, 45, 40, 0.7)";
    ctx.lineWidth = 0.8;
    const pw = hw * 0.3;
    const ph = hh * 0.85;
    // Left plate
    ctx.fillRect(-hw + 1, -ph, pw, ph * 2);
    ctx.strokeRect(-hw + 1, -ph, pw, ph * 2);
    // Right plate
    ctx.fillRect(hw - pw - 1, -ph, pw, ph * 2);
    ctx.strokeRect(hw - pw - 1, -ph, pw, ph * 2);
  } else if (intent === "intercept") {
    // Angular shield fins on sides
    ctx.fillStyle = "rgba(90, 85, 80, 0.5)";
    ctx.strokeStyle = "rgba(50, 45, 40, 0.6)";
    ctx.lineWidth = 0.8;
    const finLen = hw * 0.25;
    // Left fin
    ctx.beginPath();
    ctx.moveTo(-hw, -hh * 0.3);
    ctx.lineTo(-hw - finLen, 0);
    ctx.lineTo(-hw, hh * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Right fin
    ctx.beginPath();
    ctx.moveTo(hw, -hh * 0.3);
    ctx.lineTo(hw + finLen, 0);
    ctx.lineTo(hw, hh * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (intent === "scout") {
    // Antenna on top
    ctx.strokeStyle = "rgba(140, 135, 130, 0.7)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -hh * 0.5);
    ctx.lineTo(0, -hh - 4);
    ctx.stroke();
    ctx.fillStyle = "rgba(180, 175, 170, 0.8)";
    ctx.beginPath();
    ctx.arc(0, -hh - 4, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  // air: no hull marker (handled as flyer)
}

/**
 * Draw intent-specific marker on the barrel tip.
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} intent
 * @param {number} bs - barrel scale
 * @param {number} barrelW - sprite width
 * @param {number} barrelH - sprite height
 */
function drawBarrelMarker(ctx, intent, bs, barrelW, barrelH) {
  const tipY = -(barrelH * bs) / 2;

  if (intent === "assault") {
    // Large muzzle brake (wide disc at barrel tip)
    ctx.fillStyle = "rgba(60, 55, 50, 0.6)";
    ctx.strokeStyle = "rgba(40, 35, 30, 0.7)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.ellipse(0, tipY - 2, barrelW * bs * 0.5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (intent === "intercept") {
    // Barrel shroud rings
    ctx.strokeStyle = "rgba(70, 65, 60, 0.5)";
    ctx.lineWidth = 0.8;
    for (const offset of [-6, -2, 2]) {
      ctx.beginPath();
      ctx.ellipse(0, tipY + offset, barrelW * bs * 0.35, 1.2, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // scout and air: no barrel marker (scout is already small, air is a flyer)
}

function drawRollingTracks(ctx, s, hullW, hullH, phase, ink) {
  const hw = (hullW * s) / 2;
  const hh = (hullH * s) / 2;
  const strip = Math.max(2.6, hw * 0.38);
  const link = 3.1;
  const ph = ((phase % link) + link) % link;
  // Derive track colors from faction ink
  const trackDark = darkenForTrack(ink);
  const trackLight = lightenForTrack(ink);
  const trackEdge = edgeForTrack(ink);

  for (const x0 of [-hw + 0.15, hw - strip - 0.15]) {
    ctx.fillStyle = trackDark;
    ctx.fillRect(x0, -hh + 0.4, strip, hh * 2 - 0.8);
    for (let y = -hh - link + ph; y < hh + link; y += link) {
      // Light pad + dark gap = readable crawl at ~20px tank size
      ctx.fillStyle = trackLight;
      ctx.fillRect(x0 + 0.4, y, strip - 0.8, link * 0.52);
      ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
      ctx.fillRect(x0 + 0.4, y + link * 0.52, strip - 0.8, link * 0.28);
    }
    // Outer edge highlight so rails read against sand
    ctx.fillStyle = trackEdge;
    ctx.fillRect(x0 < 0 ? x0 : x0 + strip - 0.6, -hh + 0.4, 0.6, hh * 2 - 0.8);
  }
}

/**
 * Draw one destination line (world space).
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('./game.js').Unit} u
 * @param {number} tx
 * @param {number} ty
 * @param {'strike'|'scout'|'chase'|'guard'|'rally'} style
 * @param {number} time
 */
function drawOneTargetLine(ctx, u, tx, ty, style, time) {
  const dx = tx - u.x;
  const dy = ty - u.y;
  const len = Math.hypot(dx, dy);
  if (len < 22) return;

  const ink =
    style === "strike"
      ? "#e11d48" // 攻擊 — red
      : style === "chase"
        ? "#f59e0b" // 協防追擊 — amber
        : style === "scout"
          ? "#38bdf8" // 探索 — sky
          : style === "rally"
            ? "#c084fc" // 調度 — violet
            : "#fbbf24"; // 待命／行進 — gold
  const arrowTip = style === "strike" || style === "chase";
  const pulse = 0.35 + 0.2 * Math.sin(time * 4 + u.id);
  const aMul = arrowTip ? 1 : 0.78;
  const nx = dx / len;
  const ny = dy / len;
  const tip = arrowTip ? 12 : 8;
  const x0 = u.x + nx * 10;
  const y0 = u.y + ny * 10;
  const x1 = tx - nx * tip;
  const y1 = ty - ny * tip;

  ctx.save();
  ctx.strokeStyle = hexAlpha(ink, (0.34 + pulse * 0.36) * aMul);
  ctx.lineWidth = arrowTip ? 1.5 : 1.25;
  ctx.setLineDash(
    style === "scout" ? [4, 6] : style === "guard" || style === "rally" ? [6, 5] : [5, 5],
  );
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.setLineDash([]);

  const ang = Math.atan2(ny, nx);
  ctx.fillStyle = hexAlpha(ink, (0.58 + pulse * 0.28) * aMul);
  if (arrowTip) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 - Math.cos(ang - 0.45) * 7, y1 - Math.sin(ang - 0.45) * 7);
    ctx.lineTo(x1 - Math.cos(ang + 0.45) * 7, y1 - Math.sin(ang + 0.45) * 7);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(tx, ty, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = hexAlpha(ink, 0.42 * aMul);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(tx, ty, 5.5, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Line from each moving own-side unit to its destination(s).
 * Attack: red → enemy, and gold → current march (flank／stand) when both apply.
 * Parked standby units are skipped.
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('./game.js').SandFrontGame} game
 */
export function drawAttackTargetLines(ctx, game) {
  if (game.status !== "playing") return;
  for (const u of game.units) {
    if (u.hp <= 0 || u.side !== game.you) continue;
    if (u.musterHold) continue;

    const dir = u.directive;
    const wp =
      typeof game._directiveWaypoint === "function"
        ? game._directiveWaypoint(u)
        : dir
          ? { x: dir.x, y: dir.y }
          : null;
    const chase =
      typeof game._resolveTarget === "function" ? game._resolveTarget(u) : null;
    const enRoute =
      typeof game._cmdIsEnRoute === "function" ? game._cmdIsEnRoute(u, wp) : !!wp;
    const striking = dir?.kind === "strike" || u.dispatched;

    /** Live enemy unit／building only (never sand／rocks／flank pads). */
    let enemy = null;
    if (dir?.targetKind === "building" && dir.targetId != null) {
      const b = game.buildings.find(
        (x) => x.id === dir.targetId && x.hp > 0 && x.side !== u.side,
      );
      if (b) enemy = b;
    }
    if (!enemy && chase && chase.side !== u.side && chase.hp > 0) {
      enemy = chase;
    }

    /** @type {{ x: number, y: number, style: 'strike'|'scout'|'chase'|'guard'|'rally' }[]} */
    const lines = [];

    if (striking) {
      // Gold march line to flank／stand (when still walking there).
      if (wp && Math.hypot(wp.x - u.x, wp.y - u.y) >= 22) {
        const sameAsEnemy =
          enemy && Math.hypot(wp.x - enemy.x, wp.y - enemy.y) < CELL * 0.85;
        if (!sameAsEnemy) {
          lines.push({ x: wp.x, y: wp.y, style: "guard" });
        }
      }
      // Red attack line → enemy only.
      if (enemy) {
        lines.push({ x: enemy.x, y: enemy.y, style: "strike" });
      }
    } else if (chase && !enRoute && chase.side !== u.side && chase.hp > 0) {
      lines.push({ x: chase.x, y: chase.y, style: "chase" });
    } else if (wp) {
      /** @type {'scout'|'guard'|'rally'} */
      let style = "guard";
      if (dir?.kind === "scout") style = "scout";
      else if (dir?.kind === "rally") style = "rally";
      lines.push({ x: wp.x, y: wp.y, style });
    } else if (u.huntX != null && u.huntY != null) {
      lines.push({ x: u.huntX, y: u.huntY, style: "scout" });
    }

    for (const line of lines) {
      drawOneTargetLine(ctx, u, line.x, line.y, line.style, game.time);
    }
  }
}

export function drawUnit(ctx, u, game) {
  if (u.domain === "air") {
    drawFlyer(ctx, u, game);
    return;
  }
  const hull = tankHull(u.side);
  const barrel = tankBarrel(u.side);
  const faction = game?.factions[u.side];
  ctx.save();
  ctx.translate(u.x, u.y);

  if (game && game.camFocusUnit === u) {
    const ink = faction?.ink ?? "#d4a017";
    const pulse = 0.5 + 0.3 * Math.sin(game.time * 5);
    const ringR = u.r + 4.5;
    ctx.strokeStyle = hexAlpha(ink, pulse * 0.55);
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(0, 0, ringR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = hexAlpha(ink, 0.12 + pulse * 0.08);
    ctx.beginPath();
    ctx.arc(0, 0, ringR + 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Shadow
  ctx.fillStyle = "rgba(20, 14, 8, 0.35)";
  ctx.beginPath();
  ctx.ellipse(0, 3, 5, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();

  if (hull) {
    ctx.save();
    ctx.rotate(u.facing + Math.PI / 2);
    if (u.flash > 0) ctx.globalAlpha = 0.85;
    // Native hull ~75px; stay clearly smaller than buildings (~26–32px)
    const scout = u.intent === "scout";
    const s = scout ? 0.24 : 0.28;
    const hx = (-hull.width * s) / 2;
    const hy = (-hull.height * s) / 2;
    const hw = hull.width * s;
    const hh = hull.height * s;
    ctx.drawImage(hull, hx, hy, hw, hh);
    // Tint hull to faction color so friend/foe is clear
    tintSprite(ctx, hx, hy, hw, hh, faction?.ink ?? "#888", faction?.inkDark ?? "#444");
    // Rolling tread pads over solid side rails
    const prevAlpha = ctx.globalAlpha;
    ctx.globalAlpha = (u.flash > 0 ? 0.85 : 1) * prevAlpha;
    drawRollingTracks(ctx, s, hull.width, hull.height, u.trackOff || 0, faction?.ink ?? "#888");
    ctx.globalAlpha = prevAlpha;
    // Intent-specific shape marker (drawn in hull-local space, facing up)
    drawIntentMarker(ctx, u.intent, s, hull.width, hull.height);
    ctx.restore();
    if (barrel) {
      ctx.save();
      ctx.rotate(u.aim + Math.PI / 2);
      const bs = scout ? 0.22 : 0.26;
      const kick = u.muzzle > 0 ? 1 : 0;
      const bx = (-barrel.width * bs) / 2;
      const by = (-barrel.height * bs) / 2 - 1 - kick;
      const bw = barrel.width * bs;
      const bh = barrel.height * bs;
      ctx.drawImage(barrel, bx, by, bw, bh);
      // Tint barrel to faction color
      tintSprite(ctx, bx, by, bw, bh, faction?.ink ?? "#888", faction?.inkDark ?? "#444");
      // Barrel tip marker for intent identification
      drawBarrelMarker(ctx, u.intent, bs, barrel.width, barrel.height);
      ctx.restore();
    }
  } else {
    // Fallback silhouette — shape varies by intent, color uses faction
    ctx.rotate(u.facing);
    const flash = u.flash > 0;
    const body = faction?.ink ?? "#888";
    const dark = faction?.inkDark ?? "#444";
    const light = faction?.unit ?? "#aaa";
    if (u.intent === "assault") {
      // Heavy boxy hull with armor plates
      roundRect(ctx, -8, -6, 16, 12, 1);
      ctx.fillStyle = flash ? "#fff" : dark;
      ctx.fill();
      ctx.strokeStyle = flash ? "#fff" : "#222";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      // Armor plate overlays
      ctx.fillStyle = flash ? "#efe" : body;
      ctx.fillRect(-7, -5, 4, 10);
      ctx.fillRect(3, -5, 4, 10);
      ctx.fillRect(-3, -4, 6, 8);
      // Heavy turret
      ctx.fillStyle = flash ? "#efe" : light;
      roundRect(ctx, -4.5, -4.5, 9, 9, 2);
      ctx.fill();
      ctx.stroke();
      ctx.rotate(u.aim - u.facing);
      ctx.fillStyle = flash ? "#fff" : dark;
      ctx.fillRect(0, -2.2, 11, 4.4);
    } else if (u.intent === "intercept") {
      // Angular hull with shield fins
      ctx.fillStyle = flash ? "#fff" : dark;
      ctx.strokeStyle = flash ? "#fff" : "#222";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-6, -7);
      ctx.lineTo(6, -7);
      ctx.lineTo(8, 0);
      ctx.lineTo(6, 7);
      ctx.lineTo(-6, 7);
      ctx.lineTo(-8, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Shield fins on sides
      ctx.fillStyle = flash ? "#efe" : body;
      ctx.beginPath();
      ctx.moveTo(-8, -3);
      ctx.lineTo(-11, 0);
      ctx.lineTo(-8, 3);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(8, -3);
      ctx.lineTo(11, 0);
      ctx.lineTo(8, 3);
      ctx.closePath();
      ctx.fill();
      // Turret
      ctx.fillStyle = flash ? "#efe" : light;
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.rotate(u.aim - u.facing);
      ctx.fillStyle = flash ? "#fff" : dark;
      ctx.fillRect(0, -1.8, 10, 3.6);
    } else if (u.intent === "scout") {
      // Small rounded hull
      ctx.fillStyle = flash ? "#fff" : dark;
      ctx.strokeStyle = flash ? "#fff" : "#222";
      ctx.lineWidth = 1.2;
      roundRect(ctx, -6, -5, 12, 10, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = flash ? "#efe" : body;
      roundRect(ctx, -4, -3.5, 8, 7, 2);
      ctx.fill();
      // Turret
      ctx.fillStyle = flash ? "#efe" : light;
      ctx.beginPath();
      ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.rotate(u.aim - u.facing);
      ctx.fillStyle = flash ? "#fff" : dark;
      ctx.fillRect(0, -1.2, 8, 2.4);
      // Antenna
      ctx.strokeStyle = flash ? "#fff" : light;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, -3.5);
      ctx.lineTo(0, -9);
      ctx.stroke();
      ctx.fillStyle = flash ? "#fff" : light;
      ctx.beginPath();
      ctx.arc(0, -9, 1.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Generic fallback
      roundRect(ctx, -7, -5.5, 14, 11, 2);
      ctx.fillStyle = flash ? "#fff" : dark;
      ctx.fill();
      ctx.fillStyle = flash ? "#efe" : body;
      roundRect(ctx, -5.5, -4, 11, 8, 1.5);
      ctx.fill();
      ctx.rotate(u.aim - u.facing);
      ctx.fillStyle = flash ? "#fff" : dark;
      ctx.fillRect(0, -1.5, 9, 3);
    }
  }

  if (u.muzzle > 0) {
    ctx.save();
    ctx.rotate(u.aim);
    ctx.fillStyle = `rgba(255,240,180,${Math.min(1, u.muzzle * 10)})`;
    ctx.beginPath();
    ctx.arc(8, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const ratio = Math.max(0, u.hp / u.maxHp);
  if (ratio < 0.99) {
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillRect(-5.5, 7, 11, 1.8);
    ctx.fillStyle = "#86efac";
    ctx.fillRect(-5.5, 7, 11 * ratio, 1.8);
  }
  drawUnitTaskTag(ctx, u, game, u.intent === "scout" ? -14 : -15);
  ctx.restore();
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('./game.js').Unit} u
 * @param {import('./game.js').SandFrontGame} [game]
 */
function drawFlyer(ctx, u, game) {
  const plane = planeSprite(u.side);
  const bob = Math.sin(u.bob) * 3.2;
  const faction = game?.factions[u.side];
  const accent = faction?.shot ?? "#fde68a";
  // Ground shadow (offset — flying)
  ctx.fillStyle = "rgba(20, 14, 8, 0.35)";
  ctx.beginPath();
  ctx.ellipse(u.x + 5, u.y + 14, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(u.x, u.y + bob);
  ctx.rotate(u.facing + Math.PI / 2);
  if (u.flash > 0) ctx.globalAlpha = 0.85;
  if (plane) {
    // Space Shooter ships ~200px → ~38px on field
    const s = Math.min(0.2, 38 / Math.max(plane.width, plane.height));
    const px = (-plane.width * s) / 2;
    const py = (-plane.height * s) / 2;
    const pw = plane.width * s;
    const ph = plane.height * s;
    ctx.shadowColor = accent;
    ctx.shadowBlur = 8;
    ctx.drawImage(plane, px, py, pw, ph);
    ctx.shadowBlur = 0;
    // Tint to faction color
    tintSprite(ctx, px, py, pw, ph, faction?.ink ?? "#888", faction?.inkDark ?? "#444");
  } else {
    ctx.fillStyle = faction?.ink ?? "#d4a017";
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(14, 10);
    ctx.lineTo(0, 4);
    ctx.lineTo(-14, 10);
    ctx.closePath();
    ctx.fill();
  }
  // Engine plume (unit FX)
  ctx.globalAlpha = 0.55 + 0.3 * Math.sin(u.bob * 4);
  const eg = ctx.createRadialGradient(0, 16, 0, 0, 18, 10);
  eg.addColorStop(0, "#fff8e8");
  eg.addColorStop(0.35, accent);
  eg.addColorStop(1, "rgba(251,191,36,0)");
  ctx.fillStyle = eg;
  ctx.beginPath();
  ctx.ellipse(0, 18, 4, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();

  // Selection ring around a focused flyer
  if (game && game.camFocusUnit === u) {
    const ink = game.factions[u.side]?.ink ?? "#d4a017";
    const pulse = 0.5 + 0.3 * Math.sin(game.time * 5);
    const ringR = u.r + 5;
    ctx.strokeStyle = hexAlpha(ink, pulse * 0.55);
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(u.x, u.y + bob, ringR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  if (u.muzzle > 0) {
    const a = Math.min(1, u.muzzle * 7);
    ctx.save();
    ctx.translate(u.x, u.y + bob);
    ctx.rotate(u.aim);
    ctx.fillStyle = `rgba(255,245,180,${a})`;
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(32, -6);
    ctx.lineTo(40, 0);
    ctx.lineTo(32, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${a})`;
    ctx.beginPath();
    ctx.arc(18, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const ratio = Math.max(0, u.hp / u.maxHp);
  if (ratio < 0.99) {
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fillRect(u.x - 11, u.y + bob + 18, 22, 2.5);
    ctx.fillStyle = "#86efac";
    ctx.fillRect(u.x - 11, u.y + bob + 18, 22 * ratio, 2.5);
  }

  ctx.save();
  ctx.translate(u.x, u.y + bob);
  drawUnitTaskTag(ctx, u, game, -22);
  ctx.restore();
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('./game.js').Shot} s
 */
export function drawShot(ctx, s) {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.ang + Math.PI / 2);
  if (s.kind === "missile") {
    const img = getAsset("fx/missile.png") || getAsset("fx/missile2.png");
    ctx.globalAlpha = 0.4;
    ctx.fillStyle = s.color;
    ctx.fillRect(-2, 2, 4, 12);
    ctx.globalAlpha = 1;
    if (img) {
      const sc = 0.55;
      ctx.drawImage(img, (-img.width * sc) / 2, (-img.height * sc) / 2, img.width * sc, img.height * sc);
    } else {
      ctx.fillStyle = "#e9d5ff";
      roundRect(ctx, -3, -10, 6, 18, 1);
      ctx.fill();
      ctx.fillStyle = "#f97316";
      ctx.fillRect(-2, 6, 4, 5);
    }
  } else {
    const img = getAsset("fx/bullet.png") || getAsset("fx/bulletRed.png");
    // Air strafe bolts large／bright; tanks small; turrets medium
    const sc = s.source === "air" ? 1.05 : s.source === "turret" ? 0.72 : 0.55;
    if (s.source === "air") {
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, 10);
      ctx.lineTo(0, -14);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#fff8d0";
      ctx.beginPath();
      ctx.ellipse(0, 0, 2.4, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = s.source === "air" ? 0.9 : 0.35;
    ctx.fillStyle = s.color;
    ctx.fillRect(-1.5 * sc, 0, 3 * sc, 8 * sc);
    ctx.globalAlpha = 1;
    if (img) {
      const w = 8 * sc;
      const h = 16 * sc;
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
    } else if (s.source !== "air") {
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, 1.4 * sc, 3.2 * sc, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('./game.js').Boom} b
 */
export function drawBoom(ctx, b) {
  const maxT = b.maxT || 0.45;
  const a = Math.max(0, b.t / maxT);
  const rip = 1.15 - a;
  ctx.strokeStyle = `rgba(255, 200, 80, ${a * 0.9})`;
  ctx.lineWidth = 2 + (1 - a) * 4;
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.r * rip, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = `rgba(255, 160, 60, ${a * 0.35})`;
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.r * 0.55 * rip, 0, Math.PI * 2);
  ctx.fill();
  if (b.kind === "hq") {
    ctx.strokeStyle = `rgba(255,255,255,${a * 0.5})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r * (1.4 - a * 0.4), 0, Math.PI * 2);
    ctx.stroke();
  }
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('./game.js').Particle} p
 */
export function drawParticle(ctx, p) {
  const lifeA = Math.max(0, p.life / (p.maxLife || 0.4));
  ctx.save();
  ctx.translate(p.x, p.y);
  if (p.kind === "smoke") {
    const frame = Math.floor(p.frame) % 6;
    const img = smokeSprite(p.smoke || "white", frame);
    ctx.globalAlpha = lifeA * 0.55;
    ctx.rotate(p.rot);
    const s = p.size;
    if (img) ctx.drawImage(img, -s / 2, -s / 2, s, s);
    else {
      ctx.fillStyle = "rgba(180,180,180,0.5)";
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (p.kind === "dust") {
    ctx.globalAlpha = lifeA * 0.4;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.size * 0.6, p.size * 0.35, p.rot, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === "ring") {
    ctx.globalAlpha = lifeA * 0.7;
    ctx.strokeStyle = "#ffe8a0";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, p.size * (1.2 - lifeA), 0, Math.PI * 2);
    ctx.stroke();
  } else if (p.kind === "muzzle") {
    ctx.globalAlpha = lifeA;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(0, 0, p.size * lifeA, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.globalAlpha = Math.min(1, lifeA * 1.4);
    ctx.fillStyle = p.color;
    ctx.rotate(p.rot);
    ctx.fillRect(-p.size * 0.5, -1, p.size, 2);
  }
  ctx.restore();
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
  if (!title && !sub) return;
  ctx.fillStyle = "#f5e6c8";
  ctx.font = "700 26px 'Iowan Old Style', Palatino, 'Songti TC', serif";
  ctx.textAlign = "center";
  if (title) ctx.fillText(title, vw / 2, vh * 0.42);
  if (sub) {
    ctx.font = "500 13px system-ui, sans-serif";
    ctx.fillStyle = "#e8d5b0";
    ctx.fillText(sub, vw / 2, vh * 0.42 + (title ? 28 : 0));
  }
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
