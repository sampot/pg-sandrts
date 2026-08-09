import { SandAudio } from "./audio.js";
import {
  BUILDINGS,
  SandFrontGame,
  VIEW_H_MAX,
  VIEW_H_MIN,
  VIEW_W_MAX,
  VIEW_W_MIN,
} from "./game.js";
import {
  drawBackground,
  drawBanner,
  drawBoom,
  drawBuilding,
  drawGhost,
  drawParticle,
  drawShot,
  drawUnit,
  withCamera,
} from "./sprites.js";

const audio = new SandAudio();
const game = new SandFrontGame();
globalThis.__sandrts = game;

const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById("game"));
const ctx = canvas.getContext("2d");
const stageEl = /** @type {HTMLElement} */ (canvas.parentElement);
const statusEl = document.getElementById("status");
const hudReady = document.getElementById("hud-ready");
const hudPlay = document.getElementById("hud-play");
const hudPeek = /** @type {HTMLButtonElement} */ (document.getElementById("hud-peek"));
const btnStart = /** @type {HTMLButtonElement} */ (document.getElementById("btn-start"));
const btnRaid = /** @type {HTMLButtonElement} */ (document.getElementById("btn-raid"));
const btnHost = /** @type {HTMLButtonElement} */ (document.getElementById("btn-host"));
const btnHostDock = /** @type {HTMLButtonElement} */ (document.getElementById("btn-host-dock"));
const btnHome = /** @type {HTMLButtonElement} */ (document.getElementById("btn-home"));
const btnScout = /** @type {HTMLButtonElement} */ (document.getElementById("btn-scout"));
const btnMute = /** @type {HTMLButtonElement} */ (document.getElementById("btn-mute"));
const buildBtns = /** @type {NodeListOf<HTMLButtonElement>} */ (
  document.querySelectorAll("[data-build]")
);
const countBtns = /** @type {NodeListOf<HTMLButtonElement>} */ (
  document.querySelectorAll("[data-count]")
);

/** @type {Record<string, string>} */
const BUILD_SHORT = {
  turret: "塔",
  extractor: "採",
  barracks: "兵",
  hq: "部",
};

let lastTs = 0;
let running = true;
let endFanfare = false;
let scoutIdx = 0;

/**
 * Mobile-first FOV: canvas buffer = layout pixels (larger screen → more world visible).
 */
function fitViewport() {
  const main = document.querySelector("main");
  const mainW = main ? main.clientWidth : window.innerWidth;
  const padX = 4;
  let viewW = Math.floor(Math.min(mainW - padX, window.innerWidth - 12));

  const stageTop = stageEl.getBoundingClientRect().top;
  // Compact chrome: only leave a sliver for collapsed「說明」
  const reserveBelow =
    window.innerWidth < 640 ? Math.min(48, window.innerHeight * 0.07) : Math.min(40, window.innerHeight * 0.05);
  let viewH = Math.floor(window.innerHeight - stageTop - reserveBelow);

  if (window.innerWidth > window.innerHeight) {
    // Landscape: favour width, keep usable height
    viewW = Math.floor(Math.min(window.innerWidth - 24, mainW));
    viewH = Math.floor(Math.min(window.innerHeight - 72, viewH));
  }

  viewW = Math.max(VIEW_W_MIN, Math.min(VIEW_W_MAX, viewW));
  viewH = Math.max(VIEW_H_MIN, Math.min(VIEW_H_MAX, viewH));

  if (canvas.width !== viewW || canvas.height !== viewH) {
    canvas.width = viewW;
    canvas.height = viewH;
  }
  canvas.style.width = `${viewW}px`;
  canvas.style.height = `${viewH}px`;
  game.setViewport(viewW, viewH);
}

/** @type {{ id: number, x: number, y: number, moved: boolean } | null} */
let drag = null;
/** @type {ReturnType<typeof setTimeout> | null} */
let hudShowTimer = null;
/** @type {ReturnType<typeof setTimeout> | null} */
let hudDimTimer = null;

function setStatus(msg, tone = "") {
  statusEl.textContent = msg;
  statusEl.dataset.tone = tone;
}

