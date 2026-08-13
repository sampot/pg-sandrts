/**
 * 沙丘戰線 — free-layout tower defense (not full RTS).
 * Large scrolling desert; 2–4 factions; HQ destroyed = eliminate (chess-like).
 */

/** Default／legacy viewport (mobile baseline); runtime uses game.viewW／viewH */
export const W = 360;
export const H = 520;
export const HUD_H = 36;
export const MAP_TOP = HUD_H;
export const VIEW_W_MIN = 300;
export const VIEW_H_MIN = 360;
export const VIEW_W_MAX = 1100;
export const VIEW_H_MAX = 900;
/** World grid — much larger than one screen */
export const CELL = 28;
export const COLS = 56;
export const ROWS = 56;
export const WORLD_W = COLS * CELL;
export const WORLD_H = ROWS * CELL;
/** Collision radii — match drawn hull (~cell-sized, slightly under one tile) */
export const TANK_R = 11;
export const SCOUT_R = 9;
/** Extra gap so hulls don't kiss／z-fight */
export const UNIT_GAP = 2.5;
/** Orthogonal neighbors (spawn／sortie helpers) */
const ORTHO = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
/** 8-connected neighbors for ground pathfinding／movement */
const NEIGH8 = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];
/** @deprecated use game.viewMapH */
export const VIEW_MAP_H = H - HUD_H;
/** Territory footprint (cells) */
export const ZONE = 8;

/**
 * @typedef {'hq'|'extractor'|'turret'|'silo'|'barracks'|'pad'} BuildingKind
 * @typedef {'assault'|'intercept'|'scout'|'air'} RaidIntent
 * @typedef {'ground'|'air'} UnitDomain
 * @typedef {'rock'|'mesa'|'crater'} ObstacleKind
 * @typedef {'turtle'|'rusher'|'balanced'} AiPersonality
 * @typedef {'scout'|'muster'|'strike'|'defend'|'recover'} CmdStance
 * @typedef {'rally'|'strike'|'guard'|'scout'} UnitDirectiveKind
 * @typedef {number} Side
 * @typedef {{
 *   id: number, side: Side, kind: BuildingKind,
 *   col: number, row: number, x: number, y: number,
 *   hp: number, maxHp: number, cool: number, flash: number,
 *   aim: number, muzzle: number, spin: number,
 *   buildLeft: number, buildMax: number,
 * }} Building
 * @typedef {{
 *   intent: RaidIntent, t: number, maxT: number,
 *   col: number, row: number,
 * }} UnitOrder
 * @typedef {{ col: number, row: number }} PathCell
 * @typedef {{
 *   kind: UnitDirectiveKind,
 *   x: number, y: number,
 *   targetId: number | null,
 *   targetKind: 'unit'|'building'|null,
 *   wave: number,
 * }} UnitDirective
 * @typedef {{
 *   stance: CmdStance,
 *   stanceT: number,
 *   replanT: number,
 *   objectiveId: number | null,
 *   rallyX: number, rallyY: number,
 *   musterNeed: number,
 *   musterWait: number,
 *   forceTimeout: number,
 *   waveGapT: number,
 *   waveIds: number[],
 *   waveSerial: number,
 *   approachX: number, approachY: number, approachActive: boolean,
 *   approachSign: number,
 *   pendingStrikeObjId: number | null,
 *   pendingStrikeWave: number,
 *   consecFails: number,
 *   objFails: Record<number, number>,
 *   objCoolUntil: Record<number, number>,
 *   lastFailSide: number | null,
 *   reassessT: number,
 *   defendHoldT: number,
 *   adaptiveShift: boolean,
 *   adaptiveShiftT: number,
 * }} CommandBrain
 * @typedef {{
 *   id: number, side: Side, x: number, y: number,
 *   hp: number, maxHp: number, speed: number, dmg: number,
 *   range: number, cool: number, r: number, flash: number,
 *   targetId: number | null, targetKind: 'unit'|'building'|null,
 *   retargetT: number,
 *   directive: UnitDirective | null,
 *   dispatched: boolean,
 *   musterHold: boolean,
 *   intent: RaidIntent, vision: number, domain: UnitDomain,
 *   facing: number, aim: number, muzzle: number, dustT: number, bob: number,
 *   trackOff: number,
 *   path: PathCell[] | null, pathI: number, pathGc: number, pathGr: number,
 *   pathAge: number, stuckT: number, prevX: number, prevY: number,
 *   huntX: number, huntY: number, huntT: number,
 *   escapeCol: number, escapeRow: number, escapeT: number,
 *   graceT: number,
 *   lastFireT: number,
 *   moveAnchorX: number, moveAnchorY: number, moveAnchorT: number,
 *   guardFails: { x: number, y: number }[],
 *   guardPickN: number,
 * }} Unit
 * @typedef {{
 *   col: number, row: number, kind: ObstacleKind, variant: number,
 *   blobId: number,
 *   mask: number,
 * }} Obstacle
 * @typedef {{
 *   x: number, y: number, vx: number, vy: number,
 *   life: number, maxLife: number, dmg: number, side: Side, color: string,
 *   ang: number, kind: 'shell'|'missile',
 *   targetId: number | null, targetKind: 'unit'|'building'|null,
 *   speed: number, smokeT: number, source?: 'unit'|'turret'|'missile'|'air',
 * }} Shot
 * @typedef {{ x: number, y: number, t: number, maxT: number, r: number, kind: 'blast'|'hq' }} Boom
 * @typedef {{
 *   x: number, y: number, vx: number, vy: number,
 *   life: number, maxLife: number, color: string,
 *   kind: 'spark'|'smoke'|'dust'|'ember'|'muzzle'|'ring',
 *   size: number, rot: number, frame: number, smoke: 'white'|'orange'|'yellow',
 * }} Particle
 * @typedef {{
 *   id: Side, name: string, short: string,
 *   ink: string, inkDark: string, unit: string, shot: string,
 *   spice: number, raidCool: number, aiBuildT: number, aiRaidT: number,
 *   alive: boolean, human: boolean, personality: AiPersonality,
 *   produce: UnitOrder | null,
 *   brain: CommandBrain,
 *   fogSpiceEarned: number,
 *   foundBuildings: Set<number>,
 *   foundSpice: Set<string>,
 * }} Faction
 * @typedef {{ r0: number, r1: number, c0: number, c1: number }} Zone
 */

/** @type {Record<BuildingKind, { name: string, blurb: string, cost: number, hp: number, buildTime: number, color: string, color2: string }>} */
export const BUILDINGS = {
  hq: {
    name: "指揮部",
    blurb: "象將；被毀即出局，無法重建",
    cost: 999,
    hp: 380,
    buildTime: 0,
    color: "#c4a35a",
    color2: "#8a6a2e",
  },
  extractor: {
    name: "採收站",
    blurb: "產香料；建造約 5 秒；同區遞減，香料斑加成",
    cost: 40,
    hp: 90,
    buildTime: 5,
    color: "#d4a017",
    color2: "#9a7010",
  },
  turret: {
    name: "防禦塔",
    blurb: "近程對地；不打飛機；建造約 4 秒",
    cost: 55,
    hp: 110,
    buildTime: 4,
    color: "#5b8c5a",
    color2: "#3d623c",
  },
  silo: {
    name: "飛彈塔",
    blurb: "近程防空；只打飛機；建造約 7 秒",
    cost: 95,
    hp: 100,
    buildTime: 7,
    color: "#7c5cbf",
    color2: "#4a3480",
  },
  barracks: {
    name: "兵營",
    blurb: "降低出擊成本／冷卻／生產時間；建造約 6 秒",
    cost: 70,
    hp: 130,
    buildTime: 6,
    color: "#4a7c9b",
    color2: "#2f5268",
  },
  pad: {
    name: "地板",
    blurb: "已探索外側鋪設（約 2.5 秒）；須連通指揮部",
    cost: 22,
    hp: 55,
    buildTime: 2.5,
    color: "#a78b5a",
    color2: "#6b5530",
  },
};

/**
 * Chess-like strategic values for combat targeting (higher = more worth hitting).
 * Floors are walkable — treat them as low-value rim chaff unless nothing else is known.
 */
export const TARGET_VALUE = {
  hq: 100,
  silo: 30,
  barracks: 26,
  extractor: 24,
  turret: 22,
  pad: 3.5,
  unit: 18,
  unitAir: 22,
};

/** How often sortie AI re-scores targets while locked (seconds). */
const RETARGET_INTERVAL = 1.15;
/** New candidate must beat current score by this ratio to switch (anti-thrash). */
const RETARGET_SWITCH_RATIO = 0.82;
/** Softens pure nearest-target bias in score = (d + k) / value. */
const TARGET_DIST_BIAS = 40;

/** Explore rewards — shared by human＆AI (same spice／intel economy). */
const FOG_SPICE_PER_CELL = 0.32;
const FOG_SPICE_CAP = 52;
/** Income pulse period (seconds) — spice drain uses the same cadence. */
const SPICE_INCOME_PERIOD = 1.6;
/**
 * Map spice budget ≈ 10 minutes under full pressure.
 * Pressure ≈ one spice-patch extractor per seat (2–4 players).
 * cells × reserve / seats × period ≈ SPICE_MAP_DURATION_T.
 */
const SPICE_MAP_DURATION_T = 10 * 60;
/** Patch cells: 2p→16, 3p→18, 4p→20 (more seats → more contested spots). */
function spiceTargetCells(playerCount) {
  const n = Math.max(2, Math.min(4, playerCount | 0));
  return 12 + n * 2;
}
/** Per-cell harvest ticks for a given seat count. */
function spiceCellReserve(playerCount, cellCount = spiceTargetCells(playerCount)) {
  const n = Math.max(2, Math.min(4, playerCount | 0));
  const cells = Math.max(1, cellCount);
  return Math.max(
    1,
    Math.round((n * SPICE_MAP_DURATION_T) / SPICE_INCOME_PERIOD / cells),
  );
}
/** @type {Partial<Record<BuildingKind, number>>} */
const DISCOVER_BOUNTY = {
  hq: 20,
  barracks: 12,
  silo: 10,
  extractor: 9,
  turret: 6,
};
const SPICE_PATCH_BOUNTY = 11;

const STANCE_LABEL = {
  scout: "探索",
  muster: "調度",
  strike: "出擊",
  defend: "防守",
  recover: "整補",
};

/**
 * Short task tag drawn above a unit (待命／探索／攻擊…).
 * @param {Unit} u
 */
export function unitTaskLabel(u) {
  const k = u.directive?.kind;
  if (k === "strike" || u.dispatched) return "攻擊";
  if (k === "scout") return "探索";
  if (k === "guard" || k === "rally") {
    if (u.targetId != null) return "協防";
    return "待命";
  }
  if (u.intent === "scout") return "探索";
  if (u.intent === "air") return "空襲";
  return "待命";
}

/** Standby auto-defend leash from HQ (world px) */
const RALLY_LEASH = 78;
const GUARD_LEASH = 168;
/** Legacy rally arrive (unused for staging; kept for leftover rally orders) */
const RALLY_ARRIVE = 22;
const RALLY_MIN_HQ_DIST = CELL * 3.8;
const RALLY_IDEAL_HQ_DIST = CELL * 4.6;
const RALLY_SLOT_SPREAD = CELL * 0.92;
/** Max units committed in one command sortie */
const WAVE_MAX = 12;
/** Hard cap: mobile units per side (HQ／基地) */
const ARMY_MAX = 25;
/** Standby posts sit outside the pad rim */
const STANDBY_MIN_HQ_DIST = CELL * 2.6;
const STANDBY_IDEAL_HQ_DIST = CELL * 4.2;

/** Ground turret engagement (world px) — surface units only */
export const TURRET_RANGE = 104;
/** SAM silo: short-range anti-air only (world px) */
export const SILO_MIN_RANGE = 0;
export const SILO_MAX_RANGE = 150;

/** @type {Record<RaidIntent, { name: string, short: string, blurb: string, produceTime: number }>} */
export const RAID_INTENTS = {
  assault: { name: "襲營", short: "襲", blurb: "單輛坦克；指揮部旁生產", produceTime: 3.6 },
  intercept: { name: "攔截", short: "攔", blurb: "單輛高傷坦克；指揮部旁生產", produceTime: 3.6 },
  scout: { name: "偵查", short: "偵", blurb: "單輛探路；指揮部旁生產", produceTime: 2.8 },
  air: { name: "空襲", short: "空", blurb: "單架飛行；指揮部旁生產", produceTime: 4.8 },
};

/** Player-buildable kinds (HQ only from bootstrap). */
export const BUILDABLE = /** @type {BuildingKind[]} */ ([
  "pad",
  "turret",
  "silo",
  "extractor",
  "barracks",
]);

/** Display names／colors by seat (0 = you). */
export const FACTION_META = [
  { name: "綠洲", short: "綠", ink: "#2d6a4f", inkDark: "#1b4332", unit: "#3d8b6e", shot: "#7dd3a0" },
  { name: "赤沙", short: "赤", ink: "#9b2226", inkDark: "#6a1418", unit: "#b5453a", shot: "#f0a0a0" },
  { name: "蒼岩", short: "蒼", ink: "#1d4e89", inkDark: "#123055", unit: "#3a7ca5", shot: "#90caf9" },
  { name: "琥珀", short: "珀", ink: "#b45309", inkDark: "#7c3a06", unit: "#d97706", shot: "#fcd34d" },
];

/** @type {AiPersonality[]} */
const AI_POOL = ["turtle", "rusher", "balanced"];

const RAID_COST_BASE = 35;
const VISION_BUILD = 3.4 * CELL;
const VISION_UNIT = 2.6 * CELL;
const VISION_SCOUT = 4.4 * CELL;

/** Bootstrap buildings relative to zone origin (col,row offsets). Facilities never 8-adjacent. */
const BOOT_REL = [
  ["hq", 3, 3],
  ["extractor", 1, 1],
  ["extractor", 5, 5],
  ["turret", 1, 6],
  ["turret", 6, 1],
  ["barracks", 5, 3],
];

/** Extractor income by count index (0-based), then floor. */
const EXTRACT_YIELD = [7, 5, 3, 2, 1];

let _id = 1;
function nid() {
  return _id++;
}

/**
 * @param {number} col
 * @param {number} row
 */
export function cellCenter(col, row) {
  return {
    x: col * CELL + CELL / 2,
    y: row * CELL + CELL / 2,
  };
}

/**
 * World pixel → cell (not screen).
 * @param {number} wx
 * @param {number} wy
 */
export function worldToCell(wx, wy) {
  const col = Math.floor(wx / CELL);
  const row = Math.floor(wy / CELL);
  if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return null;
  return { col, row };
}

/** @deprecated use worldToCell + camera */
export function xyToCell(x, y) {
  return worldToCell(x, y - HUD_H);
}

/**
 * @param {Zone} z
 * @param {number} col
 * @param {number} row
 */
export function inZone(z, col, row) {
  return row >= z.r0 && row <= z.r1 && col >= z.c0 && col <= z.c1;
}

export class SandFrontGame {
  constructor() {
    /** @type {'ready'|'playing'|'won'|'lost'} */
    this.status = "ready";
    this.message = "選人數後開戰；指揮部被毀即出局";
    /** @type {2|3|4} */
    this.playerCount = 2;
    /** You always seat 0 */
    this.you = 0;
    /** @type {Faction[]} */
    this.factions = [];
    /** @type {Zone[]} */
    this.zones = [];
    this.score = 0;
    this.raids = 0;
    this.time = 0;
    this.incomeT = 0;
    /** Elapsed play time excluding pauses (seconds) */
    this.playTime = 0;
    /** 託管：seat 0 建設／出擊交由 AI */
    this.hosted = false;
    /** @type {BuildingKind} */
    this.buildPick = "turret";
    /** @type {RaidIntent} */
    this.raidIntent = "assault";
    /** @type {Building[]} */
    this.buildings = [];
    /** @type {Unit[]} */
    this.units = [];
    /** @type {Shot[]} */
    this.shots = [];
    /** @type {Boom[]} */
    this.booms = [];
    /** @type {Particle[]} */
    this.particles = [];
    /** @type {{ type: string, [k: string]: unknown }[]} */
    this.events = [];
    this.ghost = /** @type {{ col: number, row: number, ok: boolean } | null} */ (null);
    this.shake = 0;
    /** Camera top-left in world pixels (map area below HUD) */
    this.camX = 0;
    this.camY = 0;
    /** @deprecated auto-follow removed — camera only moves on explicit input or unit selection */
    this.camFollow = false;
    /** @type {{ side: Side, t: number } | null} */
    this.camTrack = null;
    /** Currently focused unit for camera follow／selection; null = none */
    this.camFocusUnit = /** @type {import('../game.js').Unit | null} */ (null);
    /** Logical viewport (grows with screen → wider FOV) */
    this.viewW = W;
    this.viewH = H;
    /** Per-faction sticky fog (COLS*ROWS, 1 = known). Human view uses intel[you]. */
    this.intel = /** @type {Uint8Array[]} */ ([new Uint8Array(COLS * ROWS)]);
    /** @deprecated alias of intel[you] — kept for older call sites */
    this.revealed = this.intel[0];
    /** Spice patch reserves: key `${c},${r}` → remaining harvest ticks */
    this.spiceLeft = /** @type {Map<string, number>} */ (new Map());
    /** @deprecated alias — prefer spiceLeft；kept for older call sites */
    this.spiceCells = this.spiceLeft;
    /** Max reserve per cell this match (for richness draw; scales with seats). */
    this.spiceCellMax = spiceCellReserve(2);
    /** Ground-blocking natural obstacles (not in bases) */
    this.blocked = new Uint8Array(COLS * ROWS);
    /** Solid buildings block ground tanks (1 = blocked) */
    this.struct = new Uint8Array(COLS * ROWS);
    /** Dynamic ground-unit cell occupant id (−1 empty) */
    this._occupy = new Int32Array(COLS * ROWS).fill(-1);
    /** Per-cell land owner (−1 = wild); zones＋鋪設地板 */
    this.claim = new Int8Array(COLS * ROWS).fill(-1);
    /** 1 = player-laid floor pad (vs bootstrap zone) — for draw */
    this.floorPad = new Uint8Array(COLS * ROWS);
    /** @type {Obstacle[]} */
    this.obstacles = [];
    /** Height field: 0 sand (walk), 1 rock shelf, 2 mesa plateau */
    this.height = new Uint8Array(COLS * ROWS);
    /** Material: 0 sand, 1 rock, 2 mesa, 3 crater (for bake／minimap) */
    this.terrainMat = new Uint8Array(COLS * ROWS);
    /** @deprecated alias of terrainMat for older callers */
    this.terrainKind = this.terrainMat;
    /** Baked sand＋cliffs＋fringe (HTMLCanvasElement | null) */
    this.terrainBake = /** @type {HTMLCanvasElement | null} */ (null);
    /** Short battle log lines for HUD */
    this.logLines = /** @type {string[]} */ ([]);
    /** Sim pause (camera still free) */
    this.paused = false;
    this._initFactions(2);
  }

  get viewMapH() {
    return Math.max(120, this.viewH - HUD_H);
  }

  /**
   * @param {number} w
   * @param {number} h
   */
  setViewport(w, h) {
    const vw = Math.round(Math.max(VIEW_W_MIN, Math.min(VIEW_W_MAX, w)));
    const vh = Math.round(Math.max(VIEW_H_MIN, Math.min(VIEW_H_MAX, h)));
    const cx = this.camX + this.viewW / 2;
    const cy = this.camY + this.viewMapH / 2;
    this.viewW = vw;
    this.viewH = vh;
    this.camX = cx - this.viewW / 2;
    this.camY = cy - this.viewMapH / 2;
    this.clampCam();
  }

  /** Compat: human spice */
  get spice() {
    return this.factions[this.you]?.spice ?? 0;
  }

  /** Compat HUD */
  get wave() {
    return this.raids;
  }

  /**
   * @param {2|3|4} n
   */
  setPlayerCount(n) {
    if (this.status === "playing") return;
    const c = /** @type {2|3|4} */ (Math.max(2, Math.min(4, n | 0)));
    this.playerCount = c;
    this._initFactions(c);
    this.message = `本局 ${c} 方混戰 · 你是${FACTION_META[0].name} · 指揮部＝將`;
  }

  /**
   * @param {RaidIntent} intent
   */
  setRaidIntent(intent) {
    if (!RAID_INTENTS[intent]) return;
    this.raidIntent = intent;
    const meta = RAID_INTENTS[intent];
    this.message = `生產車種：${meta.name}（${meta.blurb}）`;
  }

  /**
   * @param {AiPersonality} personality
   * @returns {CommandBrain}
   */
  _makeBrain(personality) {
    // TD-style waves: never musterNeed 1 (a solo sortie doesn't read as a wave).
    const musterNeed = personality === "turtle" ? 3 : 2;
    const forceTimeout = personality === "rusher" ? 22 : personality === "turtle" ? 36 : 28;
    return {
      stance: "scout",
      stanceT: 0,
      replanT: 0,
      objectiveId: null,
      rallyX: 0,
      rallyY: 0,
      musterNeed,
      musterWait: 0,
      forceTimeout,
      waveGapT: 0,
      waveIds: [],
      waveSerial: 0,
      approachX: 0,
      approachY: 0,
      approachActive: false,
      approachSign: Math.random() < 0.5 ? 1 : -1,
      pendingStrikeObjId: null,
      pendingStrikeWave: 0,
      consecFails: 0,
      objFails: {},
      objCoolUntil: {},
      lastFailSide: null,
      reassessT: 0,
      defendHoldT: 0,
      adaptiveShift: false,
      adaptiveShiftT: 0,
    };
  }

  /**
   * @param {2|3|4} n
   */
  _initFactions(n) {
    this.zones = [];
    this.factions = [];
    const pool = [...AI_POOL];
    for (let i = 0; i < n; i++) {
      const meta = FACTION_META[i];
      /** @type {AiPersonality} */
      let personality = "balanced";
      if (i > 0) {
        if (!pool.length) pool.push(...AI_POOL);
        const idx = Math.floor(Math.random() * pool.length);
        personality = /** @type {AiPersonality} */ (pool.splice(idx, 1)[0]);
      }
      this.factions.push({
        id: i,
        name: meta.name,
        short: meta.short,
        ink: meta.ink,
        inkDark: meta.inkDark,
        unit: meta.unit,
        shot: meta.shot,
        spice: 100,
        raidCool: 0,
        aiBuildT: 1.5 + i * 0.35,
        aiRaidT: 6 + i * 1.2,
        alive: true,
        human: i === 0,
        personality,
        produce: null,
      brain: this._makeBrain(personality),
      fogSpiceEarned: 0,
      foundBuildings: new Set(),
      foundSpice: new Set(),
      successScore: 0,
    });
    }
  }

  /**
   * Scatter faction territories far apart on the large map.
   * @param {number} n
   */
  _placeRandomZones(n) {
    const minDist = n === 2 ? 24 : n === 3 ? 20 : 17;
    const margin = 2;
    const maxC0 = COLS - ZONE - margin;
    const maxR0 = ROWS - ZONE - margin;
    /** @type {{ c0: number, r0: number, cx: number, cy: number }[]} */
    const placed = [];

    const tryPlace = () => {
      const c0 = margin + Math.floor(Math.random() * Math.max(1, maxC0 - margin));
      const r0 = margin + Math.floor(Math.random() * Math.max(1, maxR0 - margin));
      const cx = c0 + ZONE / 2;
      const cy = r0 + ZONE / 2;
      if (placed.every((p) => Math.hypot(p.cx - cx, p.cy - cy) >= minDist)) {
        placed.push({ c0, r0, cx, cy });
        return true;
      }
      return false;
    };

    for (let i = 0; i < 400 && placed.length < n; i++) tryPlace();

    if (placed.length < n) {
      placed.length = 0;
      const midC = COLS / 2;
      const midR = ROWS / 2;
      const rad = Math.min(COLS, ROWS) * 0.32;
      for (let i = 0; i < n; i++) {
        const a = (Math.PI * 2 * i) / n + Math.random() * 0.4;
        let c0 = Math.round(midC + Math.cos(a) * rad - ZONE / 2);
        let r0 = Math.round(midR + Math.sin(a) * rad - ZONE / 2);
        c0 = Math.max(margin, Math.min(maxC0, c0));
        r0 = Math.max(margin, Math.min(maxR0, r0));
        placed.push({ c0, r0, cx: c0 + ZONE / 2, cy: r0 + ZONE / 2 });
      }
    }

    this.zones = placed.map((p) => ({
      c0: p.c0,
      r0: p.r0,
      c1: p.c0 + ZONE - 1,
      r1: p.r0 + ZONE - 1,
    }));
  }

  _placeSpicePatches() {
    this.spiceLeft.clear();
    const seats = Math.max(2, Math.min(4, this.playerCount || 2));
    const want = spiceTargetCells(seats);
    const reserve = spiceCellReserve(seats, want);
    this.spiceCellMax = reserve;
    let guard = 0;
    while (this.spiceLeft.size < want && guard++ < 800) {
      const c = 2 + Math.floor(Math.random() * (COLS - 4));
      const r = 2 + Math.floor(Math.random() * (ROWS - 4));
      if (this.ownerAt(c, r) >= 0) continue;
      if (this.isCellBlocked(c, r)) continue;
      for (const [dc, dr] of [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ]) {
        const cc = c + dc;
        const rr = r + dr;
        if (cc < 0 || rr < 0 || cc >= COLS || rr >= ROWS) continue;
        if (this.ownerAt(cc, rr) >= 0 || this.isCellBlocked(cc, rr)) continue;
        this.spiceLeft.set(`${cc},${rr}`, reserve);
      }
    }
  }

  /**
   * Height-field desert: continuous shelves／mesas, then bake a seamless terrain layer.
   */
  _placeObstacles() {
    this._generateTerrain();
  }

  /** @param {number} col @param {number} row */
  _heightAt(col, row) {
    if (col < 0 || row < 0 || col >= COLS || row >= ROWS) return 0;
    return this.height[row * COLS + col] || 0;
  }

  /**
   * Clear a cell back to walkable sand (corridors／bases).
   * @param {number} c
   * @param {number} r
   */
  _clearTerrainCell(c, r) {
    if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return;
    const i = r * COLS + c;
    this.height[i] = 0;
    this.terrainMat[i] = 0;
    this.blocked[i] = 0;
  }

