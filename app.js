import { preloadAssets } from "./assets.js";
import { SandAudio } from "./audio.js";
import {
  BUILDINGS,
  PLAYER_GOALS,
  RAID_INTENTS,
  SandFrontGame,
  VIEW_H_MAX,
  VIEW_H_MIN,
  VIEW_W_MAX,
  VIEW_W_MIN,
} from "./game.js";
import { ICO, iconWithCost } from "./icons.js";
import {
  drawBackground,
  drawBanner,
  drawBoom,
  drawBuilding,
  drawGhost,
  drawAttackTargetLines,
  drawHudChrome,
  drawParticle,
  drawProduction,
  drawShot,
  drawUnit,
  hitMinimap,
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
const hudResult = document.getElementById("hud-result");
const resultTitle = document.getElementById("result-title");
const resultBody = document.getElementById("result-body");
const resultHint = document.getElementById("result-hint");
const hudPlay = document.getElementById("hud-play");
const hudPeek = /** @type {HTMLButtonElement} */ (document.getElementById("hud-peek"));
const btnStart = /** @type {HTMLButtonElement} */ (document.getElementById("btn-start"));
const btnNewGame = /** @type {HTMLButtonElement} */ (document.getElementById("btn-newgame"));
const btnRaid = /** @type {HTMLButtonElement} */ (document.getElementById("btn-raid"));
const btnHost = /** @type {HTMLButtonElement} */ (document.getElementById("btn-host"));
const btnHostDock = /** @type {HTMLButtonElement} */ (document.getElementById("btn-host-dock"));
const btnHome = /** @type {HTMLButtonElement} */ (document.getElementById("btn-home"));
const btnScout = /** @type {HTMLButtonElement} */ (document.getElementById("btn-scout"));
const btnMute = /** @type {HTMLButtonElement} */ (document.getElementById("btn-mute"));
const btnPause = /** @type {HTMLButtonElement} */ (document.getElementById("btn-pause"));
const buildBtns = /** @type {NodeListOf<HTMLButtonElement>} */ (
  document.querySelectorAll("[data-build]")
);
const intentBtns = /** @type {NodeListOf<HTMLButtonElement>} */ (
  document.querySelectorAll("[data-intent]")
);
const goalBtns = /** @type {NodeListOf<HTMLButtonElement>} */ (
  document.querySelectorAll("[data-goal]")
);
const countBtns = /** @type {NodeListOf<HTMLButtonElement>} */ (
  document.querySelectorAll("[data-count]")
);

/** @type {Record<string, () => string>} */
const BUILD_ICO = {
  pad: ICO.pad,
  turret: ICO.turret,
  silo: ICO.silo,
  extractor: ICO.extractor,
  barracks: ICO.barracks,
};

/** @type {Record<string, () => string>} */
const INTENT_ICO = {
  assault: ICO.assault,
  intercept: ICO.intercept,
  scout: ICO.scout,
  air: ICO.air,
};

/** @type {Record<string, () => string>} */
const GOAL_ICO = {
  explore: ICO.explore,
  attack: ICO.attack,
  defend: ICO.defend,
};

let lastTs = 0;
let running = true;
let endFanfare = false;
let scoutIdx = 0;
/** After win／lose: setup modal only via「開新局」or 60s timeout */
let showSetupLobby = false;
/** @type {ReturnType<typeof setTimeout> | null} */
let endSetupTimer = null;
let endSetupDeadline = 0;
/** @type {'won'|'lost'|null} */
let endStatusArmed = null;

const END_SETUP_DELAY_MS = 60_000;

function clearEndSetupTimer() {
  if (endSetupTimer != null) {
    clearTimeout(endSetupTimer);
    endSetupTimer = null;
  }
  endSetupDeadline = 0;
}

function openSetupFromResult() {
  if (showSetupLobby) return;
  if (game.status !== "won" && game.status !== "lost") return;
  clearEndSetupTimer();
  showSetupLobby = true;
  syncUi();
}

function armEndSetupTimer() {
  clearEndSetupTimer();
  endSetupDeadline = performance.now() + END_SETUP_DELAY_MS;
  endSetupTimer = setTimeout(() => {
    endSetupTimer = null;
    openSetupFromResult();
  }, END_SETUP_DELAY_MS);
}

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

/** @type {{ id: number, x: number, y: number, moved: boolean, minimap: boolean } | null} */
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

/**
 * Avoid rewriting innerHTML every frame — that can cancel clicks
 * (pointerdown target removed before click).
 * @param {HTMLElement | null} el
 * @param {string} key
 * @param {string} html
 */
function setIconHtml(el, key, html) {
  if (!el) return;
  if (el.dataset.icoKey === key) return;
  el.dataset.icoKey = key;
  el.innerHTML = html;
}

function syncHostButtons() {
  for (const btn of [btnHost, btnHostDock]) {
    if (!btn) continue;
    const on = game.hosted;
    setIconHtml(btn, on ? "host-off" : "host", on ? ICO.hostOff() : ICO.host());
    btn.classList.toggle("is-active", on);
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    const label = on ? "取消託管" : "託管 AI";
    btn.title = label;
    btn.setAttribute("aria-label", label);
  }
}

function syncMuteButton() {
  if (!btnMute) return;
  const on = audio.enabled;
  setIconHtml(btnMute, on ? "sound-on" : "sound-off", on ? ICO.soundOn() : ICO.soundOff());
  btnMute.classList.toggle("is-muted", !on);
  btnMute.title = on ? "音效開" : "音效關";
  btnMute.setAttribute("aria-label", on ? "音效開" : "音效關");
  btnMute.setAttribute("aria-pressed", on ? "true" : "false");
}

function syncResultPanel() {
  if (!resultTitle || !resultBody) return;
  const won = game.status === "won";
  const alive = game.factions.filter((f) => f.alive).length;
  resultTitle.textContent = won ? "戰線勝利" : "戰線失守";
  resultBody.textContent = [
    `分數 ${game.score}`,
    `出擊 ${game.raids} · 香料 ${Math.floor(game.spice)}`,
    `存活 ${alive}/${game.playerCount} 方`,
    game.message || (won ? "最後屹立的指揮部" : "指揮部已陷"),
  ].join("\n");
  if (resultHint) {
    if (endSetupDeadline > 0) {
      const sec = Math.max(0, Math.ceil((endSetupDeadline - performance.now()) / 1000));
      resultHint.textContent = `${sec} 秒後開啟新局設定，或按下方開新局`;
    } else {
      resultHint.textContent = "按下方開新局以選擇人數並開戰";
    }
  }
}

function syncUi() {
  const playing = game.status === "playing";
  const ended = game.status === "won" || game.status === "lost";
  if (playing || game.status === "ready") {
    showSetupLobby = false;
    clearEndSetupTimer();
    endStatusArmed = null;
  }

  // Arm 60s → setup modal once when result first appears
  if (ended && !showSetupLobby && endStatusArmed !== game.status) {
    endStatusArmed = /** @type {'won'|'lost'} */ (game.status);
    armEndSetupTimer();
  }

  const showReady = game.status === "ready" || (ended && showSetupLobby);
  const showResult = ended && !showSetupLobby;

  hudReady?.classList.toggle("is-hidden", !showReady);
  hudResult?.classList.toggle("is-hidden", !showResult);
  hudPlay?.classList.toggle("is-hidden", !playing);
  // inert: no focus／click／tooltip while opacity-0 (CSS alone can't stop .fab hit-testing)
  if (hudReady) {
    hudReady.inert = !showReady;
    hudReady.setAttribute("aria-hidden", showReady ? "false" : "true");
  }
  if (hudResult) {
    hudResult.inert = !showResult;
    hudResult.setAttribute("aria-hidden", showResult ? "false" : "true");
  }
  if (hudPlay) {
    hudPlay.inert = !playing;
    hudPlay.setAttribute("aria-hidden", playing ? "false" : "true");
  }
  if (!playing) {
    clearHudTimers();
    hudPlay?.classList.remove("is-away", "is-dim");
    if (hudPeek) hudPeek.hidden = true;
  }

  if (showResult) syncResultPanel();

  if (showReady) {
    setIconHtml(btnStart, ended ? "replay" : "play", ended ? ICO.replay() : ICO.play());
    btnStart.title = ended ? (game.status === "won" ? "再來一局" : "再試一局") : "開戰";
    btnStart.setAttribute("aria-label", btnStart.title);
    btnStart.disabled = false;
  } else {
    setIconHtml(btnStart, "play", ICO.play());
    btnStart.disabled = true;
  }

  const cost = game.raidCost();
  const intentMeta = RAID_INTENTS[game.raidIntent];
  const prod = game.factions[game.you]?.produce;
  const prodLeft = prod ? Math.ceil(prod.t) : 0;
  setIconHtml(
    btnRaid,
    prod ? `raid:p${prodLeft}` : `raid:${cost}`,
    prod ? iconWithCost(ICO.raid(), prodLeft) : iconWithCost(ICO.raid(), cost),
  );
  btnRaid.disabled = game.hosted || !game.canRaid();
  btnRaid.title = prod
    ? `${RAID_INTENTS[prod.intent].name}生產中 ${prod.t.toFixed(1)}s`
    : `${intentMeta.name}（${cost} 香料·${game.produceTime(game.you, game.raidIntent).toFixed(1)}s）· ${intentMeta.blurb}`;
  btnRaid.setAttribute(
    "aria-label",
    prod
      ? `生產中 ${prod.t.toFixed(1)} 秒`
      : `${intentMeta.name}，${cost} 香料，生產 ${game.produceTime(game.you, game.raidIntent).toFixed(1)} 秒`,
  );

  syncHostButtons();
  syncMuteButton();

  if (btnPause) {
    const paused = playing && game.paused;
    setIconHtml(btnPause, paused ? "resume" : "pause", paused ? ICO.resume() : ICO.pause());
    btnPause.disabled = !playing;
    btnPause.classList.toggle("is-active", paused);
    btnPause.title = paused ? "繼續" : "暫停";
    btnPause.setAttribute("aria-label", paused ? "繼續" : "暫停");
    btnPause.setAttribute("aria-pressed", paused ? "true" : "false");
  }

  if (btnHome) {
    setIconHtml(btnHome, "home", ICO.home());
    btnHome.disabled = !playing;
  }
  if (btnScout) {
    setIconHtml(btnScout, "locate", ICO.locate());
    btnScout.disabled = !playing;
  }
  if (hudPeek) setIconHtml(hudPeek, "more", ICO.more());

  for (const btn of countBtns) {
    const n = Number(btn.dataset.count);
    setIconHtml(btn, `n:${n}`, ICO.players(n));
    btn.classList.toggle("is-active", game.playerCount === n);
    btn.disabled = playing;
  }

  for (const btn of buildBtns) {
    const kind = /** @type {import('./game.js').BuildingKind} */ (btn.dataset.build);
    const def = BUILDINGS[kind];
    const ico = BUILD_ICO[kind] || ICO.turret;
    btn.classList.toggle("is-active", !game.hosted && game.buildPick === kind);
    btn.disabled = !playing || game.hosted;
    setIconHtml(btn, `b:${kind}:${def.cost}`, iconWithCost(ico(), def.cost));
    btn.title = `${def.name}（${def.cost}·${def.buildTime}s）· ${def.blurb}`;
    btn.setAttribute("aria-label", `${def.name}，${def.cost} 香料`);
  }

  for (const btn of intentBtns) {
    const intent = /** @type {import('./game.js').RaidIntent} */ (btn.dataset.intent);
    const meta = RAID_INTENTS[intent];
    const ico = INTENT_ICO[intent] || ICO.assault;
    setIconHtml(btn, `i:${intent}`, ico());
    btn.classList.toggle("is-active", game.raidIntent === intent);
    btn.disabled = !playing || game.hosted;
    btn.title = `${meta.name}· ${meta.blurb}`;
    btn.setAttribute("aria-label", meta.name);
  }

  for (const btn of goalBtns) {
    const goal = /** @type {import('./game.js').PlayerGoal} */ (btn.dataset.goal);
    const meta = PLAYER_GOALS[goal];
    const ico = GOAL_ICO[goal] || ICO.attack;
    setIconHtml(btn, `g:${goal}`, ico());
    btn.classList.toggle("is-active", game.playerGoal === goal);
    // Strategy stays player-directed even while logistics is hosted (TD commander seat).
    btn.disabled = !playing;
    btn.title = meta ? `${meta.name}· ${meta.blurb}` : goal;
    btn.setAttribute("aria-label", meta?.name ?? goal);
  }

  const builds = document.querySelector(".dock-builds");
  const intents = document.querySelector(".dock-intents");
  const goals = document.querySelector(".dock-goals");
  if (builds instanceof HTMLElement) {
    builds.style.opacity = game.hosted && playing ? "0.35" : "";
  }
  if (intents instanceof HTMLElement) {
    intents.style.opacity = game.hosted && playing ? "0.35" : "";
  }
  if (goals instanceof HTMLElement) {
    goals.style.opacity = "";
  }
}

function handleEvents(events) {
  for (const e of events) {
    if (e.type === "shoot") {
      if (e.source === "missile") audio.shoot("missile");
      else if (e.source === "air") audio.shoot("air");
      else audio.shoot(e.source === "turret" ? "turret" : "unit");
    } else if (e.type === "hit") audio.hit();
    else if (e.type === "explode") {
      const scale =
        e.kind === "hq" ? "hq" : e.scale === "unit" ? "unit" : "building";
      audio.explode(scale);
    } else if (e.type === "build") audio.build();
    else if (e.type === "produce") audio.build();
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
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#2a2118";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  if (game.shake > 0) {
    ctx.translate((Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4);
  }
  drawBackground(ctx, game);
  drawGhost(ctx, game);
  withCamera(ctx, game, () => {
    // Particles under units for dust／smoke depth
    for (const p of game.particles) {
      if (p.kind !== "dust" && p.kind !== "smoke") continue;
      if (!inView(p.x, p.y)) continue;
      if (!game.isWorldRevealed(p.x, p.y)) continue;
      drawParticle(ctx, p);
    }
    // Floors under solid facilities
    for (const b of game.buildings) {
      if (b.kind !== "pad") continue;
      if (!inView(b.x, b.y)) continue;
      if (b.side !== game.you && !game.isWorldRevealed(b.x, b.y)) continue;
      drawBuilding(ctx, b, game);
    }
    for (const b of game.buildings) {
      if (b.kind === "pad") continue;
      if (!inView(b.x, b.y)) continue;
      if (b.side !== game.you && !game.isWorldRevealed(b.x, b.y)) continue;
      drawBuilding(ctx, b, game);
    }
    drawProduction(ctx, game);
    drawAttackTargetLines(ctx, game);
    // Ground first, flyers on top
    for (const u of game.units) {
      if (u.domain === "air") continue;
      if (!inView(u.x, u.y)) continue;
      if (u.side !== game.you && !game.isWorldRevealed(u.x, u.y)) continue;
      drawUnit(ctx, u, game);
    }
    for (const u of game.units) {
      if (u.domain !== "air") continue;
      if (!inView(u.x, u.y)) continue;
      if (u.side !== game.you && !game.isWorldRevealed(u.x, u.y)) continue;
      drawUnit(ctx, u, game);
    }
    for (const s of game.shots) {
      if (!inView(s.x, s.y)) continue;
      if (!game.isWorldRevealed(s.x, s.y)) continue;
      drawShot(ctx, s);
    }
    for (const p of game.particles) {
      if (p.kind === "dust" || p.kind === "smoke") continue;
      if (!inView(p.x, p.y)) continue;
      if (!game.isWorldRevealed(p.x, p.y)) continue;
      drawParticle(ctx, p);
    }
    for (const b of game.booms) {
      if (!inView(b.x, b.y)) continue;
      if (!game.isWorldRevealed(b.x, b.y)) continue;
      drawBoom(ctx, b);
    }
  });
  ctx.restore();

  // After shake — keep spice／score readable inside rounded stage clip
  drawHudChrome(ctx, game);

  if (game.status === "ready") {
    drawBanner(
      ctx,
      game,
      "沙丘戰線",
      `${game.playerCount} 方 · 大地圖隨機陣地` + (game.hosted ? " · 託管" : ""),
    );
  } else if (game.status === "won" || game.status === "lost") {
    // Dim only — copy lives in result／setup panels so they aren't covered
    drawBanner(ctx, game, "", "");
  } else if (game.paused) {
    drawBanner(ctx, game, "暫停", "空白鍵或暫停鈕繼續");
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
  if (hitMinimap(sx, sy, game)) {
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

/**
 * @param {number} sx
 * @param {number} sy
 */
function jumpCameraFromMinimap(sx, sy) {
  const hit = hitMinimap(sx, sy, game);
  if (!hit || game.status !== "playing") return false;
  game.centerOnWorld(hit.wx, hit.wy);
  game.ghost = null;
  return true;
}

canvas.addEventListener("pointerdown", async (ev) => {
  await audio.unlock();
  const { x, y } = canvasPos(ev);
  const onMini = !!hitMinimap(x, y, game);
  drag = { id: ev.pointerId, x, y, moved: false, minimap: onMini };
  if (onMini && jumpCameraFromMinimap(x, y)) {
    hideHudAway();
    setStatus("小地圖跳轉");
  }
  try {
    canvas.setPointerCapture(ev.pointerId);
  } catch {
    /* ignore */
  }
});

canvas.addEventListener("pointermove", (ev) => {
  const { x, y } = canvasPos(ev);
  if (drag && drag.id === ev.pointerId) {
    if (drag.minimap) {
      if (jumpCameraFromMinimap(x, y)) {
        drag.moved = true;
        hideHudAway();
      }
      return;
    }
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
    const wasMini = drag.minimap;
    if (wasMini) {
      scheduleShowHud(850);
    } else if (!wasPan && game.status === "playing") {
      if (!hitMinimap(x, y, game)) {
        const cell = game.screenToCell(x, y);
        if (cell) {
          // Unit selection — works in both manual and hosted modes
          const w = game.screenToWorld(x, y);
          const unit = game.unitAtWorldPos(w.x, w.y);
          if (unit) {
            game.selectUnit(unit.side, unit.id);
            const name = game.factions[unit.side]?.name ?? "部隊";
            setStatus(`追蹤：${name}`);
            showHudControls();
          } else if (!game.hosted) {
            // Empty ground: clear camera focus, then build
            game.clearCamFocus();
            game.tryBuildPlayer(game.buildPick, cell.col, cell.row);
            setStatus(game.message);
            syncUi();
            showHudControls();
          } else {
            // Hosted mode: click on empty ground cancels unit tracking
            game.clearCamFocus();
            setStatus("取消追蹤");
            showHudControls();
          }
        }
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

btnNewGame?.addEventListener("click", async () => {
  await audio.unlock();
  openSetupFromResult();
});

btnStart.addEventListener("click", async () => {
  await audio.unlock();
  endFanfare = false;
  scoutIdx = 0;
  showSetupLobby = false;
  clearEndSetupTimer();
  endStatusArmed = null;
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
  // Only jump to enemy sites already in sticky intel — no fog cheat
  const known = game.buildings.filter(
    (b) =>
      b.side !== game.you &&
      game.factions[b.side]?.alive &&
      game.isWorldRevealed(b.x, b.y),
  );
  if (!known.length) {
    setStatus("尚未發現敵營——派出偵查／部隊探路");
    showHudControls();
    return;
  }
  scoutIdx = scoutIdx % known.length;
  const target = known[scoutIdx];
  scoutIdx += 1;
  game.centerOnWorld(target.x, target.y);
  game.camFollow = false;
  const name = game.factions[target.side]?.name ?? "敵營";
  setStatus(`已探地：${name}`);
  showHudControls();
});

btnMute?.addEventListener("click", (ev) => {
  ev.stopPropagation();
  audio.setEnabled(!audio.enabled);
  if (btnMute) delete btnMute.dataset.icoKey;
  syncMuteButton();
  showHudControls();
});

btnPause?.addEventListener("click", async (ev) => {
  ev.stopPropagation();
  await audio.unlock();
  game.togglePause();
  setStatus(game.message, game.paused ? "warn" : "");
  syncUi();
  showHudControls();
});

window.addEventListener("keydown", (ev) => {
  if (ev.code !== "Space" && ev.key !== "p" && ev.key !== "P") return;
  const t = ev.target;
  if (t instanceof HTMLElement) {
    const tag = t.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || t.isContentEditable) return;
  }
  if (game.status !== "playing") return;
  ev.preventDefault();
  game.togglePause();
  setStatus(game.message, game.paused ? "warn" : "");
  syncUi();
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

for (const btn of intentBtns) {
  btn.addEventListener("click", async () => {
    await audio.unlock();
    const intent = /** @type {import('./game.js').RaidIntent} */ (btn.dataset.intent);
    game.setRaidIntent(intent);
    setStatus(game.message);
    syncUi();
    showHudControls();
  });
}

for (const btn of goalBtns) {
  btn.addEventListener("click", async () => {
    await audio.unlock();
    const goal = /** @type {import('./game.js').PlayerGoal} */ (btn.dataset.goal);
    game.setPlayerGoal(goal);
    setStatus(game.message);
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
      game.status === "won"
        ? "win"
        : game.status === "lost"
          ? "lose"
          : game.paused || game.hosted
            ? "warn"
            : "",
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

preloadAssets();
void audio.preload();
syncUi();
setStatus(game.message);
requestAnimationFrame(frame);