function clearHudTimers() {
  if (hudShowTimer) clearTimeout(hudShowTimer);
  if (hudDimTimer) clearTimeout(hudDimTimer);
  hudShowTimer = null;
  hudDimTimer = null;
}

/** Fully show play controls */
function showHudControls() {
  if (!hudPlay || game.status !== "playing") return;
  clearHudTimers();
  hudPlay.classList.remove("is-away", "is-dim");
  if (hudPeek) hudPeek.hidden = true;
  hudDimTimer = setTimeout(() => {
    if (game.status === "playing" && !drag?.moved) {
      hudPlay.classList.add("is-dim");
    }
  }, 3200);
}

/** Tuck away while panning／looking at map */
function hideHudAway() {
  if (!hudPlay || game.status !== "playing") return;
  clearHudTimers();
  hudPlay.classList.add("is-away");
  hudPlay.classList.remove("is-dim");
  if (hudPeek) hudPeek.hidden = false;
}

function scheduleShowHud(ms = 700) {
  if (game.status !== "playing") return;
  clearHudTimers();
  hudShowTimer = setTimeout(() => showHudControls(), ms);
}

function syncHostButtons() {
  for (const btn of [btnHost, btnHostDock]) {
    if (!btn) continue;
    const short = btn === btnHostDock;
    btn.textContent = game.hosted ? (short ? "停" : "取消") : short ? "託" : "託管";
    btn.classList.toggle("is-active", game.hosted);
    btn.setAttribute("aria-pressed", game.hosted ? "true" : "false");
    btn.title = game.hosted ? "取消託管" : "託管 AI";
  }
}

function syncUi() {
  const playing = game.status === "playing";
  const lobby = !playing;

  hudReady?.classList.toggle("is-hidden", playing);
  hudPlay?.classList.toggle("is-hidden", lobby);
  if (lobby) {
    clearHudTimers();
    hudPlay?.classList.remove("is-away", "is-dim");
    if (hudPeek) hudPeek.hidden = true;
  }

  if (game.status === "ready") {
    btnStart.textContent = "開戰";
    btnStart.disabled = false;
  } else if (playing) {
    btnStart.textContent = "開戰";
    btnStart.disabled = true;
  } else if (game.status === "won") {
    btnStart.textContent = "再來";
    btnStart.disabled = false;
  } else {
    btnStart.textContent = "再開";
    btnStart.disabled = false;
  }

  const cost = game.raidCost();
  btnRaid.innerHTML = `出擊<span class="cost">${cost}</span>`;
  btnRaid.disabled = game.hosted || !game.canRaid();
  btnRaid.title = `派兵出擊（${cost} 香料）`;

  syncHostButtons();

  if (btnHome) btnHome.disabled = !playing;
  if (btnScout) btnScout.disabled = !playing;

  for (const btn of countBtns) {
    const n = Number(btn.dataset.count);
    btn.classList.toggle("is-active", game.playerCount === n);
    btn.disabled = playing;
  }

  for (const btn of buildBtns) {
    const kind = /** @type {import('./game.js').BuildingKind} */ (btn.dataset.build);
    const def = BUILDINGS[kind];
    const short = BUILD_SHORT[kind] || def.name;
    btn.classList.toggle("is-active", !game.hosted && game.buildPick === kind);
    btn.disabled = !playing || game.hosted;
    btn.innerHTML = `${short}<span class="cost">${def.cost}</span>`;
    btn.title = `${def.name}（${def.cost}）· ${def.blurb}`;
  }

  // Hide build row visually when hosted (actions still for nav／raid cancel via 停)
  const builds = document.querySelector(".dock-builds");
  if (builds instanceof HTMLElement) {
    builds.style.opacity = game.hosted && playing ? "0.35" : "";
  }
}

function handleEvents(events) {
  for (const e of events) {
    if (e.type === "shoot") audio.shoot();
    else if (e.type === "hit") audio.hit();
    else if (e.type === "explode") audio.explode();
    else if (e.type === "build") audio.build();
    else if (e.type === "raid") audio.raid();
    else if (e.type === "win" && !endFanfare) {
      endFanfare = true;
      audio.win();
    } else if (e.type === "lose" && !endFanfare) {
      endFanfare = true;
      audio.lose();
    }
  }
}