  _generateTerrain() {
    this.blocked = new Uint8Array(COLS * ROWS);
    this.height = new Uint8Array(COLS * ROWS);
    this.terrainMat = new Uint8Array(COLS * ROWS);
    this.terrainKind = this.terrainMat;
    this.obstacles = [];
    this.terrainBake = null;

    const seed = (Math.random() * 1e9) | 0;
    /** @type {Float32Array} */
    const field = new Float32Array(COLS * ROWS);

    // Layered noise continent
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const n =
          fbm2(c * 0.07, r * 0.07, seed) * 0.62 +
          fbm2(c * 0.16 + 20, r * 0.16, seed ^ 0x9e37) * 0.28 +
          fbm2(c * 0.33, r * 0.33, seed ^ 0x85eb) * 0.1;
        field[r * COLS + c] = n;
      }
    }

    // Ridges between bases — continuous mountain spines
    for (let i = 0; i < this.zones.length; i++) {
      for (let j = i + 1; j < this.zones.length; j++) {
        const a = this.zones[i];
        const b = this.zones[j];
        const ax = (a.c0 + a.c1) / 2;
        const ay = (a.r0 + a.r1) / 2;
        const bx = (b.c0 + b.c1) / 2;
        const by = (b.r0 + b.r1) / 2;
        const mx = (ax + bx) / 2;
        const my = (ay + by) / 2;
        const dx = bx - ax;
        const dy = by - ay;
        const len = Math.hypot(dx, dy) || 1;
        const px = -dy / len;
        const py = dx / len;
        const ridgeLen = 6 + ((Math.random() * 5) | 0);
        for (let k = -ridgeLen; k <= ridgeLen; k++) {
          const wobble = Math.sin(k * 0.55) * 1.1;
          const cx = mx + px * k + py * wobble;
          const cy = my + py * k - px * wobble;
          const c0 = Math.max(1, Math.floor(cx - 5));
          const c1 = Math.min(COLS - 2, Math.ceil(cx + 5));
          const r0 = Math.max(1, Math.floor(cy - 5));
          const r1 = Math.min(ROWS - 2, Math.ceil(cy + 5));
          for (let rr = r0; rr <= r1; rr++) {
            for (let cc = c0; cc <= c1; cc++) {
              const d = Math.hypot(cc - cx, rr - cy);
              if (d < 2.4) field[rr * COLS + cc] += (1 - d / 2.4) * 0.32;
              else if (d < 3.6) field[rr * COLS + cc] += (1 - d / 3.6) * 0.1;
            }
          }
        }
      }
    }

    // Threshold → height／material
    for (let i = 0; i < field.length; i++) {
      const c = i % COLS;
      const r = (i / COLS) | 0;
      if (c < 1 || r < 1 || c >= COLS - 1 || r >= ROWS - 1) continue;
      if (this.ownerAt(c, r) >= 0) continue;
      const v = field[i];
      if (v > 0.78) {
        this.height[i] = 2;
        this.terrainMat[i] = 2;
      } else if (v > 0.62) {
        this.height[i] = 1;
        this.terrainMat[i] = 1;
      }
    }

    // Morphological smooth: fill 1-cell holes inside shelves, shave lonely spikes
    const hCopy = new Uint8Array(this.height);
    for (let r = 1; r < ROWS - 1; r++) {
      for (let c = 1; c < COLS - 1; c++) {
        if (this.ownerAt(c, r) >= 0) continue;
        const i = r * COLS + c;
        let n1 = 0;
        for (const [dc, dr] of ORTHO) {
          if (hCopy[(r + dr) * COLS + (c + dc)] >= 1) n1++;
        }
        if (hCopy[i] === 0 && n1 >= 3) {
          this.height[i] = 1;
          this.terrainMat[i] = 1;
        } else if (hCopy[i] >= 1 && n1 === 0) {
          this.height[i] = 0;
          this.terrainMat[i] = 0;
        } else if (hCopy[i] === 2) {
          // Mesa only where supported by rock neighborhood
          let support = 0;
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              if (hCopy[(r + dr) * COLS + (c + dc)] >= 1) support++;
            }
          }
          if (support < 4) {
            this.height[i] = 1;
            this.terrainMat[i] = 1;
          }
        }
      }
    }

    // Crater bowls carved into shelves／sand (blocked depressions)
    const craterN = 5 + ((Math.random() * 4) | 0);
    for (let n = 0; n < craterN; n++) {
      const c0 = 4 + ((Math.random() * (COLS - 8)) | 0);
      const r0 = 4 + ((Math.random() * (ROWS - 8)) | 0);
      if (this.ownerAt(c0, r0) >= 0) continue;
      const rad = 1.6 + Math.random() * 1.8;
      for (let dr = -3; dr <= 3; dr++) {
        for (let dc = -3; dc <= 3; dc++) {
          const d = Math.hypot(dc, dr);
          if (d > rad) continue;
          const cc = c0 + dc;
          const rr = r0 + dr;
          if (cc < 1 || rr < 1 || cc >= COLS - 1 || rr >= ROWS - 1) continue;
          if (this.ownerAt(cc, rr) >= 0) continue;
          const i = rr * COLS + cc;
          this.height[i] = 1;
          this.terrainMat[i] = 3;
        }
      }
    }

    // Clear faction footprints
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (this.ownerAt(c, r) >= 0) this._clearTerrainCell(c, r);
      }
    }

    // Exit corridors from each base toward map center
    for (const z of this.zones) {
      const sx = Math.floor((z.c0 + z.c1) / 2);
      const sy = Math.floor((z.r0 + z.r1) / 2);
      const tx = Math.floor(COLS / 2);
      const ty = Math.floor(ROWS / 2);
      const steps = Math.max(Math.abs(tx - sx), Math.abs(ty - sy), 1);
      for (let s = 0; s <= steps; s++) {
        const c = Math.round(sx + ((tx - sx) * s) / steps);
        const r = Math.round(sy + ((ty - sy) * s) / steps);
        for (const [dc, dr] of [
          [0, 0],
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          this._clearTerrainCell(c + dc, r + dr);
        }
      }
    }

    this._syncBlockedFromHeight();
    this._ensureBaseConnectivity();
    this._syncBlockedFromHeight();
    this._rebuildObstaclesFromHeight();
    this._bakeTerrain();
  }

  _syncBlockedFromHeight() {
    for (let i = 0; i < this.height.length; i++) {
      this.blocked[i] = this.height[i] >= 1 ? 1 : 0;
    }
  }

  /** Compat list for minimap／logs — derived from height field. */
  _rebuildObstaclesFromHeight() {
    this.obstacles = [];
    const island = new Int32Array(COLS * ROWS).fill(-1);
    let blobSeq = 0;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const i = r * COLS + c;
        if (this.height[i] < 1 || island[i] >= 0) continue;
        const id = blobSeq++;
        const q = [i];
        island[i] = id;
        for (let qi = 0; qi < q.length; qi++) {
          const cur = q[qi];
          const cc = cur % COLS;
          const rr = (cur / COLS) | 0;
          for (const [dc, dr] of ORTHO) {
            const nc = cc + dc;
            const nr = rr + dr;
            if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS) continue;
            const ni = nr * COLS + nc;
            if (island[ni] >= 0 || this.height[ni] < 1) continue;
            island[ni] = id;
            q.push(ni);
          }
        }
      }
    }
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const i = r * COLS + c;
        if (this.height[i] < 1) continue;
        const m0 = this.terrainMat[i];
        const h0 = this.height[i];
        let mask = 0;
        if (this._heightAt(c, r - 1) >= 1) mask |= 1;
        if (this._heightAt(c + 1, r) >= 1) mask |= 2;
        if (this._heightAt(c, r + 1) >= 1) mask |= 4;
        if (this._heightAt(c - 1, r) >= 1) mask |= 8;
        this.obstacles.push({
          col: c,
          row: r,
          kind: /** @type {ObstacleKind} */ (m0 === 3 ? "crater" : h0 >= 2 ? "mesa" : "rock"),
          variant: (island[i] + c + r) & 3,
          blobId: island[i],
          mask,
        });
      }
    }
  }

  /**
   * Bake seamless sand＋shelf＋mesa＋fringe＋AO into one canvas (once per match).
   */
  _bakeTerrain() {
    this.terrainBake = null;
    if (typeof document === "undefined") return;
    const cnv = document.createElement("canvas");
    cnv.width = WORLD_W;
    cnv.height = WORLD_H;
    const ctx = cnv.getContext("2d");
    if (!ctx) return;

    // —— Sand bed ——
    const g = ctx.createLinearGradient(0, 0, 0, WORLD_H);
    g.addColorStop(0, "#c4a574");
    g.addColorStop(0.45, "#d2b48c");
    g.addColorStop(1, "#b8956a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);

    // Static dunes
    ctx.fillStyle = "rgba(140, 100, 60, 0.14)";
    for (let i = 0; i < 22; i++) {
      const y = (i * 97) % WORLD_H;
      const x0 = (i * 131) % WORLD_W;
      ctx.beginPath();
      ctx.moveTo(x0 - 80, y);
      ctx.quadraticCurveTo(x0 + 120, y - 34, x0 + 280, y + 8);
      ctx.quadraticCurveTo(x0 + 400, y + 38, x0 + 520, y);
      ctx.lineTo(x0 + 520, y + 48);
      ctx.lineTo(x0 - 80, y + 48);
      ctx.fill();
    }

    // Fine sand grain
    for (let i = 0; i < 2200; i++) {
      const x = hash2(i, 3) * WORLD_W;
      const y = hash2(i, 7) * WORLD_H;
      ctx.fillStyle = `rgba(90,60,30,${0.03 + hash2(i, 11) * 0.05})`;
      ctx.fillRect(x, y, 1.2, 1.2);
    }

    // —— Transition fringe (sand cells touching raised land) ——
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const i = r * COLS + c;
        if (this.height[i] >= 1) continue;
        let near = 0;
        for (const [dc, dr] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
          [1, 1],
          [1, -1],
          [-1, 1],
          [-1, -1],
        ]) {
          if (this._heightAt(c + dc, r + dr) >= 1) near++;
        }
        if (!near) continue;
        const x = c * CELL + CELL / 2;
        const y = r * CELL + CELL / 2;
        const rad = CELL * (0.42 + near * 0.06);
        const grd = ctx.createRadialGradient(x, y, 2, x, y, rad);
        grd.addColorStop(0, `rgba(110, 78, 42, ${0.22 + near * 0.04})`);
        grd.addColorStop(0.55, `rgba(130, 92, 50, ${0.12 + near * 0.02})`);
        grd.addColorStop(1, "rgba(130, 92, 50, 0)");
        ctx.fillStyle = grd;
        ctx.beginPath();
        ctx.arc(x, y, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // —— Soft under-glow of all raised land (blurs the sand seam) ——
    ctx.save();
    ctx.filter = "blur(4px)";
    ctx.globalAlpha = 0.55;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (this.height[r * COLS + c] < 1) continue;
        const crater = this.terrainMat[r * COLS + c] === 3;
        ctx.fillStyle = crater ? "#5a4030" : "#8a6a42";
        const pad = 5;
        ctx.fillRect(c * CELL - pad, r * CELL - pad, CELL + pad * 2, CELL + pad * 2);
      }
    }
    ctx.restore();

    // —— Contact AO on the sand side of cliffs ——
    ctx.fillStyle = "rgba(40, 24, 10, 0.28)";
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const h = this.height[r * COLS + c];
        if (h < 1) continue;
        const x = c * CELL;
        const y = r * CELL;
        if (this._heightAt(c, r + 1) < h) {
          const shade = ctx.createLinearGradient(0, y + CELL, 0, y + CELL + 10);
          shade.addColorStop(0, "rgba(30, 18, 8, 0.4)");
          shade.addColorStop(1, "rgba(30, 18, 8, 0)");
          ctx.fillStyle = shade;
          ctx.fillRect(x - 2, y + CELL, CELL + 4, 11);
        }
        if (this._heightAt(c + 1, r) < h) {
          const shade = ctx.createLinearGradient(x + CELL, 0, x + CELL + 8, 0);
          shade.addColorStop(0, "rgba(30, 18, 8, 0.32)");
          shade.addColorStop(1, "rgba(30, 18, 8, 0)");
          ctx.fillStyle = shade;
          ctx.fillRect(x + CELL, y - 1, 9, CELL + 2);
        }
        if (this._heightAt(c - 1, r) < h) {
          const shade = ctx.createLinearGradient(x, 0, x - 7, 0);
          shade.addColorStop(0, "rgba(30, 18, 8, 0.22)");
          shade.addColorStop(1, "rgba(30, 18, 8, 0)");
          ctx.fillStyle = shade;
          ctx.fillRect(x - 7, y - 1, 8, CELL + 2);
        }
      }
    }

    // —— Rock shelf bodies (height >= 1) ——
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const i = r * COLS + c;
        const h = this.height[i];
        if (h < 1) continue;
        const crater = this.terrainMat[i] === 3;
        const x = c * CELL;
        const y = r * CELL;
        const nH = this._heightAt(c, r - 1);
        const eH = this._heightAt(c + 1, r);
        const sH = this._heightAt(c, r + 1);
        const wH = this._heightAt(c - 1, r);

        // Merge fill — no inset when neighbor shares raised land
        if (crater) {
          ctx.fillStyle = "#4a3424";
          ctx.fillRect(x, y, CELL, CELL);
          ctx.fillStyle = "rgba(20, 12, 8, 0.35)";
          ctx.beginPath();
          ctx.ellipse(x + CELL / 2, y + CELL / 2 + 1, CELL * 0.38, CELL * 0.3, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = h >= 2 ? "#9a7848" : "#8a6a40";
          ctx.fillRect(x, y, CELL, CELL);
          // Subtle top grain
          ctx.fillStyle = "rgba(255, 230, 180, 0.06)";
          ctx.fillRect(x + 2, y + 2, CELL - 4, CELL * 0.35);
        }

        // Cliff faces where height drops
        const cliffH = h >= 2 ? 8 : 6;
        if (sH < h) {
          const cg = ctx.createLinearGradient(0, y + CELL, 0, y + CELL + cliffH);
          cg.addColorStop(0, h >= 2 ? "#6a4e2c" : "#5a4228");
          cg.addColorStop(1, "#3a2a18");
          ctx.fillStyle = cg;
          ctx.fillRect(x, y + CELL, CELL, cliffH);
        }
        if (eH < h) {
          ctx.fillStyle = "rgba(50, 34, 18, 0.75)";
          ctx.fillRect(x + CELL - 3, y + (sH < h ? 0 : 2), 3, CELL + (sH < h ? cliffH - 2 : 0));
        }
        if (wH < h) {
          ctx.fillStyle = "rgba(70, 50, 28, 0.35)";
          ctx.fillRect(x, y + 2, 2.5, CELL - 2);
        }
        if (nH < h && !crater) {
          ctx.fillStyle = "rgba(255, 236, 200, 0.22)";
          ctx.fillRect(x + 1, y, CELL - 2, 2.5);
        }
      }
    }

    // —— Mesa plateau caps (height >= 2) ——
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (this.height[r * COLS + c] < 2) continue;
        if (this.terrainMat[r * COLS + c] === 3) continue;
        const x = c * CELL;
        const y = r * CELL;
        const n = this._heightAt(c, r - 1) >= 2;
        const e = this._heightAt(c + 1, r) >= 2;
        const s = this._heightAt(c, r + 1) >= 2;
        const w = this._heightAt(c - 1, r) >= 2;
        ctx.fillStyle = "#c4a66a";
        ctx.fillRect(x, y, CELL, CELL);
        ctx.fillStyle = "rgba(90, 60, 30, 0.08)";
        for (let k = 0; k < 3; k++) {
          const px = x + 4 + ((c * 7 + r * 3 + k * 11) % (CELL - 8));
          const py = y + 4 + ((c * 5 + r * 9 + k * 13) % (CELL - 10));
          ctx.fillRect(px, py, 2, 2);
        }
        if (!n) {
          ctx.fillStyle = "rgba(255, 240, 200, 0.3)";
          ctx.fillRect(x + 1, y, CELL - 2, 2);
        }
        if (!s) {
          ctx.fillStyle = "rgba(80, 55, 28, 0.25)";
          ctx.fillRect(x, y + CELL - 3, CELL, 3);
        }
        // Hide interior seams
        ctx.fillStyle = "rgba(196, 166, 106, 0.85)";
        if (e) ctx.fillRect(x + CELL - 1, y + 1, 2, CELL - 2);
        if (w) ctx.fillRect(x - 1, y + 1, 2, CELL - 2);
        if (s) ctx.fillRect(x + 1, y + CELL - 1, CELL - 2, 2);
        if (n) ctx.fillRect(x + 1, y - 1, CELL - 2, 2);
      }
    }

    // —— Outer rubble skirt (half-cell into sand, reads as talus) ——
    ctx.globalAlpha = 0.55;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (this.height[r * COLS + c] < 1) continue;
        const x = c * CELL + CELL / 2;
        const y = r * CELL + CELL / 2;
        for (const [dc, dr] of ORTHO) {
          if (this._heightAt(c + dc, r + dr) >= 1) continue;
          const tx = x + dc * (CELL * 0.42);
          const ty = y + dr * (CELL * 0.42);
          ctx.fillStyle = "#7a5a38";
          ctx.beginPath();
          ctx.ellipse(tx, ty, 4.5, 3.2, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.globalAlpha = 1;

    this.terrainBake = cnv;
  }

  /** Carve a short corridor so every base can path to every other base. */
  _ensureBaseConnectivity() {
    /** @type {{ col: number, row: number }[]} */
    const hubs = this.zones.map((z) => ({
      col: Math.floor((z.c0 + z.c1) / 2),
      row: Math.floor((z.r0 + z.r1) / 2),
    }));
    for (let i = 0; i < hubs.length; i++) {
      for (let j = i + 1; j < hubs.length; j++) {
        const a = hubs[i];
        const b = hubs[j];
        if (this._findPath(a.col, a.row, b.col, b.row)) continue;
        const steps = Math.max(Math.abs(b.col - a.col), Math.abs(b.row - a.row), 1);
        for (let s = 0; s <= steps; s++) {
          const c = Math.round(a.col + ((b.col - a.col) * s) / steps);
          const r = Math.round(a.row + ((b.row - a.row) * s) / steps);
          for (const [dc, dr] of [
            [0, 0],
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ]) {
            this._clearTerrainCell(c + dc, r + dr);
          }
        }
      }
    }
  }

  /**
   * @param {number} col
   * @param {number} row
   */
  isCellBlocked(col, row) {
    if (col < 0 || row < 0 || col >= COLS || row >= ROWS) return true;
    return this.blocked[row * COLS + col] === 1;
  }

  /**
   * Circle vs solid cells (terrain＋facilities). Uses real rect distance — not 4-point samples.
   * @param {number} wx
   * @param {number} wy
   * @param {number} [radius]
   */
  worldBlocked(wx, wy, radius = TANK_R) {
    const r = Math.max(0.5, radius);
    const c0 = Math.floor((wx - r) / CELL);
    const c1 = Math.floor((wx + r) / CELL);
    const r0 = Math.floor((wy - r) / CELL);
    const r1 = Math.floor((wy + r) / CELL);
    for (let row = r0; row <= r1; row++) {
      for (let col = c0; col <= c1; col++) {
        if (!this.isGroundBlocked(col, row)) continue;
        const cx = Math.max(col * CELL, Math.min(wx, (col + 1) * CELL));
        const cy = Math.max(row * CELL, Math.min(wy, (row + 1) * CELL));
        if (Math.hypot(wx - cx, wy - cy) < r) return true;
      }
    }
    return false;
  }

  /**
   * Push a ground unit out of overlapping solid cells.
   * @param {Unit} u
   */
  _pushOutOfSolids(u) {
    const r = u.r;
    for (let pass = 0; pass < 4; pass++) {
      if (!this.worldBlocked(u.x, u.y, r)) return;
      let px = 0;
      let py = 0;
      let hits = 0;
      const c0 = Math.floor((u.x - r) / CELL);
      const c1 = Math.floor((u.x + r) / CELL);
      const r0 = Math.floor((u.y - r) / CELL);
      const r1 = Math.floor((u.y + r) / CELL);
      for (let row = r0; row <= r1; row++) {
        for (let col = c0; col <= c1; col++) {
          if (!this.isGroundBlocked(col, row)) continue;
          const qx = Math.max(col * CELL, Math.min(u.x, (col + 1) * CELL));
          const qy = Math.max(row * CELL, Math.min(u.y, (row + 1) * CELL));
          let dx = u.x - qx;
          let dy = u.y - qy;
          let d = Math.hypot(dx, dy);
          if (d >= r) continue;
          if (d < 0.05) {
            // Center inside the solid — shove toward nearest free side
            const toC = (col + 0.5) * CELL - u.x;
            const toR = (row + 0.5) * CELL - u.y;
            dx = Math.abs(toC) > Math.abs(toR) ? -Math.sign(toC) || 1 : 0;
            dy = Math.abs(toC) > Math.abs(toR) ? 0 : -Math.sign(toR) || 1;
            d = 0.05;
          }
          const push = r - d + 0.35;
          px += (dx / d) * push;
          py += (dy / d) * push;
          hits++;
        }
      }
      if (!hits) return;
      u.x += px / hits;
      u.y += py / hits;
      u.x = Math.max(r + 2, Math.min(WORLD_W - r - 2, u.x));
      u.y = Math.max(r + 2, Math.min(WORLD_H - r - 2, u.y));
    }
  }

  /**
   * Per-cell ground-unit occupancy (id of one occupant; -1 empty).
   * Rebuilt each unit tick so A* sees dynamic blockers.
   */
  _refreshGroundOccupy() {
    if (!this._occupy || this._occupy.length !== COLS * ROWS) {
      this._occupy = new Int32Array(COLS * ROWS);
    }
    this._occupy.fill(-1);
    for (const u of this.units) {
      if (u.hp <= 0 || u.domain === "air") continue;
      const cell = worldToCell(u.x, u.y);
      if (!cell) continue;
      this._occupy[cell.row * COLS + cell.col] = u.id;
    }
  }

  /**
   * @param {number} col
   * @param {number} row
   * @param {number} [selfId]
   */
  _cellHasOtherTank(col, row, selfId = -1) {
    if (col < 0 || row < 0 || col >= COLS || row >= ROWS) return true;
    if (!this._occupy) return false;
    const id = this._occupy[row * COLS + col];
    return id >= 0 && id !== selfId;
  }

  /**
   * Nearest walkable cell. Optionally require no other tank.
   * @param {number} col
   * @param {number} row
   * @param {number} [maxR]
   * @param {number} [selfId]
   * @param {boolean} [clearOfUnits]
   * @returns {PathCell | null}
   */
  _nearestWalkable(col, row, maxR = 14, selfId = -1, clearOfUnits = false) {
    col = Math.max(0, Math.min(COLS - 1, col | 0));
    row = Math.max(0, Math.min(ROWS - 1, row | 0));
    const ok = (c, r) => {
      if (this.isGroundBlocked(c, r)) return false;
      if (clearOfUnits && this._cellHasOtherTank(c, r, selfId)) return false;
      return true;
    };
    if (ok(col, row)) return { col, row };
    for (let r = 1; r <= maxR; r++) {
      for (let dr = -r; dr <= r; dr++) {
        for (let dc = -r; dc <= r; dc++) {
          if (Math.abs(dc) !== r && Math.abs(dr) !== r) continue;
          const c = col + dc;
          const rr = row + dr;
          if (ok(c, rr)) return { col: c, row: rr };
        }
      }
    }
    if (clearOfUnits) return this._nearestWalkable(col, row, maxR, selfId, false);
    return null;
  }

  /**
   * Snap a march aim to a walkable cell center (buildings／rocks are not destinations).
   * @param {number} x
   * @param {number} y
   * @param {Unit | null} [self]
   * @param {{ x: number, y: number } | null} [from] bias toward approach side (strike)
   * @param {{ forbidSide?: Side }} [opts] refuse this side's claim (standby exits)
   * @returns {{ x: number, y: number }}
   */
  _snapMarchPoint(x, y, self = null, from = null, opts = {}) {
    const cell = worldToCell(x, y);
    if (!cell) {
      return {
        x: Math.max(16, Math.min(WORLD_W - 16, x)),
        y: Math.max(16, Math.min(WORLD_H - 16, y)),
      };
    }
    const r = self?.r ?? TANK_R;
    const selfId = self?.id ?? -1;
    const forbidSide = opts.forbidSide;
    const usable = (c, rr) => {
      if (c < 1 || rr < 1 || c >= COLS - 1 || rr >= ROWS - 1) return false;
      if (this.isGroundBlocked(c, rr)) return false;
      if (forbidSide != null && this.ownerAt(c, rr) === forbidSide) return false;
      const ctr = cellCenter(c, rr);
      if (this.worldBlocked(ctr.x, ctr.y, r)) return false;
      return true;
    };
    if (usable(cell.col, cell.row)) {
      return cellCenter(cell.col, cell.row);
    }
    /** @type {{ x: number, y: number } | null} */
    let best = null;
    let bestScore = Infinity;
    for (let ring = 1; ring <= 8; ring++) {
      for (let dr = -ring; dr <= ring; dr++) {
        for (let dc = -ring; dc <= ring; dc++) {
          if (Math.max(Math.abs(dc), Math.abs(dr)) !== ring) continue;
          const c = cell.col + dc;
          const rr = cell.row + dr;
          if (!usable(c, rr)) continue;
          if (self && this._cellHasOtherTank(c, rr, selfId) && ring <= 2) continue;
          const ctr = cellCenter(c, rr);
          // Stay near the intended aim — do NOT pull toward the hull (that parks inside base).
          let score = ring * 10 + Math.hypot(ctr.x - x, ctr.y - y) * 0.25;
          if (from) score += Math.hypot(ctr.x - from.x, ctr.y - from.y) * 0.03;
          score += ((c * 17 + rr * 31) & 7) * 0.01;
          if (score < bestScore) {
            bestScore = score;
            best = ctr;
          }
        }
      }
      if (best && ring >= 2) break;
    }
    if (best) return best;
    // Fallback walkable may ignore forbidSide only as last resort.
    const fallback = this._nearestWalkable(cell.col, cell.row, 12, selfId, false);
    if (fallback) {
      if (forbidSide == null || this.ownerAt(fallback.col, fallback.row) !== forbidSide) {
        return cellCenter(fallback.col, fallback.row);
      }
    }
    return {
      x: Math.max(16, Math.min(WORLD_W - 16, x)),
      y: Math.max(16, Math.min(WORLD_H - 16, y)),
    };
  }

  /**
   * Bresenham cell line free of static obstacles (and optionally tanks).
   * @param {number} c0
   * @param {number} r0
   * @param {number} c1
   * @param {number} r1
   * @param {number} [selfId]
   * @param {boolean} [avoidUnits]
   */
  _lineClear(c0, r0, c1, r1, selfId = -1, avoidUnits = false) {
    let x0 = c0 | 0;
    let y0 = r0 | 0;
    const x1 = c1 | 0;
    const y1 = r1 | 0;
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    for (;;) {
      const atGoal = x0 === x1 && y0 === y1;
      if (this.isGroundBlocked(x0, y0)) return false;
      if (
        avoidUnits &&
        !atGoal &&
        !(x0 === (c0 | 0) && y0 === (r0 | 0)) &&
        this._cellHasOtherTank(x0, y0, selfId)
      ) {
        return false;
      }
      if (atGoal) return true;
      const e2 = err * 2;
      if (e2 > -dy) {
        err -= dy;
        x0 += sx;
      }
      if (e2 < dx) {
        err += dx;
        y0 += sy;
      }
    }
  }

  /**
   * Reconstruct path from came[].
   * @param {Int32Array} came
   * @param {number} end
   * @returns {PathCell[]}
   */
  _rebuildPath(came, end) {
    /** @type {PathCell[]} */
    const path = [];
    let c = end;
    while (c >= 0) {
      path.push({ col: c % COLS, row: (c / COLS) | 0 });
      c = came[c];
    }
    path.reverse();
    return path;
  }

  /**
   * 8-connected grid A* (orthogonal＋diagonal, no corner-cut through solids／tanks).
   * hard: solids＋other tanks blocked. approachIfBlocked: closest reachable if goal sealed.
   * @param {number} sc
   * @param {number} sr
   * @param {number} gc
   * @param {number} gr
   * @param {Unit | null} [self]
   * @param {'soft'|'hard'|'ignore'} [unitMode]
   * @param {boolean} [approachIfBlocked]
   * @returns {PathCell[] | null}
   */
  _findPath(sc, sr, gc, gr, self = null, unitMode = "hard", approachIfBlocked = false) {
    const selfId = self?.id ?? -1;
    const clearUnits = unitMode === "hard";
    const leaveBase =
      !!self && (self.graceT > 0 || this._nearOwnHq(self) || this._cmdInsideOwnBase(self));
    const start = this._nearestWalkable(sc, sr, 14, selfId, clearUnits);
    const goal =
      this._nearestWalkable(gc, gr, 14, selfId, clearUnits) ||
      this._nearestWalkable(gc, gr, 14, selfId, false);
    if (!start || !goal) return null;
    sc = start.col;
    sr = start.row;
    gc = goal.col;
    gr = goal.row;
    if (sc === gc && sr === gr) return [{ col: sc, row: sr }];

    const n = COLS * ROWS;
    const came = new Int32Array(n).fill(-1);
    const gScore = new Float32Array(n).fill(Infinity);
    const fScore = new Float32Array(n).fill(Infinity);
    const closed = new Uint8Array(n);
    const si = sr * COLS + sc;
    const gi = gr * COLS + gc;
    /** Octile distance — admissible for 8-connected uniform costs */
    const octile = (c, r) => {
      const dx = Math.abs(gc - c);
      const dy = Math.abs(gr - r);
      return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy);
    };
    gScore[si] = 0;
    fScore[si] = octile(sc, sr);

    /** @type {number[]} */
    const heap = [si];
    let expansions = 0;
    const maxExp = n;
    let bestApproach = si;
    let bestApproachH = octile(sc, sr);

    while (heap.length && expansions < maxExp) {
      let best = 0;
      for (let i = 1; i < heap.length; i++) {
        if (fScore[heap[i]] < fScore[heap[best]]) best = i;
      }
      const cur = heap[best];
      heap[best] = heap[heap.length - 1];
      heap.pop();
      if (closed[cur]) continue;
      closed[cur] = 1;
      expansions++;

      const cx = cur % COLS;
      const cy = (cur / COLS) | 0;
      const curH = octile(cx, cy);
      if (curH < bestApproachH) {
        bestApproachH = curH;
        bestApproach = cur;
      }
      if (cur === gi) return this._rebuildPath(came, cur);

      for (const [dc, dr] of NEIGH8) {
        const nx = cx + dc;
        const ny = cy + dr;
        if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
        const ni = ny * COLS + nx;
        if (this.isGroundBlocked(nx, ny) || closed[ni]) continue;
        // No corner-cutting through solids
        if (dc !== 0 && dr !== 0) {
          if (this.isGroundBlocked(nx, cy) || this.isGroundBlocked(cx, ny)) continue;
        }
        const atGoal = nx === gc && ny === gr;
        const tankHere = !atGoal && this._cellHasOtherTank(nx, ny, selfId);
        if (tankHere && unitMode === "hard") continue;
        if (tankHere && unitMode === "soft") {
          /* costly step below */
        } else if (tankHere && unitMode !== "ignore") {
          continue;
        }
        if (tankHere && unitMode !== "ignore" && dc !== 0 && dr !== 0) {
          if (
            this._cellHasOtherTank(nx, cy, selfId) ||
            this._cellHasOtherTank(cx, ny, selfId)
          ) {
            continue;
          }
        }
        let step = dc !== 0 && dr !== 0 ? Math.SQRT2 : 1;
        // Exiting base: prefer ortho — diagonals often look free on the grid
        // but clip HQ／facility corners under continuous radius checks.
        if (leaveBase && dc !== 0 && dr !== 0) step += 0.45;
        if (tankHere && unitMode === "soft") step += 16;
        const ng = gScore[cur] + step;
        if (ng >= gScore[ni]) continue;
        came[ni] = cur;
        gScore[ni] = ng;
        fScore[ni] = ng + octile(nx, ny);
        heap.push(ni);
      }
    }

    if (
      approachIfBlocked &&
      unitMode === "hard" &&
      bestApproach !== si &&
      bestApproachH < octile(sc, sr) - 0.01
    ) {
      return this._rebuildPath(came, bestApproach);
    }
    return null;
  }

  /**
   * Executable 8-dir path. Prefer hard (no tanks); fall back to solids-only so
   * sortie traffic can plan past allies and wait on the cell when executing.
   * @param {number} sc
   * @param {number} sr
   * @param {number} gc
   * @param {number} gr
   * @param {Unit} self
   * @returns {PathCell[] | null}
   */
  _findPathForUnit(sc, sr, gc, gr, self) {
    const nearBase = this._nearOwnHq(self);
    if (self.graceT > 0 || nearBase) {
      return (
        this._findPath(sc, sr, gc, gr, self, "ignore", true) ||
        this._findPath(sc, sr, gc, gr, self, "hard", true)
      );
    }
    return (
      this._findPath(sc, sr, gc, gr, self, "hard", true) ||
      this._findPath(sc, sr, gc, gr, self, "ignore", true)
    );
  }

  /**
   * @param {Unit} u
   */
  _nearOwnHq(u) {
    const hq = this.buildings.find((b) => b.side === u.side && b.kind === "hq");
    if (!hq) return false;
    const cell = worldToCell(u.x, u.y);
    if (!cell) return false;
    return Math.abs(cell.col - hq.col) + Math.abs(cell.row - hq.row) <= 3;
  }

  /**
   * Greedy 8-dir step that improves distance to goal.
   * @param {Unit} u
   * @param {number} goalCol
   * @param {number} goalRow
   * @returns {PathCell | null}
   */
  _greedyOrthoStep(u, goalCol, goalRow) {
    const here = worldToCell(u.x, u.y);
    if (!here) return null;
    // Leave-base: just progress toward the exit／rim — do not push "farther from HQ".
    const leaveBase = u.graceT > 0 || this._nearOwnHq(u) || this._cmdInsideOwnBase(u);
    const before = Math.hypot(goalCol - here.col, goalRow - here.row);
    let best = null;
    let bestScore = -Infinity;
    for (const [dc, dr] of NEIGH8) {
      const c = here.col + dc;
      const r = here.row + dr;
      if (c < 0 || r < 0 || c >= COLS || r >= ROWS) continue;
      if (this.isGroundBlocked(c, r)) continue;
      if (dc !== 0 && dr !== 0) {
        if (this.isGroundBlocked(c, here.row) || this.isGroundBlocked(here.col, r)) continue;
      }
      if (this._cellHasOtherTank(c, r, u.id)) continue;
      const { x, y } = cellCenter(c, r);
      if (this.worldBlocked(x, y, u.r)) continue;
      const after = Math.hypot(goalCol - c, goalRow - r);
      let score = before - after;
      // Cardinal first when exiting — diagonals often clip HQ／facility corners.
      if (leaveBase && (dc === 0 || dr === 0)) score += 0.4;
      if (u.graceT > 0) score += 0.15;
      if (score > bestScore) {
        bestScore = score;
        best = { col: c, row: r };
      }
    }
    if (!best) return null;
    if (bestScore < 0 && u.graceT <= 0 && !this._nearOwnHq(u)) return null;
    if (bestScore < -0.5 && u.graceT <= 0) return null;
    return best;
  }

  /**
   * Cells that can reach the goal on a hard 8-connected route.
   * @param {number} gc
   * @param {number} gr
   * @param {Unit} self
   * @returns {Uint8Array | null}
   */
  _hardGoalReachMask(gc, gr, self) {
    const selfId = self.id;
    const goal =
      this._nearestWalkable(gc, gr, 14, selfId, true) ||
      this._nearestWalkable(gc, gr, 14, selfId, false);
    if (!goal) return null;
    const mask = new Uint8Array(COLS * ROWS);
    /** @type {number[]} */
    const q = [goal.row * COLS + goal.col];
    mask[q[0]] = 1;
    for (let qi = 0; qi < q.length && qi < 3200; qi++) {
      const cur = q[qi];
      const cx = cur % COLS;
      const cy = (cur / COLS) | 0;
      for (const [dc, dr] of NEIGH8) {
        const nx = cx + dc;
        const ny = cy + dr;
        if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
        const ni = ny * COLS + nx;
        if (mask[ni] || this.isGroundBlocked(nx, ny)) continue;
        if (dc !== 0 && dr !== 0) {
          if (this.isGroundBlocked(nx, cy) || this.isGroundBlocked(cx, ny)) continue;
        }
        if (this._cellHasOtherTank(nx, ny, selfId)) continue;
        if (dc !== 0 && dr !== 0) {
          if (
            this._cellHasOtherTank(nx, cy, selfId) ||
            this._cellHasOtherTank(cx, ny, selfId)
          ) {
            continue;
          }
        }
        mask[ni] = 1;
        q.push(ni);
      }
    }
    return mask;
  }

  /**
   * Detour cell (8-connected BFS), preferring pads that still reach the goal.
   * @param {Unit} u
   * @param {number} goalX
   * @param {number} goalY
   * @returns {PathCell | null}
   */
  _pickEscapeCell(u, goalX, goalY) {
    const cell = worldToCell(u.x, u.y);
    if (!cell) return null;
    const goalCell = worldToCell(goalX, goalY);
    const reach =
      goalCell && u.graceT <= 0
        ? this._hardGoalReachMask(goalCell.col, goalCell.row, u)
        : null;
    const gdx = goalX - u.x;
    const gdy = goalY - u.y;
    const gl = Math.hypot(gdx, gdy) || 1;
    const fx = gdx / gl;
    const fy = gdy / gl;
    const sideSign = u.id % 2 === 0 ? 1 : -1;

    /** @type {{ col: number, row: number, dist: number }[]} */
    const q = [{ col: cell.col, row: cell.row, dist: 0 }];
    const seen = new Uint8Array(COLS * ROWS);
    seen[cell.row * COLS + cell.col] = 1;
    let best = null;
    let bestScore = -Infinity;

    for (let qi = 0; qi < q.length; qi++) {
      const cur = q[qi];
      if (cur.dist > 0) {
        const { x, y } = cellCenter(cur.col, cur.row);
        if (
          !this.isGroundBlocked(cur.col, cur.row) &&
          !this._cellHasOtherTank(cur.col, cur.row, u.id) &&
          !this.worldBlocked(x, y, u.r) &&
          this._groundUnitClear(x, y, u, UNIT_GAP)
        ) {
          const dx = x - u.x;
          const dy = y - u.y;
          const d = Math.hypot(dx, dy) || 1;
          const toward = (dx / d) * fx + (dy / d) * fy;
          const lat = (-fy) * (dx / d) + fx * (dy / d);
          let score = toward * 1.1 + (lat * sideSign > 0 ? 0.4 : 0) - cur.dist * 0.2;
          if (reach && reach[cur.row * COLS + cur.col]) score += 3.2;
          if (toward < -0.2 && cur.dist <= 1) score -= 1.5;
          if (score > bestScore) {
            bestScore = score;
            best = { col: cur.col, row: cur.row };
          }
        }
      }
      if (cur.dist >= 5) continue;
      for (const [dc, dr] of NEIGH8) {
        const nc = cur.col + dc;
        const nr = cur.row + dr;
        if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS) continue;
        const ni = nr * COLS + nc;
        if (seen[ni] || this.isGroundBlocked(nc, nr)) continue;
        if (dc !== 0 && dr !== 0) {
          if (this.isGroundBlocked(nc, cur.row) || this.isGroundBlocked(cur.col, nr)) continue;
        }
        seen[ni] = 1;
        q.push({ col: nc, row: nr, dist: cur.dist + 1 });
      }
    }
    return best;
  }

  /**
   * Begin a short detour; approach goal is paused until escape clears.
   * @param {Unit} u
   * @param {number} goalX
   * @param {number} goalY
   * @returns {boolean}
   */
  _beginEscape(u, goalX, goalY) {
    const esc = this._pickEscapeCell(u, goalX, goalY);
    if (!esc) return false;
    u.escapeCol = esc.col;
    u.escapeRow = esc.row;
    u.escapeT = 1.35 + (u.id % 5) * 0.08;
    u.path = null;
    u.pathI = 0;
    u.stuckT = 0;
    return true;
  }

  /**
   * Nudge a ground unit out of a blocked cell / stuck pocket.
   * @param {Unit} u
   * @param {number} [goalX]
   * @param {number} [goalY]
   */
  _unstickUnit(u, goalX = u.huntX, goalY = u.huntY) {
    const open =
      this._pickEscapeCell(u, goalX, goalY) ||
      this._nearestWalkable(
        worldToCell(u.x, u.y)?.col ?? 0,
        worldToCell(u.x, u.y)?.row ?? 0,
        12,
        u.id,
        true
      ) ||
      this._nearestWalkable(
        worldToCell(u.x, u.y)?.col ?? 0,
        worldToCell(u.x, u.y)?.row ?? 0,
        12,
        u.id,
        false
      );
    if (!open) return;
    const { x, y } = cellCenter(open.col, open.row);
    const dx = x - u.x;
    const dy = y - u.y;
    const d = Math.hypot(dx, dy) || 1;
    if (
      this.worldBlocked(u.x, u.y, u.r) ||
      !this._groundUnitClear(u.x, u.y, u, UNIT_GAP * 0.5) ||
      d < CELL * 0.35
    ) {
      u.x = x;
      u.y = y;
    } else {
      u.x += (dx / d) * Math.min(d, CELL * 0.85);
      u.y += (dy / d) * Math.min(d, CELL * 0.85);
    }
    u.path = null;
    u.pathI = 0;
    // Don't start detours while leaving the spawn pad
    if (u.graceT <= 0 && u.escapeT <= 0) {
      u.escapeCol = open.col;
      u.escapeRow = open.row;
      u.escapeT = 0.9;
    }
  }

  /**
   * Local slide when a grid step is blocked (8-dir, prefer travel／side／back).
   * @param {Unit} u
   * @param {number} nx
   * @param {number} ny
   * @param {number} step
   * @returns {{ x: number, y: number, nx: number, ny: number, ok: boolean }}
   */
  _groundSlideMove(u, nx, ny, step) {
    const side = u.id % 2 === 0 ? 1 : -1;
    const fx = Math.cos(u.facing);
    const fy = Math.sin(u.facing);
    /** @type {[number, number][]} */
    const dirs = [
      [nx, ny],
      [nx, 0],
      [0, ny],
      [-ny * side, nx * side],
      [ny * side, -nx * side],
      [nx * 0.7 - ny * side * 0.7, ny * 0.7 + nx * side * 0.7],
      [nx * 0.7 + ny * side * 0.7, ny * 0.7 - nx * side * 0.7],
      [fx, fy],
      [-nx, -ny],
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [0.7, 0.7],
      [0.7, -0.7],
      [-0.7, 0.7],
      [-0.7, -0.7],
    ];
    /** @type {{ x: number, y: number, nx: number, ny: number, ok: boolean, score: number } | null} */
    let best = null;
    for (const [dx, dy] of dirs) {
      const len = Math.hypot(dx, dy);
      if (len < 0.2) continue;
      const sx = dx / len;
      const sy = dy / len;
      const px = u.x + sx * step;
      const py = u.y + sy * step;
      if (this.worldBlocked(px, py, u.r)) continue;
      if (!this._groundUnitClear(px, py, u, UNIT_GAP)) continue;
      // Prefer slides that keep the hull pointed roughly forward (anti head-wag).
      const face = sx * fx + sy * fy;
      const along = sx * nx + sy * ny;
      const score = face * 1.4 + along * 0.8;
      if (face < -0.35 && along < 0.2) continue;
      if (!best || score > best.score) {
        best = { x: px, y: py, nx: sx, ny: sy, ok: true, score };
      }
    }
    if (best) return { x: best.x, y: best.y, nx: best.nx, ny: best.ny, ok: true };
    // Absolute last resort: any clear step, even backward.
    for (const [dx, dy] of dirs) {
      const len = Math.hypot(dx, dy);
      if (len < 0.2) continue;
      const sx = dx / len;
      const sy = dy / len;
      const px = u.x + sx * step;
      const py = u.y + sy * step;
      if (this.worldBlocked(px, py, u.r)) continue;
      if (!this._groundUnitClear(px, py, u, UNIT_GAP)) continue;
      return { x: px, y: py, nx: sx, ny: sy, ok: true };
    }
    return { x: u.x, y: u.y, nx, ny, ok: false };
  }

  reset() {
    const n = this.playerCount;
    const hosted = this.hosted;
    const intent = this.raidIntent;
    this.status = "ready";
    this.message = "選人數後開戰；指揮部被毀即出局";
    this.score = 0;
    this.raids = 0;
    this.time = 0;
    this.incomeT = 0;
    this.playTime = 0;
    this.buildPick = "turret";
    this.raidIntent = intent;
    this.buildings = [];
    this.units = [];
    this.shots = [];
    this.booms = [];
    this.particles = [];
    this.events = [];
    this.ghost = null;
    this.shake = 0;
    this.camX = 0;
    this.camY = 0;
    this.camFollow = false;
    this.camTrack = null;
    this.camFocusUnit = null;
    this._initIntel(n);
    this.spiceLeft = new Map();
    this.spiceCells = this.spiceLeft;
    this.spiceCellMax = spiceCellReserve(this.playerCount);
    this.blocked = new Uint8Array(COLS * ROWS);
    this.struct = new Uint8Array(COLS * ROWS);
    this.claim = new Int8Array(COLS * ROWS).fill(-1);
    this.floorPad = new Uint8Array(COLS * ROWS);
    this.obstacles = [];
    this.height = new Uint8Array(COLS * ROWS);
    this.terrainMat = new Uint8Array(COLS * ROWS);
    this.terrainKind = this.terrainMat;
    this.terrainBake = null;
    this.logLines = [];
    this.paused = false;
    this._initFactions(n);
    this.hosted = hosted;
  }

  /** @param {number} n */
  _initIntel(n) {
    this.intel = Array.from({ length: n }, () => new Uint8Array(COLS * ROWS));
    this.revealed = this.intel[this.you] || this.intel[0];
  }

  start() {
    const n = this.playerCount;
    const hosted = this.hosted;
    const intent = this.raidIntent;
    this.reset();
    this.hosted = hosted;
    this.raidIntent = intent;
    this._placeRandomZones(n);
    this._syncClaimsFromZones();
    this._placeObstacles();
    this._placeSpicePatches();
    this.status = "playing";
    this.paused = false;
    const traits = this.factions
      .filter((f) => !f.human)
      .map((f) => `${f.short}${personalityShort(f.personality)}`)
      .join("·");
    this.message = `${n} 方混戰 · 天然障礙 ${this.obstacles.length} · 對手 ${traits || "—"}`;
    this.pushLog(`開戰 · ${n} 方 · 障礙 ${this.obstacles.length}`);
    for (let side = 0; side < n; side++) {
      const f = this.factions[side];
      const z = this.zones[side];
      f.spice = side === 0 ? 140 : 100;
      f.alive = true;
      for (const [kind, dc, dr] of BOOT_REL) {
        this._spawnBuilding(
          side,
          /** @type {BuildingKind} */ (kind),
          z.c0 + /** @type {number} */ (dc),
          z.r0 + /** @type {number} */ (dr),
          true,
        );
      }
    }
    this._rebuildStruct();
    this._refreshVision();
    for (let side = 0; side < n; side++) {
      const home = this._homePoint(side);
      const brain = this.factions[side].brain;
      brain.rallyX = home.x;
      brain.rallyY = home.y;
      brain.stance = "scout";
      brain.stanceT = 0;
      brain.waveIds = [];
    }
    this.centerOnSide(this.you);
  }

  /** Copy rectangular zones into per-cell claims. */
  _syncClaimsFromZones() {
    this.claim.fill(-1);
    this.floorPad.fill(0);
    for (let side = 0; side < this.zones.length; side++) {
      const z = this.zones[side];
      for (let r = z.r0; r <= z.r1; r++) {
        for (let c = z.c0; c <= z.c1; c++) {
          this.claim[r * COLS + c] = side;
        }
      }
    }
  }

  /**
   * @param {number} col
   * @param {number} row
   */
  isFloorPad(col, row) {
    if (col < 0 || row < 0 || col >= COLS || row >= ROWS) return false;
    return this.floorPad[row * COLS + col] === 1;
  }

  /** Solid buildings → ground collision mask (floors are walkable). */
  _rebuildStruct() {
    this.struct.fill(0);
    for (const b of this.buildings) {
      if (b.kind === "pad") continue;
      if (b.col < 0 || b.row < 0 || b.col >= COLS || b.row >= ROWS) continue;
      this.struct[b.row * COLS + b.col] = 1;
    }
  }

  /**
   * @param {Building} b
   */
  _isSolidFacility(b) {
    return b.kind !== "pad";
  }

  /**
   * Construction finished (ready to operate).
   * @param {Building} b
   */
  isBuilt(b) {
    return !b.buildLeft || b.buildLeft <= 0;
  }

  /**
   * Remove pad entity at cell (claim kept — used when upgrading to a facility).
   * @param {number} col
   * @param {number} row
   */
  _stripPadBuilding(col, row) {
    const before = this.buildings.length;
    this.buildings = this.buildings.filter(
      (b) => !(b.kind === "pad" && b.col === col && b.row === row),
    );
    return this.buildings.length < before;
  }

  /**
   * @param {boolean} [on]
   */
  setPaused(on) {
    if (this.status !== "playing") return false;
    this.paused = on == null ? !this.paused : !!on;
    this.message = this.paused ? "已暫停 · 再按繼續" : "繼續作戰";
    return this.paused;
  }

  togglePause() {
    return this.setPaused();
  }

  /**
   * @param {string} line
   */
  pushLog(line) {
    this.logLines.unshift(line);
    if (this.logLines.length > 5) this.logLines.length = 5;
  }

  /**
   * @param {Side} side
   */
  centerOnSide(side) {
    const home = this._homePoint(side);
    this.centerOnWorld(home.x, home.y);
  }

  /**
   * Instant camera jump (e.g. minimap tap). Cancels soft-follow／raid track.
   * @param {number} wx world x
   * @param {number} wy world y
   */
  centerOnWorld(wx, wy) {
    this.camFollow = false;
    this.camTrack = null;
    this.camFocusUnit = null;
    this.camX = wx - this.viewW / 2;
    this.camY = wy - this.viewMapH / 2;
    this.clampCam();
  }

  clampCam() {
    const maxX = Math.max(0, WORLD_W - this.viewW);
    const maxY = Math.max(0, WORLD_H - this.viewMapH);
    this.camX = Math.max(0, Math.min(maxX, this.camX));
    this.camY = Math.max(0, Math.min(maxY, this.camY));
  }

  /**
   * @param {number} dx
   * @param {number} dy
   */
  panBy(dx, dy) {
    this.camFollow = false;
    this.camTrack = null;
    this.camFocusUnit = null;
    this.camX += dx;
    this.camY += dy;
    this.clampCam();
  }

  /**
   * Screen (canvas) → world pixels.
   * @param {number} sx
   * @param {number} sy
   */
  screenToWorld(sx, sy) {
    return {
      x: sx + this.camX,
      y: sy - HUD_H + this.camY,
    };
  }

  /**
   * @param {number} sx
   * @param {number} sy
   */
  screenToCell(sx, sy) {
    if (sy < HUD_H) return null;
    const w = this.screenToWorld(sx, sy);
    return worldToCell(w.x, w.y);
  }

  /**
   * Clear the currently focused unit (e.g. click on empty ground).
   */
  clearCamFocus() {
    this.camFocusUnit = null;
    this.camTrack = null;
    this.camFollow = false;
  }

  /**
   * Find the nearest visible own unit near a world position, within a click radius.
   * @param {number} wx world x
   * @param {number} wy world y
   * @param {number} radius click tolerance
   * @returns {Unit | null}
   */
  unitAtWorldPos(wx, wy, radius = CELL * 0.5) {
    let best = null;
    let bestDist = Infinity;
    for (const u of this.units) {
      if (u.side !== this.you || u.hp <= 0) continue;
      if (!this.isWorldRevealed(u.x, u.y)) continue;
      const d = Math.hypot(u.x - wx, u.y - wy);
      if (d < radius && d < bestDist) {
        bestDist = d;
        best = u;
      }
    }
    return best;
  }

  /**
   * Select a unit to track with the camera. Works in both manual and hosted modes.
   * @param {Side} side
   * @param {number} id
   */
  selectUnit(side, id) {
    const u = this.units.find((x) => x.id === id && x.side === side && x.hp > 0);
    if (u) {
      this.camFocusUnit = u;
      this.camFollow = false;
      this.camTrack = null;
      return true;
    }
    return false;
  }

  /** Soft camera follow／raid track／unit focus */
  _tickCamera(dt) {
    if (this.status !== "playing") return;

    // Following a selected unit
    if (this.camFocusUnit) {
      const u = this.camFocusUnit;
      if (u.hp <= 0 || !this.units.includes(u)) {
        this.camFocusUnit = null;
        this.camTrack = null;
        return;
      }
      const tx = u.x - this.viewW / 2;
      const ty = u.y - this.viewMapH / 2;
      this.camX += (tx - this.camX) * 0.15;
      this.camY += (ty - this.camY) * 0.15;
      this.clampCam();
      return;
    }

    if (this.camTrack) {
      this.camTrack.t -= dt;
      const side = this.camTrack.side;
      const squad = this.units.filter((u) => u.side === side && u.hp > 0);
      if (squad.length && this.camTrack.t > 0) {
        let x = 0;
        let y = 0;
        for (const u of squad) {
          x += u.x;
          y += u.y;
        }
        x /= squad.length;
        y /= squad.length;
        const tx = x - this.viewW / 2;
        const ty = y - this.viewMapH / 2;
        this.camX += (tx - this.camX) * 0.1;
        this.camY += (ty - this.camY) * 0.1;
        this.clampCam();
        return;
      }
      this.camTrack = null;
    }

    // No auto-follow: camera stays still unless a unit is selected or an explicit action triggers tracking
  }

  /**
   * @param {number} col
   * @param {number} row
   * @returns {Side | -1}
   */
  ownerAt(col, row) {
    if (col < 0 || row < 0 || col >= COLS || row >= ROWS) return -1;
    return this.claim[row * COLS + col];
  }

  /**
   * Natural rock／mesa OR any solid building.
   * @param {number} col
   * @param {number} row
   */
  isGroundBlocked(col, row) {
    if (col < 0 || row < 0 || col >= COLS || row >= ROWS) return true;
    return this.blocked[row * COLS + col] === 1 || this.struct[row * COLS + col] === 1;
  }

  /**
   * Cell orthogonally adjacent to own claim.
   * @param {Side} side
   * @param {number} col
   * @param {number} row
   */
  _adjacentOwned(side, col, row) {
    for (const [dc, dr] of [
      [0, 1],
      [0, -1],
      [1, 0],
      [-1, 0],
    ]) {
      if (this.ownerAt(col + dc, row + dr) === side) return true;
    }
    return false;
  }

  /**
   * @param {number} col
   * @param {number} row
   */
  isSpiceCell(col, row) {
    return (this.spiceLeft.get(`${col},${row}`) ?? 0) > 0;
  }

  /**
   * Remaining spice richness 0..1 for draw／UX.
   * @param {number} col
   * @param {number} row
   */
  spiceRichness(col, row) {
    const left = this.spiceLeft.get(`${col},${row}`) ?? 0;
    if (left <= 0) return 0;
    const max = this.spiceCellMax || spiceCellReserve(this.playerCount);
    return Math.min(1, left / max);
  }

  /**
   * @param {number} col
   * @param {number} row
   */
  isRevealed(col, row) {
    if (this.status === "won" || this.status === "lost") return true;
    return this._sideKnowsCell(this.you, col, row);
  }

  /**
   * World pixel visible to human (sticky fog).
   * @param {number} wx
   * @param {number} wy
   */
  isWorldRevealed(wx, wy) {
    if (this.status === "won" || this.status === "lost") return true;
    return this._sideKnowsWorld(this.you, wx, wy);
  }

  /**
   * Lift all fog for the human seat (end-of-match overview).
   */
  _revealAllFog() {
    const map = this.intel[this.you];
    if (map) map.fill(1);
    this.revealed = map || this.revealed;
  }

  /**
   * @param {Side} side
   * @param {number} col
   * @param {number} row
   */
  _sideKnowsCell(side, col, row) {
    if (col < 0 || row < 0 || col >= COLS || row >= ROWS) return false;
    if (side === this.you && (this.status === "won" || this.status === "lost")) return true;
    const map = this.intel[side];
    return !!map && map[row * COLS + col] === 1;
  }

  /**
   * Sticky intel: explored cells for this side.
   * @param {Side} side
   * @param {number} wx
   * @param {number} wy
   */
  _sideKnowsWorld(side, wx, wy) {
    const cell = worldToCell(wx, wy);
    if (!cell) return false;
    return this._sideKnowsCell(side, cell.col, cell.row);
  }

  /**
   * Live sensor contact (buildings／units of side).
   * @param {Side} side
   * @param {number} wx
   * @param {number} wy
   */
  _sideSeesNow(side, wx, wy) {
    for (const b of this.buildings) {
      if (b.side !== side || b.kind === "pad" || !this.isBuilt(b)) continue;
      if (Math.hypot(b.x - wx, b.y - wy) <= VISION_BUILD) return true;
    }
    for (const u of this.units) {
      if (u.side !== side || u.hp <= 0) continue;
      if (Math.hypot(u.x - wx, u.y - wy) <= u.vision) return true;
    }
    return false;
  }

  /**
   * @param {Side} side
   * @param {number} col
   * @param {number} row
   */
  cellAllowed(side, col, row) {
    return this.ownerAt(col, row) === side;
  }

  /**
   * @param {Side} side
   * @param {BuildingKind} kind
   * @param {number} col
   * @param {number} row
   * @param {boolean} [free]
   */
  _spawnBuilding(side, kind, col, row, free = false) {
    const f = this.factions[side];
    if (!f?.alive && !free) return null;
    const def = BUILDINGS[kind];
    if (!free) {
      if (f.spice < def.cost) return null;
      f.spice -= def.cost;
    }
    if (kind === "pad") {
      this.claim[row * COLS + col] = side;
      this.floorPad[row * COLS + col] = 1;
    } else {
      // Facility replaces floor plate entity; land claim stays
      this._stripPadBuilding(col, row);
    }
    const { x, y } = cellCenter(col, row);
    const buildT = free ? 0 : def.buildTime || 0;
    /** @type {Building} */
    const b = {
      id: nid(),
      side,
      kind,
      col,
      row,
      x,
      y,
      hp: def.hp,
      maxHp: def.hp,
      cool: 0,
      flash: 0,
      aim: Math.random() * Math.PI * 2,
      muzzle: 0,
      spin: Math.random() * Math.PI * 2,
      buildLeft: buildT,
      buildMax: buildT,
    };
    this.buildings.push(b);
    this._rebuildStruct();
    this.events.push({ type: "build", side, kind, done: buildT <= 0 });
    if (!free) this._spawnBuildBurst(x, y, this.factions[side]?.ink ?? "#ccc");
    return b;
  }

  /**
   * Lay a destructible floor plate on wild land adjacent to own base.
   * @param {Side} side
   * @param {number} col
   * @param {number} row
   * @param {boolean} [free]
   */
  _claimPad(side, col, row, free = false) {
    return !!this._spawnBuilding(side, "pad", col, row, free);
  }

  /**
   * @param {number} col
   * @param {number} row
   * @param {boolean} [solidOnly] if true, ignore floor plates
   */
  occupied(col, row, solidOnly = false) {
    return this.buildings.some(
      (b) => b.col === col && b.row === row && (!solidOnly || this._isSolidFacility(b)),
    );
  }

  /**
   * Solid facility in any of the 8 neighbors (floors ignored).
   * @param {number} col
   * @param {number} row
   */
  _facilityOrthoNeighbor(col, row) {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dc === 0 && dr === 0) continue;
        const c = col + dc;
        const r = row + dr;
        if (c < 0 || r < 0 || c >= COLS || r >= ROWS) continue;
        if (this.struct[r * COLS + c] === 1 || this.occupied(c, r, true)) return true;
      }
    }
    return false;
  }

  /**
   * Own floor on the base rim (touches wild／enemy／map edge).
   * @param {Side} side
   * @param {number} col
   * @param {number} row
   */
  _isBaseRimCell(side, col, row) {
    if (this.ownerAt(col, row) !== side) return false;
    for (const [dc, dr] of [
      [0, 1],
      [0, -1],
      [1, 0],
      [-1, 0],
    ]) {
      if (this.ownerAt(col + dc, row + dr) !== side) return true;
    }
    return false;
  }

  /**
   * @param {Side} side
   * @param {BuildingKind} kind
   * @param {number} col
   * @param {number} row
   */
  canBuild(side, kind, col, row) {
    if (this.status !== "playing" || this.paused) return false;
    const f = this.factions[side];
    if (!f?.alive) return false;
    if (kind === "hq") return false;
    if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return false;
    if (this.isCellBlocked(col, row)) return false;
    if (f.spice < BUILDINGS[kind].cost) return false;

    if (kind === "pad") {
      // Expand: explored wild cell orthogonally touching own base floor
      if (this.ownerAt(col, row) >= 0) return false;
      if (this.occupied(col, row)) return false;
      if (this.isCellBlocked(col, row)) return false;
      if (!this._sideKnowsCell(side, col, row)) return false;
      return this._adjacentOwned(side, col, row);
    }

    // Solid facility may replace a floor plate on the same cell
    if (this.occupied(col, row, true)) return false;
    if (!this.cellAllowed(side, col, row)) return false;
    // Facilities (incl. next to HQ) must leave a gap — no ortho／diagonal touch
    if (this._facilityOrthoNeighbor(col, row)) return false;
    return true;
  }

  /**
   * @param {BuildingKind} kind
   * @param {number} col
   * @param {number} row
   */
  tryBuildPlayer(kind, col, row) {
    if (this.hosted) {
      this.message = "託管中：建設由 AI 執行（取消託管後可手動）";
      return false;
    }
    if (this.paused) {
      this.message = "暫停中，無法建設";
      return false;
    }
    if (!this.canBuild(this.you, kind, col, row)) {
      if (
        kind !== "pad" &&
        this.cellAllowed(this.you, col, row) &&
        !this.occupied(col, row) &&
        this._facilityOrthoNeighbor(col, row)
      ) {
        this.message = "設施不可緊鄰（含斜線；須與指揮部或其他設施隔開）";
      } else {
        this.message =
          kind === "pad"
            ? this._adjacentOwned(this.you, col, row) && this.ownerAt(col, row) < 0
              ? this._sideKnowsCell(this.you, col, row)
                ? "地板須緊鄰己方基地外側荒地"
                : "只能在已探索（未遮蔽）區域鋪地板"
              : "地板須緊鄰己方基地外側荒地（不可疊在已有地板上）"
            : "無法在此建設（己方區／佔用／香料障礙）";
      }
      return false;
    }
    if (kind === "pad") {
      this._claimPad(this.you, col, row, false);
      const t = BUILDINGS.pad.buildTime;
      this.message = `地板施工中（${t.toFixed(1)}s）· 完工前不擴視野`;
      return true;
    }
    this._spawnBuilding(this.you, kind, col, row, false);
    const spiceNote = this.isSpiceCell(col, row) ? " · 香料斑" : "";
    const t = BUILDINGS[kind].buildTime;
    this.message = `開始建造 ${BUILDINGS[kind].name}（${t.toFixed(0)}s）${spiceNote}`;
    return true;
  }

  /** @param {BuildingKind} kind */
  setBuildPick(kind) {
    if (kind === "hq") return;
    this.buildPick = kind;
  }

  /**
   * @param {boolean} [on]
   */
  setHosted(on = !this.hosted) {
    this.hosted = !!on;
    this.ghost = null;
    const f = this.factions[this.you];
    if (this.hosted && f) {
      f.aiBuildT = 0.4;
      f.aiRaidT = 1.2;
    }
    if (this.hosted) {
      this.message =
        this.status === "playing"
          ? "已託管：後勤交 AI；戰略目標仍由你選，戰鬥採波次出擊"
          : "開戰後託管後勤；戰略目標仍可自選";
    } else {
      this.message =
        this.status === "playing"
          ? "已取消託管：後勤改回手動（戰鬥仍是波次指揮 AI）"
          : "選人數後開戰；指揮部被毀即出局";
    }
    return this.hosted;
  }

  /**
   * @param {Side} side
   */
  barracksCount(side) {
    return this.buildings.filter(
      (b) => b.side === side && b.kind === "barracks" && this.isBuilt(b),
    ).length;
  }

  /**
   * Unit production duration (barracks shorten).
   * @param {Side} side
   * @param {RaidIntent} intent
   */
  produceTime(side, intent) {
    const base = RAID_INTENTS[intent].produceTime;
    const mul = Math.max(0.55, 1 - this.barracksCount(side) * 0.12);
    return base * mul;
  }

  /**
   * @param {Side} side
   */
  hasHq(side) {
    return this.buildings.some((b) => b.side === side && b.kind === "hq" && b.hp > 0);
  }

  /**
   * @param {Side} [side]
   * @param {RaidIntent} [intent]
   */
  raidCost(side = this.you, intent = this.raidIntent) {
    const base = Math.max(25, RAID_COST_BASE - this.barracksCount(side) * 5);
    if (intent === "scout") return Math.max(18, Math.floor(base * 0.55));
    if (intent === "intercept") return Math.max(22, Math.floor(base * 0.85));
    if (intent === "air") return Math.max(32, Math.floor(base * 1.15));
    return base;
  }

  /**
   * @param {Side} [side]
   * @param {RaidIntent} [intent]
   */
  raidSquadSize(_side = this.you, _intent = this.raidIntent) {
    // One vehicle／plane per sortie
    return 1;
  }

  /**
   * @param {Side} [side]
   * @param {RaidIntent} [intent]
   */
  canRaid(side = this.you, intent = this.raidIntent) {
    const f = this.factions[side];
    return (
      this.status === "playing" &&
      !this.paused &&
      !!f?.alive &&
      this.hasHq(side) &&
      !f.produce &&
      f.raidCool <= 0 &&
      this._armyCount(side) < ARMY_MAX &&
      f.spice >= this.raidCost(side, intent) &&
      this._canSpawnFromHq(side, intent)
    );
  }

  /**
   * Live mobile units for a side (action units; hard-capped by ARMY_MAX).
   * @param {Side} side
   */
  _armyCount(side) {
    let n = 0;
    for (const u of this.units) {
      if (u.side === side && u.hp > 0) n++;
    }
    return n;
  }

  /**
   * All mobile units (ground／air／future) spawn beside HQ only.
   * @param {Side} side
   * @param {RaidIntent} [intent]
   */
  _canSpawnFromHq(side, intent = "assault") {
    const air = intent === "air";
    if (this._hqSpawnCell(side, air)) return true;
    if (!air) {
      this._cmdShoveSpawnRim(side);
      return !!this._hqSpawnCell(side, false);
    }
    return false;
  }

  /**
   * Empty own-floor cell in the 8-neighborhood of HQ (sortie pad).
   * Prefers bias direction when several pads are free.
   * @param {Side} side
   * @param {boolean} [ignoreUnits] air may appear even if a tank occupies the pad
   * @returns {PathCell | null}
   */
  /**
   * HQ sortie rim (Chebyshev ≤1 around HQ, not the HQ cell itself).
   * @param {Side} side
   * @param {number} col
   * @param {number} row
   */
  _cmdIsHqSpawnPad(side, col, row) {
    const hq = this.buildings.find((b) => b.side === side && b.kind === "hq" && b.hp > 0);
    if (!hq) return false;
    const ad = Math.max(Math.abs(col - hq.col), Math.abs(row - hq.row));
    return ad === 1;
  }

  _hqSpawnCell(side, ignoreUnits = false) {
    const hq = this.buildings.find((b) => b.side === side && b.kind === "hq");
    if (!hq) return null;
    const bias = this._raidBias(side);
    /** @type {{ col: number, row: number, score: number }[]} */
    const open = [];
    // Prefer ring-1 pads; fall back to ring-2 owned floor if the rim is clogged.
    for (let ring = 1; ring <= 2; ring++) {
      for (let dr = -ring; dr <= ring; dr++) {
        for (let dc = -ring; dc <= ring; dc++) {
          if (Math.max(Math.abs(dc), Math.abs(dr)) !== ring) continue;
          const c = hq.col + dc;
          const r = hq.row + dr;
          if (c < 0 || r < 0 || c >= COLS || r >= ROWS) continue;
          if (this.ownerAt(c, r) !== side) continue;
          if (this.isGroundBlocked(c, r)) continue;
          const { x, y } = cellCenter(c, r);
          if (!ignoreUnits && !this._groundUnitClear(x, y, null, UNIT_GAP, TANK_R)) continue;
          if (!ignoreUnits && this._cellHasOtherTank(c, r, -1)) continue;
          const align = dc * bias.x + dr * bias.y;
          open.push({
            col: c,
            row: r,
            score: align * 3 - ring * 2.5 + Math.random() * 0.1,
          });
        }
      }
      if (open.length) break;
    }
    if (!open.length) return null;
    open.sort((a, b) => b.score - a.score);
    return { col: open[0].col, row: open[0].row };
  }

  /**
   * Shove idle standby tanks off the HQ sortie pads so production can finish.
   * Only the true spawn rim — not the whole inner base (that caused thrash).
   * @param {Side} side
   */
  _cmdShoveSpawnRim(side) {
    const hq = this.buildings.find((b) => b.side === side && b.kind === "hq" && b.hp > 0);
    if (!hq) return;
    let i = 0;
    for (const u of this.units) {
      if (u.side !== side || u.hp <= 0 || u.domain === "air") continue;
      if (u.dispatched || u.targetId != null) continue;
      if (u.musterHold) continue;
      const cell = worldToCell(u.x, u.y);
      if (!cell || !this._cmdIsHqSpawnPad(side, cell.col, cell.row)) continue;
      // Keep a stable outside aim; only re-pick if blocked／occupied.
      const post = u.directive;
      const hasPost =
        post?.kind === "guard" && this._cmdStandbyPostOk(side, post.x, post.y, u);
      if (!hasPost) this._cmdGiveGuard(u, (u.id + 3 + i++) % 17, true);
      // Nudge outward immediately so the pad frees this frame.
      const ang = Math.atan2(u.y - hq.y, u.x - hq.x) || u.id * 0.7;
      const nx = u.x + Math.cos(ang) * (CELL * 0.85);
      const ny = u.y + Math.sin(ang) * (CELL * 0.85);
      if (!this.worldBlocked(nx, ny, u.r) && this._groundUnitClear(nx, ny, u, UNIT_GAP * 0.5)) {
        u.x = nx;
        u.y = ny;
        u.path = null;
        u.stuckT = 0;
        u.escapeT = 0;
      }
    }
    this._refreshGroundOccupy();
  }

  /**
   * First free cell a few steps along raid bias — sortie staging point.
   * @param {Side} side
   * @param {number} sc
   * @param {number} sr
   * @returns {PathCell | null}
   */
  _pickSortieExit(side, sc, sr) {
    const bias = this._raidBias(side);
    const hq = this.buildings.find((b) => b.side === side && b.kind === "hq");
    /** @type {{ col: number, row: number, score: number }[]} */
    const cand = [];
    for (let dist = 2; dist <= 5; dist++) {
      for (const [dc, dr] of ORTHO) {
        const c = sc + dc * dist;
        const r = sr + dr * dist;
        if (c < 1 || r < 1 || c >= COLS - 1 || r >= ROWS - 1) continue;
        if (this.isGroundBlocked(c, r)) continue;
        if (this._cellHasOtherTank(c, r, -1)) continue;
        const { x, y } = cellCenter(c, r);
        if (this.worldBlocked(x, y, TANK_R)) continue;
        let score = dc * bias.x + dr * bias.y;
        if (hq) score += (Math.abs(c - hq.col) + Math.abs(r - hq.row)) * 0.15;
        cand.push({ col: c, row: r, score });
      }
    }
    if (!cand.length) return null;
    cand.sort((a, b) => b.score - a.score);
    return { col: cand[0].col, row: cand[0].row };
  }

  /**
   * Rally: every mobile unit appears beside the command center.
   * @param {Side} side
   * @param {RaidIntent} intent
   * @returns {{ x: number, y: number } | null}
   */
  _spawnRally(side, intent) {
    const air = intent === "air";
    const cell = this._hqSpawnCell(side, air);
    if (!cell) return null;
    const { x, y } = cellCenter(cell.col, cell.row);
    return air ? { x, y: y - 10 } : { x, y };
  }

  tryRaid() {
    if (this.hosted) {
      this.message = "託管中：出擊由 AI 執行（取消託管後可手動）";
      return false;
    }
    return this._launchRaid(this.you, this.raidIntent, false);
  }

  /**
   * @param {Side} side
   * @param {RaidIntent} intent
   * @param {boolean} fromAi
   */
  _launchRaid(side, intent, fromAi) {
    const f = this.factions[side];
    if (
      this.status !== "playing" ||
      this.paused ||
      !f?.alive ||
      !this.hasHq(side) ||
      f.raidCool > 0
    ) {
      if (side === this.you && !fromAi && !this.hosted) {
        this.message =
          this.paused
            ? "暫停中"
            : f && f.raidCool > 0
              ? `出擊冷卻 ${f.raidCool.toFixed(1)}s`
              : "無法出擊（指揮部／冷卻）";
      }
      return false;
    }
    if (f.produce) {
      if (side === this.you && !fromAi && !this.hosted) {
        this.message = `生產中 ${f.produce.t.toFixed(1)}s`;
      }
      return false;
    }
    if (this._armyCount(side) >= ARMY_MAX) {
      if (side === this.you && !fromAi && !this.hosted) {
        this.message = `單位已滿（${ARMY_MAX}）`;
      }
      return false;
    }
    const cell = this._hqSpawnCell(side, intent === "air");
    if (!cell) {
      if (side === this.you && !fromAi && !this.hosted) {
        this.message = "指揮部旁沒有空地可出擊——清出周圍八格或移開車輛";
      }
      return false;
    }
    const cost = this.raidCost(side, intent);
    if (f.spice < cost) {
      if (side === this.you && !fromAi && !this.hosted) {
        this.message = "香料不足，無法出擊";
      }
      return false;
    }

    f.spice -= cost;
    const coolMul = Math.max(0.55, 1 - this.barracksCount(side) * 0.12);
    f.raidCool = (intent === "scout" ? 3.6 : 5.2) * coolMul;
    const maxT = this.produceTime(side, intent);
    f.produce = {
      intent,
      t: maxT,
      maxT,
      col: cell.col,
      row: cell.row,
    };
    this.events.push({ type: "produce", side, intent });
    const label = RAID_INTENTS[intent].name;
    if (side === this.you) {
      this.message =
        fromAi || this.hosted
          ? `託管生產${label}（${maxT.toFixed(1)}s）`
          : `${label}生產中（${maxT.toFixed(1)}s）`;
      this.pushLog(`我方生產${label}`);
    } else {
      this.pushLog(`${f.name}生產${label}`);
    }
    return true;
  }

  /**
   * @param {Side} side
   */
  _homePoint(side) {
    const own = this.buildings.filter((b) => b.side === side);
    if (own.length) {
      const hq = own.find((b) => b.kind === "hq") || own[0];
      return { x: hq.x, y: hq.y };
    }
    const z = this.zones[side];
    return cellCenter(
      Math.floor((z.c0 + z.c1) / 2),
      Math.floor((z.r0 + z.r1) / 2),
    );
  }

  /**
   * March heading from intel only — never omniscient enemy HQ.
   * @param {Side} side
   */
  _raidBias(side) {
    const own = this._homePoint(side);
    /** @type {{ x: number, y: number } | null} */
    let known = null;
    let knownD = Infinity;
    for (const b of this.buildings) {
      if (b.side === side) continue;
      if (!this._sideKnowsWorld(side, b.x, b.y)) continue;
      const d = Math.hypot(b.x - own.x, b.y - own.y);
      if (d < knownD) {
        knownD = d;
        known = b;
      }
    }
    let ang;
    if (known) {
      ang = Math.atan2(known.y - own.y, known.x - own.x) + (Math.random() - 0.5) * 0.8;
    } else {
      // Unknown map: fan toward center with wide noise (not a laser to foes)
      ang =
        Math.atan2(WORLD_H * 0.5 - own.y, WORLD_W * 0.5 - own.x) +
        (Math.random() - 0.5) * 2.6;
    }
    return { x: Math.cos(ang), y: Math.sin(ang) };
  }

  /**
   * Pick／refresh an explore waypoint when no contact.
   * @param {Unit} u
   */
  _ensureHuntPoint(u) {
    const dHunt = Math.hypot(u.huntX - u.x, u.huntY - u.y);
    if (u.huntT > 0 && dHunt > 36) return;

    if (u.intent === "scout" || u.domain === "air") {
      const spot = this._pickScoutHunt(u.side, u.x, u.y, 110, {
        air: u.domain === "air",
      });
      if (spot) {
        u.huntX = spot.x;
        u.huntY = spot.y;
        u.huntT = 7 + Math.random() * 4;
        return;
      }
    }

    // Prefer last-known enemy building if intel has one
    const own = this._homePoint(u.side);
    let known = null;
    let knownD = Infinity;
    for (const b of this.buildings) {
      if (b.side === u.side) continue;
      if (!this._sideKnowsWorld(u.side, b.x, b.y)) continue;
      const d = Math.hypot(b.x - u.x, b.y - u.y);
      if (d < knownD) {
        knownD = d;
        known = b;
      }
    }
    if (known && Math.random() < 0.7) {
      u.huntX = known.x + (Math.random() - 0.5) * 40;
      u.huntY = known.y + (Math.random() - 0.5) * 40;
      u.huntT = 8 + Math.random() * 3;
      return;
    }

    const heading = this._raidBias(u.side);
    const dist = 160 + Math.random() * 260;
    u.huntX = Math.max(24, Math.min(WORLD_W - 24, u.x + heading.x * dist));
    u.huntY = Math.max(24, Math.min(WORLD_H - 24, u.y + heading.y * dist));
    // Avoid sitting on home forever
    if (Math.hypot(u.huntX - own.x, u.huntY - own.y) < 80) {
      u.huntX = Math.max(24, Math.min(WORLD_W - 24, own.x + heading.x * (220 + Math.random() * 120)));
      u.huntY = Math.max(24, Math.min(WORLD_H - 24, own.y + heading.y * (220 + Math.random() * 120)));
    }
    u.huntT = 6 + Math.random() * 5;
  }

  /**
   * Score a fog cell as a scout probe (higher = better).
   * @param {Side} side
   * @param {number} c
   * @param {number} r
   * @param {number} fromX
   * @param {number} fromY
   * @param {number} minDist
   * @param {{
   *   air?: boolean,
   *   bias: { x: number, y: number },
   *   home: { x: number, y: number },
   *   obj: { x: number, y: number } | null,
   *   spices: { c: number, r: number }[],
   * }} ctx
   */
  _scoreScoutHuntCell(side, c, r, fromX, fromY, minDist, ctx) {
    const air = !!ctx.air;
    if (c < 1 || r < 1 || c >= COLS - 1 || r >= ROWS - 1) return null;
    if (this._sideKnowsCell(side, c, r)) return null;
    if (!air && this.isGroundBlocked(c, r)) return null;
    const { x: wx, y: wy } = cellCenter(c, r);
    if (!air && this.worldBlocked(wx, wy, TANK_R)) return null;
    const d = Math.hypot(wx - fromX, wy - fromY);
    if (d < minDist) return null;
    // Prefer mid-range frontier probes over map-edge suicide runs.
    let score = 220 - Math.abs(d - (air ? 280 : 240)) * 0.28 + Math.random() * 24;
    score += ((wx - ctx.home.x) * ctx.bias.x + (wy - ctx.home.y) * ctx.bias.y) * 0.08;
    if (ctx.obj) {
      score += 100 / (1 + Math.hypot(wx - ctx.obj.x, wy - ctx.obj.y) * 0.01);
    }
    for (const s of ctx.spices) {
      const sx = s.c * CELL + CELL / 2;
      const sy = s.r * CELL + CELL / 2;
      score += 80 / (1 + Math.hypot(wx - sx, wy - sy) * 0.012);
    }
    let edge = 0;
    for (const [dc, dr] of ORTHO) {
      if (this._sideKnowsCell(side, c + dc, r + dr)) edge++;
    }
    // Prefer cells that border known ground (expand the frontier).
    if (edge === 0) score -= 40;
    else score += edge * 22;
    return { x: wx, y: wy, score, edge };
  }

  /**
   * Scout toward unknown desert cells (frontier peel).
   * Air ignores ground solids — fly over cliffs／facilities.
   * @param {Side} side
   * @param {number} x
   * @param {number} y
   * @param {number} [minDist]
   * @param {{ air?: boolean }} [opts]
   */
  _pickScoutHunt(side, x, y, minDist = 110, opts = {}) {
    const air = !!opts.air;
    const ctx = {
      air,
      bias: this._raidBias(side),
      home: this._homePoint(side),
      obj: this._cmdPickObjective(side),
      spices: this._knownOpenSpice(side),
    };
    let best = null;
    let bestScore = -Infinity;
    const samples = air ? 96 : 56;
    for (let i = 0; i < samples; i++) {
      const c = 2 + ((Math.random() * (COLS - 4)) | 0);
      const r = 2 + ((Math.random() * (ROWS - 4)) | 0);
      const hit = this._scoreScoutHuntCell(side, c, r, x, y, minDist, ctx);
      if (!hit) continue;
      if (hit.score > bestScore) {
        bestScore = hit.score;
        best = { x: hit.x, y: hit.y };
      }
    }
    // Random miss (sparse fog): walk rings around the unit for a frontier cell.
    if (!best) {
      const origin = worldToCell(x, y);
      if (origin) {
        for (let ring = 2; ring <= 14 && !best; ring++) {
          for (let dr = -ring; dr <= ring; dr++) {
            for (let dc = -ring; dc <= ring; dc++) {
              if (Math.max(Math.abs(dc), Math.abs(dr)) !== ring) continue;
              const hit = this._scoreScoutHuntCell(
                side,
                origin.col + dc,
                origin.row + dr,
                x,
                y,
                Math.min(minDist, CELL * 2.2),
                ctx,
              );
              if (!hit || hit.edge === 0) continue;
              if (hit.score > bestScore) {
                bestScore = hit.score;
                best = { x: hit.x, y: hit.y };
              }
            }
          }
          if (best) break;
        }
      }
    }
    return best;
  }

  /**
   * @param {Side} side
   */
  /** @deprecated use _spawnRally */
  _spawnSideEdge(side) {
    return this._spawnRally(side, "assault") ?? this._homePoint(side);
  }

  /**
   * @param {Side} side
   * @param {number} x
   * @param {number} y
   * @param {RaidIntent} [intent]
   */
  _spawnUnit(side, x, y, intent = "assault") {
    const scout = intent === "scout";
    const air = intent === "air";
    const hp = air ? 30 : scout ? 28 : 36;
    const bias = this._raidBias(side);
    const facing = Math.atan2(bias.y, bias.x);
    // Ground: exact HQ-adjacent cell center (no random teleport)
    const sx = x;
    const sy = y;
    /** @type {Unit} */
    const u = {
      id: nid(),
      side,
      x: sx,
      y: sy,
      hp,
      maxHp: hp,
      speed: (air ? 72 : scout ? 58 : 48) + Math.random() * 12,
      dmg: air ? 7 : scout ? 4 : intent === "intercept" ? 9 : 8,
      range: air ? 56 : scout ? 44 : 52,
      cool: 0.2 + Math.random() * 0.3,
      r: air ? 8 : scout ? SCOUT_R : TANK_R,
      flash: 0,
      targetId: null,
      targetKind: null,
      retargetT: 0,
      directive: null,
      dispatched: false,
      musterHold: false,
      intent,
      domain: air ? "air" : "ground",
      vision: air ? VISION_SCOUT : scout ? VISION_SCOUT : VISION_UNIT,
      facing,
      aim: facing,
      muzzle: 0,
      dustT: 0,
      bob: Math.random() * Math.PI * 2,
      trackOff: Math.random() * 40,
      path: null,
      pathI: 0,
      pathGc: -1,
      pathGr: -1,
      pathAge: 0,
      stuckT: 0,
      prevX: sx,
      prevY: sy,
      huntX: sx + bias.x * 200,
      huntY: sy + bias.y * 200,
      huntT: 5 + Math.random() * 3,
      escapeCol: -1,
      escapeRow: -1,
      escapeT: 0,
      strikeViaDone: false,
      // Leave HQ pad before stuck／escape logic can yank the tank backward into solids
      graceT: air ? 0 : 2.2,
      // Guard／exit progress: net move from this anchor over moveAnchorT
      moveAnchorX: sx,
      moveAnchorY: sy,
      moveAnchorT: 0,
      guardFails: [],
      guardPickN: 0,
      lastFireT: 0,
    };
    this.units.push(u);
    if (!air) this._emitDust(sx, sy, 4);
    return u;
  }

  /**
   * @param {number} dt
   */
  tick(dt) {
    this.events = [];
    if (this.status === "playing" && !this.paused) this.playTime += dt;
    if (this.status !== "playing" || this.paused) return this.events;

    this.time += dt;
    for (const f of this.factions) {
      if (f.raidCool > 0) f.raidCool -= dt;
    }
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 8);

    this._tickConstruction(dt);
    this._tickProduction(dt);
    this._tickIncome(dt);
    this._tickAllAi(dt);
    this._tickTurrets(dt);
    this._tickSilos(dt);
    this._tickUnits(dt);
    this._tickShots(dt);
    this._tickFx(dt);
    this._refreshVision();
    this._tickCamera(dt);
    this._checkEnd();

    return this.events;
  }

  /** @param {number} dt */
  _tickConstruction(dt) {
    for (const b of this.buildings) {
      if (!b.buildLeft || b.buildLeft <= 0) continue;
      b.buildLeft -= dt;
      if (b.buildLeft > 0) continue;
      b.buildLeft = 0;
      this._spawnBuildBurst(b.x, b.y, this.factions[b.side]?.ink ?? "#ccc");
      this.events.push({ type: "build", side: b.side, kind: b.kind, done: true });
      if (b.side === this.you) {
        this.message = `${BUILDINGS[b.kind].name} 完工`;
        this.pushLog(`${BUILDINGS[b.kind].name}完工`);
      }
    }
  }

  /** @param {number} dt */
  _tickProduction(dt) {
    for (const f of this.factions) {
      if (!f.alive || !f.produce) continue;
      f.produce.t -= dt;
      if (f.produce.t > 0) continue;
      const order = f.produce;
      f.produce = null;
      const air = order.intent === "air";
      // Spawn on the reserved pad (same cell as the progress ring), not a fresh pick
      let cell = null;
      if (
        this.ownerAt(order.col, order.row) === f.id &&
        !this.isGroundBlocked(order.col, order.row) &&
        (air ||
          this._groundUnitClear(
            cellCenter(order.col, order.row).x,
            cellCenter(order.col, order.row).y,
            null,
            UNIT_GAP,
            TANK_R,
          ))
      ) {
        cell = { col: order.col, row: order.row };
      }
      if (!cell) cell = this._hqSpawnCell(f.id, air);
      if (!cell && !air) {
        // Idle tanks clogging the rim — shove them out and retry once.
        this._cmdShoveSpawnRim(f.id);
        cell = this._hqSpawnCell(f.id, false);
      }
      if (!cell) {
        // Refund half if nowhere to exit
        f.spice += Math.floor(this.raidCost(f.id, order.intent) * 0.5);
        if (f.id === this.you) {
          this.message = "出車口被堵，生產取消（退還半價香料）";
          this.pushLog("生產取消");
        }
        continue;
      }
      const { x, y } = cellCenter(cell.col, cell.row);
      const spawned = this._spawnUnit(f.id, x, air ? y - 10 : y, order.intent);
      this._cmdOnUnitSpawned(spawned);
      this.raids += 1;
      this.events.push({ type: "raid", side: f.id, size: 1, intent: order.intent });
      const label = RAID_INTENTS[order.intent].name;
      const staging =
        spawned.directive?.kind === "rally" || spawned.directive?.kind === "guard";
      if (f.id === this.you) {
        if (staging && order.intent !== "scout") {
          const brain = f.brain;
          const ready = this._cmdMusterReadyCount(f.id);
          const need = brain?.musterNeed ?? 2;
          this.message = `${label}完工 · 待命協防（${ready}/${need}）`;
          this.pushLog(`我方${label}→待命`);
        } else {
          this.message = `${label}已出發`;
          this.pushLog(`我方${label}出發`);
        }
      } else {
        this.pushLog(staging ? `${f.name}${label}→待命` : `${f.name}${label}`);
        if (Math.random() < 0.45) {
          this.message = staging
            ? `${f.name} ${label}待命協防`
            : `${f.name} 派出${label}`;
        }
      }
    }
  }

  /** Sticky fog from each faction's buildings／units. */
  _refreshVision() {
    for (let side = 0; side < this.factions.length; side++) {
      const map = this.intel[side];
      const f = this.factions[side];
      if (!map || !f?.alive) continue;
      /** Freshly opened cells this tick (for spice-patch discovery). */
      const opened = /** @type {{ c: number, r: number }[]} */ ([]);
      /**
       * @param {Uint8Array} m
       * @param {number} wx
       * @param {number} wy
       * @param {number} radius
       * @param {boolean} countFogReward
       */
      const markTracked = (m, wx, wy, radius, countFogReward) => {
        const rCells = Math.ceil(radius / CELL) + 1;
        const c0 = Math.floor(wx / CELL);
        const r0 = Math.floor(wy / CELL);
        const r2 = radius * radius;
        let fresh = 0;
        for (let r = r0 - rCells; r <= r0 + rCells; r++) {
          for (let c = c0 - rCells; c <= c0 + rCells; c++) {
            if (c < 0 || r < 0 || c >= COLS || r >= ROWS) continue;
            const cx = c * CELL + CELL / 2;
            const cy = r * CELL + CELL / 2;
            if ((cx - wx) * (cx - wx) + (cy - wy) * (cy - wy) > r2) continue;
            const idx = r * COLS + c;
            if (m[idx] === 1) continue;
            m[idx] = 1;
            fresh++;
            opened.push({ c, r });
          }
        }
        if (countFogReward && fresh > 0) this._grantFogExploreSpice(side, fresh);
      };

      for (const b of this.buildings) {
        if (b.side !== side || b.kind === "pad" || !this.isBuilt(b)) continue;
        // Base vision reveals for pads, but does not farm fog-spice cap.
        markTracked(map, b.x, b.y, VISION_BUILD, false);
      }
      for (const u of this.units) {
        if (u.side !== side || u.hp <= 0) continue;
        markTracked(map, u.x, u.y, u.vision, true);
      }
      this._checkExploreDiscoveries(side, opened);
    }
    this.revealed = this.intel[this.you] || this.intel[0];
  }

  /**
   * Unit-opened fog → small spice (capped per match). Same for human＆AI.
   * @param {Side} side
   * @param {number} cells
   */
  _grantFogExploreSpice(side, cells) {
    const f = this.factions[side];
    if (!f?.alive || cells <= 0) return;
    const room = FOG_SPICE_CAP - f.fogSpiceEarned;
    if (room <= 0) return;
    const gain = Math.min(room, cells * FOG_SPICE_PER_CELL);
    f.fogSpiceEarned += gain;
    f.spice += gain;
    if (side === this.you) this.score += Math.floor(gain * 2);
  }

  /**
   * First sight of spice patches／enemy buildings → bounty.
   * @param {Side} side
   * @param {{ c: number, r: number }[]} opened
   */
  _checkExploreDiscoveries(side, opened) {
    const f = this.factions[side];
    if (!f?.alive) return;

    for (const { c, r } of opened) {
      const key = `${c},${r}`;
      if (!this.isSpiceCell(c, r) || f.foundSpice.has(key)) continue;
      f.foundSpice.add(key);
      f.spice += SPICE_PATCH_BOUNTY;
      if (side === this.you) {
        this.score += 15;
        this.message = `發現香料斑 · +${SPICE_PATCH_BOUNTY} 香料`;
        this.pushLog(`發現香料斑 +${SPICE_PATCH_BOUNTY}`);
        this.events.push({ type: "discover", kind: "spice" });
      } else {
        this.pushLog(`${f.short}發現香料斑`);
      }
    }

    for (const b of this.buildings) {
      if (b.side === side || b.hp <= 0 || b.kind === "pad") continue;
      if (f.foundBuildings.has(b.id)) continue;
      if (!this._sideKnowsWorld(side, b.x, b.y)) continue;
      const bounty = DISCOVER_BOUNTY[b.kind];
      if (bounty == null || bounty <= 0) continue;
      f.foundBuildings.add(b.id);
      f.spice += bounty;
      const label = BUILDINGS[b.kind]?.name ?? b.kind;
      if (side === this.you) {
        this.score += bounty;
        this.message = `發現敵方${label} · +${bounty} 香料`;
        this.pushLog(`發現${label} +${bounty}`);
        this.events.push({ type: "discover", kind: b.kind });
      } else {
        this.pushLog(`${f.short}發現敵${label}`);
      }
    }
  }

  /**
   * Known spice cells not yet owned by this side (fair — requires intel).
   * @param {Side} side
   * @returns {{ c: number, r: number }[]}
   */
  _knownOpenSpice(side) {
    /** @type {{ c: number, r: number }[]} */
    const out = [];
    for (const key of this.spiceLeft.keys()) {
      if ((this.spiceLeft.get(key) ?? 0) <= 0) continue;
      const parts = key.split(",");
      const c = Number(parts[0]);
      const r = Number(parts[1]);
      if (!this._sideKnowsCell(side, c, r)) continue;
      if (this.ownerAt(c, r) === side) continue;
      out.push({ c, r });
    }
    return out;
  }

  /**
   * Manhattan distance from own claim to nearest known open spice (0 = on our pad).
   * @param {Side} side
   */
  _spiceApproachDist(side) {
    const open = this._knownOpenSpice(side);
    if (!open.length) return Infinity;
    let best = Infinity;
    for (const s of open) {
      if (this.ownerAt(s.c, s.r) === side) return 0;
      for (let i = 0; i < this.claim.length; i++) {
        if (this.claim[i] !== side) continue;
        const d = Math.abs((i % COLS) - s.c) + Math.abs(((i / COLS) | 0) - s.r);
        if (d < best) best = d;
      }
    }
    return best;
  }

  /**
   * Drain one harvest tick from a spice cell; remove when spent.
   * @param {number} col
   * @param {number} row
   * @param {Side} side
   */
  _harvestSpiceCell(col, row, side) {
    const key = `${col},${row}`;
    const cur = this.spiceLeft.get(key);
    if (cur == null || cur <= 0) return;
    const left = cur - 1;
    if (left > 0) {
      this.spiceLeft.set(key, left);
      return;
    }
    this.spiceLeft.delete(key);
    this.events.push({ type: "spice-deplete", col, row, side });
    const f = this.factions[side];
    if (side === this.you) {
      this.message = "香料斑枯竭 · 需另覓新斑";
      this.pushLog("香料斑枯竭");
    } else if (f) {
      this.pushLog(`${f.short}香料斑枯竭`);
    }
  }

  /** @param {number} dt */
  _tickIncome(dt) {
    this.incomeT += dt;
    if (this.incomeT < SPICE_INCOME_PERIOD) return;
    this.incomeT = 0;
    /** @type {number[]} */
    const add = this.factions.map(() => 2);
    /** @type {Building[][]} */
    const bySide = this.factions.map(() => []);
    for (const b of this.buildings) {
      if (b.kind !== "extractor" || !this.isBuilt(b)) continue;
      bySide[b.side]?.push(b);
    }
    for (let side = 0; side < bySide.length; side++) {
      const list = bySide[side];
      // Prefer counting spice-patch extractors first for better yield order feel
      list.sort((a, b) => {
        const as = this.isSpiceCell(a.col, a.row) ? 0 : 1;
        const bs = this.isSpiceCell(b.col, b.row) ? 0 : 1;
        return as - bs;
      });
      list.forEach((b, i) => {
        let y = EXTRACT_YIELD[Math.min(i, EXTRACT_YIELD.length - 1)];
        if (this.isSpiceCell(b.col, b.row)) {
          y += 3;
          this._harvestSpiceCell(b.col, b.row, /** @type {Side} */ (side));
        }
        add[side] += y;
      });
    }
    for (let i = 0; i < this.factions.length; i++) {
      if (this.factions[i].alive) this.factions[i].spice += add[i];
    }
  }

  /** @param {number} dt */
  _tickAllAi(dt) {
    for (const f of this.factions) {
      if (!f.alive) continue;
      // Combat command for every faction (units follow strategy, not freelancing).
      this._cmdThink(f.id, dt);

      const isYouHosted = f.human && this.hosted;
      const isCpu = !f.human;
      // Logistics: human manual unless hosted; CPU／hosted AI builds＆produces by same strategy goal.
      if (!isYouHosted && !isCpu) continue;

      const p = f.personality;
      const brain = f.brain;
      const hungry = !!this._aiNextLogisticsNeed(f.id);
      // Adaptive personality: after 5 minutes, rusher that keeps failing shifts
      // toward turtle; turtle that's ahead shifts toward rusher aggression.
      let effectiveP = p;
      if (this.playTime > 300) {
        if (brain.adaptiveShiftT > 0) {
          brain.adaptiveShiftT -= dt;
          effectiveP = brain.adaptiveShift ? "turtle" : "rusher";
        } else {
          if (p === "rusher" && (brain.consecFails >= 3 || f.spice < 30)) {
            brain.adaptiveShift = true;
            brain.adaptiveShiftT = 30; // 2 cycles (~2x 15s build tick)
          } else if (p === "turtle" && f.successScore >= 120 && f.spice >= 50) {
            brain.adaptiveShift = false;
            brain.adaptiveShiftT = 30;
          }
        }
      }
      // While the base still wants buildings, tick build more often and raid less.
      const buildBase = hungry
        ? effectiveP === "turtle"
          ? 2.6
          : effectiveP === "rusher"
            ? 3.4
             : 3.0
         : effectiveP === "turtle"
           ? 4.2
           : effectiveP === "rusher"
             ? 3.8
             : 4.0;
       const raidBase = hungry
         ? effectiveP === "turtle"
           ? 18
           : effectiveP === "rusher"
             ? 9
             : 12
         : effectiveP === "turtle"
           ? 14
           : effectiveP === "rusher"
             ? 5.2
             : 8;
      const hostMulB = isYouHosted ? 0.55 : 1;
      const hostMulR = isYouHosted ? 0.5 : 1;

      f.aiBuildT -= dt;
      f.aiRaidT -= dt;
      if (f.aiBuildT <= 0) {
        f.aiBuildT = buildBase * hostMulB + Math.random() * 1.2;
        this._aiTryBuild(f.id);
      }
      if (f.aiRaidT <= 0) {
        f.aiRaidT = raidBase * hostMulR + Math.random() * 3;
        this._cmdTryProduce(f.id);
      }
    }
  }

  /**
   * @param {Side} side
   * @returns {boolean}
   */
  /**
   * Whether the base is threatened, with hysteresis: threat must persist for
   * 2+ seconds before returning true (entering defend), and stays true for
   * 3 seconds after threat clears (staying in defend).
   * @param {Side} side
   * @param {number} [dt]
   * @returns {boolean}
   */
  _cmdBaseThreatened(side, dt = 0) {
    const home = this._homePoint(side);
    const f = this.factions[side];
    const brain = f?.brain;
       const rad = f?.personality === "turtle" ? 320 : f?.personality === "rusher" ? 210 : 260;
    const now = this.units.some(
      (u) => u.side !== side && u.hp > 0 && Math.hypot(u.x - home.x, u.y - home.y) < rad,
    );
    if (!brain) return now;
    if (now) {
      brain.defendHoldT += dt;
    } else {
      brain.defendHoldT = Math.max(0, brain.defendHoldT - dt);
    }
    // Enter defend after 2s of sustained threat; exit only after 3s of no threat.
    if (now && brain.defendHoldT < 2) return false;
    if (!now && brain.defendHoldT > 0 && brain.defendHoldT < 3) return true;
    return now;
  }

  /**
   * Rough defense pressure around a building (turrets／garrison).
   * @param {Building} obj
   */
  _cmdObjectiveDefense(obj) {
    let score = obj.kind === "hq" ? 2.0 : obj.kind === "barracks" ? 1.2 : 0.5;
    // Bonus for built buildings (not under construction) - harder to take early
    if (!obj.buildLeft || obj.buildLeft <= 0) score += 0.3;
    for (const b of this.buildings) {
      if (b.side !== obj.side || b.hp <= 0) continue;
      if (b.kind !== "turret" && b.kind !== "silo") continue;
      // Skip defenses that are under construction
      if (b.buildLeft && b.buildLeft > 0) continue;
      const d = Math.hypot(b.x - obj.x, b.y - obj.y);
      if (d < 150) score += b.kind === "turret" ? 2.0 : 1.1;
    }
    for (const u of this.units) {
      if (u.side !== obj.side || u.hp <= 0) continue;
      const d = Math.hypot(u.x - obj.x, u.y - obj.y);
      if (d < 130) score += u.domain === "air" ? 0.7 : 1.2;
    }
    return score;
  }

  /**
   * Estimate the combined DPS of the side's dispatched strike wave.
   * Each assault unit = 8 dmg per shot, air = 7, intercept = 9, scout = 4.
   * Approximate fire cycle at ~0.6s, so dps ≈ dmg * 1.6 / count.
   * @param {Side} side
   * @param {CommandBrain | null} [brain]
   * @returns {number}
   */
  _cmdWaveDps(side, brain) {
    const waveIds = brain?.waveIds ?? [];
    if (!waveIds.length) {
      // Fall back to all live dispatched units if brain waveIds is empty.
      return this.units
        .filter((u) => u.side === side && u.hp > 0 && u.dispatched)
        .reduce((sum, u) => sum + u.dmg * 1.6, 0);
    }
    return this.units
      .filter((u) => u.side === side && u.hp > 0 && waveIds.includes(u.id))
      .reduce((sum, u) => sum + u.dmg * 1.6, 0);
  }

  /**
   * Count how many sibling wave members are currently engaging a target (unit or building).
   * Used for spread-fire: deprioritize targets already being shot at by brothers-in-arms.
   * @param {Unit} u
   * @param {number} targetId
   * @returns {number}
   */
  _waveEngagedCount(u, targetId) {
    const brain = this.factions[u.side]?.brain;
    if (!brain?.waveIds || !brain.waveIds.length) return 0;
    let count = 0;
    for (const id of brain.waveIds) {
      if (id === u.id) continue;
      const sib = this.units.find((x) => x.id === id && x.hp > 0);
      if (!sib || !sib.dispatched) continue;
      // Sibling is engaging the same target via lock or active shot.
      if (sib.targetId === targetId) {
        count++;
        continue;
      }
      // Check for in-flight shots from this sibling toward the target.
      for (const s of this.shots) {
        if (s.side === u.side && s.targetId === targetId && s.life > 0) {
          count++;
          break;
        }
      }
    }
    return count;
  }

  /**
   * Best known enemy building for strategic strikes — avoids recent failures,
   * prefers fresh enemy seats, and respects cooldown blacklists.
   * @param {Side} side
   * @returns {Building | null}
   */
  _cmdPickObjective(side) {
    const f = this.factions[side];
    const brain = f?.brain;
    const home = this._homePoint(side);
   const waveDps = this._cmdWaveDps(side, brain);
   
   // Find the most effective unit type for this side's current wave
   let bestUnitIntent = "assault";
   const waveIds = brain?.waveIds ?? [];
   if (waveIds.length > 0) {
     const firstUnit = this.units.find(u => waveIds.includes(u.id));
     if (firstUnit) bestUnitIntent = firstUnit.intent;
   }
    
    // HQ is always the top priority if its location is known - force select it
    for (const b of this.buildings) {
      if (b.side !== side && b.kind === "hq" && b.hp > 0 && this._sideKnowsWorld(side, b.x, b.y)) {
        return b;
      }
    }
    /** @type {Building | null} */
    let best = null;
    let bestScore = Infinity;
    for (const b of this.buildings) {
      if (b.side === side || b.hp <= 0 || b.kind === "pad") continue;
      if (!this._sideKnowsWorld(side, b.x, b.y)) continue;
      // HQ is always prioritized - never blacklist it even if previous attacks failed
      if (brain && b.kind !== "hq" && (brain.objCoolUntil[b.id] ?? 0) > this.time) continue;
      const d = Math.hypot(b.x - home.x, b.y - home.y);
      let value = this._strategicValue(bestUnitIntent, "building", b.kind, null);
      
      // Dynamic value adjustments based on game state
      // Extractors become more valuable if enemy has many (income denial)
      const extractorCount = this.buildings.filter(
        x => x.side === b.side && x.kind === "extractor" && x.hp > 0
      ).length;
      if (b.kind === "extractor" && extractorCount >= 3) value *= 1.25;
      
      // Prioritize buildings under construction (easy targets to finish off)
      if (b.buildLeft > 0) {
        value *= 1.4; // Building under construction is a high-priority target
        const hpRatio = b.buildLeft / b.buildMax;
        if (hpRatio < 0.5) value *= 1.3; // Nearly finished = even more important
      }
      
      // HQ gets special priority - minimize failure penalty to ensure it's always targeted
      const fails = brain?.objFails[b.id] ?? 0;
      if (b.kind === "hq") {
        // HQ: very small penalty for failures, never avoid due to cooldown
        value *= Math.max(0.7, 1 - fails * 0.05);
        // Never blacklist HQ
      } else {
        if (fails > 0) value *= Math.max(0.35, 1 - fails * 0.22);
        
        // After a wipe on one seat, prefer probing a different enemy.
        if (brain?.lastFailSide != null && b.side === brain.lastFailSide && fails > 0) {
          value *= 0.55;
        } else if (brain?.lastFailSide != null && b.side !== brain.lastFailSide) {
          value *= 1.35;
        }
      }
      
      const def = this._cmdObjectiveDefense(b);
      
      // HQ gets special priority - ignore defense penalties and make it the top target
      if (b.kind === "hq") {
        value *= 0.12; // Make HQ extremely valuable (lower score = better target)
        // For HQ, use minimal defense value to ensure it's targeted
      }
      
      // Scale defense penalty by wave DPS: small waves should avoid turret nests,
      // large waves can take on defended targets.
      // Adjusted: use less aggressive scaling for smaller waves
      const waveFactor = Math.max(1, waveDps);
      // Apply defense penalty to non-HQ targets only (HQ defense is ignored)
      value /= 1 + (b.kind === "hq" ? 0 : def) * (0.08 + 0.08 / waveFactor);
      
      // Vulnerable target bonus: nearly-dead buildings are worth finishing first.
      const hpRatio = b.hp / b.maxHp;
      if (hpRatio < 0.4) value *= 1.5;  // Increased from 1.3
      
      const score = this._threatScore(d, value) + fails * 8 + def * 2.0;
      
      // Bonus for buildings that threaten ourHQ or current position
      const threatToUs = Math.hypot(b.x - home.x, b.y - home.y) < 200 ? 1.15 : 1.0;
      if (b.kind === "turret" || b.kind === "silo") {
        // Turrets/silos nearHQ are high priority threats
        value *= threatToUs;
      }
      
      if (score < bestScore) {
        bestScore = score;
        best = b;
      }
    }
    return best;
  }

  /**
   * Pick a lateral approach so successive waves don't share one suicide lane.
   * @param {Side} side
   * @param {Building} obj
   */
  _cmdPickApproach(side, obj) {
    const f = this.factions[side];
    const brain = f?.brain;
    if (!brain) return;
    const home = this._homePoint(side);
    const dx = obj.x - home.x;
    const dy = obj.y - home.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = dx / len;
    const ny = dy / len;
    const px = -ny;
    const py = nx;
    const sign = brain.approachSign >= 0 ? 1 : -1;
    brain.approachSign = -sign;
    /** @type {{ x: number, y: number } | null} */
    let picked = null;
    for (let attempt = 0; attempt < 10 && !picked; attempt++) {
      const s = attempt % 2 === 0 ? sign : -sign;
      const lateral = (CELL * 3.2 + (attempt % 5) * CELL * 0.9) * s;
      const along = Math.max(CELL * 3.5, Math.min(len * 0.52, CELL * 9));
      let x = home.x + nx * along + px * lateral;
      let y = home.y + ny * along + py * lateral;
      x = Math.max(24, Math.min(WORLD_W - 24, x));
      y = Math.max(24, Math.min(WORLD_H - 24, y));
      const cell = worldToCell(x, y);
      if (!cell || this.isGroundBlocked(cell.col, cell.row)) continue;
      const c = cellCenter(cell.col, cell.row);
      if (this.worldBlocked(c.x, c.y, TANK_R)) continue;
      // Validate pathability: sample intermediate cells between HQ and the flank point
      // to ensure the chosen approach isn't a cliff/rock barrier.
      if (!this._approachPathable(home.x, home.y, c.x, c.y, nx, ny, px, py, s)) continue;
      picked = { x: c.x, y: c.y };
    }
    if (!picked) {
      // No usable flank — march straight at the objective.
      brain.approachActive = false;
      return;
    }
    brain.approachX = picked.x;
    brain.approachY = picked.y;
    brain.approachActive = true;
  }

  /**
   * Quick pathability check along the approach vector. Sample 3-4 intermediate
   * points between home and the flank point; reject if any lands on blocked ground.
   * @param {number} hx
   * @param {number} hy
   * @param {number} fx
   * @param {number} fy
   * @param {number} nx along-axis x
   * @param {number} ny along-axis y
   * @param {number} px perpendicular x
   * @param {number} py perpendicular y
   * @param {number} sign flank direction
   * @returns {boolean}
   */
  _approachPathable(hx, hy, fx, fy, nx, ny, px, py, sign) {
    for (let i = 1; i <= 4; i++) {
      const t = i / 5;
      const x = hx + (fx - hx) * t;
      const y = hy + (fy - hy) * t;
      const cell = worldToCell(x, y);
      if (!cell) return false;
      const c = cellCenter(cell.col, cell.row);
      if (this.worldBlocked(c.x, c.y, TANK_R)) return false;
    }
    return true;
  }

  /**
   * Resolve finished sorties — learn from wipes instead of repeating blindly.
   * Survivors are undispatched when the objective falls (or the wave is wiped).
   * @param {Side} side
   */
  _cmdEvaluateStrikeOutcome(side) {
    const f = this.factions[side];
    const brain = f?.brain;
    if (!brain || brain.pendingStrikeObjId == null) return;
    const wave = brain.pendingStrikeWave;
    const objId = brain.pendingStrikeObjId;
    const obj = this.buildings.find((b) => b.id === objId && b.hp > 0) || null;
    /** @type {Unit[]} */
    const liveWave = [];
    for (const u of this.units) {
      if (
        u.side === side &&
        u.hp > 0 &&
        u.dispatched &&
        u.directive?.wave === wave
      ) {
        liveWave.push(u);
      }
    }
    // Still prosecuting a living objective — leave their march alone.
    if (liveWave.length && obj) {
      // Dynamic regroup: detect when the wave is being decimated (>50% losses)
      // but survivors are still alive and engaged. Instead of letting them
      // continue into certain death, trigger an early regroup to reform with
      // fresh reinforcements before re-engaging.
      const originalWaveSize = brain.waveIds.length;
      if (originalWaveSize >= 4 && liveWave.length / originalWaveSize < 0.5) {
        // Wave is critically under-strength — abort and regroup.
        brain.pendingStrikeObjId = null;
        for (const u of liveWave) this._cmdUndispatch(u);
        if (side === this.you) {
          this.message = "指揮：波次撤退 · 裝填";
          this.pushLog("波次撤退 · 裝填");
        } else {
          this.pushLog(`${this.factions[side].short}波次撤退`);
        }
        // Mark the objective as partially defended so we don't immediately re-strike.
        brain.objCoolUntil[obj.id] = Math.max(
          brain.objCoolUntil[obj.id] ?? 0,
          this.time + 12,
        );
        // Fold survivors into muster for regroup rather than scattering to park.
        if (brain.stance === "defend") this._cmdAssignGuard(side);
        else if (brain.stance === "scout") this._cmdAssignExploreStandby(side);
        else {
          brain.waveIds = [];
          this._cmdAssignMuster(side);
        }
        return;
      }
      return;
    }

    brain.pendingStrikeObjId = null;
    for (const u of liveWave) this._cmdUndispatch(u);

    if (obj) {
      this._cmdRegisterStrikeFail(side, obj);
    } else {
      brain.consecFails = 0;
      delete brain.objFails[objId];
      delete brain.objCoolUntil[objId];
      if (side === this.you) this.pushLog("指揮：攻勢奏效");
    }
    // Fold survivors into the current stance without flip-flopping mid-march later.
    if (liveWave.length) {
      if (brain.stance === "defend") this._cmdAssignGuard(side);
      else if (brain.stance === "scout") this._cmdAssignExploreStandby(side);
      else if (brain.stance === "muster") this._cmdAssignMuster(side);
      else this._cmdAssignHomePark(side); // recover: park still
    }
  }

  /**
   * @param {Side} side
   * @param {Building} obj
   */
  _cmdRegisterStrikeFail(side, obj) {
    const f = this.factions[side];
    const brain = f?.brain;
    if (!brain) return;
    // HQ is always prioritized - never add to failure blacklist
    if (obj.kind === "hq") return;
    const n = (brain.objFails[obj.id] ?? 0) + 1;
    brain.objFails[obj.id] = n;
    brain.objCoolUntil[obj.id] = this.time + 28 + n * 18;
    brain.consecFails += 1;
    brain.lastFailSide = obj.side;
    brain.approachSign = -brain.approachSign;
    brain.approachActive = false;
    if (side === this.you) {
      this.message =
        n >= 2 ? "指揮：攻勢受挫 · 改線另尋目標" : "指揮：攻勢受挫 · 調整進攻軸";
      this.pushLog(`攻勢受挫×${n}`);
    } else {
      this.pushLog(`${f.short}攻勢受挫`);
    }
    // Two wipes in a row → force a scout reassessment instead of another lemming wave.
    if (brain.consecFails >= 2) {
      brain.reassessT = f.personality === "rusher" ? 9 : f.personality === "turtle" ? 16 : 12;
      brain.waveGapT = Math.max(brain.waveGapT, 3);
      if (brain.stance !== "defend" && brain.stance !== "scout") {
        this._cmdSetStance(side, "scout");
      }
    }
  }

  /**
   * Open staging point toward the objective — prefer just outside the base
   * (not a crowded rim pad cell everyone piles into).
   * @param {Side} side
   * @param {Building | null} objective
   */
  _cmdPickRally(side, objective) {
    const home = this._homePoint(side);
    let tx = WORLD_W * 0.5;
    let ty = WORLD_H * 0.5;
    if (objective) {
      tx = objective.x;
      ty = objective.y;
    } else {
      const bias = this._raidBias(side);
      tx = home.x + bias.x * 200;
      ty = home.y + bias.y * 200;
    }
    const dx = tx - home.x;
    const dy = ty - home.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = dx / len;
    const ny = dy / len;

    /** @type {{ x: number, y: number, score: number } | null} */
    let best = null;
    // Search a band ahead of the base for walkable open ground.
    for (let dist = 3; dist <= 7; dist++) {
      for (let lat = -3; lat <= 3; lat++) {
        const wx = home.x + nx * (dist * CELL) + -ny * (lat * CELL * 0.7);
        const wy = home.y + ny * (dist * CELL) + nx * (lat * CELL * 0.7);
        const cell = worldToCell(wx, wy);
        if (!cell) continue;
        const { col: c, row: r } = cell;
        if (this.isGroundBlocked(c, r)) continue;
        if (this.worldBlocked(cellCenter(c, r).x, cellCenter(c, r).y, TANK_R)) continue;
        // Prefer wild／edge — avoid packing onto interior pads under facilities.
        const owned = this.ownerAt(c, r) === side;
        let nearOwn = false;
        let open = 0;
        for (const [dc, dr] of NEIGH8) {
          const nc = c + dc;
          const nr = r + dr;
          if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS) continue;
          if (this.ownerAt(nc, nr) === side) nearOwn = true;
          if (!this.isGroundBlocked(nc, nr)) open++;
        }
        if (!nearOwn && !owned) continue;
        const pt = cellCenter(c, r);
        const hqDist = Math.hypot(pt.x - home.x, pt.y - home.y);
        if (hqDist < RALLY_MIN_HQ_DIST) continue;
        // Stay clear of solid buildings
        let nearStruct = false;
        for (const b of this.buildings) {
          if (b.side !== side || b.kind === "pad") continue;
          if (Math.hypot(b.x - pt.x, b.y - pt.y) < CELL * 1.6) {
            nearStruct = true;
            break;
          }
        }
        if (nearStruct) continue;
        const face = (pt.x - home.x) * nx + (pt.y - home.y) * ny;
        let score = face * 1.1 + open * 0.55 - Math.abs(hqDist - RALLY_IDEAL_HQ_DIST) * 0.08;
        if (!owned) score += 4; // desert staging beats rim pads
        else score -= 2.5;
        if (!best || score > best.score) best = { x: pt.x, y: pt.y, score };
      }
    }
    if (best) return { x: best.x, y: best.y };
    return {
      x: Math.max(40, Math.min(WORLD_W - 40, home.x + nx * RALLY_IDEAL_HQ_DIST)),
      y: Math.max(40, Math.min(WORLD_H - 40, home.y + ny * RALLY_IDEAL_HQ_DIST)),
    };
  }

  /**
   * March heading from rally toward objective (unit vector).
   * @param {Side} side
   * @param {CommandBrain} brain
   */
  _cmdRallyFacing(side, brain) {
    const obj =
      brain.objectiveId != null
        ? this.buildings.find((b) => b.id === brain.objectiveId)
        : null;
    let tx = brain.rallyX;
    let ty = brain.rallyY;
    if (obj) {
      tx = obj.x;
      ty = obj.y;
    } else {
      const bias = this._raidBias(side);
      tx = brain.rallyX + bias.x * 100;
      ty = brain.rallyY + bias.y * 100;
    }
    const dx = tx - brain.rallyX;
    const dy = ty - brain.rallyY;
    const len = Math.hypot(dx, dy) || 1;
    return { x: dx / len, y: dy / len };
  }

  /**
   * Per-unit formation slot around the rally center (line abreast).
   * @param {Side} side
   * @param {number} slotIndex
   * @param {number} slotTotal
   */
  _cmdRallySlotPoint(side, slotIndex, slotTotal) {
    const f = this.factions[side];
    const brain = f?.brain;
    if (!brain) return { x: 0, y: 0 };
    const face = this._cmdRallyFacing(side, brain);
    const px = -face.y;
    const py = face.x;
    const n = Math.max(1, slotTotal);
    const mid = (n - 1) / 2;
    const t = slotIndex - mid;
    let x = brain.rallyX + px * t * RALLY_SLOT_SPREAD - face.x * 6;
    let y = brain.rallyY + py * t * RALLY_SLOT_SPREAD - face.y * 6;
    // Nudge onto walkable ground if the ideal slot is blocked.
    const cell = worldToCell(x, y);
    if (cell && !this.isGroundBlocked(cell.col, cell.row)) {
      const c = cellCenter(cell.col, cell.row);
      // Keep lateral offset; only snap lightly
      x = x * 0.35 + c.x * 0.65;
      y = y * 0.35 + c.y * 0.65;
    }
    return {
      x: Math.max(16, Math.min(WORLD_W - 16, x)),
      y: Math.max(16, Math.min(WORLD_H - 16, y)),
    };
  }

  /**
   * Clear sortie lock so HQ can retask the unit. Does not pick a new directive.
   * @param {Unit} u
   */
  _cmdUndispatch(u) {
    u.dispatched = false;
    u.musterHold = false;
    u.strikeViaDone = false;
  }

  /**
   * HQ recall — every live unit becomes reassignable (standby or fielded).
   * @param {Side} side
   */
  _cmdRecallSide(side) {
    for (const u of this.units) {
      if (u.side !== side || u.hp <= 0) continue;
      this._cmdUndispatch(u);
    }
  }

  /**
   * @param {Side} side
   * @param {CmdStance} stance
   * @param {boolean} [force] re-apply even if already in this stance (player retask)
   */
  _cmdSetStance(side, stance, force = false) {
    const f = this.factions[side];
    if (!f?.brain) return;
    const brain = f.brain;
    // Muster／strike require a known objective — otherwise fall back to scout.
    if ((stance === "muster" || stance === "strike") && !this._cmdPickObjective(side)) {
      if (!force && brain.stance === "scout") return;
      stance = "scout";
    }
    if (!force && brain.stance === stance) return;
    brain.stance = stance;
    brain.stanceT = 0;
    if (stance === "muster") {
      brain.musterWait = 0;
      brain.replanT = 0;
      brain.waveIds = [];
      const obj = this._cmdPickObjective(side);
      brain.objectiveId = obj?.id ?? null;
      const home = this._homePoint(side);
      brain.rallyX = home.x;
      brain.rallyY = home.y;
      this._cmdRefreshMusterNeed(side);
      if (side === this.you) this.message = `指揮：待命 0/${brain.musterNeed}`;
      else this.pushLog(`${f.short}調度`);
    }
    if (stance === "strike") {
      // Launch from current muster pool — do not recall mid-sortie.
      this._cmdLaunchStrike(side);
    } else if (stance === "recover") {
      // Active wave keeps marching; home leftovers park still on the rim.
      brain.waveIds = [];
      this._cmdAssignHomePark(side);
    } else if (stance === "muster") {
      // Soft retask: park home units for the wave — do not yank far explorers mid-route.
      this._cmdAssignMuster(side);
    } else {
      // Defend／explore are hard HQ retasks.
      this._cmdRecallSide(side);
      brain.waveIds = [];
      if (stance === "defend") this._cmdAssignGuard(side);
      else if (stance === "scout") this._cmdAssignExploreStandby(side);
    }
    const label = STANCE_LABEL[stance] ?? stance;
    this.pushLog(`${f.short}${label}`);
    if (side === this.you) {
      this.message = `指揮：${label}`;
    } else if (stance === "strike" && Math.random() < 0.4) {
      this.message = `${f.name} 分派出擊`;
    }
  }

  /**
   * Unified strategy for logistics＋combat.
   * Both human＆AI derive goal from command stance (no player strategy button).
   * @param {Side} side
   * @returns {"attack"|"defend"|"explore"}
   */
  _cmdStrategyGoal(side) {
    const f = this.factions[side];
    if (!f) return "attack";
    const s = f.brain?.stance;
    if (s === "defend") return "defend";
    // recover = inter-wave park, not explore (that made 整補 look aimless).
    if (s === "scout") return "explore";
    return "attack";
  }

  /**
   * Desired sortie size from barracks — scales past 4 when the army grows.
   * @param {Side} side
   */
  _cmdRefreshMusterNeed(side) {
    const f = this.factions[side];
    if (!f?.brain) return;
    const brain = f.brain;
    const nBar = this.buildings.filter(
      (b) => b.side === side && b.kind === "barracks" && this.isBuilt(b),
    ).length;
    const goal = this._cmdStrategyGoal(side);
    let need = 2;
    if (goal === "defend" || goal === "explore") {
      need = 2;
    } else {
      // 0 bar→2, 1→4, 2→6, 3→8 … up to WAVE_MAX.
      need = Math.min(WAVE_MAX, 2 + nBar * 2);
      if (f.personality === "turtle") need = Math.min(WAVE_MAX, need + 1);
      if (f.personality === "rusher") {
        need = Math.min(WAVE_MAX, need + 1); // Rusher Sends larger waves
      }
      const obj =
        (brain.objectiveId != null
          ? this.buildings.find((b) => b.id === brain.objectiveId && b.hp > 0) || null
          : null) || this._cmdPickObjective(side);
      if (obj) {
        const def = this._cmdObjectiveDefense(obj);
        // Don't lemming a 2-tank wave into a turret nest.
        need = Math.min(WAVE_MAX, Math.max(need, Math.ceil(def * 0.9)));
        if (brain.consecFails > 0) need = Math.min(WAVE_MAX, need + 1);
      }
    }
    brain.musterNeed = Math.max(2, need);
  }

  /**
   * @param {Side} side
   * @param {number} dt
   */
  _cmdThink(side, dt) {
    const f = this.factions[side];
    if (!f?.alive || !f.brain) return;
    const brain = f.brain;
    brain.stanceT += dt;
    brain.replanT -= dt;
    if (brain.reassessT > 0) brain.reassessT = Math.max(0, brain.reassessT - dt);

    brain.waveIds = brain.waveIds.filter((id) =>
      this.units.some((u) => u.id === id && u.hp > 0 && u.side === side),
    );
    this._cmdEvaluateStrikeOutcome(side);

    const threat = this._cmdBaseThreatened(side, dt);
    const obj = this._cmdPickObjective(side);
    if (obj) brain.objectiveId = obj.id;
    else brain.objectiveId = null;

    // Dispatched sorties keep marching — refresh target, keep flank approach.
    this._cmdRefreshDispatched(side, obj);

    // Both human＆AI derive goal from stance — no player strategy button.
    const wantAttack = this._cmdStrategyGoal(side) !== "defend";

    // Emergency defend
    if (threat && brain.stance !== "defend") {
      this._cmdSetStance(side, "defend");
    } else if (!threat && brain.stance === "defend") {
      if (f.personality === "turtle" && Math.random() < 0.02) {
        /* linger */
      } else {
        this._cmdSetStance(side, obj && brain.reassessT <= 0 ? "muster" : "scout");
      }
    }

    if (brain.stance !== "defend") {
      const goal = this._cmdStrategyGoal(side);
      if (goal === "explore" && brain.stance !== "scout" && brain.stance !== "recover") {
        this._cmdSetStance(side, "scout");
      } else if (goal === "attack") {
        if (!obj && (brain.stance === "muster" || brain.stance === "strike")) {
          this._cmdSetStance(side, "scout");
        } else if (brain.reassessT > 0 && brain.stance !== "scout" && brain.stance !== "recover") {
          this._cmdSetStance(side, "scout");
        } else if (
          obj &&
          brain.reassessT <= 0 &&
          (brain.stance === "scout" || brain.stance === "recover") &&
          brain.waveGapT <= 0
        ) {
          this._cmdSetStance(side, "muster");
        }
      }
    }

    if (brain.stance !== "defend") {
      if (!obj && (brain.stance === "muster" || brain.stance === "strike")) {
        this._cmdSetStance(side, "scout");
      } else if (brain.reassessT > 0 && brain.stance !== "scout") {
        this._cmdSetStance(side, "scout");
      } else if (brain.stance === "scout" && obj && brain.reassessT <= 0) {
        const readyT = f.personality === "rusher" ? 6 : f.personality === "turtle" ? 16 : 11;
        // After a wipe, linger in scout longer to find another lane／enemy.
        const linger = brain.consecFails > 0 ? readyT + 6 : readyT;
        if (brain.waveGapT <= 0 && brain.stanceT > linger) {
          this._cmdSetStance(side, "muster");
        }
      }
    }

    // Inter-wave gap: after a sortie launches, pause before the next muster of NEW units.
    if (brain.waveGapT > 0) {
      brain.waveGapT -= dt;
      if (brain.stance === "recover" || brain.stance === "scout") {
        if (side === this.you && brain.replanT <= 0) {
          brain.replanT = 1.2;
          const hint = brain.reassessT > 0 ? " · 改線偵察" : "";
          this.message = `指揮：整補 ${Math.max(0, brain.waveGapT).toFixed(0)}s${hint}`;
        } else if (brain.replanT > 0) brain.replanT -= dt;
        if (brain.waveGapT <= 0 && wantAttack && obj && brain.reassessT <= 0) {
          this._cmdSetStance(side, "muster");
        } else if (brain.waveGapT <= 0 && brain.reassessT > 0) {
          this._cmdSetStance(side, "scout");
        }
      }
    }

    if (brain.stance === "recover" && brain.waveGapT <= 0) {
      if (brain.stanceT > 2.5) {
        if (brain.reassessT > 0 || !obj) this._cmdSetStance(side, "scout");
        else if (wantAttack && obj) this._cmdSetStance(side, "muster");
        else this._cmdSetStance(side, "scout");
      }
    }

    // Light per-tick maintenance — full retask only on stance enter.
    if (brain.stance === "muster") {
      if (!obj) {
        this._cmdSetStance(side, "scout");
      } else {
        this._cmdRefreshMusterNeed(side);
        brain.musterWait += dt;
        brain.objectiveId = obj.id;
        const home = this._homePoint(side);
        brain.rallyX = home.x;
        brain.rallyY = home.y;
        this._cmdMaintainMuster(side);
        const ready = this._cmdMusterReadyCount(side);
        const need = brain.musterNeed;
        const def = this._cmdObjectiveDefense(obj);
        const minForce = Math.min(need, Math.max(2, Math.ceil(def * 0.65)));
        const atCapEarly = this._armyCount(side) >= ARMY_MAX;

        if (side === this.you && brain.replanT <= 0) {
          brain.replanT = 1.4;
          this.message =
            `指揮：第${brain.waveSerial + 1}波待命 ${ready}/${need}` +
            (ready < need
              ? atCapEarly
                ? ` · 單位已滿`
                : ` · 待產`
              : "");
        } else if (brain.replanT > 0) {
          brain.replanT -= dt;
        }

        const atCap = this._armyCount(side) >= ARMY_MAX;
        if (ready >= need) {
          this._cmdSetStance(side, "strike");
        } else if (brain.musterWait >= brain.forceTimeout && ready >= minForce) {
          // Prefer waiting on fresh production; only force-launch a partial wave at cap.
          if (atCap || brain.musterWait >= brain.forceTimeout * 1.6) {
            this._cmdSetStance(side, "strike");
          }
        } else if (
          brain.musterWait >= brain.forceTimeout * 1.35 &&
          ready < minForce &&
          atCap
        ) {
          // Cannot produce more — stop waiting on an empty pad.
          brain.reassessT = Math.max(brain.reassessT, 8);
          this._cmdSetStance(side, "scout");
          if (side === this.you) this.message = "指揮：兵力不足 · 改線偵察";
        }
      }
    } else if (brain.stance === "strike") {
      if (brain.stanceT > 0.35) {
        const failMul = 1 + Math.min(2, brain.consecFails) * 0.35;
        brain.waveGapT =
          (wantAttack ? 5.5 + Math.random() * 2.5 : 3 + Math.random() * 1.5) * failMul;
        this._cmdSetStance(side, "recover");
        if (side === this.you) {
          this.message = `指揮：第${brain.waveSerial}波出擊 · 整補 ${brain.waveGapT.toFixed(0)}s`;
        }
      }
    } else if (brain.stance === "defend") {
      this._cmdMaintainDefend(side);
    } else if (brain.stance === "recover") {
      // 整補: sit on the perimeter. Fog-peeling waits until scout after the gap.
      this._cmdMaintainHomePark(side);
    } else if (brain.stance === "scout") {
      this._cmdMaintainExplore(side);
    }

    this._cmdSyncOrphans(side);
  }

  /**
   * Combat units (excludes ground scouts).
   * @param {Side} side
   * @returns {Unit[]}
   */
  _cmdWaveCandidates(side) {
    return this.units
      .filter(
        (u) => u.side === side && u.hp > 0 && !(u.intent === "scout" && u.domain !== "air"),
      )
      .sort((a, b) => a.id - b.id);
  }

  /**
   * Units that may join the next muster — active sortie members stay locked.
   * @param {Side} side
   * @returns {Unit[]}
   */
  _cmdMusterPool(side) {
    return this._cmdWaveCandidates(side).filter((u) => !u.dispatched);
  }

  /**
   * Drop stale sortie locks (no pending wave, or not part of it) so HQ can retask.
   * Active wave members keep marching until the objective resolves.
   * @param {Side} side
   */
  _cmdReclaimOrphanDispatched(side) {
    const brain = this.factions[side]?.brain;
    const pending = brain?.pendingStrikeObjId ?? null;
    const wave = brain?.pendingStrikeWave ?? -1;
    for (const u of this.units) {
      if (u.side !== side || u.hp <= 0 || !u.dispatched) continue;
      if (pending != null && u.directive?.kind === "strike" && u.directive.wave === wave) {
        continue;
      }
      this._cmdUndispatch(u);
    }
  }

  /**
   * Keep fielded waves on their strike order.
   * Sticky objective: do not hop buildings every tick (that caused aimless zigzags).
   * @param {Side} side
   * @param {Building | null} obj
   */
  _cmdRefreshDispatched(side, obj) {
    const f = this.factions[side];
    const brain = f?.brain;
    if (!brain) return;

    // Coordinated group retarget: if any wave member spots a high-value target
    // (HQ or barracks) much closer than the current objective, and the wave is
    // still at least half strength, retarget the whole wave to the new target.
    if (obj && brain.objectiveId != null) {
      const waveUnits = this.units.filter(
        (u) => u.side === side && u.hp > 0 && u.dispatched && u.directive?.kind === "strike",
      );
      if (waveUnits.length > 0) {
        const orig = this.buildings.find((b) => b.id === brain.objectiveId && b.hp > 0);
        if (orig) {
          const origD = Math.hypot(orig.x - waveUnits[0].x, orig.y - waveUnits[0].y);
          for (const b of this.buildings) {
            if (b.side === side || b.hp <= 0) continue;
            if (!this._sideKnowsWorld(side, b.x, b.y)) continue;
            if (b.kind !== "hq" && b.kind !== "barracks") continue;
            if (b.id === brain.objectiveId) continue;
            const d = Math.hypot(b.x - waveUnits[0].x, waveUnits[0].y - b.y);
            if (d < origD * 0.6 && d < 200) {
              const strength = waveUnits.filter((u) => u.hp > 0).length;
              const total = brain.waveIds.length;
              if (strength / Math.max(1, total) > 0.5) {
                brain.objectiveId = b.id;
                obj = b;
                break;
              }
            }
          }
        }
      }
    }

    // Dynamic approach adjustment: if enemy units are massed near the current
    // flank approach point, switch to a different lateral so the wave doesn't
    // walk into an ambush. Only re-pick when the current approach is actively blocked.
    if (brain.approachActive && obj) {
      const blocking = this._approachBlocked(side, brain, obj);
      if (blocking) {
        // Flip to the opposite flank and reset via-points so units replan.
        brain.approachSign = -brain.approachSign;
        this._cmdPickApproach(side, obj);
        for (const u of this.units) {
          if (u.side !== side || !u.dispatched || u.directive?.kind !== "strike") continue;
          u.strikeViaDone = false;
          u.path = null;
          u.pathAge = 3; // force repath on next tick
        }
      }
    }

    for (const u of this.units) {
      if (u.side !== side || u.hp <= 0 || !u.dispatched) continue;
      if (u.directive?.kind !== "strike") {
        if (obj) this._cmdGiveStrike(u, brain, obj);
        continue;
      }
      const cur =
        u.directive.targetId != null
          ? this.buildings.find((b) => b.id === u.directive.targetId && b.hp > 0) ||
            null
          : null;
      if (cur) {
        u.directive.x = cur.x;
        u.directive.y = cur.y;
      } else if (obj) {
        u.directive.targetId = obj.id;
        u.directive.targetKind = "building";
        u.directive.x = obj.x;
        u.directive.y = obj.y;
        u.strikeViaDone = true;
        u.path = null;
      }
    }
  }

  /**
   * Check if the current flank approach is blocked by enemy units or turrets.
   * @param {Side} side
   * @param {CommandBrain} brain
   * @param {Building} obj
   * @returns {boolean}
   */
  _approachBlocked(side, brain, obj) {
    if (!brain.approachActive) return false;
    const approachX = brain.approachX;
    const approachY = brain.approachY;
    // Count enemy units/turrets within a radius of the approach point.
    let threatCount = 0;
    for (const o of this.units) {
      if (o.side === side || o.hp <= 0) continue;
      const d = Math.hypot(o.x - approachX, o.y - approachY);
      if (d < CELL * 3.5) threatCount++;
    }
    for (const b of this.buildings) {
      if (b.side === side || b.hp <= 0) continue;
      if (b.kind !== "turret" && b.kind !== "silo") continue;
      const d = Math.hypot(b.x - approachX, b.y - approachY);
      if (d < CELL * 4) threatCount++;
    }
    // Blocked if there are more threats than the wave can handle at once.
    const waveStrength = brain.waveIds.filter((id) =>
      this.units.some((u) => u.id === id && u.hp > 0),
    ).length;
    return threatCount >= Math.max(2, Math.ceil(waveStrength * 0.5));
  }

  /**
   * Standby units counted toward the next wave.
   * Explorers／strikers are busy — fill the rest by producing new units.
   * @param {Side} side
   * @returns {Unit[]}
   */
  _cmdMusterStandbyPool(side) {
    return this._cmdMusterPool(side).filter((u) => {
      if (this._cmdIsBusyFieldOrder(u)) return false;
      const k = u.directive?.kind;
      return k === "guard" || k === "rally" || !u.directive || u.musterHold;
    });
  }

  /**
   * Home／standby combat units ready for the next wave.
   * @param {Side} side
   */
  _cmdMusterReadyCount(side) {
    return this._cmdMusterStandbyPool(side).length;
  }

  /**
   * Still on own floor／HQ sortie pad (must leave before parking).
   * @param {Unit} u
   */
  _cmdInsideOwnBase(u) {
    const cell = worldToCell(u.x, u.y);
    if (!cell) return false;
    if (this._cmdIsHqSpawnPad(u.side, cell.col, cell.row)) return true;
    return this.ownerAt(cell.col, cell.row) === u.side;
  }

  /**
   * Perimeter standby: off own claim, clear of solids／tanks.
   * No reserved square — any free cell just outside the base is fine.
   * @param {Side} side
   * @param {number} x
   * @param {number} y
   * @param {Unit | null} [self]
   * @param {{ ignoreUnits?: boolean }} [opts]
   */
  _cmdStandbyPostOk(side, x, y, self = null, opts = {}) {
    const ignoreUnits = !!opts.ignoreUnits;
    const cell = worldToCell(x, y);
    if (!cell) return false;
    // Must be outside the base floor — owned pads are NOT perimeter.
    if (this.ownerAt(cell.col, cell.row) === side) return false;
    if (this.isGroundBlocked(cell.col, cell.row)) return false;
    if (this.worldBlocked(x, y, self?.r ?? TANK_R)) return false;
    if (this._cmdIsHqSpawnPad(side, cell.col, cell.row)) return false;
    const home = this._homePoint(side);
    const hqDist = Math.hypot(x - home.x, y - home.y);
    if (hqDist < STANDBY_MIN_HQ_DIST) return false;
    if (hqDist > STANDBY_IDEAL_HQ_DIST + CELL * 6) return false;
    for (const b of this.buildings) {
      if (b.side !== side || b.kind === "pad") continue;
      if (Math.hypot(b.x - x, b.y - y) < CELL * 1.15) return false;
    }
    if (
      !ignoreUnits &&
      self &&
      self.domain !== "air" &&
      !this._groundUnitClear(x, y, self, UNIT_GAP)
    ) {
      return false;
    }
    return true;
  }

  /**
   * True if already parked outside the base floor.
   * @param {Unit} u
   */
  _cmdOnPerimeterStandby(u) {
    if (this._cmdInsideOwnBase(u)) return false;
    return this._cmdStandbyPostOk(u.side, u.x, u.y, u, { ignoreUnits: true });
  }

  /**
   * Hull is in the aim cell and close enough to its center to park in one tile.
   * Edge-of-cell arrival used to settle early → diagonal straddle blocked neighbors.
   * If jammed inside the cell short of center, still allow settle (snap will fix).
   * @param {Unit} u
   * @param {number} x
   * @param {number} y
   */
  _cmdGuardCenteredOn(u, x, y) {
    const here = worldToCell(u.x, u.y);
    const aim = worldToCell(x, y);
    if (!here || !aim || here.col !== aim.col || here.row !== aim.row) return false;
    const c = cellCenter(aim.col, aim.row);
    const d = Math.hypot(c.x - u.x, c.y - u.y);
    if (d < CELL * 0.3) return true;
    return d < CELL * 0.55 && u.stuckT > 0.65;
  }

  /**
   * Commit a guard unit to a sticky park on the aim／hull cell center (one tile).
   * @param {Unit} u
   * @param {number} [ax]
   * @param {number} [ay]
   */
  _cmdSettleGuardPost(u, ax = u.x, ay = u.y) {
    const dir = u.directive;
    if (!dir || dir.kind !== "guard") return;
    u.musterHold = true;
    const cell = worldToCell(ax, ay) || worldToCell(u.x, u.y);
    if (cell) {
      const c = cellCenter(cell.col, cell.row);
      dir.x = c.x;
      dir.y = c.y;
      // Pin hull to the cell center so occupy is one tile, not a diagonal straddle.
      u.x = c.x;
      u.y = c.y;
    } else {
      dir.x = u.x;
      dir.y = u.y;
    }
    u.path = null;
    u.pathI = 0;
    u.stuckT = 0;
    u.escapeT = 0;
    u.escapeCol = -1;
    u.escapeRow = -1;
    u.moveAnchorT = 0;
    u.guardFails = [];
  }

  /**
   * Remember a failed guard／exit aim so re-picks don't A→B→A oscillate.
   * @param {Unit} u
   * @param {number} x
   * @param {number} y
   */
  _cmdRememberGuardFail(u, x, y) {
    if (!u.guardFails) u.guardFails = [];
    const cell = worldToCell(x, y);
    if (!cell) return;
    u.guardFails = u.guardFails.filter((p) => {
      const c = worldToCell(p.x, p.y);
      return !(c && c.col === cell.col && c.row === cell.row);
    });
    u.guardFails.push({ x: cell.col * CELL + CELL / 2, y: cell.row * CELL + CELL / 2 });
    if (u.guardFails.length > 10) u.guardFails.splice(0, u.guardFails.length - 10);
    u.guardPickN = (u.guardPickN || 0) + 1;
  }

  /**
   * @param {Unit} u
   * @param {number} x
   * @param {number} y
   */
  _cmdIsGuardFail(u, x, y) {
    if (!u.guardFails?.length) return false;
    for (const p of u.guardFails) {
      if (Math.hypot(p.x - x, p.y - y) < CELL * 1.35) return true;
    }
    return false;
  }

  /**
   * Exit and unit sit on the same half-plane from HQ (no cross-HQ leave).
   * @param {Unit} u
   * @param {number} x
   * @param {number} y
   */
  _cmdExitOnUnitSide(u, x, y) {
    const hq = this.buildings.find((b) => b.side === u.side && b.kind === "hq" && b.hp > 0);
    if (!hq) return true;
    const unitCell = worldToCell(u.x, u.y);
    const exitCell = worldToCell(x, y);
    if (!unitCell || !exitCell) return true;
    const ux = unitCell.col - hq.col;
    const uy = unitCell.row - hq.row;
    if (Math.abs(ux) + Math.abs(uy) < 1) return true;
    const ex = exitCell.col - hq.col;
    const ey = exitCell.row - hq.row;
    return ux * ex + uy * ey >= 0;
  }

  /**
   * Walkable cell just outside own claim (leave-base waypoint).
   * Prefer the unit's side of the HQ + short walk — not a far opposite rim.
   * @param {Unit} u
   * @param {{ x: number, y: number } | null} [avoid] failed exit to skip
   * @param {number} [angJitter] rotate personal bearing (stuck re-picks)
   * @returns {{ x: number, y: number } | null}
   */
  _cmdPickExitCell(u, avoid = null, angJitter = 0) {
    const side = u.side;
    const hq = this.buildings.find((b) => b.side === side && b.kind === "hq" && b.hp > 0);
    const home = this._homePoint(side);
    const origin = hq ? { col: hq.col, row: hq.row } : worldToCell(u.x, u.y);
    if (!origin) return null;
    const unitCell = worldToCell(u.x, u.y) || origin;
    const ux = unitCell.col - origin.col;
    const uy = unitCell.row - origin.row;
    const onHq = Math.abs(ux) + Math.abs(uy) < 1;
    // Leave on the unit's side of the HQ — never march SE pad → NW rim across HQ.
    // Small id／jitter fan so peers don't stack; stuck re-picks widen a bit.
    const outwardAng = onHq
      ? (u.id * 2.399963 + angJitter) % (Math.PI * 2)
      : Math.atan2(uy, ux);
    const preferAng =
      outwardAng + ((u.id % 5) - 2) * 0.2 + angJitter * 0.28;
    // After several fails, allow opposite-side exits as a last resort.
    const oppPen = (u.guardPickN || 0) >= 3 ? 1.2 : 5.0;
    /** @type {{ col: number, row: number, score: number, sameSide: boolean }[]} */
    const cand = [];
    for (let ring = 2; ring <= 9; ring++) {
      for (let dr = -ring; dr <= ring; dr++) {
        for (let dc = -ring; dc <= ring; dc++) {
          if (Math.max(Math.abs(dc), Math.abs(dr)) !== ring) continue;
          const c = origin.col + dc;
          const r = origin.row + dr;
          if (c < 1 || r < 1 || c >= COLS - 1 || r >= ROWS - 1) continue;
          if (this.ownerAt(c, r) === side) continue;
          if (this.isGroundBlocked(c, r)) continue;
          if (this._cellHasOtherTank(c, r, u.id)) continue;
          const { x, y } = cellCenter(c, r);
          if (this.worldBlocked(x, y, u.r)) continue;
          if (!this._groundUnitClear(x, y, u, UNIT_GAP)) continue;
          const hqDist = Math.hypot(x - home.x, y - home.y);
          if (hqDist < STANDBY_MIN_HQ_DIST * 0.85) continue;
          if (avoid && Math.hypot(x - avoid.x, y - avoid.y) < CELL * 1.15) continue;
          if (this._cmdIsGuardFail(u, x, y)) continue;
          const cellAng = Math.atan2(dr, dc);
          let dang = Math.abs(cellAng - preferAng);
          if (dang > Math.PI) dang = Math.PI * 2 - dang;
          // Same-side + short walk beat personal golden-angle slots.
          let score = -dang * 2.4;
          score -= ring * 0.05;
          score -= Math.hypot(x - u.x, y - u.y) * 0.06;
          const cross = onHq ? 1 : ux * dc + uy * dr;
          const sameSide = cross >= 0;
          if (!sameSide) score -= oppPen;
          else score += Math.min(1.8, cross * 0.12);
          for (const p of u.guardFails || []) {
            score += Math.hypot(x - p.x, y - p.y) * 0.02;
          }
          cand.push({ col: c, row: r, score, sameSide });
        }
      }
      if (cand.length >= 16) break;
    }
    if (!cand.length) return null;
    cand.sort((a, b) => b.score - a.score);
    const same = cand.filter((c) => c.sameSide);
    const pool = same.length >= 2 ? same : cand;
    // Diversify only among nearby same-side exits (not across the HQ).
    const poolN = Math.min(4, pool.length);
    const salt = (u.guardPickN || 0) * 3 + u.id * 2;
    const best = pool[salt % poolN];
    const c = cellCenter(best.col, best.row);
    return { x: c.x, y: c.y };
  }

  /**
   * Idle standby tanks sitting on our floor → walk out off the claim.
   * @param {Side} side
   */
  _cmdVacateFloorPads(side) {
    // Always keep the sortie rim clear first.
    this._cmdShoveSpawnRim(side);
    let i = 0;
    for (const u of this.units) {
      if (u.side !== side || u.hp <= 0 || u.dispatched) continue;
      if (u.domain === "air") continue;
      if (!this._cmdIsStandby(u)) continue;
      if (u.targetId != null || u.musterHold) continue;
      if (this._cmdOnPerimeterStandby(u)) continue;
      if (!this._cmdInsideOwnBase(u)) continue;
      // Keep a stable outside aim while valid AND on this unit's side of HQ.
      if (
        u.directive?.kind === "guard" &&
        this._cmdStandbyPostOk(side, u.directive.x, u.directive.y, u, {
          ignoreUnits: true,
        }) &&
        this._cmdExitOnUnitSide(u, u.directive.x, u.directive.y)
      ) {
        continue;
      }
      this._cmdGiveGuard(u, (u.id + i++) % 17, true);
    }
  }

  /**
   * @param {Unit} u
   * @param {CommandBrain} brain
   * @param {number} [slotIndex]
   * @param {number} [slotTotal]
   */
  _cmdGiveRally(u, brain, slotIndex = 0, slotTotal = 1) {
    // Staging no longer uses rally cells — park on perimeter guard instead.
    this._cmdGiveGuard(u, slotIndex);
    if (u.directive) u.directive.wave = brain.waveSerial;
  }

  /**
   * @param {Unit} u
   * @param {CommandBrain} brain
   * @param {Building | null} obj
   */
  _cmdGiveStrike(u, brain, obj) {
    u.musterHold = false;
    if (!obj) {
      // Blind marches are banned — hold near home until intel exists.
      this._cmdGiveGuard(u, u.id % 5);
      return;
    }
    u.dispatched = true;
    u.strikeViaDone = false;
    u.directive = {
      kind: "strike",
      x: obj.x,
      y: obj.y,
      targetId: obj.id,
      targetKind: "building",
      wave: brain.waveSerial,
    };
  }

  /**
   * Park outside the base. From inside: stable exit cell off the claim first.
   * Aim cell is a suggestion — if taken, re-pick another outside cell.
   * @param {Unit} u
   * @param {number} [spreadIndex]
   * @param {boolean} [force]
   * @param {{ x: number, y: number } | null} [avoid]
   */
  _cmdGiveGuard(u, spreadIndex = 0, force = false, avoid = null) {
    if (u.dispatched) return;
    const home = this._homePoint(u.side);
    // Keep current outside aim while free and (if still inside) same side of HQ.
    if (
      !force &&
      u.directive?.kind === "guard" &&
      this._cmdStandbyPostOk(u.side, u.directive.x, u.directive.y, u) &&
      (!this._cmdInsideOwnBase(u) ||
        this._cmdExitOnUnitSide(u, u.directive.x, u.directive.y))
    ) {
      return;
    }
    // Re-pick: remember current／explicit fails so we don't oscillate A↔B.
    if (force) {
      if (u.directive?.kind === "guard") {
        this._cmdRememberGuardFail(u, u.directive.x, u.directive.y);
      }
      if (avoid) this._cmdRememberGuardFail(u, avoid.x, avoid.y);
    } else if (avoid) {
      this._cmdRememberGuardFail(u, avoid.x, avoid.y);
    }

    u.musterHold = false;
    let x = home.x;
    let y = home.y;
    let found = false;
    const salt = u.guardPickN || 0;
    const angJitter = spreadIndex * 0.9 + salt * 1.85;

    // Still inside → leave claim on a personal-bearing exit (not raid axis).
    if (this._cmdInsideOwnBase(u)) {
      const exit = this._cmdPickExitCell(u, avoid, angJitter);
      if (exit) {
        x = exit.x;
        y = exit.y;
        found = true;
      }
    }

    if (!found) {
      // Fan around HQ; salt rotates the starting bearing each re-pick.
      const baseAng = (spreadIndex * 2.399963 + u.id * 0.17 + salt * 1.37) % (Math.PI * 2);
      /** @type {{ x: number, y: number }[]} */
      const pool = [];
      for (let attempt = 0; attempt < 40; attempt++) {
        const ang = baseAng + attempt * 0.55;
        const rad =
          STANDBY_MIN_HQ_DIST +
          CELL * 0.5 +
          (attempt % 6) * (CELL * 0.7) +
          (u.id % 4) * 3;
        const tx = Math.max(16, Math.min(WORLD_W - 16, home.x + Math.cos(ang) * rad));
        const ty = Math.max(16, Math.min(WORLD_H - 16, home.y + Math.sin(ang) * rad));
        const cell = worldToCell(tx, ty);
        if (!cell) continue;
        const c = cellCenter(cell.col, cell.row);
        if (avoid && Math.hypot(c.x - avoid.x, c.y - avoid.y) < CELL * 1.15) continue;
        if (this._cmdIsGuardFail(u, c.x, c.y)) continue;
        if (this._cmdStandbyPostOk(u.side, c.x, c.y, u)) {
          pool.push({ x: c.x, y: c.y });
          if (pool.length >= 8) break;
        }
      }
      if (pool.length) {
        const pick = pool[(u.id * 5 + salt * 3) % pool.length];
        x = pick.x;
        y = pick.y;
        found = true;
      }
    }
    if (!found) {
      const exit = this._cmdPickExitCell(u, avoid, angJitter + 2.1);
      if (exit) {
        x = exit.x;
        y = exit.y;
      } else {
        // Last resort: wide random bearing (still not the failed set).
        for (let k = 0; k < 16 && !found; k++) {
          const ang = (salt * 2.4 + u.id + k * 0.9) % (Math.PI * 2);
          const rad = STANDBY_IDEAL_HQ_DIST + (k % 4) * CELL;
          const px = Math.max(16, Math.min(WORLD_W - 16, home.x + Math.cos(ang) * rad));
          const py = Math.max(16, Math.min(WORLD_H - 16, home.y + Math.sin(ang) * rad));
          if (this._cmdIsGuardFail(u, px, py)) continue;
          if (this._cmdStandbyPostOk(u.side, px, py, u, { ignoreUnits: true })) {
            x = px;
            y = py;
            found = true;
          }
        }
        if (!found) {
          const ang = (spreadIndex * 2.399963 + u.id * 0.17 + salt) % (Math.PI * 2);
          x = Math.max(
            16,
            Math.min(WORLD_W - 16, home.x + Math.cos(ang) * STANDBY_IDEAL_HQ_DIST),
          );
          y = Math.max(
            16,
            Math.min(WORLD_H - 16, home.y + Math.sin(ang) * STANDBY_IDEAL_HQ_DIST),
          );
        }
      }
    }
    u.directive = {
      kind: "guard",
      x,
      y,
      targetId: null,
      targetKind: null,
      wave: 0,
    };
    u.path = null;
    u.stuckT = 0;
    u.escapeT = 0;
    u.moveAnchorX = u.x;
    u.moveAnchorY = u.y;
    u.moveAnchorT = 0;
  }

  /**
   * Re-pick when aim is blocked／occupied, or when exit progress stalls
   * (still marching but net move stays under one cell for ~1.4s).
   * @param {Unit} u
   * @param {number} [dt]
   */
  _cmdRefreshGuardDest(u, dt = 0) {
    if (u.dispatched || u.directive?.kind !== "guard" || u.musterHold) return;
    const dist = Math.hypot(u.directive.x - u.x, u.directive.y - u.y);
    const inside = this._cmdInsideOwnBase(u);

    // Already in the aim cell — settle once, no re-seek.
    if (!inside && this._cmdGuardCenteredOn(u, u.directive.x, u.directive.y)) {
      this._cmdSettleGuardPost(u, u.directive.x, u.directive.y);
      return;
    }

    // Final approach: never swap aims (stuck／occupied reassigns caused multi-stop crawls).
    if (!inside && dist < CELL * 2.4) {
      return;
    }

    const stance = this.factions[u.side]?.brain?.stance;
    const leaving = inside || dist > 28;

    // Progress watch only while still far from the post.
    if (leaving && dist > CELL * 2.8 && u.domain !== "air") {
      const net = Math.hypot(u.x - u.moveAnchorX, u.y - u.moveAnchorY);
      if (net >= CELL) {
        u.moveAnchorX = u.x;
        u.moveAnchorY = u.y;
        u.moveAnchorT = 0;
      } else {
        u.moveAnchorT += dt;
      }
      if (u.moveAnchorT >= 1.8 || u.stuckT > 1.15) {
        const avoid = { x: u.directive.x, y: u.directive.y };
        const slot = (u.id + 5 + Math.floor(u.moveAnchorT * 4)) % 17;
        this._cmdGiveGuard(u, slot, true, avoid);
        return;
      }
    } else {
      u.moveAnchorX = u.x;
      u.moveAnchorY = u.y;
      u.moveAnchorT = 0;
    }

    // Keep marching while the aim cell is still a valid outside tile.
    if (
      this._cmdStandbyPostOk(u.side, u.directive.x, u.directive.y, u, {
        ignoreUnits: true,
      })
    ) {
      // Occupied aim is fine — wait／queue; don't hop to a new post mid-route.
      if (stance === "recover" || stance === "defend") return;
      return;
    }
    // Aim became solid／invalid — only then pick another.
    this._cmdGiveGuard(u, u.id % 17, true, {
      x: u.directive.x,
      y: u.directive.y,
    });
  }

  /**
   * @param {Unit} u
   * @param {boolean} [force] arrived／revealed — pick a new probe
   */
  _cmdGiveScout(u, force = false) {
    if (u.dispatched) return;
    const cur = u.directive?.kind === "scout" ? u.directive : null;
    const curDist = cur ? Math.hypot(cur.x - u.x, cur.y - u.y) : 0;
    const curCell = cur ? worldToCell(cur.x, cur.y) : null;
    const curStillFog =
      !!curCell && !this._sideKnowsCell(u.side, curCell.col, curCell.row);

    // Keep marching a still-unknown probe — never re-roll mid-route.
    if (!force && cur && curStillFog && curDist > 32) return;
    if (!force && cur && curDist > 32) return;

    u.musterHold = false;
    const air = u.domain === "air";
    const huntOpts = { air };
    // Probe must sit outside current vision or air／scouts re-pick every frame.
    const beyondVision = Math.max(u.vision * 1.2, air ? 150 : 120);
    const spot =
      this._pickScoutHunt(u.side, u.x, u.y, beyondVision, huntOpts) ||
      this._pickScoutHunt(u.side, u.x, u.y, Math.max(u.vision * 1.05, 96), huntOpts);
    let x;
    let y;
    if (spot) {
      x = spot.x;
      y = spot.y;
    } else {
      // No fog left nearby — committed outbound leg fanned by unit id (not raid-bias edge camp).
      const ang = (u.id * 2.399963 + (force ? this.time * 0.7 : 0)) % (Math.PI * 2);
      const dist = Math.max(beyondVision + 40, 200 + (u.id % 7) * 30);
      x = Math.max(24, Math.min(WORLD_W - 24, u.x + Math.cos(ang) * dist));
      y = Math.max(24, Math.min(WORLD_H - 24, u.y + Math.sin(ang) * dist));
      if (Math.hypot(x - u.x, y - u.y) < beyondVision * 0.85) {
        const ang2 = ang + Math.PI * (0.6 + (u.id % 5) * 0.15);
        x = Math.max(24, Math.min(WORLD_W - 24, u.x + Math.cos(ang2) * dist));
        y = Math.max(24, Math.min(WORLD_H - 24, u.y + Math.sin(ang2) * dist));
      }
      const cell = worldToCell(x, y);
      if (cell && (air || !this.isGroundBlocked(cell.col, cell.row))) {
        const c = cellCenter(cell.col, cell.row);
        x = c.x;
        y = c.y;
      }
    }
    // Ignore tiny reassignments that only spin the hull.
    if (
      !force &&
      cur &&
      Math.hypot(x - cur.x, y - cur.y) < CELL * 1.2 &&
      curDist > 20
    ) {
      return;
    }
    // Drop building locks so explore doesn't hover on a distant HQ pin.
    if (u.targetKind === "building") {
      u.targetId = null;
      u.targetKind = null;
      u.retargetT = 0;
    }
    u.directive = {
      kind: "scout",
      x,
      y,
      targetId: null,
      targetKind: null,
      wave: 0,
    };
    u.path = null;
    u.stuckT = 0;
    u.escapeT = 0;
  }

  /**
   * Busy field orders — muster must not draft these; fill gaps by producing.
   * @param {Unit} u
   */
  _cmdIsBusyFieldOrder(u) {
    if (u.dispatched || u.directive?.kind === "strike") return true;
    if (u.directive?.kind === "scout") return true;
    return false;
  }

  /** @deprecated use _cmdIsBusyFieldOrder */
  _cmdIsFarFieldOrder(u) {
    return this._cmdIsBusyFieldOrder(u);
  }

  /** @param {Side} side */
  _cmdAssignMuster(side) {
    const f = this.factions[side];
    if (!f?.brain) return;
    const brain = f.brain;
    this._cmdReclaimOrphanDispatched(side);
    this._cmdRefreshMusterNeed(side);
    const need = brain.musterNeed;
    // Only park units already on standby／idle — never yank scouts mid-route.
    const standby = this._cmdMusterStandbyPool(side);
    for (let i = 0; i < standby.length; i++) {
      this._cmdGiveGuard(standby[i], i);
    }
    brain.waveIds = standby.slice(0, need).map((u) => u.id);
    this._cmdVacateFloorPads(side);
  }

  /**
   * Per-tick muster: tag standby for the wave; new production fills the rest.
   * @param {Side} side
   */
  _cmdMaintainMuster(side) {
    const f = this.factions[side];
    if (!f?.brain) return;
    const brain = f.brain;
    this._cmdRefreshMusterNeed(side);
    const need = brain.musterNeed;
    const standby = this._cmdMusterStandbyPool(side);
    brain.waveIds = standby.slice(0, need).map((u) => u.id);
    for (const u of standby) {
      if (u.musterHold) continue;
      if (
        u.directive?.kind === "guard" &&
        this._cmdStandbyPostOk(u.side, u.directive.x, u.directive.y, u, {
          ignoreUnits: true,
        })
      ) {
        continue;
      }
      this._cmdGiveGuard(u, u.id);
    }
    // Orphans at home (just spawned) join standby — not busy scouts.
    for (const u of this._cmdMusterPool(side)) {
      if (this._cmdIsBusyFieldOrder(u)) continue;
      if (u.directive?.kind === "guard" || u.musterHold) continue;
      this._cmdGiveGuard(u, u.id);
    }
    this._cmdVacateFloorPads(side);
  }

  /** @param {Side} side */
  _cmdLaunchStrike(side) {
    const f = this.factions[side];
    if (!f?.brain) return;
    const brain = f.brain;
    const obj =
      (brain.objectiveId != null
        ? this.buildings.find((b) => b.id === brain.objectiveId && b.hp > 0) || null
        : null) || this._cmdPickObjective(side);
    if (!obj) {
      // Refuse headless sorties.
      this._cmdSetStance(side, "scout");
      return;
    }
    brain.objectiveId = obj.id;
    brain.waveSerial += 1;
    this._cmdPickApproach(side, obj);
    this._cmdRefreshMusterNeed(side);
    const need = brain.musterNeed;
    const standby = this._cmdMusterStandbyPool(side);
    let wave = standby.filter((u) => brain.waveIds.includes(u.id));
    if (!wave.length) wave = standby.slice(0, need);
    // Only commit standby／fresh builds — never draft explorers mid-route.
    wave = wave.slice(0, Math.min(need, WAVE_MAX));
    brain.waveIds = wave.map((u) => u.id);
    brain.pendingStrikeObjId = obj.id;
    brain.pendingStrikeWave = brain.waveSerial;
    for (const u of wave) this._cmdGiveStrike(u, brain, obj);
    // Home leftovers park on the rim — no aimless probe loops.
    this._cmdAssignHomePark(side);
    if (brain.waveIds.length) {
      this.pushLog(`${f.short}出擊×${brain.waveIds.length}`);
      if (side === this.you) {
        this.message = `指揮：第${brain.waveSerial}波出擊×${brain.waveIds.length}（側翼）`;
      }
    }
  }

  /**
   * Park non-dispatched combat units on the base perimeter (standby).
   * @param {Side} side
   */
  _cmdStageNextWave(side) {
    this._cmdAssignHomePark(side);
  }

  /**
   * Attack recover／home screen: park on the rim and stay put.
   * @param {Side} side
   */
  _cmdAssignHomePark(side) {
    const f = this.factions[side];
    const brain = f?.brain;
    if (!brain) return;
    this._cmdReclaimOrphanDispatched(side);
    const home = this._homePoint(side);
    brain.rallyX = home.x;
    brain.rallyY = home.y;
    let i = 0;
    for (const u of this.units) {
      if (u.side !== side || u.hp <= 0 || u.dispatched) continue;
      // Leave active sorties／fog probes alone — only seat home leftovers.
      if (this._cmdIsBusyFieldOrder(u)) continue;
      if (
        u.directive?.kind === "guard" &&
        (u.musterHold ||
          this._cmdStandbyPostOk(u.side, u.directive.x, u.directive.y, u, {
            ignoreUnits: true,
          }))
      ) {
        continue;
      }
      this._cmdGiveGuard(u, i++, true);
    }
    this._cmdVacateFloorPads(side);
  }

  /**
   * Recover tick: do not reshuffle posts — only seat orphans／units stuck inside.
   * @param {Side} side
   */
  _cmdMaintainHomePark(side) {
    for (const u of this.units) {
      if (u.side !== side || u.hp <= 0 || u.dispatched) continue;
      if (this._cmdIsBusyFieldOrder(u) || u.musterHold) continue;
      // Already committed to a perimeter post／exit — never re-roll mid-recover.
      if (
        u.directive?.kind === "guard" &&
        this._cmdStandbyPostOk(u.side, u.directive.x, u.directive.y, u, {
          ignoreUnits: true,
        })
      ) {
        continue;
      }
      // Orphan or invalid dest: one park order, then leave them alone.
      this._cmdGiveGuard(u, u.id, true);
    }
    this._cmdVacateFloorPads(side);
  }

  /** @param {Side} side */
  _cmdAssignGuard(side) {
    this._cmdReclaimOrphanDispatched(side);
    let i = 0;
    for (const u of this.units) {
      if (u.side !== side || u.hp <= 0 || u.dispatched) continue;
      if (u.directive?.kind && u.directive.kind !== "guard") u.directive = null;
      this._cmdGiveGuard(u, i++);
    }
    this._cmdVacateFloorPads(side);
  }

  /**
   * Defend tick: keep parked units still; only retask orphans／units inside the base.
   * @param {Side} side
   */
  _cmdMaintainDefend(side) {
    for (const u of this.units) {
      if (u.side !== side || u.hp <= 0 || u.dispatched) continue;
      if (u.musterHold && u.directive?.kind === "guard") continue;
      if (
        u.directive?.kind === "guard" &&
        this._cmdStandbyPostOk(u.side, u.directive.x, u.directive.y, u, {
          ignoreUnits: true,
        })
      ) {
        continue;
      }
      this._cmdGiveGuard(u, u.id);
    }
    this._cmdVacateFloorPads(side);
  }

  /** @param {Side} side */
  _cmdAssignScout(side) {
    this._cmdAssignExploreStandby(side);
  }

  /**
   * Explore enter: every free unit peels fog — no home loitering picket.
   * @param {Side} side
   */
  _cmdAssignExploreStandby(side) {
    this._cmdReclaimOrphanDispatched(side);
    for (const u of this.units) {
      if (u.side !== side || u.hp <= 0 || u.dispatched) continue;
      this._cmdGiveScout(u, true);
    }
  }

  /**
   * Explore tick: one probe at a time — re-pick only after arrival or fog cleared.
   * @param {Side} side
   */
  _cmdMaintainExplore(side) {
    for (const u of this.units) {
      if (u.side !== side || u.hp <= 0 || u.dispatched) continue;
      if (u.directive?.kind === "scout") {
        const d = Math.hypot(u.directive.x - u.x, u.directive.y - u.y);
        const cell = worldToCell(u.directive.x, u.directive.y);
        const revealed =
          !!cell && this._sideKnowsCell(u.side, cell.col, cell.row);
        // Arrive, or fog cleared while close enough that this probe is done.
        // (Don't re-roll every tick when long-range vision peels a far waypoint.)
        const probeDone = d < 28 || (revealed && d < Math.max(56, u.vision * 0.55));
        if (probeDone && u.stuckT < 0.55) {
          this._cmdGiveScout(u, true);
        }
        continue;
      }
      this._cmdGiveScout(u, true);
    }
  }

  /** @param {Side} side */
  _cmdSyncOrphans(side) {
    const f = this.factions[side];
    if (!f?.brain) return;
    for (const u of this.units) {
      if (u.side !== side || u.hp <= 0 || u.directive) continue;
      this._cmdOnUnitSpawned(u);
    }
  }

  /**
   * Attach directive after production／spawn.
   * Assault／intercept／air never freelance on spawn — they stage for TD waves.
   * @param {Unit} u
   */
  _cmdOnUnitSpawned(u) {
    const f = this.factions[u.side];
    const brain = f?.brain;
    if (!brain) return;
    const goal = this._cmdStrategyGoal(u.side);
    const obj = this._cmdPickObjective(u.side);

    if (u.intent === "scout") {
      this._cmdGiveScout(u);
      return;
    }
    if (goal === "defend" || brain.stance === "defend") {
      this._cmdGiveGuard(u, u.id % 5);
      return;
    }

    // Attack: new builds join the NEXT muster pool — never a solo freelance raid.
    if (goal === "attack") {
      if (!obj) {
        this._cmdGiveGuard(u, u.id % 5);
        return;
      }
      if (
        brain.stance !== "muster" &&
        brain.waveGapT <= 0 &&
        brain.stance !== "strike"
      ) {
        this._cmdSetStance(u.side, "muster");
      }
      if (brain.stance === "muster") this._cmdAssignMuster(u.side);
      else this._cmdStageNextWave(u.side);
      return;
    }

    // Explore: new builds join the fog screen immediately.
    if (goal === "explore" || brain.stance === "scout") {
      this._cmdGiveScout(u);
      return;
    }
    this._cmdGiveGuard(u, u.id % 5);
  }

  /**
   * Next logistics purchase the AI still wants (facility or expand pad).
   * Used so production cannot starve the build queue.
   * @param {Side} side
   * @returns {{ kind: BuildingKind, cost: number, reason: string } | null}
   */
  _aiNextLogisticsNeed(side) {
    const f = this.factions[side];
    if (!f?.alive || !this.hasHq(side)) return null;
    const own = this.buildings.filter((b) => b.side === side);
    const nExt = own.filter((b) => b.kind === "extractor").length;
    const nTur = own.filter((b) => b.kind === "turret").length;
    const nSilo = own.filter((b) => b.kind === "silo").length;
    const nBar = own.filter((b) => b.kind === "barracks").length;
    const slots = this._aiFacilitySlots(side);
    const padSites = this._aiPadSites(side);
    const canPad = padSites.length > 0;
    const goal = this._cmdStrategyGoal(side);
    const p = f.personality;
    // Only pave toward spice when it's close AND we lack facility slots —
    // never "spice known ⇒ infinite pads".
    const spiceDist = this._spiceApproachDist(side);
    const spiceOnLand = spiceDist === 0;
    const spiceNearby = Number.isFinite(spiceDist) && spiceDist > 0 && spiceDist <= 6;
    const wantExpand = canPad && slots < 2;
    const spiceRoad = wantExpand && spiceNearby;

    /** @param {BuildingKind} kind @param {string} reason */
    const need = (kind, reason) => ({ kind, cost: BUILDINGS[kind].cost, reason });

    // Patch already on our floor → extractor first (don't keep paving).
    if (spiceOnLand) {
      for (const s of this._knownOpenSpice(side)) {
        if (this.ownerAt(s.c, s.r) === side && this.canBuild(side, "extractor", s.c, s.r)) {
          return need("extractor", "spice");
        }
      }
    }

    // Have buildable slots → facilities first; pads only when cramped.
    if (goal === "defend") {
      // Economy pressure: if enemy has strong air presence, rush silos first.
      const enemyAir = this.units.filter((u) => u.side !== side && u.hp > 0 && u.domain === "air").length;
      if (enemyAir >= 2 && nSilo < 2 && f.spice >= BUILDINGS.silo.cost) return need("silo", "aa-pressure");
      if (nTur < 3 || nTur < nExt + 1) return need("turret", "screen");
      if (nSilo < (p === "turtle" ? 2 : 1) && nTur >= 2) return need("silo", "aa");
      if (nExt < 3) return need("extractor", "eco");
      if (spiceRoad) return need("pad", "spice-road");
      if (wantExpand && (nTur < 5 || nSilo < 2 || nExt < 3)) return need("pad", "expand");
      if (nTur < 5) return need("turret", "screen");
      if (nExt < 4) return need("extractor", "eco");
      return null;
    }
    if (goal === "attack") {
      const barTarget = p === "rusher" ? 3 : 2;
      // Economy pressure: if enemy has strong air presence, rush silos.
      const enemyAir = this.units.filter((u) => u.side !== side && u.hp > 0 && u.domain === "air").length;
      if (enemyAir >= 3 && nSilo < 2 && f.spice >= BUILDINGS.silo.cost) return need("silo", "aa-pressure");
      if (nExt < 3) return need("extractor", "eco");
      if (nBar < barTarget) return need("barracks", "army");
      if (spiceRoad) return need("pad", "spice-road");
      if (wantExpand && (nBar < barTarget || nExt < 3)) return need("pad", "expand");
      if (nExt < 4) return need("extractor", "eco");
      if (nTur < 2) return need("turret", "screen");
      if (nSilo < 1 && nTur >= 1) return need("silo", "aa");
      if (nBar < 4) return need("barracks", "army");
      if (wantExpand && nExt < 5) return need("pad", "expand");
      if (nExt < 5) return need("extractor", "eco");
      return null;
    }
    // explore — eco／screen on existing land, short spice spur only if slots tight
    if (nExt < 3) return need("extractor", "eco");
    if (spiceRoad) return need("pad", "spice-road");
    if (wantExpand && nExt < 4) return need("pad", "expand");
    if (nExt < 4) return need("extractor", "eco");
    if (nTur < 2) return need("turret", "screen");
    if (nBar < 1) return need("barracks", "army");
    if (wantExpand && nExt < 5) return need("pad", "expand");
    if (nExt < 5) return need("extractor", "eco");
    return null;
  }

  /**
   * Soft eco cap (never above ARMY_MAX). Muster fill may produce up to the hard cap.
   * @param {Side} side
   */
  _aiMaxArmy(side) {
    const own = this.buildings.filter((b) => b.side === side && this.isBuilt(b));
    const nBar = own.filter((b) => b.kind === "barracks").length;
    const nExt = own.filter((b) => b.kind === "extractor").length;
    const goal = this._cmdStrategyGoal(side);
    let soft;
    if (goal === "defend") soft = Math.max(6, 4 + nBar * 2);
    else if (goal === "explore") soft = Math.max(5, 2 + nBar * 2 + Math.floor(nExt / 2));
    else soft = Math.max(WAVE_MAX, 4 + nBar * 3 + Math.floor(nExt / 2));
    return Math.min(ARMY_MAX, soft);
  }

  /**
   * CPU／hosted production — muster gaps are filled by new builds first.
   * @param {Side} side
   */
  _cmdTryProduce(side) {
    const f = this.factions[side];
    if (!f?.alive || !f.brain || !this.hasHq(side)) return;
    if (f.raidCool > 0 || f.produce) return;
    const brain = f.brain;
    const goal = this._cmdStrategyGoal(side);
    this._cmdRefreshMusterNeed(side);

    // Between waves: hold production until the gap is nearly over.
    if (brain.waveGapT > 1.2 && brain.stance !== "defend") return;

    const live = this._armyCount(side);
    if (live >= ARMY_MAX) return;

    const ready = this._cmdMusterReadyCount(side);
    const softCap = this._aiMaxArmy(side);
    const forming = brain.stance === "muster";
    const fillingWave =
      ready < brain.musterNeed &&
      (forming || goal === "attack" || goal === "defend");
    // Soft eco cap when not filling a wave; hard ARMY_MAX always.
    if (!fillingWave && live >= softCap) return;

    const logistics = this._aiNextLogisticsNeed(side);
    const explorers = this.units.filter(
      (u) => u.side === side && u.hp > 0 && u.directive?.kind === "scout",
    ).length;
    // Wave fill: keep producing until standby count hits musterNeed.
    if (forming && ready >= brain.musterNeed) return;
    if (!forming && goal === "attack" && ready >= brain.musterNeed) return;
    // While forming a wave, production beats logistics.
    if (logistics && !fillingWave && ready >= 1 && goal === "attack") return;
    if (logistics && !forming && goal === "explore" && explorers >= 2) return;

    /** @type {RaidIntent} */
    let intent = "assault";
    if (goal === "defend") intent = "intercept";
    else if (goal === "explore") intent = explorers < 3 || Math.random() < 0.85 ? "scout" : "assault";
    else {
      intent = this._aiPickIntent(side);
      // When forming a wave, allow mixed compositions: if the wave already has a ground
      // unit and the intent is scout, keep it as scout (recon); only force-assault air
      // when no ground lead is present. This enables combined-arms waves.
      const hasGround = this._cmdWaveHasIntent(side, "assault");
      const hasAir = this._cmdWaveHasIntent(side, "air");
      if (forming && intent === "air" && hasAir) intent = "assault";
      if (forming && intent === "scout" && hasGround && !hasAir && Math.random() < 0.15) {
        intent = "air";
      }
      if (intent === "scout" && Math.random() < 0.55) intent = "assault";
    }

    const cost = this.raidCost(side, intent);
    const buildReserve =
      fillingWave
        ? 12
        : logistics
          ? logistics.cost + (logistics.kind === "pad" ? 8 : 12)
          : goal === "defend"
            ? BUILDINGS.turret.cost
            : 16;
    if (f.spice < cost + buildReserve) return;
    this._launchRaid(side, intent, true);
  }

  /**
   * Legal facility slots ignoring spice cost (adjacency／ownership／blockers).
   * @param {Side} side
   */
  _aiFacilitySlots(side) {
    let n = 0;
    for (let i = 0; i < this.claim.length; i++) {
      if (this.claim[i] !== side) continue;
      const c = i % COLS;
      const r = (i / COLS) | 0;
      if (this.occupied(c, r, true) || this.isCellBlocked(c, r)) continue;
      if (this._facilityOrthoNeighbor(c, r)) continue;
      n++;
    }
    return n;
  }

  /**
   * Wild cells where a floor pad can be laid.
   * @param {Side} side
   * @returns {{ c: number, r: number }[]}
   */
  _aiPadSites(side) {
    /** @type {{ c: number, r: number }[]} */
    const cells = [];
    const seen = new Set();
    for (let i = 0; i < this.claim.length; i++) {
      if (this.claim[i] !== side) continue;
      const oc = i % COLS;
      const or = (i / COLS) | 0;
      for (const [dc, dr] of [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0],
      ]) {
        const c = oc + dc;
        const r = or + dr;
        if (c < 0 || r < 0 || c >= COLS || r >= ROWS) continue;
        const key = `${c},${r}`;
        if (seen.has(key)) continue;
        seen.add(key);
        if (this.ownerAt(c, r) >= 0) continue;
        if (this.isCellBlocked(c, r)) continue;
        if (!this._sideKnowsCell(side, c, r)) continue;
        cells.push({ c, r });
      }
    }
    return cells;
  }

  /**
   * Orthogonal owned-neighbor count (compactness／cut-resistance for new pads).
   * @param {Side} side
   * @param {number} col
   * @param {number} row
   */
  _ownedOrthoCount(side, col, row) {
    let n = 0;
    for (const [dc, dr] of ORTHO) {
      if (this.ownerAt(col + dc, row + dr) === side) n++;
    }
    return n;
  }

  /**
   * Chebyshev distance to nearest own HQ／turret／silo.
   * @param {Side} side
   * @param {number} col
   * @param {number} row
   */
  _nearestOwnDefenseDist(side, col, row) {
    let best = Infinity;
    for (const b of this.buildings) {
      if (b.side !== side) continue;
      if (b.kind !== "hq" && b.kind !== "turret" && b.kind !== "silo") continue;
      const d = Math.max(Math.abs(b.col - col), Math.abs(b.row - row));
      if (d < best) best = d;
    }
    return best;
  }

  /**
   * Score a wild pad candidate: compact blob, defend synergy, resist corridor cuts.
   * Higher = better.
   * @param {Side} side
   * @param {number} col
   * @param {number} row
   * @param {Building} hq
   * @param {{ x: number, y: number }} bias
   * @param {{"attack"|"defend"|"explore"}} goal
   */
  _aiScorePadCell(side, col, row, hq, bias, goal) {
    const links = this._ownedOrthoCount(side, col, row);
    const dist = Math.hypot(col - hq.col, row - hq.row);
    const defD = this._nearestOwnDefenseDist(side, col, row);
    // Fair: only score spice the side has actually revealed.
    const spice =
      this.isSpiceCell(col, row) && this._sideKnowsCell(side, col, row) ? 1 : 0;
    const face = (col - hq.col) * bias.x + (row - hq.row) * bias.y;
    const openSpice = this._knownOpenSpice(side);
    let spiceNear = 0;
    for (const s of openSpice) {
      const d = Math.hypot(col - s.c, row - s.r);
      if (d <= 3.5) spiceNear = Math.max(spiceNear, 3.5 - d);
    }

    // Prefer filling notches (2+ links) over finger growth (1 link).
    let score = links * 5.5;
    if (links >= 2) score += 8;
    else if (links <= 1) score -= 7;

    // Keep the footprint chunky — soft penalty for racing away from HQ.
    score -= dist * 0.35;
    // Ideal ring just outside the starter zone for facilities／turrets.
    score -= Math.abs(dist - 4.2) * 0.55;

    if (spice) score += 6.5;
    score += spiceNear * 3.2;

    // Sit beside existing defenses so new pads can host turrets／cover.
    if (defD <= 2) score += 4.5;
    else if (defD <= 3.5) score += 2;
    else if (defD > 6) score -= 1.5;

    if (goal === "defend") {
      score += defD <= 3 ? 3.5 : 0;
      score -= Math.max(0, face) * 0.35; // avoid long enemy-facing corridors
    } else if (goal === "attack") {
      score += face * 0.55; // mild push toward objective, still below compactness
      score += spiceNear * 1.2;
    } else {
      // explore — chase revealed patches, mild outward
      score += spice * 2.5;
      score += spiceNear * 2;
      score += face * 0.2;
    }

    score += Math.random() * 0.15;
    return score;
  }

  /**
   * Penalty for placing near enemy-reachable unclaimed land (within 4 cells).
   * Higher penalty = more exposed site.
   * @param {Side} side
   * @param {number} c
   * @param {number} r
   * @returns {number}
   */
  _enemyReachPenalty(side, c, r) {
    let penalty = 0;
    for (let dc = -4; dc <= 4; dc++) {
      for (let dr = -4; dr <= 4; dr++) {
        if (Math.abs(dc) + Math.abs(dr) > 4) continue;
        const nc = c + dc;
        const nr = r + dr;
        if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS) continue;
        const owner = this.ownerAt(nc, nr);
        // Unclaimed or enemy-owned ground nearby = exposed.
        if (owner !== side) {
          const dist = Math.abs(dc) + Math.abs(dr);
          penalty += (4 - dist) * (owner === -1 ? 1 : 2);
        }
      }
    }
    return penalty;
  }

  /**
   * @param {Side} side
   * @param {BuildingKind} kind
   * @param {{ c: number, r: number }[]} cells
   */
  _aiPlaceKind(side, kind, cells) {
    const hq = this.buildings.find((b) => b.side === side && b.kind === "hq");
    const bias = this._raidBias(side);
    const goal = this._cmdStrategyGoal(side);
    const ranked = cells.slice();
    ranked.sort((a, b) => {
      if (kind === "turret" && hq) {
        // Ring near HQ, prefer cells that thicken cover (more owned neighbors around).
        const da = Math.abs(Math.hypot(a.c - hq.col, a.r - hq.row) - 2.8);
        const db = Math.abs(Math.hypot(b.c - hq.col, b.r - hq.row) - 2.8);
        const la = this._ownedOrthoCount(side, a.c, a.r);
        const lb = this._ownedOrthoCount(side, b.c, b.r);
        return da - db || lb - la || Math.random() - 0.5;
      }
      if (kind === "extractor") {
        const as =
          this.isSpiceCell(a.c, a.r) && this._sideKnowsCell(side, a.c, a.r) ? 0 : 1;
        const bs =
          this.isSpiceCell(b.c, b.r) && this._sideKnowsCell(side, b.c, b.r) ? 0 : 1;
        if (as !== bs) return as - bs;
        // Penalize extractors near enemy-reachable unclaimed land (easy raid bait).
        const pa = this._enemyReachPenalty(side, a.c, a.r);
        const pb = this._enemyReachPenalty(side, b.c, b.r);
        if (pa !== pb) return pa - pb;
        // Prefer extractors on compact land (less corridor tip)
        return this._ownedOrthoCount(side, b.c, b.r) - this._ownedOrthoCount(side, a.c, a.r);
      }
      if (kind === "pad" && hq) {
        return (
          this._aiScorePadCell(side, b.c, b.r, hq, bias, goal) -
          this._aiScorePadCell(side, a.c, a.r, hq, bias, goal)
        );
      }
      if ((kind === "silo" || kind === "barracks") && hq) {
        const la = this._ownedOrthoCount(side, a.c, a.r);
        const lb = this._ownedOrthoCount(side, b.c, b.r);
        const da = Math.hypot(a.c - hq.col, a.r - hq.row);
        const db = Math.hypot(b.c - hq.col, b.r - hq.row);
        return lb - la || da - db || Math.random() - 0.5;
      }
      return Math.random() - 0.5;
    });

    const limit = kind === "pad" ? 48 : 24;
    for (let i = 0; i < Math.min(limit, ranked.length); i++) {
      const pick = ranked[i];
      if (!this.canBuild(side, kind, pick.c, pick.r)) continue;
      // Refuse pure 1-link finger pads when a 2-link candidate exists in the shortlist.
      if (kind === "pad" && hq) {
        const links = this._ownedOrthoCount(side, pick.c, pick.r);
        if (links <= 1) {
          const hasThick = ranked
            .slice(0, Math.min(limit, ranked.length))
            .some(
              (c) =>
                this._ownedOrthoCount(side, c.c, c.r) >= 2 &&
                this.canBuild(side, "pad", c.c, c.r),
            );
          if (hasThick) continue;
        }
      }
      if (kind === "pad") this._claimPad(side, pick.c, pick.r, false);
      else this._spawnBuilding(side, kind, pick.c, pick.r, false);
      if (side === this.you) {
        this.buildPick = kind;
        this.message = `託管施工：${BUILDINGS[kind].name}（${BUILDINGS[kind].buildTime}s）`;
      }
      return true;
    }
    return false;
  }

  /**
   * Logistics AI: follows `_aiNextLogisticsNeed` (same queue production respects).
   * Pads when facility slots are tight; never fights the build reserve for tanks.
   * @param {Side} side
   */
  _aiTryBuild(side) {
    const f = this.factions[side];
    if (!f?.alive || !this.hasHq(side) || this.paused) return;

    const home = this._homePoint(side);
    const threat = this.units.some((u) => {
      if (u.side === side || u.hp <= 0) return false;
      return Math.hypot(u.x - home.x, u.y - home.y) < 220;
    });

    let need = this._aiNextLogisticsNeed(side);
    // Under local threat, bump ground AA／turrets ahead of eco／expand when affordable.
    if (threat && this._cmdStrategyGoal(side) !== "explore") {
      const airThreat = this.units.some(
        (u) => u.side !== side && u.hp > 0 && u.domain === "air" && Math.hypot(u.x - home.x, u.y - home.y) < 220,
      );
      const nTur = this.buildings.filter((b) => b.side === side && b.kind === "turret").length;
      const nSilo = this.buildings.filter((b) => b.side === side && b.kind === "silo").length;
      if (airThreat && nSilo < 2 && f.spice >= BUILDINGS.silo.cost) {
        need = { kind: "silo", cost: BUILDINGS.silo.cost, reason: "aa-threat" };
      } else if (nTur < 6 && f.spice >= BUILDINGS.turret.cost) {
        need = { kind: "turret", cost: BUILDINGS.turret.cost, reason: "threat" };
      }
    }
    if (!need) return;

    /** @type {BuildingKind} */
    let kind = need.kind;
    const slots = this._aiFacilitySlots(side);
    const padSites = this._aiPadSites(side);
    const canPad = padSites.length > 0 && f.spice >= BUILDINGS.pad.cost;
    const wantExpand = canPad && slots < 2;

    if (f.spice < BUILDINGS[kind].cost) {
      if (kind !== "pad" && wantExpand) kind = "pad";
      else return; // save — production also reserves for this need
    }

    /** @type {{ c: number, r: number }[]} */
    const cells =
      kind === "pad"
        ? padSites
        : (() => {
            /** @type {{ c: number, r: number }[]} */
            const list = [];
            for (let i = 0; i < this.claim.length; i++) {
              if (this.claim[i] !== side) continue;
              const c = i % COLS;
              const r = (i / COLS) | 0;
              // Only legal facility slots — avoids ranking spice tips that all fail canBuild.
              if (!this.canBuild(side, kind, c, r)) continue;
              list.push({ c, r });
            }
            return list;
          })();
    if (!cells.length) {
      if (kind !== "pad" && canPad) this._aiPlaceKind(side, "pad", padSites);
      return;
    }

    if (this._aiPlaceKind(side, kind, cells)) return;
    if (kind !== "pad" && wantExpand) this._aiPlaceKind(side, "pad", padSites);
  }

  /**
   * @param {Side} side
   */
  _aiPickIntent(side) {
    const f = this.factions[side];
    const brain = f?.brain;
    const foeUnits = this.units.filter((u) => u.side !== side && u.hp > 0).length;
    const foeAir = this.units.filter((u) => u.side !== side && u.domain === "air").length;
    const foeGround = foeUnits - foeAir;
    const p = f.personality;
    // Scout pressure: if we lack vision and the enemy has expanded, force a scout.
    const ownScouts = this.units.filter((u) => u.side === side && u.hp > 0 && u.intent === "scout").length;
    const enemyPads = this.buildings.filter((b) => b.side !== side && b.kind === "pad").length;
    const ownPads = this.buildings.filter((b) => b.side === side && b.kind === "pad").length;
    if (ownScouts < 2 && enemyPads >= 3 && ownPads >= 2 && Math.random() < 0.7) {
      return /** @type {RaidIntent} */ ("scout");
    }
    // Known enemy silo count — air threat triggers silo production.
    const knownEnemySilos = this.buildings.filter(
      (b) => b.side !== side && b.kind === "silo" && this._sideKnowsWorld(side, b.x, b.y),
    ).length;
    if ((foeAir >= 3 || knownEnemySilos >= 2) && Math.random() < 0.5) {
      return /** @type {RaidIntent} */ ("assault");
    }

    // Wave composition awareness: if forming a wave that already has a unit type represented,
    // bias toward a complementary type for combined-arms (max 1 air unit per wave).
    if (this._cmdWaveHasIntent(side, "air")) {
      // Wave already has air cover — go ground.
      if (Math.random() < 0.2) return /** @type {RaidIntent} */ ("scout");
      return /** @type {RaidIntent} */ ("assault");
    }
    if (this._cmdWaveHasIntent(side, "assault")) {
      // Wave already has a ground lead — add air support if the enemy is turtled.
      const knownAirBld = this.buildings.filter(
        (b) => b.side !== side && b.kind === "silo" && this._sideKnowsWorld(side, b.x, b.y),
      ).length;
      if (knownAirBld > 0 && Math.random() < 0.5) {
        return /** @type {RaidIntent} */ ("air");
      }
    }

    // Check for ongoing nearby fights — intercept to reinforce if we have nearby units.
    const nearbyFoes = this.units.filter(
      (u) => u.side !== side && u.hp > 0 && u.side >= 0 && this._sideSeesNow(side, u.x, u.y),
    );
    const nearbyOwn = this.units.filter(
      (u) => u.side === side && u.hp > 0 && this._sideSeesNow(u.side, u.x, u.y),
    );
    if (nearbyFoes.length > 0 && nearbyOwn.length >= nearbyFoes.length && Math.random() < 0.6) {
      return /** @type {RaidIntent} */ ("intercept");
    }

    if (p === "turtle") {
      if (foeGround >= 3) return /** @type {RaidIntent} */ ("intercept");
      if (Math.random() < 0.25) return /** @type {RaidIntent} */ ("air");
      return Math.random() < 0.25
        ? /** @type {RaidIntent} */ ("scout")
        : /** @type {RaidIntent} */ ("assault");
    }
    if (p === "rusher") {
      // Rushers commit harder early: more assault, still mixed with air.
      const r = Math.random();
      if (r < 0.4) return /** @type {RaidIntent} */ ("air");
      if (r < 0.8) return /** @type {RaidIntent} */ ("assault");
      return /** @type {RaidIntent} */ ("intercept");
    }
    if (foeGround >= 4) return /** @type {RaidIntent} */ ("intercept");
    if (Math.random() < 0.25) return /** @type {RaidIntent} */ ("air");
    if (Math.random() < 0.2) return /** @type {RaidIntent} */ ("scout");
    return /** @type {RaidIntent} */ ("assault");
  }

  /**
   * Check if the current muster pool for a side contains a unit with the given intent.
   * Used for mixed wave composition.
   * @param {Side} side
   * @param {RaidIntent} intent
   * @returns {boolean}
   */
  _cmdWaveHasIntent(side, intent) {
    return this.units.some(
      (u) => u.side === side && u.hp > 0 && u.intent === intent && !u.dispatched,
    );
  }

  /**
   * @param {Side} side
   */
  /** @deprecated use _cmdTryProduce */
  _aiTryRaid(side) {
    this._cmdTryProduce(side);
  }

  /**
   * Whether a unit is currently being targeted by a sibling turret/silo of the same side.
   * Siblings with a non-zero aim (actively tracking) or a recent shot count as engaged.
   * @param {Side} side
   * @param {number} unitId
   * @returns {boolean}
   */
  _unitEngagedBySibling(side, unitId) {
    for (const b of this.buildings) {
      if (b.side !== side) continue;
      if (b.kind !== "turret" && b.kind !== "silo") continue;
      if (!this.isBuilt(b)) continue;
      // Turrets track via aim toward target position; check if any sibling shot
      // recently at this unit by checking the shot list for active projectiles.
      for (const s of this.shots) {
        if (s.side === side && s.targetId === unitId && s.life > 0) return true;
      }
    }
    return false;
  }

  /**
   * Whether an enemy unit is near any own (alive) unit, for intercept help.
   * @param {Unit} foe
   * @param {Side} ownSide
   * @returns {boolean}
   */
  _unitNearAlly(foe, ownSide) {
    for (const u of this.units) {
      if (u.side !== ownSide || u.hp <= 0) continue;
      if (Math.hypot(u.x - foe.x, u.y - foe.y) < 140) return true;
    }
    return false;
  }

  /** @param {number} dt */
  _tickTurrets(dt) {
    for (const b of this.buildings) {
      if (b.muzzle > 0) b.muzzle -= dt;
      if (b.kind === "extractor" && this.isBuilt(b)) b.spin += dt * 2.8;
      if ((b.kind === "hq" || b.kind === "silo") && this.isBuilt(b)) b.spin += dt * 0.7;
      if (b.kind !== "turret" || !this.isBuilt(b)) continue;
      b.cool -= dt;
      let best = null;
      let bestD = TURRET_RANGE;
      for (const u of this.units) {
        if (u.side === b.side || u.hp <= 0) continue;
        // Ground battery — cannot engage aircraft.
        if (u.domain === "air") continue;
        if (!this._sideSeesNow(b.side, u.x, u.y)) continue;
        const d = Math.hypot(u.x - b.x, u.y - b.y);
        if (d < bestD) {
          // Spread fire: if this target is already being shot by a sibling turret/silo
          // that is on cooldown, deprioritize it unless it's notably closer.
          const engagedBySibling = this._unitEngagedBySibling(b.side, u.id);
          const effectiveD = engagedBySibling ? d + 48 : d;
          if (effectiveD < bestD) {
            bestD = effectiveD;
            best = u;
          }
        }
      }
      if (best) {
        // Predictive aim: lead the target using its recent velocity.
        const vx = (best.x - best.prevX) / dt;
        const vy = (best.y - best.prevY) / dt;
        const speed = 280; // turret shot speed
        const leadT = Math.hypot(best.x - b.x, best.y - b.y) / speed;
        const aimX = best.x + vx * leadT;
        const aimY = best.y + vy * leadT;
        const want = Math.atan2(aimY - b.y, aimX - b.x);
        b.aim = turnToward(b.aim, want, dt * 5.5);
      } else {
        b.aim += dt * 0.35;
      }
      if (b.cool > 0 || !best) continue;
      b.cool = 0.5;
      b.muzzle = 0.08;
      const shot = this.factions[b.side]?.shot ?? "#f0e6a8";
      const muzzleX = b.x + Math.cos(b.aim) * 14;
      const muzzleY = b.y + Math.sin(b.aim) * 14;
      this._fireShot(muzzleX, muzzleY, best.x, best.y, b.side, 11, shot, "turret");
      this.events.push({ type: "shoot", source: "turret" });
    }
  }

  /** Short-range SAM — air units only. */
  _tickSilos(dt) {
    for (const b of this.buildings) {
      if (b.kind !== "silo" || !this.isBuilt(b)) continue;
      b.cool -= dt;
      const tgt = this._siloPickTarget(b);
      if (tgt) {
        // Predictive aim: lead aircraft targets using their recent velocity.
        const tu = this.units.find((u) => u.id === tgt.id);
        if (tu) {
          const vx = (tu.x - tu.prevX) / dt;
          const vy = (tu.y - tu.prevY) / dt;
          const speed = 220; // missile speed
          const leadT = Math.hypot(tgt.x - b.x, tgt.y - b.y) / speed;
          const aimX = tgt.x + vx * leadT;
          const aimY = tgt.y + vy * leadT;
          const want = Math.atan2(aimY - b.y, aimX - b.x);
          b.aim = turnToward(b.aim, want, dt * 7);
        } else {
          const want = Math.atan2(tgt.y - b.y, tgt.x - b.x);
          b.aim = turnToward(b.aim, want, dt * 7);
        }
      } else {
        b.aim += dt * 0.25;
      }
      if (b.cool > 0 || !tgt) continue;
      b.cool = 0.85 + Math.random() * 0.25;
      b.muzzle = 0.14;
      this._fireMissile(b, tgt);
      this.events.push({ type: "shoot", source: "missile" });
    }
  }

  /**
   * Intent-weighted strategic value for a contact (higher = more worth hitting).
   * @param {RaidIntent | 'silo'} intent
   * @param {'unit'|'building'} type
   * @param {BuildingKind | null} bKind
   * @param {Unit | null} foe
   */
  _strategicValue(intent, type, bKind, foe) {
    let v;
    if (type === "unit") {
      v = foe?.domain === "air" ? TARGET_VALUE.unitAir : TARGET_VALUE.unit;
    } else {
      v = TARGET_VALUE[bKind ?? "pad"] ?? 12;
    }

    if (intent === "assault" || intent === "air") {
      if (type === "building" && bKind === "hq") v *= 1.45;
      else if (type === "building" && bKind === "extractor") v *= 1.15;
      else if (type === "building" && bKind === "silo") v *= 1.1;
      else if (type === "building" && bKind === "pad") v *= 0.28;
      else if (type === "unit") v *= 0.5;
    } else if (intent === "intercept") {
      if (type === "unit") v *= 1.55;
      else if (bKind === "pad") v *= 0.2;
      else if (bKind === "hq") v *= 0.65;
      else v *= 0.45;
    } else if (intent === "scout") {
      if (bKind === "hq") v *= 1.1;
      else if (bKind === "pad") v *= 0.4;
      else if (type === "unit") v *= 0.35;
    } else if (intent === "silo") {
      // Short-range AA: air only (ground／buildings scored out by picker).
      if (type === "unit" && foe?.domain === "air") v *= 2.2;
      else v *= 0.05;
    }
    return Math.max(0.5, v);
  }

  /**
   * Lower score = better target. Soft distance bias so rim pads lose to deeper HQ.
   * @param {number} d
   * @param {number} value
   */
  _threatScore(d, value) {
    // Stronger distance penalty for close targets to prevent Rusher AI from spreading too thin
    // Weaker distance penalty for distant targets so they're still viable if high value
    const distFactor = Math.max(1, Math.log(d + 20));
    return (d * 0.4 + TARGET_DIST_BIAS) / Math.max(0.5, value);
  }

  /**
   * Short-range AA lock — enemy aircraft inside SILO_MAX_RANGE only.
   * @param {Building} silo
   * @returns {{ x: number, y: number, id: number, kind: 'unit'|'building' } | null}
   */
  _siloPickTarget(silo) {
    /** @type {{ x: number, y: number, id: number, kind: 'unit'|'building', score: number } | null} */
    let best = null;
    for (const u of this.units) {
      if (u.side === silo.side || u.hp <= 0) continue;
      if (u.domain !== "air") continue;
      const d = Math.hypot(u.x - silo.x, u.y - silo.y);
      // Silo has radar detection within its engagement envelope:
      // air targets within SILO_MAX_RANGE can be locked even in fog.
      if (!this._sideSeesNow(silo.side, u.x, u.y) && d > SILO_MAX_RANGE) continue;
      if (d < SILO_MIN_RANGE || d > SILO_MAX_RANGE) continue;
      const value = this._strategicValue("silo", "unit", null, u);
      const score = this._threatScore(d, value);
      // Spread fire: deprioritize air targets already engaged by a sibling building.
      const pen = this._unitEngagedBySibling(silo.side, u.id) ? 18 : 0;
      if (best == null || score + pen < best.score) {
        best = { x: u.x, y: u.y, id: u.id, kind: "unit", score: score + pen };
      }
    }
    return best ? { x: best.x, y: best.y, id: best.id, kind: best.kind } : null;
  }

  /**
   * @param {Building} silo
   * @param {{ x: number, y: number, id: number, kind: 'unit'|'building' }} tgt
   */
  _fireMissile(silo, tgt) {
    const ang = silo.aim;
    const x0 = silo.x + Math.cos(ang) * 10;
    const y0 = silo.y + Math.sin(ang) * 10;
    // Fast SAM dart — short envelope, tracks aircraft.
    const speed = 220;
    const luck = 0.85 + Math.random() * 0.3;
    const color = this.factions[silo.side]?.shot ?? "#e0c0ff";
    this.shots.push({
      x: x0,
      y: y0,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed,
      life: 1.1,
      maxLife: 1.1,
      dmg: 22 * luck,
      side: silo.side,
      color,
      ang,
      kind: "missile",
      targetId: tgt.id,
      targetKind: tgt.kind,
      speed,
      smokeT: 0,
    });
    this._emitMuzzle(x0, y0, ang, "#ffe8a0");
    for (let i = 0; i < 4; i++) {
      this.particles.push({
        x: x0,
        y: y0,
        vx: -Math.cos(ang) * (16 + Math.random() * 28) + (Math.random() - 0.5) * 16,
        vy: -Math.sin(ang) * (16 + Math.random() * 28) + (Math.random() - 0.5) * 16,
        life: 0.25 + Math.random() * 0.2,
        maxLife: 0.45,
        color: "#ccc",
        kind: "smoke",
        size: 5 + Math.random() * 5,
        rot: Math.random(),
        frame: 0,
        smoke: "white",
      });
    }
  }

  /**
   * @param {number} x0
   * @param {number} y0
   * @param {number} x1
   * @param {number} y1
   * @param {Side} side
   * @param {number} dmg
   * @param {string} color
   * @param {'unit'|'turret'|'air'} [source]
   */
  _fireShot(x0, y0, x1, y1, side, dmg, color, source = "unit") {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy) || 1;
    const sp = source === "turret" ? 280 : source === "air" ? 320 : 240;
    const luck = 0.75 + Math.random() * 0.5;
    const ang = Math.atan2(dy, dx);
    // Air strafe: slight lateral scatter so bursts read as gunfire
    const spray = source === "air" ? (Math.random() - 0.5) * 0.12 : 0;
    const fang = ang + spray;
    const life = source === "air" ? 0.55 : 0.85;
    this.shots.push({
      x: x0,
      y: y0,
      vx: Math.cos(fang) * sp,
      vy: Math.sin(fang) * sp,
      life,
      maxLife: life,
      dmg: dmg * luck,
      side,
      color: source === "air" ? "#ffe08a" : color,
      ang: fang,
      kind: "shell",
      targetId: null,
      targetKind: null,
      speed: sp,
      smokeT: 0,
      source,
    });
    this._emitMuzzle(x0, y0, fang, source === "air" ? "#ffe08a" : color);
    if (source === "air") {
      for (let i = 0; i < 3; i++) {
        this.particles.push({
          x: x0 + Math.cos(fang) * (4 + i * 3),
          y: y0 + Math.sin(fang) * (4 + i * 3),
          vx: Math.cos(fang) * (40 + Math.random() * 40),
          vy: Math.sin(fang) * (40 + Math.random() * 40),
          life: 0.08 + Math.random() * 0.06,
          maxLife: 0.14,
          color: "#fff6c8",
          kind: "spark",
          size: 2 + Math.random() * 2,
          rot: 0,
          frame: 0,
          smoke: "yellow",
        });
      }
    }
  }

  /**
   * World point a directive wants the unit to march toward.
   * @param {Unit} u
   */
  _directiveWaypoint(u) {
    const dir = u.directive;
    if (!dir) return null;
    if (dir.kind === "strike") {
      const brain = this.factions[u.side]?.brain;
      let destX = dir.x;
      let destY = dir.y;
      if (dir.targetId != null && dir.targetKind === "building") {
        const b = this.buildings.find((x) => x.id === dir.targetId && x.hp > 0);
        if (b) {
          destX = b.x;
          destY = b.y;
        }
      }
      // Flank via-point: commit until reached (no da/db flip-flop each frame).
      // Slot offsets often land inside rocks — snap to walkable sand.
      if (brain?.approachActive && !u.strikeViaDone) {
        const dx = destX - brain.approachX;
        const dy = destY - brain.approachY;
        const len = Math.hypot(dx, dy) || 1;
        const px = -dy / len;
        const py = dx / len;
        // Cohesion: if sibling wave members are falling behind (stuck or far),
        // tighten the slot spread so stragglers don't get isolated. The leader's
        // progress sets the pace — trailing units compress toward the center line.
        const cohesion = this._waveCohesionFactor(u, brain);
        const slotBase = ((u.id * 5) % 7) - 3;
        const slot = slotBase * (0.6 + 0.4 * cohesion); // 1.0 when tight, ~0.6 when spread
        const raw = {
          x: brain.approachX + px * slot * (CELL * 0.8),
          y: brain.approachY + py * slot * (CELL * 0.8),
        };
        const via = this._snapMarchPoint(raw.x, raw.y, u, { x: u.x, y: u.y });
        const da = Math.hypot(via.x - u.x, via.y - u.y);
        if (da <= 36 || u.stuckT > 0.7) {
          u.strikeViaDone = true;
        } else {
          return via;
        }
      }
      // Never march into the building／rock cell — stand on open ground beside it.
      return this._snapMarchPoint(destX, destY, u, { x: u.x, y: u.y });
    }
    if (dir.kind === "guard") {
      // Standby exit／post: keep the assigned outside cell. Never snap onto own claim
      // (that made tanks "arrive" a few steps from the hull and freeze inside base).
      if (u.domain === "air") return { x: dir.x, y: dir.y };
      const cell = worldToCell(dir.x, dir.y);
      if (
        cell &&
        this.ownerAt(cell.col, cell.row) !== u.side &&
        !this.isGroundBlocked(cell.col, cell.row) &&
        !this.worldBlocked(dir.x, dir.y, u.r)
      ) {
        return { x: dir.x, y: dir.y };
      }
      return this._snapMarchPoint(dir.x, dir.y, u, null, { forbidSide: u.side });
    }
    // Scout／rally: solids only — stay near the intended aim.
    if (u.domain !== "air") {
      return this._snapMarchPoint(dir.x, dir.y, u, null);
    }
    return { x: dir.x, y: dir.y };
  }

  /**
   * Cohesion factor for wave slot spread (1 = full spread, ~0.3 = tightened).
   * Measures how far behind the leading sibling this unit is; trailing units compress
   * toward the center line so stragglers don't get isolated from the pack.
   * @param {Unit} u
   * @param {CommandBrain} brain
   * @returns {number} 0..1 (higher = more spread, lower = tighter cohesion)
   */
  _waveCohesionFactor(u, brain) {
    const waveIds = brain?.waveIds ?? [];
    if (!waveIds.length || !brain.approachActive) return 1;
    // Find the leading sibling's progress along the approach vector.
    const dx = u.directive.x - brain.approachX;
    const dy = u.directive.y - brain.approachY;
    const len = Math.hypot(dx, dy) || 1;
    const nx = dx / len;
    const ny = dy / len;
    let leadProgress = 0;
    for (const id of waveIds) {
      if (id === u.id) continue;
      const sib = this.units.find((x) => x.id === id && x.hp > 0);
      if (!sib || !sib.dispatched) continue;
      // Project sibling position onto the approach axis.
      const sx = sib.x - brain.approachX;
      const sy = sib.y - brain.approachY;
      const proj = (sx * nx + sy * ny) / len;
      if (proj > leadProgress) leadProgress = proj;
    }
    // Project this unit's position onto the same axis.
    const ux = u.x - brain.approachX;
    const uy = u.y - brain.approachY;
    const myProj = (ux * nx + uy * ny) / len;
    // Gap behind the leader: if we're > 2 cells behind, compress slots.
    const gapCells = Math.max(0, leadProgress - myProj);
    return Math.max(0.3, 1 - gapCells * 0.15);
  }

  /**
   * True while still marching a destination — opportunity-fire only, do not linger.
   * @param {Unit} u
   * @param {{ x: number, y: number } | null} wp
   */
  _cmdIsEnRoute(u, wp) {
    if (wp) {
      const dist = Math.hypot(wp.x - u.x, wp.y - u.y);
      const kind = u.directive?.kind;
      if (kind === "rally") {
        if (this._cmdInMusterHold(u)) return false;
        // Auto-defend: leave the road and close with the contact.
        if (u.targetId != null) return false;
        return dist > RALLY_ARRIVE + 6;
      }
      if (kind === "strike") {
        // Stop the road once beside the objective (walkable stand) or in gun range.
        if (u.directive?.targetKind === "building" && u.directive.targetId != null) {
          const b = this.buildings.find(
            (x) => x.id === u.directive.targetId && x.hp > 0,
          );
          if (b && Math.hypot(b.x - u.x, b.y - u.y) <= u.range * 0.95) {
            return false;
          }
        }
        return dist > 30;
      }
      // Stay on the fog march until close — avoids chase／probe flip-flop.
      if (kind === "scout") return dist > 22;
      if (kind === "guard") {
        // Defend lock → chase inside leash. Only “march home” when idle.
        if (u.targetId != null) return false;
        if (u.musterHold) return false;
        // Still on own floor — always en route until actually outside.
        if (this._cmdInsideOwnBase(u)) return true;
        if (wp && !this._cmdGuardCenteredOn(u, wp.x, wp.y)) return true;
        return false;
      }
    }
    // Free scout hunt point (no directive waypoint).
    if (u.intent === "scout" && u.huntX != null && u.huntY != null) {
      return Math.hypot(u.huntX - u.x, u.huntY - u.y) > 40;
    }
    return false;
  }

  /**
   * Nearest hostile currently inside gun range (for shoot-on-the-move).
   * @param {Unit} u
   * @returns {{ x: number, y: number, id: number } | null}
   */
  _nearestGunTarget(u) {
    const maxR = u.range * 1.05;
    let best = null;
    let bestD = maxR;
    for (const o of this.units) {
      if (o.side === u.side || o.hp <= 0) continue;
      // Ground tanks cannot engage aircraft.
      if (u.domain !== "air" && o.domain === "air") continue;
      if (!this._sideSeesNow(u.side, o.x, o.y)) continue;
      const d = Math.hypot(o.x - u.x, o.y - u.y);
      if (d < bestD) {
        bestD = d;
        best = o;
      }
    }
    if (!this._cmdIsStandby(u)) {
      for (const b of this.buildings) {
        if (b.side === u.side || b.hp <= 0) continue;
        if (!this._sideKnowsWorld(u.side, b.x, b.y)) continue;
        const d = Math.hypot(b.x - u.x, b.y - u.y);
        if (d < bestD) {
          bestD = d;
          best = b;
        }
      }
    }
    return best;
  }

  /**
   * True while a unit is in a settled guard／rally park (read-only — no side effects).
   * Use this from overlap／queries; use `_cmdInMusterHold` only from the unit tick.
   * @param {Unit} u
   */
  _cmdIsParkedHold(u) {
    return (
      !!u.musterHold &&
      !u.dispatched &&
      u.targetId == null &&
      (u.directive?.kind === "guard" || u.directive?.kind === "rally")
    );
  }

  /**
   * Parked on rally／guard with no active fight.
   * Guard = sticky cell-center anchor once settled (no micro re-seek thrash).
   * @param {Unit} u
   */
  _cmdInMusterHold(u) {
    const dir = u.directive;
    if (
      !dir ||
      u.dispatched ||
      (dir.kind !== "rally" && dir.kind !== "guard") ||
      u.targetId != null
    ) {
      u.musterHold = false;
      return false;
    }
    const airPad = u.domain === "air" ? 16 : 0;

    if (dir.kind === "guard") {
      // Never park while still on own floor.
      if (this._cmdInsideOwnBase(u)) {
        u.musterHold = false;
        return false;
      }
      // Sticky park: pin to cell center (same as rally) so we never straddle two tiles.
      if (u.musterHold) {
        const parkDist = Math.hypot(dir.x - u.x, dir.y - u.y);
        if (parkDist > CELL * 0.9) {
          u.musterHold = false;
          return false;
        }
        u.x = dir.x;
        u.y = dir.y;
        u.path = null;
        u.pathI = 0;
        u.stuckT = 0;
        u.escapeT = 0;
        u.escapeCol = -1;
        u.escapeRow = -1;
        return true;
      }
      // Entered the aim cell outside the claim — settle immediately (one stop).
      if (
        this._cmdGuardCenteredOn(u, dir.x, dir.y) &&
        this._cmdOnPerimeterStandby(u)
      ) {
        this._cmdSettleGuardPost(u, dir.x, dir.y);
        return true;
      }
      return false;
    }

    const toSlot = Math.hypot(dir.x - u.x, dir.y - u.y);
    const enterR = RALLY_ARRIVE + airPad;
    const leaveR = enterR + 16;
    if (u.musterHold) {
      if (toSlot > leaveR) u.musterHold = false;
    } else if (toSlot <= enterR) {
      u.musterHold = true;
    }
    if (u.musterHold) {
      u.x = dir.x;
      u.y = dir.y;
      u.path = null;
      u.pathI = 0;
      u.stuckT = 0;
      u.escapeT = 0;
      u.escapeCol = -1;
      u.escapeRow = -1;
    }
    return u.musterHold;
  }

  /**
   * Face outward from HQ while holding a perimeter guard post.
   * @param {Unit} u
   * @param {number} dt
   */
  _cmdFaceGuardHold(u, dt) {
    const home = this._homePoint(u.side);
    const ang = Math.atan2(u.y - home.y, u.x - home.x);
    let df = ang - u.facing;
    while (df > Math.PI) df -= Math.PI * 2;
    while (df < -Math.PI) df += Math.PI * 2;
    let da = ang - u.aim;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    if (Math.abs(df) < 0.05) u.facing = ang;
    else u.facing = turnToward(u.facing, ang, dt * 2.4);
    if (Math.abs(da) < 0.05) u.aim = ang;
    else u.aim = turnToward(u.aim, ang, dt * 2.8);
  }

  /**
   * Undirected standby (rally／guard) may auto-defend; strike／scout keep their orders.
   * @param {Unit} u
   */
  _cmdIsStandby(u) {
    if (u.dispatched) return false;
    const k = u.directive?.kind;
    return k === "rally" || k === "guard" || !u.directive;
  }

  /**
   * Face the wave objective while holding at rally — settle once, no continuous twitch.
   * @param {Unit} u
   * @param {number} dt
   */
  _cmdFaceStrikeHold(u, dt) {
    const brain = this.factions[u.side]?.brain;
    const obj =
      brain?.objectiveId != null
        ? this.buildings.find((b) => b.id === brain.objectiveId)
        : null;
    if (!obj && !brain) return;
    let tx;
    let ty;
    if (obj) {
      tx = obj.x;
      ty = obj.y;
    } else {
      const bias = this._raidBias(u.side);
      tx = brain.rallyX + bias.x * 80;
      ty = brain.rallyY + bias.y * 80;
    }
    const ang = Math.atan2(ty - u.y, tx - u.x);
    let df = ang - u.facing;
    while (df > Math.PI) df -= Math.PI * 2;
    while (df < -Math.PI) df += Math.PI * 2;
    let da = ang - u.aim;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    // Snap when close enough — continuous turnToward near zero looked like idle shake.
    if (Math.abs(df) < 0.04) u.facing = ang;
    else u.facing = turnToward(u.facing, ang, dt * 3.2);
    if (Math.abs(da) < 0.04) u.aim = ang;
    else u.aim = turnToward(u.aim, ang, dt * 3.8);
  }

  /**
   * Drop combat chase if target is outside rally／guard／scout leash.
   * Standby units auto-defend units inside the leash; no pad／HQ sightseeing.
   * Explore: opportunity fire only — never park on a distant building lock.
   * No-directive standby: self-defence only within gun range — never pursue.
   * @param {Unit} u
   */
  _cmdApplyLeash(u) {
    const dir = u.directive;
    if (u.targetId == null) return;

    if (!dir) {
      // No-directive standby: self-defence only. Never pursue beyond gun range,
      // never target buildings (no HQ／pad sightseeing). Only engage visible
      // enemy units that are already within weapon reach.
      if (u.targetKind === "building") {
        u.targetId = null;
        u.targetKind = null;
        u.retargetT = 0;
        return;
      }
      const tgt = this._resolveTarget(u);
      if (!tgt) return;
      if (Math.hypot(tgt.x - u.x, tgt.y - u.y) > u.range * 1.25) {
        u.targetId = null;
        u.targetKind = null;
        u.retargetT = 0;
      }
      return;
    }

    if (dir.kind === "scout") {
      // Fog peel: no building sightseeing; units only while in／near gun range.
      if (u.targetKind === "building") {
        u.targetId = null;
        u.targetKind = null;
        u.retargetT = 0;
        return;
      }
      const tgt = this._resolveTarget(u);
      if (!tgt) return;
      if (Math.hypot(tgt.x - u.x, tgt.y - u.y) > u.range * 1.55) {
        u.targetId = null;
        u.targetKind = null;
        u.retargetT = 0;
      }
      return;
    }

    if (dir.kind !== "rally" && dir.kind !== "guard") return;
    // Standby: only self-defence vs units — never wander off to shell pads／HQ.
    if (u.targetKind === "building") {
      u.targetId = null;
      u.targetKind = null;
      u.retargetT = 0;
      return;
    }
    const tgt = this._resolveTarget(u);
    if (!tgt) return;
    const anchor = this._homePoint(u.side);
    if (Math.hypot(tgt.x - anchor.x, tgt.y - anchor.y) > GUARD_LEASH) {
      u.targetId = null;
      u.targetKind = null;
      u.retargetT = 0;
    }
  }

  /** @param {number} dt */
  _tickUnits(dt) {
    this._refreshGroundOccupy();
    for (const u of this.units) {
      if (u.hp <= 0) continue;
      u.cool -= dt;
      u.lastFireT += dt;
      if (u.flash > 0) u.flash -= dt;
      if (u.muzzle > 0) u.muzzle -= dt;
      u.dustT -= dt;

      // Standby (rally／guard): latch park before retarget so overlaps don't unseat us.
      this._cmdInMusterHold(u);

      this._retarget(u, dt);
      this._cmdApplyLeash(u);
      let tgt = this._resolveTarget(u);

      // Idle at post: pin＋face, no micro-steer／escape thrash.
      if (!tgt && this._cmdInMusterHold(u)) {
        if (u.directive?.kind === "rally") this._cmdFaceStrikeHold(u, dt);
        else if (u.directive?.kind === "guard") this._cmdFaceGuardHold(u, dt);
        if (u.domain !== "air") this._refreshGroundOccupy();
        continue;
      }

      // Command directive steers when not actively chasing a combat target.
      if (!tgt && u.directive?.kind === "guard") this._cmdRefreshGuardDest(u, dt);
      const wp = this._directiveWaypoint(u);
      if (!tgt) {
        if (wp) {
          const dd = Math.hypot(wp.x - u.x, wp.y - u.y);
          const leavingBase =
            u.directive?.kind === "guard" && this._cmdInsideOwnBase(u);
          const centered =
            u.directive?.kind === "guard" && this._cmdGuardCenteredOn(u, wp.x, wp.y);
          const stopR =
            u.directive?.kind === "rally"
              ? RALLY_ARRIVE
              : u.directive?.kind === "guard"
                ? CELL * 0.35
                : 22;
          // Leaving base: never stop short on own floor — keep driving to the exit.
          // Guard: one continuous roll into the aim cell, then settle (no multi-stop).
          if (u.directive?.kind === "guard") {
            if (leavingBase || !centered) {
              this._steer(u, wp.x, wp.y, dt);
            } else if (
              !this._cmdInsideOwnBase(u) &&
              this._cmdStandbyPostOk(u.side, wp.x, wp.y, u, { ignoreUnits: true })
            ) {
              this._cmdSettleGuardPost(u, wp.x, wp.y);
              this._cmdFaceGuardHold(u, dt);
            } else if (!this._cmdInsideOwnBase(u) && this._cmdOnPerimeterStandby(u)) {
              // Aim blocked but we're already on a valid rim cell — park here.
              this._cmdSettleGuardPost(u, u.x, u.y);
              this._cmdFaceGuardHold(u, dt);
            } else {
              this._steer(u, wp.x, wp.y, dt);
            }
          } else if (dd > stopR || leavingBase) {
            this._steer(u, wp.x, wp.y, dt);
          } else if (u.directive?.kind === "rally") {
            this._cmdFaceStrikeHold(u, dt);
          } else if (u.directive?.kind === "scout") {
            // Arrived at probe — immediately peel the next fog cell (don't hover).
            this._cmdGiveScout(u, true);
            const nwp = this._directiveWaypoint(u);
            if (nwp && Math.hypot(nwp.x - u.x, nwp.y - u.y) > 14) {
              this._steer(u, nwp.x, nwp.y, dt);
            }
          }
        } else {
          u.huntT -= dt;
          this._ensureHuntPoint(u);
          this._steer(u, u.huntX, u.huntY, dt);
        }
        if (u.domain !== "air") this._refreshGroundOccupy();
        continue;
      }

      // March destination: shoot contacts on the road, never park to duel.
      const enRoute = this._cmdIsEnRoute(u, wp);
      const marchWp =
        enRoute && wp
          ? wp
          : enRoute && u.intent === "scout"
            ? { x: u.huntX, y: u.huntY }
            : null;

      let fireTgt = tgt;
      let fireD = Math.hypot(tgt.x - u.x, tgt.y - u.y);
      if (enRoute && fireD > u.range * 1.05) {
        const opp = this._nearestGunTarget(u);
        if (opp) {
          fireTgt = opp;
          fireD = Math.hypot(opp.x - u.x, opp.y - u.y);
        }
      }

      const wantAim = Math.atan2(fireTgt.y - u.y, fireTgt.x - u.x);
      u.aim = turnToward(u.aim, wantAim, dt * (u.domain === "air" ? 9 : 6));

      if (marchWp) {
        this._steer(u, marchWp.x, marchWp.y, dt);
      } else if (fireD > u.range * 0.85) {
        // Strike／scout: keep the assigned march; opportunity fire only.
        if (
          (u.directive?.kind === "strike" || u.directive?.kind === "scout") &&
          wp
        ) {
          this._steer(u, wp.x, wp.y, dt);
        } else if (u.domain !== "air") {
          // Close to gun range on open ground — never drive into the building footprint.
          const stand = this._snapMarchPoint(fireTgt.x, fireTgt.y, u, {
            x: u.x,
            y: u.y,
          });
          this._steer(u, stand.x, stand.y, dt);
        } else {
          this._steer(u, fireTgt.x, fireTgt.y, dt);
        }
      } else if (u.directive?.kind === "scout" && wp) {
        // Explore strafe-through: never zero-translation hover on a contact.
        const dd = Math.hypot(wp.x - u.x, wp.y - u.y);
        if (dd > 18) {
          this._steer(u, wp.x, wp.y, dt);
        } else {
          this._cmdGiveScout(u, true);
          const nwp = this._directiveWaypoint(u);
          if (nwp) this._steer(u, nwp.x, nwp.y, dt);
          else if (u.domain === "air") {
            u.facing = turnToward(u.facing, wantAim, dt * 6);
          }
        }
      } else if (u.domain === "air") {
        // Keep banking toward target while holding gun range
        u.facing = turnToward(u.facing, wantAim, dt * 6);
      }

      if (fireD <= u.range * 1.05 && u.cool <= 0) {
        if (u.domain === "air") {
          // Strafing run: nose toward target, twin rapid bolts
          if (!marchWp) u.facing = turnToward(u.facing, wantAim, dt * 14);
          u.cool = 0.2 + Math.random() * 0.08;
          u.muzzle = 0.2;
          const color = this.factions[u.side]?.shot ?? "#eee";
          const mx = u.x + Math.cos(u.aim) * 16;
          const my = u.y + Math.sin(u.aim) * 16;
          const px = -Math.sin(u.aim) * 4;
          const py = Math.cos(u.aim) * 4;
          this._fireShot(mx + px, my + py, fireTgt.x, fireTgt.y, u.side, u.dmg * 0.55, color, "air");
          this._fireShot(mx - px, my - py, fireTgt.x, fireTgt.y, u.side, u.dmg * 0.55, color, "air");
          u.lastFireT = 0;
          this.events.push({ type: "shoot", source: "air" });
        } else {
          u.cool = 0.48 + Math.random() * 0.25;
          u.muzzle = 0.1;
          const color = this.factions[u.side]?.shot ?? "#eee";
          const mx = u.x + Math.cos(u.aim) * 9;
          const my = u.y + Math.sin(u.aim) * 9;
          this._fireShot(mx, my, fireTgt.x, fireTgt.y, u.side, u.dmg, color, "unit");
          u.lastFireT = 0;
          this.events.push({ type: "shoot", source: "unit" });
        }
      }
      // Keep dynamic occupancy fresh for following units this frame
      if (u.domain !== "air") this._refreshGroundOccupy();
    }
    this.units = this.units.filter((u) => u.hp > 0);
    this._resolveGroundOverlaps();
  }

  /**
   * Hard separation: ground tanks may not occupy the same space.
   * @param {number} wx
   * @param {number} wy
   * @param {Unit} self
   * @param {number} [pad]
   */
  /**
   * @param {number} wx
   * @param {number} wy
   * @param {Unit | null} self
   * @param {number} [pad]
   * @param {number} [selfR]
   */
  _groundUnitClear(wx, wy, self, pad = UNIT_GAP, selfR = TANK_R) {
    const r0 = self?.r ?? selfR;
    for (const o of this.units) {
      if (o === self || o.hp <= 0 || o.domain === "air") continue;
      const need = r0 + o.r + pad;
      if (Math.hypot(o.x - wx, o.y - wy) < need) return false;
    }
    return true;
  }

  /**
   * Grid-step clearance: cell reservation is authority. Ignore mild clips with
   * diagonal neighbors while traveling between orthogonal cell centers.
   * @param {number} wx
   * @param {number} wy
   * @param {Unit} self
   * @param {number} destCol
   * @param {number} destRow
   */
  _groundUnitClearGridStep(wx, wy, self, destCol, destRow) {
    const here = worldToCell(self.x, self.y);
    for (const o of this.units) {
      if (o === self || o.hp <= 0 || o.domain === "air") continue;
      const d = Math.hypot(o.x - wx, o.y - wy);
      const soft = self.r + o.r + UNIT_GAP;
      if (d >= soft) continue;
      const oc = worldToCell(o.x, o.y);
      if (oc && oc.col === destCol && oc.row === destRow) return false;
      if (here && oc && oc.col === here.col && oc.row === here.row) return false;
      // True pile-up only
      if (d < self.r + o.r - 1.5) return false;
    }
    return true;
  }

  /** Push overlapping ground units apart after movement; then clear solids. */
  _resolveGroundOverlaps() {
    const ground = this.units.filter((u) => u.domain !== "air" && u.hp > 0);
    for (let pass = 0; pass < 5; pass++) {
      for (let i = 0; i < ground.length; i++) {
        for (let j = i + 1; j < ground.length; j++) {
          const a = ground[i];
          const b = ground[j];
          // Idle parked posts stay put; fighting／returning units may be pushed.
          // Read the flag only — never call `_cmdInMusterHold` here (it has side effects).
          const aHold = this._cmdIsParkedHold(a);
          const bHold = this._cmdIsParkedHold(b);
          if (aHold && bHold) continue;
          let dx = b.x - a.x;
          let dy = b.y - a.y;
          let d = Math.hypot(dx, dy);
          const minD = a.r + b.r + UNIT_GAP;
          if (d >= minD) continue;
          if (d < 0.05) {
            const ang = (a.id * 1.7 + b.id) % (Math.PI * 2);
            dx = Math.cos(ang);
            dy = Math.sin(ang);
            d = 0.05;
          }
          const push = minD - d;
          const nx = dx / d;
          const ny = dy / d;
          if (aHold) {
            b.x += nx * push;
            b.y += ny * push;
          } else if (bHold) {
            a.x -= nx * push;
            a.y -= ny * push;
          } else {
            a.x -= nx * (push * 0.5);
            a.y -= ny * (push * 0.5);
            b.x += nx * (push * 0.5);
            b.y += ny * (push * 0.5);
          }
        }
      }
    }
    for (const u of ground) {
      if (this._cmdIsParkedHold(u)) continue;
      this._pushOutOfSolids(u);
      u.x = Math.max(u.r + 2, Math.min(WORLD_W - u.r - 2, u.x));
      u.y = Math.max(u.r + 2, Math.min(WORLD_H - u.r - 2, u.y));
      if (this.worldBlocked(u.x, u.y, u.r)) this._unstickUnit(u);
    }
  }

  /**
   * Pick／refresh combat target by strategic value ÷ distance (chess-like).
   * Sticky lock re-scores on an interval so rim pads don't trap a sortie.
   * @param {Unit} u
   * @param {number} [dt]
   */
  _retarget(u, dt = 0) {
    u.retargetT = Math.max(0, (u.retargetT ?? 0) - dt);
    const cur = this._resolveTarget(u);
    if (cur && u.retargetT > 0) return;

    // Adaptive switch ratio: units that haven't fired in a while become more
    // switchy (ratio > 1) so they react to closer threats instead of blindly
    // marching toward a distant objective. Scouts are extra agile.
    const noFireFor = u.lastFireT ?? 0;
    let switchRatio = RETARGET_SWITCH_RATIO;
    if (u.intent === "scout") switchRatio = 0.6;
    if (noFireFor > 10) {
      switchRatio = Math.min(1.3, 0.82 + noFireFor * 0.05);
      if (u.intent === "scout") switchRatio = Math.min(1.0, 0.6 + noFireFor * 0.04);
    }

    let best = null;
    let bestScore = Infinity;
    /** @type {'unit'|'building'|null} */
    let kind = null;
    let curScore = Infinity;

     const strikeId =
       u.directive?.kind === "strike" && u.directive.targetKind === "building"
         ? u.directive.targetId
         : null;
     const standby = this._cmdIsStandby(u);
     const noDir = !u.directive;
     const exploring = u.directive?.kind === "scout";
     
     // Pre-compute home point for targeting near-HQ buildings
     const home = this._homePoint(u.side);

     // Units: live contact only. Buildings: sticky intel (scouted) OK.
    for (const o of this.units) {
      if (o.side === u.side || o.hp <= 0) continue;
      // Ground tanks cannot engage aircraft.
      if (u.domain !== "air" && o.domain === "air") continue;
      if (!this._sideSeesNow(u.side, o.x, o.y)) continue;
      const d = Math.hypot(o.x - u.x, o.y - u.y);
      // No-directive standby: self-defence only — ignore contacts beyond gun range.
      if (noDir && d > u.range * 1.25) continue;
      // Explore: only engage contacts near the flight／march path.
      if (exploring && d > u.range * 1.6) continue;
      let value = this._strategicValue(u.intent, "unit", null, o);
      // Standby auto-defend: prefer nearby threats (leash clears far ones).
      if (standby) value *= 1.15;
       // Threat proximity: enemies within weapon range get a BIG priority bump so
       // units don't walk past a shooter to chase a distant building.
       if (d <= u.range * 0.8) value *= 2.2;  // Increased from 1.5
       if (d <= u.range) value *= 1.5;
       
       // Add proximity threat bonus for units near HQ (defensive priority)
       const distToHQ = Math.hypot(o.x - home.x, o.y - home.y);
       if (distToHQ < 200 && d < u.range * 1.2) value *= 1.3;
      
      // Intercept: bonus to enemies near own units (help allies in combat).
      if (u.intent === "intercept" && d < 160 && this._unitNearAlly(o, u.side)) value *= 1.45;
      
      // High-value units priority boost for intercept
      if (u.intent === "intercept" && o.domain === "air") value *= 1.25;
      
      // Wave spread-fire: deprioritize targets already engaged by sibling wave
      // members so DPS isn't wasted on overkill. Only applies to active strike waves.
      if (u.dispatched) {
         const engaged = this._waveEngagedCount(u, o.id);
         if (engaged > 0) value *= Math.max(0.45, 1 - engaged * 0.35);
       }
       const s = this._threatScore(d, value);
       if (cur && u.targetKind === "unit" && o.id === u.targetId) curScore = s;
       if (s < bestScore) {
         bestScore = s;
         best = o;
         kind = "unit";
       }
     }
     // Standby／explore: never acquire buildings — peel fog; shoot on the move only.
     if (!standby && !exploring) {
       for (const b of this.buildings) {
         if (b.side === u.side || b.hp <= 0) continue;
         if (!this._sideKnowsWorld(u.side, b.x, b.y)) continue;
         const d = Math.hypot(b.x - u.x, b.y - u.y);
         let value = this._strategicValue(u.intent, "building", b.kind, null);
         
         // Command strike objective outranks local pad chaff.
         if (strikeId != null && b.id === strikeId) value *= 3.2;
         
         // Priority boost for buildings under construction (easy targets to finish off)
         if (b.buildLeft > 0) {
           value *= 1.5;
           const hpRatio = b.buildLeft / b.buildMax;
           if (hpRatio < 0.5) value *= 1.4; // Nearly finished
         }
         
         // Buildings near HQ are higher priority threats (esp turrets/silos)
         const distToHQ = Math.hypot(b.x - home.x, b.y - home.y);
         if ((b.kind === "turret" || b.kind === "silo") && distToHQ < 200) value *= 1.35;
         
         // Wave spread-fire on buildings: deprioritize structures already being
         // shot at by sibling wave members to avoid over-concentrating fire.
         if (u.dispatched && b.id !== strikeId) {
           const engaged = this._waveEngagedCount(u, b.id);
           if (engaged > 0) value *= Math.max(0.5, 1 - engaged * 0.3);
         }
         const s = this._threatScore(d, value);
        if (cur && u.targetKind === "building" && b.id === u.targetId) curScore = s;
        if (s < bestScore) {
          bestScore = s;
          best = b;
          kind = "building";
        }
      }
    }

    if (!best || !kind) {
      u.targetId = null;
      u.targetKind = null;
      u.retargetT = 0;
      return;
    }

    // Keep current lock unless candidate is clearly better (or lock is gone).
    if (
      cur &&
      curScore < Infinity &&
      !(best.id === u.targetId && kind === u.targetKind) &&
      bestScore > curScore * switchRatio
    ) {
      u.retargetT = RETARGET_INTERVAL;
      return;
    }

    // Reset no-fire timer only when switching to a different target.
    if (!cur || best.id !== u.targetId || kind !== u.targetKind) {
      u.lastFireT = 0;
    }
    u.targetId = best.id;
    u.targetKind = kind;
    u.retargetT = RETARGET_INTERVAL;
  }

  /**
   * @param {Unit} u
   * @returns {{ x: number, y: number, id: number } | null}
   */
  _resolveTarget(u) {
    if (u.targetId == null || !u.targetKind) return null;
    if (u.targetKind === "unit") {
      const o = this.units.find((x) => x.id === u.targetId && x.hp > 0) || null;
      if (!o || !this._sideSeesNow(u.side, o.x, o.y)) {
        u.targetId = null;
        u.targetKind = null;
        return null;
      }
      return o;
    }
    const b = this.buildings.find((x) => x.id === u.targetId && x.hp > 0) || null;
    if (!b || !this._sideKnowsWorld(u.side, b.x, b.y)) {
      u.targetId = null;
      u.targetKind = null;
      return null;
    }
    return b;
  }

  /**
   * @param {Unit} u
   * @param {number} tx
   * @param {number} ty
   * @param {number} dt
   */
  _steer(u, tx, ty, dt) {
    if (u.domain === "air") {
      this._steerAir(u, tx, ty, dt);
      return;
    }
    this._steerGround(u, tx, ty, dt);
  }

  /**
   * Free steering for aircraft (not grid-bound).
   * @param {Unit} u
   * @param {number} tx
   * @param {number} ty
   * @param {number} dt
   */
  _steerAir(u, tx, ty, dt) {
    const dx = tx - u.x;
    const dy = ty - u.y;
    const len = Math.hypot(dx, dy) || 1;
    let ax = dx / len;
    let ay = dy / len;
    const al = Math.hypot(ax, ay) || 1;
    const nx = ax / al;
    const ny = ay / al;
    const step = u.speed * dt;
    u.x = Math.max(10, Math.min(WORLD_W - 10, u.x + nx * step));
    u.y = Math.max(10, Math.min(WORLD_H - 10, u.y + ny * step));
    u.facing = turnToward(u.facing, Math.atan2(ny, nx), dt * 5);
    u.bob += dt * 5;
  }

  /**
   * Ground tanks: 8-dir maze follow toward path cell centers.
   * Keeps wait／repath when the next cell is occupied (no squeeze through tanks).
   * @param {Unit} u
   * @param {number} tx
   * @param {number} ty
   * @param {number} dt
   */
  _steerGround(u, tx, ty, dt) {
    const approachX = tx;
    const approachY = ty;

    if (u.graceT > 0) {
      u.graceT -= dt;
      u.stuckT = 0;
      u.escapeT = 0;
      u.escapeCol = -1;
      u.escapeRow = -1;
    }

    u.pathAge += dt;
    const moved = Math.hypot(u.x - u.prevX, u.y - u.prevY);
    if (u.graceT <= 0) {
      if (moved < u.speed * dt * 0.18) u.stuckT += dt;
      else u.stuckT = Math.max(0, u.stuckT - dt);
    }
    u.prevX = u.x;
    u.prevY = u.y;

    if (this.worldBlocked(u.x, u.y, u.r)) this._pushOutOfSolids(u);

    if (u.escapeT > 0) {
      u.escapeT -= dt;
      const esc = cellCenter(u.escapeCol, u.escapeRow);
      const ed = Math.hypot(esc.x - u.x, esc.y - u.y);
      const escBlocked =
        this.isGroundBlocked(u.escapeCol, u.escapeRow) ||
        this._cellHasOtherTank(u.escapeCol, u.escapeRow, u.id);
      if (ed < CELL * 0.35 || u.escapeT <= 0 || escBlocked) {
        u.escapeT = 0;
        u.escapeCol = -1;
        u.escapeRow = -1;
      } else {
        tx = esc.x;
        ty = esc.y;
      }
    }

    // Near a guard post: don't escape-detour (that reads as stop／go／stop on settle).
    const nearGuardPost =
      u.directive?.kind === "guard" &&
      !u.dispatched &&
      Math.hypot(approachX - u.x, approachY - u.y) < CELL * 2.5;
    if (u.graceT <= 0 && u.escapeT <= 0 && u.stuckT > 0.45 && !nearGuardPost) {
      if (this._beginEscape(u, approachX, approachY)) {
        const esc = cellCenter(u.escapeCol, u.escapeRow);
        tx = esc.x;
        ty = esc.y;
      } else {
        this._unstickUnit(u, approachX, approachY);
        this._refreshGroundOccupy();
        u.stuckT = 0;
      }
    }

    const here = worldToCell(u.x, u.y);
    const goal = worldToCell(tx, ty);
    let nx = 0;
    let ny = 0;
    /** @type {{ x: number, y: number } | null} */
    let aimPt = null;

    if (here && goal) {
      let pathBlocked = false;
      if (u.path && u.pathI < u.path.length) {
        const wp = u.path[u.pathI];
        if (this.isGroundBlocked(wp.col, wp.row)) pathBlocked = true;
      }
      // Keep paths sticky — frequent repath + 8-dir zigzags read as head-wag.
      const goalShift =
        u.pathGc < 0 || Math.abs(u.pathGc - goal.col) + Math.abs(u.pathGr - goal.row) >= 3;
      const needPath =
        !u.path ||
        pathBlocked ||
        u.stuckT > 0.65 ||
        (goalShift && u.pathAge > 0.7) ||
        u.pathAge > 2.4 ||
        (u.pathI >= (u.path?.length ?? 0) && u.pathAge > 0.55);

      if (needPath) {
        this._refreshGroundOccupy();
        const h2 = worldToCell(u.x, u.y) || here;
        u.path = this._findPathForUnit(h2.col, h2.row, goal.col, goal.row, u);
        // Leaving base: if A* fails, take a greedy step toward the exit.
        if ((!u.path || u.path.length < 2) && (u.graceT > 0 || this._nearOwnHq(u))) {
          const step = this._greedyOrthoStep(u, goal.col, goal.row);
          if (step) u.path = [h2, step];
        }
        u.pathI = u.path && u.path.length > 1 ? 1 : 0;
        u.pathGc = goal.col;
        u.pathGr = goal.row;
        u.pathAge = 0;
      }

      if (u.path && u.path.length) {
        while (u.pathI < u.path.length) {
          const c = cellCenter(u.path[u.pathI].col, u.path[u.pathI].row);
          if (Math.hypot(c.x - u.x, c.y - u.y) < CELL * 0.28) u.pathI++;
          else break;
        }
      }

      if (u.path && u.pathI < u.path.length) {
        const wp = u.path[u.pathI];
        if (this._cellHasOtherTank(wp.col, wp.row, u.id)) {
          u.stuckT += dt * 0.6;
          const waitLim = u.id % 2 === 0 ? 0.5 : 0.28;
          if (u.stuckT > waitLim) {
            u.path = null;
            u.pathAge = 1;
          }
        } else {
          // Drive straight at the waypoint center (ortho or diagonal). Do not
          // re-center onto the current tile — that caused spawn-pad oscillation.
          const dest = cellCenter(wp.col, wp.row);
          const pdx = dest.x - u.x;
          const pdy = dest.y - u.y;
          const pl = Math.hypot(pdx, pdy) || 1;
          if (pl > 0.35) {
            nx = pdx / pl;
            ny = pdy / pl;
            aimPt = dest;
          }
        }
      } else if (!u.path && u.escapeT <= 0) {
        // Inside base: keep nudging out even during grace — don't freeze on pad.
        if (u.graceT > 0 || this._nearOwnHq(u)) {
          const step = this._greedyOrthoStep(u, goal.col, goal.row);
          if (step) {
            const dest = cellCenter(step.col, step.row);
            const pdx = dest.x - u.x;
            const pdy = dest.y - u.y;
            const pl = Math.hypot(pdx, pdy) || 1;
            nx = pdx / pl;
            ny = pdy / pl;
            aimPt = dest;
          }
        } else {
          u.stuckT += dt * 0.4;
          if (u.stuckT > 0.3) this._beginEscape(u, approachX, approachY);
        }
      }
    }

    const step = u.speed * dt;
    let nxPos = u.x + nx * step;
    let nyPos = u.y + ny * step;
    if (aimPt && (nx !== 0 || ny !== 0)) {
      if ((aimPt.x - u.x) * (aimPt.x - nxPos) <= 0) nxPos = aimPt.x;
      if ((aimPt.y - u.y) * (aimPt.y - nyPos) <= 0) nyPos = aimPt.y;
    }

    if (nx !== 0 || ny !== 0) {
      const destCell = aimPt ? worldToCell(aimPt.x, aimPt.y) : null;
      const blockedTerrain = this.worldBlocked(nxPos, nyPos, u.r);
      const blockedUnit = destCell
        ? !this._groundUnitClearGridStep(nxPos, nyPos, u, destCell.col, destCell.row)
        : !this._groundUnitClear(nxPos, nyPos, u, UNIT_GAP);
      if (blockedTerrain || blockedUnit) {
        const slid = this._groundSlideMove(u, nx, ny, step);
        if (slid.ok) {
          nxPos = slid.x;
          nyPos = slid.y;
          nx = slid.nx;
          ny = slid.ny;
        } else {
          nxPos = u.x;
          nyPos = u.y;
          nx = 0;
          ny = 0;
          if (u.graceT <= 0) {
            u.stuckT += dt * 0.9;
            u.path = null;
          }
        }
      } else {
        u.stuckT = Math.max(0, u.stuckT - dt * 1.2);
      }
    }

    const ox = u.x;
    const oy = u.y;
    u.x = Math.max(u.r + 2, Math.min(WORLD_W - u.r - 2, nxPos));
    u.y = Math.max(u.r + 2, Math.min(WORLD_H - u.r - 2, nyPos));
    if (nx !== 0 || ny !== 0) {
      const want = Math.atan2(ny, nx);
      // Low-pass the move heading so ortho zigzags don't whip the hull.
      if (u.steerHx == null || u.steerHy == null) {
        u.steerHx = Math.cos(u.facing);
        u.steerHy = Math.sin(u.facing);
      }
      u.steerHx = u.steerHx * 0.84 + Math.cos(want) * 0.16;
      u.steerHy = u.steerHy * 0.84 + Math.sin(want) * 0.16;
      const smooth = Math.atan2(u.steerHy, u.steerHx);
      let dFace = smooth - u.facing;
      while (dFace > Math.PI) dFace -= Math.PI * 2;
      while (dFace < -Math.PI) dFace += Math.PI * 2;
      if (Math.abs(dFace) > 0.09) {
        u.facing = turnToward(u.facing, smooth, dt * 4.0);
      }
    }
    const dist = Math.hypot(u.x - ox, u.y - oy);
    if (dist > 0.02) {
      const along = nx * Math.cos(u.facing) + ny * Math.sin(u.facing);
      u.trackOff += dist * (along >= 0 ? 1 : -1) * 1.4;
      if (u.dustT <= 0) {
        u.dustT = 0.05 + Math.random() * 0.04;
        this._emitDust(u.x - nx * 6, u.y - ny * 6, 1);
      }
    }
  }

  /** @param {number} dt */
  _tickShots(dt) {
    for (const s of this.shots) {
      const px = s.x;
      const py = s.y;

      if (s.kind === "missile") {
        let tx = s.x + s.vx;
        let ty = s.y + s.vy;
        if (s.targetId != null && s.targetKind) {
          const tgt =
            s.targetKind === "unit"
              ? this.units.find((o) => o.id === s.targetId && o.hp > 0)
              : this.buildings.find((b) => b.id === s.targetId);
          if (tgt) {
            tx = tgt.x;
            ty = tgt.y;
          } else {
            s.targetId = null;
            s.targetKind = null;
          }
        }
        const want = Math.atan2(ty - s.y, tx - s.x);
        s.ang = turnToward(s.ang, want, dt * 3.8);
        s.speed = Math.min(220, s.speed + 70 * dt);
        s.vx = Math.cos(s.ang) * s.speed;
        s.vy = Math.sin(s.ang) * s.speed;
        s.smokeT -= dt;
        if (s.smokeT <= 0) {
          s.smokeT = 0.04;
          this.particles.push({
            x: px - Math.cos(s.ang) * 6,
            y: py - Math.sin(s.ang) * 6,
            vx: (Math.random() - 0.5) * 12,
            vy: (Math.random() - 0.5) * 12 - 8,
            life: 0.35 + Math.random() * 0.2,
            maxLife: 0.55,
            color: "#bbb",
            kind: "smoke",
            size: 6 + Math.random() * 6,
            rot: Math.random(),
            frame: 0,
            smoke: Math.random() > 0.6 ? "orange" : "white",
          });
        }
      } else if (Math.random() < 0.55) {
        this.particles.push({
          x: px,
          y: py,
          vx: -s.vx * 0.05 + (Math.random() - 0.5) * 20,
          vy: -s.vy * 0.05 + (Math.random() - 0.5) * 20,
          life: 0.12 + Math.random() * 0.08,
          maxLife: 0.2,
          color: s.color,
          kind: "spark",
          size: 1.5 + Math.random(),
          rot: 0,
          frame: 0,
          smoke: "yellow",
        });
      }

      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;
      if (s.life <= 0) continue;

      const hitR = s.kind === "missile" ? 10 : 3;
      let hit = false;
      for (const u of this.units) {
        if (u.side === s.side || u.hp <= 0) continue;
        if (Math.hypot(u.x - s.x, u.y - s.y) < u.r + hitR) {
          this._damageUnit(u, s.dmg, s.side);
          hit = true;
          break;
        }
      }
      if (!hit) {
        for (const b of this.buildings) {
          if (b.side === s.side || b.hp <= 0) continue;
          if (Math.hypot(b.x - s.x, b.y - s.y) < CELL * (s.kind === "missile" ? 0.55 : 0.42)) {
            this._damageBuilding(b, s.dmg, s.side);
            hit = true;
            break;
          }
        }
      }
      if (hit) {
        if (s.kind === "missile") {
          this._boom(s.x, s.y, 22, "blast");
          this.shake = Math.max(this.shake, 0.28);
        } else {
          this._emitSparks(s.x, s.y, s.color, 6);
        }
        s.life = 0;
      }
    }
    this.shots = this.shots.filter((s) => s.life > 0);
  }

  /**
   * @param {Unit} u
   * @param {number} dmg
   * @param {Side} from
   */
  _damageUnit(u, dmg, from) {
    u.hp -= dmg;
    u.flash = 0.12;
    this.events.push({ type: "hit" });
    if (u.hp <= 0) {
      this._boom(u.x, u.y, 16, "blast");
      if (from === this.you) this.score += 12;
      if (from !== u.side && from !== this.you) {
        const ff = this.factions[from];
        if (ff) ff.successScore += 12;
      }
      this.events.push({ type: "explode", scale: "unit" });
    }
  }

  /**
   * @param {Building} b
   * @param {number} dmg
   * @param {Side} from
   */
  _damageBuilding(b, dmg, from) {
    b.hp -= dmg;
    b.flash = 0.15;
    this.events.push({ type: "hit" });
    if (b.hp <= 0) {
      const isPad = b.kind === "pad";
      this._boom(b.x, b.y, b.kind === "hq" ? 36 : isPad ? 16 : 24, b.kind === "hq" ? "hq" : "blast");
      this.shake = b.kind === "hq" ? 0.7 : isPad ? 0.22 : 0.4;
      if (from === this.you) {
        this.score += b.kind === "hq" ? 120 : isPad ? 10 : 25;
        this.factions[this.you].spice += b.kind === "hq" ? 20 : isPad ? 3 : 8;
      } else if (from !== b.side) {
        const ff = this.factions[from];
        if (ff) ff.successScore += b.kind === "hq" ? 120 : isPad ? 10 : 25;
      }
      const victim = this.factions[b.side]?.name ?? "敵方";
      const kind = b.kind;
      const side = b.side;
      const col = b.col;
      const row = b.row;
      this.buildings = this.buildings.filter((x) => x.id !== b.id);
      if (isPad) {
        // Destroyed floor → lose that land
        if (this.ownerAt(col, row) === side) {
          this.claim[row * COLS + col] = -1;
          this.floorPad[row * COLS + col] = 0;
        }
      }
      this._rebuildStruct();
      this.events.push({ type: "explode", kind, side });

      if (kind === "hq") {
        this._eliminate(side, from);
      } else {
        let msg =
          side === this.you
            ? `${BUILDINGS[kind].name} 被摧毀`
            : `摧毀 ${victim} ${BUILDINGS[kind].name}`;
        let log =
          side === this.you
            ? `我方${BUILDINGS[kind].name}被毀`
            : `摧毀${victim}${BUILDINGS[kind].name}`;
        // Floors must stay 4-connected to HQ; cut-off plates collapse
        const culled = isPad ? this._cullOrphanClaims(side) : 0;
        if (culled > 0) {
          msg += ` · 連鎖失地 ${culled}`;
          log += `·連鎖${culled}`;
        }
        this.message = msg;
        if (side === this.you || from === this.you) this.pushLog(log);
      }
    }
  }

  /**
   * Drop claim／pads／facilities not 4-connected to HQ through owned floor.
   * @param {Side} side
   * @returns {number} cells culled
   */
  _cullOrphanClaims(side) {
    const hq = this.buildings.find((b) => b.side === side && b.kind === "hq" && b.hp > 0);
    if (!hq) return 0;

    const seen = new Uint8Array(COLS * ROWS);
    /** @type {number[]} */
    const q = [hq.row * COLS + hq.col];
    seen[q[0]] = 1;
    let qi = 0;
    while (qi < q.length) {
      const cur = q[qi++];
      const c = cur % COLS;
      const r = (cur / COLS) | 0;
      for (const [dc, dr] of [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0],
      ]) {
        const nc = c + dc;
        const nr = r + dr;
        if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS) continue;
        if (this.ownerAt(nc, nr) !== side) continue;
        const ni = nr * COLS + nc;
        if (seen[ni]) continue;
        seen[ni] = 1;
        q.push(ni);
      }
    }

    /** @type {number[]} */
    const orphans = [];
    for (let i = 0; i < this.claim.length; i++) {
      if (this.claim[i] === side && !seen[i]) orphans.push(i);
    }
    if (!orphans.length) return 0;

    /** @type {Set<number>} */
    const doomedIds = new Set();
    for (const i of orphans) {
      const c = i % COLS;
      const r = (i / COLS) | 0;
      for (const b of this.buildings) {
        if (b.side === side && b.col === c && b.row === r && b.kind !== "hq") {
          doomedIds.add(b.id);
        }
      }
    }
    for (const b of this.buildings) {
      if (!doomedIds.has(b.id)) continue;
      this._boom(b.x, b.y, b.kind === "pad" ? 12 : 18, "blast");
    }
    this.buildings = this.buildings.filter((b) => !doomedIds.has(b.id));
    for (const i of orphans) {
      this.claim[i] = -1;
      this.floorPad[i] = 0;
    }
    this._rebuildStruct();
    if (orphans.length >= 2) this.shake = Math.max(this.shake, 0.28);
    this.events.push({ type: "orphanCull", side, count: orphans.length });
    return orphans.length;
  }

  /**
   * Chess-like: HQ fallen → side out.
   * @param {Side} side
   * @param {Side | null} [from]
   */
  _eliminate(side, from = null) {
    const f = this.factions[side];
    if (!f || !f.alive) return;
    f.alive = false;
    f.produce = null;
    // Final knockout: keep bases／armies on the map so the end reveal shows where they were.
    const matchOver = this.factions.filter((x) => x.alive).length <= 1;
    if (!matchOver) {
      this.units = this.units.filter((u) => u.side !== side);
      this.buildings = this.buildings.filter((b) => b.side !== side);
      for (let i = 0; i < this.claim.length; i++) {
        if (this.claim[i] === side) {
          this.claim[i] = -1;
          this.floorPad[i] = 0;
        }
      }
      this._rebuildStruct();
    } else {
      for (const u of this.units) {
        if (u.side !== side || u.hp <= 0) continue;
        u.targetId = null;
        u.targetKind = null;
        u.directive = null;
        u.dispatched = false;
        u.path = null;
      }
    }
    this.events.push({ type: "eliminate", side });
    const killer = from != null ? this.factions[from]?.name : null;
    this.message = killer
      ? `${f.name} 指揮部陷落 · ${killer} 擊潰`
      : `${f.name} 指揮部陷落 · 出局`;
    this.pushLog(`${f.name} 指揮部陷落`);
    if (side === this.you) this.camTrack = null;
    this._checkEnd();
  }

  /**
   * @param {number} x
   * @param {number} y
   * @param {number} r
   */
  /**
   * @param {number} x
   * @param {number} y
   * @param {number} r
   * @param {'blast'|'hq'} [kind]
   */
  _boom(x, y, r, kind = "blast") {
    const maxT = kind === "hq" ? 0.7 : 0.48;
    this.booms.push({ x, y, t: maxT, maxT, r, kind });
    const n = kind === "hq" ? 22 : 14;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 50 + Math.random() * 140;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        color: Math.random() > 0.45 ? "#f4d35e" : "#e07a3d",
        kind: Math.random() > 0.35 ? "ember" : "spark",
        size: 2 + Math.random() * 3,
        rot: a,
        frame: 0,
        smoke: "orange",
      });
    }
    for (let i = 0; i < (kind === "hq" ? 10 : 6); i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 10 + Math.random() * 40;
      this.particles.push({
        x: x + Math.cos(a) * 4,
        y: y + Math.sin(a) * 4,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 12,
        life: 0.55 + Math.random() * 0.45,
        maxLife: 1,
        color: "#ccc",
        kind: "smoke",
        size: 10 + Math.random() * 14,
        rot: Math.random() * Math.PI,
        frame: Math.floor(Math.random() * 3),
        smoke: Math.random() > 0.5 ? "orange" : "white",
      });
    }
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      life: maxT,
      maxLife: maxT,
      color: "#fff",
      kind: "ring",
      size: r,
      rot: 0,
      frame: 0,
      smoke: "yellow",
    });
  }

  /**
   * @param {number} x
   * @param {number} y
   * @param {number} ang
   * @param {string} color
   */
  _emitMuzzle(x, y, ang, color) {
    for (let i = 0; i < 5; i++) {
      const spread = (Math.random() - 0.5) * 0.5;
      const a = ang + spread;
      const sp = 40 + Math.random() * 90;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.06 + Math.random() * 0.08,
        maxLife: 0.14,
        color: i < 2 ? "#fff6c8" : color,
        kind: "muzzle",
        size: 3 + Math.random() * 3,
        rot: a,
        frame: 0,
        smoke: "yellow",
      });
    }
  }

  /**
   * @param {number} x
   * @param {number} y
   * @param {number} n
   */
  _emitDust(x, y, n) {
    for (let i = 0; i < n; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 6,
        y: y + (Math.random() - 0.5) * 6,
        vx: (Math.random() - 0.5) * 18,
        vy: (Math.random() - 0.5) * 18 - 8,
        life: 0.25 + Math.random() * 0.25,
        maxLife: 0.5,
        color: "rgba(180,140,90,0.7)",
        kind: "dust",
        size: 3 + Math.random() * 4,
        rot: Math.random() * Math.PI,
        frame: 0,
        smoke: "white",
      });
    }
  }

  /**
   * @param {number} x
   * @param {number} y
   * @param {string} color
   * @param {number} n
   */
  _emitSparks(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 30 + Math.random() * 100;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.15 + Math.random() * 0.2,
        maxLife: 0.35,
        color,
        kind: "spark",
        size: 1.5 + Math.random() * 2,
        rot: a,
        frame: 0,
        smoke: "yellow",
      });
    }
  }

  /**
   * @param {number} x
   * @param {number} y
   * @param {string} color
   */
  _spawnBuildBurst(x, y, color) {
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * 40,
        vy: Math.sin(a) * 40,
        life: 0.35,
        maxLife: 0.35,
        color,
        kind: "spark",
        size: 2,
        rot: a,
        frame: 0,
        smoke: "white",
      });
    }
  }

  /** @param {number} dt */
  _tickFx(dt) {
    for (const b of this.booms) b.t -= dt;
    this.booms = this.booms.filter((b) => b.t > 0);

    // Damage smoke from wounded buildings
    for (const b of this.buildings) {
      if (b.flash > 0) b.flash -= dt;
      const ratio = b.hp / b.maxHp;
      if (ratio < 0.45 && Math.random() < dt * (0.45 < ratio ? 2 : 5)) {
        this.particles.push({
          x: b.x + (Math.random() - 0.5) * 10,
          y: b.y - 4,
          vx: (Math.random() - 0.5) * 8,
          vy: -18 - Math.random() * 20,
          life: 0.6 + Math.random() * 0.4,
          maxLife: 1,
          color: "#999",
          kind: "smoke",
          size: 8 + Math.random() * 10,
          rot: Math.random(),
          frame: Math.floor(Math.random() * 3),
          smoke: ratio < 0.25 ? "orange" : "white",
        });
      }
    }

    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === "smoke" || p.kind === "dust") {
        p.vx *= 0.96;
        p.vy *= 0.96;
        p.vy -= 6 * dt;
        p.size += 8 * dt;
        p.frame += dt * 8;
      } else if (p.kind === "ember") {
        p.vx *= 0.9;
        p.vy *= 0.9;
        p.vy += 20 * dt;
      } else {
        p.vx *= 0.92;
        p.vy *= 0.92;
      }
      p.life -= dt;
    }
    if (this.particles.length > 420) {
      this.particles.splice(0, this.particles.length - 420);
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }

  _checkEnd() {
    // Safety: any alive faction without HQ is out
    for (const f of this.factions) {
      if (!f.alive) continue;
      if (!this.hasHq(f.id)) this._eliminate(f.id, null);
    }

    const alive = this.factions.filter((f) => f.alive);
    if (alive.length <= 1 && this.status === "playing") {
      const winner = alive[0];
      if (winner && winner.id === this.you) {
        this.status = "won";
        this.message = `戰線勝利（${this.playerCount} 方）· 分數 ${this.score}`;
        this.pushLog("勝利");
        this.events.push({ type: "win" });
      } else {
        this.status = "lost";
        const name = winner?.name ?? "無人";
        this.message = `戰線失守 · ${name} 勝出 · 分數 ${this.score}`;
        this.pushLog("戰敗");
        this.events.push({ type: "lose" });
      }
      this._revealAllFog();
      this.pushLog("地圖全開");
    }
  }

  cheapestCost() {
    return BUILDINGS.extractor.cost;
  }
}