function inView(x, y, pad = 40) {
  return (
    x >= game.camX - pad &&
    x <= game.camX + game.viewW + pad &&
    y >= game.camY - pad &&
    y <= game.camY + game.viewMapH + pad
  );
}

function draw() {
  ctx.save();
  if (game.shake > 0) {
    ctx.translate((Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4);
  }
  drawBackground(ctx, game);
  drawGhost(ctx, game);
  withCamera(ctx, game, () => {
    for (const b of game.buildings) {
      if (inView(b.x, b.y)) drawBuilding(ctx, b, game);
    }
    for (const u of game.units) {
      if (inView(u.x, u.y)) drawUnit(ctx, u, game);
    }
    for (const s of game.shots) {
      if (inView(s.x, s.y)) drawShot(ctx, s);
    }
    for (const b of game.booms) {
      if (inView(b.x, b.y)) drawBoom(ctx, b);
    }
    for (const p of game.particles) {
      if (inView(p.x, p.y)) drawParticle(ctx, p);
    }
  });
  ctx.restore();

  if (game.status === "ready") {
    drawBanner(
      ctx,
      game,
      "沙丘戰線",
      `${game.playerCount} 方 · 大地圖隨機陣地` + (game.hosted ? " · 託管" : ""),
    );
  } else if (game.status === "won") {
    drawBanner(ctx, game, "戰線勝利", `分數 ${game.score} · 再來一局？`);
  } else if (game.status === "lost") {
    drawBanner(ctx, game, "戰線失守", game.message);
  }
}

/**
 * @param {PointerEvent} ev
 */
function canvasPos(ev) {
  const rect = canvas.getBoundingClientRect();
  const sx = canvas.width / rect.width;
  const sy = canvas.height / rect.height;
  return {
    x: (ev.clientX - rect.left) * sx,
    y: (ev.clientY - rect.top) * sy,
  };
}

function updateGhost(sx, sy) {
  if (game.status !== "playing" || game.hosted) {
    game.ghost = null;
    return;
  }
  const cell = game.screenToCell(sx, sy);
  if (!cell) {
    game.ghost = null;
    return;
  }
  game.ghost = {
    col: cell.col,
    row: cell.row,
    ok: game.canBuild(game.you, game.buildPick, cell.col, cell.row),
  };
}

canvas.addEventListener("pointerdown", async (ev) => {
  await audio.unlock();
  const { x, y } = canvasPos(ev);
  drag = { id: ev.pointerId, x, y, moved: false };
  try {
    canvas.setPointerCapture(ev.pointerId);
  } catch {
    /* ignore */
  }
});

canvas.addEventListener("pointermove", (ev) => {
  const { x, y } = canvasPos(ev);
  if (drag && drag.id === ev.pointerId) {
    const dx = drag.x - x;
    const dy = drag.y - y;
    if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
    if (drag.moved && game.status === "playing") {
      hideHudAway();
      game.panBy(dx, dy);
      drag.x = x;
      drag.y = y;
      game.ghost = null;
      return;
    }
  }
  updateGhost(x, y);
});

canvas.addEventListener("pointerup", (ev) => {
  const { x, y } = canvasPos(ev);
  if (drag && drag.id === ev.pointerId) {
    const wasPan = drag.moved;
    if (!wasPan && game.status === "playing" && !game.hosted) {
      const cell = game.screenToCell(x, y);
      if (cell) {
        game.tryBuildPlayer(game.buildPick, cell.col, cell.row);
        setStatus(game.message);
        syncUi();
        showHudControls();
      }
    } else if (wasPan) {
      scheduleShowHud(850);
    } else {
      showHudControls();
    }
    drag = null;
  }
  updateGhost(x, y);
});

canvas.addEventListener("pointerleave", () => {
  game.ghost = null;
});

/**
 * Wheel on canvas or stage (HUD is pointer-events:none except fabs).
 * @param {WheelEvent} ev
 */
function onWheelPan(ev) {
  if (game.status !== "playing") return;
  // Don't steal scroll when over page chrome outside stage
  ev.preventDefault();
  hideHudAway();
  // Prefer pixel deltas; fall back for line-mode mice
  const scale = ev.deltaMode === 1 ? 16 : ev.deltaMode === 2 ? game.viewMapH : 1;
  let dx = ev.deltaX * scale;
  let dy = ev.deltaY * scale;
  // Shift+wheel or trackpad horizontal: also allow vertical wheel to pan X when shift held
  if (ev.shiftKey && Math.abs(dx) < 0.5) {
    dx = dy;
    dy = 0;
  }
  game.panBy(dx, dy);
  scheduleShowHud(900);
}

// Listen on stage so wheel works over transparent HUD regions too (once, not canvas+stage).
stageEl?.addEventListener("wheel", onWheelPan, { passive: false });

btnStart.addEventListener("click", async () => {
  await audio.unlock();
  endFanfare = false;
  scoutIdx = 0;
  if (game.status === "ready" || game.status === "won" || game.status === "lost") {
    const keepHost = game.hosted;
    const keepCount = game.playerCount;
    game.setPlayerCount(keepCount);
    game.start();
    if (keepHost) game.setHosted(true);
    setStatus(game.message);
  }
  syncUi();
  showHudControls();
  requestAnimationFrame(() => fitViewport());
});

btnRaid.addEventListener("click", async () => {
  await audio.unlock();
  game.tryRaid();
  setStatus(game.message);
  syncUi();
  showHudControls();
});

async function toggleHost() {
  await audio.unlock();
  game.setHosted();
  setStatus(game.message, game.hosted ? "warn" : "");
  syncUi();
  showHudControls();
}

btnHost?.addEventListener("click", () => toggleHost());
btnHostDock?.addEventListener("click", () => toggleHost());

btnHome?.addEventListener("click", async () => {
  await audio.unlock();
  game.centerOnSide(game.you);
  game.camFollow = true;
  setStatus("鏡頭回到本方營地");
  showHudControls();
});

btnScout?.addEventListener("click", async () => {
  await audio.unlock();
  const foes = game.factions.filter((f) => f.id !== game.you && f.alive);
  if (!foes.length) {
    setStatus("沒有其他存活陣營");
    return;
  }
  scoutIdx = scoutIdx % foes.length;
  const target = foes[scoutIdx];
  scoutIdx += 1;
  game.centerOnSide(target.id);
  game.camFollow = false;
  setStatus(`偵查：${target.name}`);
  showHudControls();
});

btnMute?.addEventListener("click", () => {
  const on = !audio.enabled;
  audio.setEnabled(on);
  btnMute.textContent = on ? "聲" : "靜";
  btnMute.title = on ? "音效開" : "音效關";
  btnMute.setAttribute("aria-label", on ? "音效開" : "音效關");
  btnMute.setAttribute("aria-pressed", on ? "true" : "false");
  showHudControls();
});

hudPeek?.addEventListener("click", () => {
  showHudControls();
});

hudPlay?.addEventListener(
  "pointerdown",
  () => {
    showHudControls();
  },
  true,
);

for (const btn of buildBtns) {
  btn.addEventListener("click", async () => {
    await audio.unlock();
    const kind = /** @type {import('./game.js').BuildingKind} */ (btn.dataset.build);
    game.setBuildPick(kind);
    setStatus(`選建設：${BUILDINGS[kind].name}（${BUILDINGS[kind].blurb}）`);
    syncUi();
    showHudControls();
  });
}

for (const btn of countBtns) {
  btn.addEventListener("click", async () => {
    await audio.unlock();
    const n = /** @type {2|3|4} */ (Number(btn.dataset.count));
    game.setPlayerCount(n);
    setStatus(game.message);
    syncUi();
  });
}

function frame(ts) {
  if (!running) return;
  const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0);
  lastTs = ts;
  const events = game.tick(dt);
  handleEvents(events);
  if (game.message) {
    setStatus(
      game.message,
      game.status === "won" ? "win" : game.status === "lost" ? "lose" : game.hosted ? "warn" : "",
    );
  }
  syncUi();
  draw();
  requestAnimationFrame(frame);
}

fitViewport();
window.addEventListener("resize", () => {
  fitViewport();
});
if (window.visualViewport) {
  window.visualViewport.addEventListener("resize", () => fitViewport());
}
const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => fitViewport()) : null;
ro?.observe(document.documentElement);
if (stageEl) ro?.observe(stageEl);

syncUi();
setStatus(game.message);
requestAnimationFrame(frame);