/**
 * @param {number} x
 * @param {number} y
 */
function hash2(x, y) {
  let n = (x * 374761393 + y * 668265263) | 0;
  n = (n ^ (n >>> 13)) * 1274126177;
  n = n ^ (n >>> 16);
  return (n >>> 0) / 4294967295;
}

/**
 * Value-noise sample in [0,1].
 * @param {number} x
 * @param {number} y
 * @param {number} seed
 */
function valueNoise2(x, y, seed) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const s = seed | 0;
  const a = hash2(x0 + s, y0 - s);
  const b = hash2(x0 + 1 + s, y0 - s);
  const c = hash2(x0 + s, y0 + 1 - s);
  const d = hash2(x0 + 1 + s, y0 + 1 - s);
  const u = a + (b - a) * sx;
  const v = c + (d - c) * sx;
  return u + (v - u) * sy;
}

/**
 * @param {number} x
 * @param {number} y
 * @param {number} seed
 */
function fbm2(x, y, seed) {
  let amp = 0.5;
  let freq = 1;
  let sum = 0;
  let norm = 0;
  for (let o = 0; o < 4; o++) {
    sum += valueNoise2(x * freq, y * freq, seed + o * 1013) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / (norm || 1);
}

/**
 * @param {AiPersonality} p
 */
function personalityShort(p) {
  if (p === "turtle") return "守";
  if (p === "rusher") return "襲";
  return "衡";
}

/**
 * @param {number} from
 * @param {number} to
 * @param {number} maxStep
 */
function turnToward(from, to, maxStep) {
  let d = to - from;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  if (Math.abs(d) <= maxStep) return to;
  return from + Math.sign(d) * maxStep;
}
