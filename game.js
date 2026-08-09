/**
 * 沙丘戰線 — free-layout tower defense (not full RTS).
 * Large scrolling desert; 2–4 factions spawn on random distant bases.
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
/** @deprecated use game.viewMapH */
export const VIEW_MAP_H = H - HUD_H;
/** Territory footprint (cells) */
export const ZONE = 8;

/**
 * @typedef {'hq'|'extractor'|'turret'|'barracks'} BuildingKind
 * @typedef {number} Side
 * @typedef {{
 *   id: number, side: Side, kind: BuildingKind,
 *   col: number, row: number, x: number, y: number,
 *   hp: number, maxHp: number, cool: number, flash: number,
 * }} Building
 * @typedef {{
 *   id: number, side: Side, x: number, y: number,
 *   hp: number, maxHp: number, speed: number, dmg: number,
 *   range: number, cool: number, r: number, flash: number,
 *   targetId: number | null, targetKind: 'unit'|'building'|null,
 * }} Unit
 * @typedef {{
 *   x: number, y: number, vx: number, vy: number,
 *   life: number, dmg: number, side: Side, color: string,
 * }} Shot
 * @typedef {{ x: number, y: number, t: number, r: number }} Boom
 * @typedef {{
 *   id: Side, name: string, short: string,
 *   ink: string, inkDark: string, unit: string, shot: string,
 *   spice: number, raidCool: number, aiBuildT: number, aiRaidT: number,
 *   alive: boolean, human: boolean,
 * }} Faction
 * @typedef {{ r0: number, r1: number, c0: number, c1: number }} Zone
 */

/** @type {Record<BuildingKind, { name: string, blurb: string, cost: number, hp: number, color: string, color2: string }>} */
export const BUILDINGS = {
  hq: {
    name: "指揮部",
    blurb: "核心；全滅且香料不足則敗",
    cost: 120,
    hp: 320,
    color: "#c4a35a",
    color2: "#8a6a2e",
  },
  extractor: {
    name: "採收站",
    blurb: "定時產香料",
    cost: 40,
    hp: 90,
    color: "#d4a017",
    color2: "#9a7010",
  },
  turret: {
    name: "防禦塔",
    blurb: "自動射擊接近單位",
    cost: 55,
    hp: 110,
    color: "#5b8c5a",
    color2: "#3d623c",
  },
  barracks: {
    name: "兵營",
    blurb: "提高出擊兵力與效率",
    cost: 70,
    hp: 130,
    color: "#4a7c9b",
    color2: "#2f5268",
  },
};

/** Display names／colors by seat (0 = you). */
export const FACTION_META = [
  { name: "綠洲", short: "綠", ink: "#2d6a4f", inkDark: "#1b4332", unit: "#3d8b6e", shot: "#7dd3a0" },
  { name: "赤沙", short: "赤", ink: "#9b2226", inkDark: "#6a1418", unit: "#b5453a", shot: "#f0a0a0" },
  { name: "蒼岩", short: "蒼", ink: "#1d4e89", inkDark: "#123055", unit: "#3a7ca5", shot: "#90caf9" },
  { name: "琥珀", short: "珀", ink: "#b45309", inkDark: "#7c3a06", unit: "#d97706", shot: "#fcd34d" },
];

const RAID_COST_BASE = 35;
const CHEAPEST = Math.min(
  BUILDINGS.extractor.cost,
  BUILDINGS.turret.cost,
  BUILDINGS.barracks.cost,
);

/** Bootstrap buildings relative to zone origin (col,row offsets). */
const BOOT_REL = [
  ["hq", 3, 3],
  ["extractor", 1, 2],
  ["extractor", 5, 5],
  ["turret", 1, 6],
  ["turret", 6, 1],
  ["barracks", 4, 4],
];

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
    this.message = "選人數後開戰；在己方區空地建設施";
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
    /** 託管：seat 0 建設／出擊交由 AI */
    this.hosted = false;
    /** @type {BuildingKind} */
    this.buildPick = "turret";
    /** @type {Building[]} */
    this.buildings = [];
    /** @type {Unit[]} */
    this.units = [];
    /** @type {Shot[]} */
    this.shots = [];
    /** @type {Boom[]} */
    this.booms = [];
    /** @type {{ x: number, y: number, life: number, color: string }[]} */
    this.particles = [];
    /** @type {{ type: string, [k: string]: unknown }[]} */
    this.events = [];
    this.ghost = /** @type {{ col: number, row: number, ok: boolean } | null} */ (null);
    this.shake = 0;
    /** Camera top-left in world pixels (map area below HUD) */
    this.camX = 0;
    this.camY = 0;
    /** Soft-follow own base when not panning */
    this.camFollow = true;
    /** Logical viewport (grows with screen → wider FOV) */
    this.viewW = W;
    this.viewH = H;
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
    this.message = `本局 ${c} 方混戰 · 你是${FACTION_META[0].name}`;
  }

  /**
   * @param {2|3|4} n
   */
  _initFactions(n) {
    this.zones = [];
    this.factions = [];
    for (let i = 0; i < n; i++) {
      const meta = FACTION_META[i];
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

    // Fallback: spread on a ring so we always get n bases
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

  reset() {
    const n = this.playerCount;
    const hosted = this.hosted;
    this.status = "ready";
    this.message = "選人數後開戰；拖移探索大地圖";
    this.score = 0;
    this.raids = 0;
    this.time = 0;
    this.incomeT = 0;
    this.buildPick = "turret";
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
    this.camFollow = true;
    this._initFactions(n);
    this.hosted = hosted;
  }

  start() {
    const n = this.playerCount;
    const hosted = this.hosted;
    this.reset();
    this.hosted = hosted;
    this._placeRandomZones(n);
    this.status = "playing";
    this.message = `${n} 方混戰 · 陣地已隨機散布 · 拖移／回營探索`;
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
    this.centerOnSide(this.you);
    this.camFollow = true;
  }

  /**
   * @param {Side} side
   */
  centerOnSide(side) {
    const home = this._homePoint(side);
    this.camX = home.x - this.viewW / 2;
    this.camY = home.y - this.viewMapH / 2;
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

  /** Soft camera follow during play */
  _tickCamera() {
    if (!this.camFollow || this.status !== "playing") return;
    const home = this._homePoint(this.you);
    const tx = home.x - this.viewW / 2;
    const ty = home.y - this.viewMapH / 2;
    this.camX += (tx - this.camX) * 0.04;
    this.camY += (ty - this.camY) * 0.04;
    this.clampCam();
  }

  /**
   * @param {number} col
   * @param {number} row
   * @returns {Side | -1}
   */
  ownerAt(col, row) {
    for (let i = 0; i < this.zones.length; i++) {
      if (inZone(this.zones[i], col, row)) return i;
    }
    return -1;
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
    const { x, y } = cellCenter(col, row);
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
    };
    this.buildings.push(b);
    this.events.push({ type: "build", side, kind });
    return b;
  }

  /**
   * @param {number} col
   * @param {number} row
   */
  occupied(col, row) {
    return this.buildings.some((b) => b.col === col && b.row === row);
  }

  /**
   * @param {Side} side
   * @param {BuildingKind} kind
   * @param {number} col
   * @param {number} row
   */
  canBuild(side, kind, col, row) {
    if (this.status !== "playing") return false;
    const f = this.factions[side];
    if (!f?.alive) return false;
    if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return false;
    if (!this.cellAllowed(side, col, row)) return false;
    if (this.occupied(col, row)) return false;
    return f.spice >= BUILDINGS[kind].cost;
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
    if (!this.canBuild(this.you, kind, col, row)) {
      this.message = "無法在此建設（己方區／空地／香料）";
      return false;
    }
    this._spawnBuilding(this.you, kind, col, row, false);
    this.message = `已建 ${BUILDINGS[kind].name}`;
    return true;
  }

  /** @param {BuildingKind} kind */
  setBuildPick(kind) {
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
          ? "已託管：本方 AI 負責建設與出擊（再按可取消）"
          : "開戰後將由本方 AI 託管";
    } else {
      this.message =
        this.status === "playing"
          ? "已取消託管，改回手動"
          : "選人數後開戰；在己方區空地建設施";
    }
    return this.hosted;
  }

  /**
   * @param {Side} side
   */
  barracksCount(side) {
    return this.buildings.filter((b) => b.side === side && b.kind === "barracks").length;
  }

  /**
   * @param {Side} [side]
   */
  raidCost(side = this.you) {
    return Math.max(25, RAID_COST_BASE - this.barracksCount(side) * 5);
  }

  /**
   * @param {Side} [side]
   */
  raidSquadSize(side = this.you) {
    return 2 + this.barracksCount(side);
  }

  /**
   * @param {Side} [side]
   */
  canRaid(side = this.you) {
    const f = this.factions[side];
    return (
      this.status === "playing" &&
      !!f?.alive &&
      f.raidCool <= 0 &&
      f.spice >= this.raidCost(side) &&
      this.buildings.some((b) => b.side === side)
    );
  }

  tryRaid() {
    if (this.hosted) {
      this.message = "託管中：出擊由 AI 執行（取消託管後可手動）";
      return false;
    }
    return this._launchRaid(this.you, false);
  }

  /**
   * @param {Side} side
   * @param {boolean} fromAi
   */
  _launchRaid(side, fromAi) {
    if (!this.canRaid(side)) {
      if (side === this.you && !fromAi && !this.hosted) {
        const f = this.factions[side];
        this.message =
          f.raidCool > 0
            ? `出擊冷卻 ${f.raidCool.toFixed(1)}s`
            : "香料不足或無設施，無法出擊";
      }
      return false;
    }
    const f = this.factions[side];
    const cost = this.raidCost(side);
    f.spice -= cost;
    f.raidCool = 6;
    const size = this.raidSquadSize(side);
    const spawn = this._spawnSideEdge(side);
    const toward = this._raidBias(side);
    for (let i = 0; i < size; i++) {
      this._spawnUnit(
        side,
        spawn.x + (i - size / 2) * 10 + toward.x * 4,
        spawn.y + toward.y * 8,
      );
    }
    this.raids += 1;
    this.events.push({ type: "raid", side, size });
    if (side === this.you) {
      this.message = fromAi || this.hosted ? `託管出擊 ×${size}` : `出擊部隊 ×${size}（交戰由 AI 進行）`;
    } else if (Math.random() < 0.45) {
      this.message = `${f.name} 派出 ${size} 單位`;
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
   * @param {Side} side
   */
  _raidBias(side) {
    const foes = this.buildings.filter((b) => b.side !== side);
    const own = this._homePoint(side);
    if (!foes.length) {
      const mid = { x: WORLD_W / 2, y: WORLD_H / 2 };
      const dx = mid.x - own.x;
      const dy = mid.y - own.y;
      const len = Math.hypot(dx, dy) || 1;
      return { x: dx / len, y: dy / len };
    }
    let tx = 0;
    let ty = 0;
    for (const b of foes) {
      tx += b.x;
      ty += b.y;
    }
    tx /= foes.length;
    ty /= foes.length;
    const dx = tx - own.x;
    const dy = ty - own.y;
    const len = Math.hypot(dx, dy) || 1;
    return { x: dx / len, y: dy / len };
  }

  /**
   * @param {Side} side
   */
  _spawnSideEdge(side) {
    const home = this._homePoint(side);
    const bias = this._raidBias(side);
    return { x: home.x + bias.x * 12, y: home.y + bias.y * 12 };
  }

  /**
   * @param {Side} side
   * @param {number} x
   * @param {number} y
   * @param {number} [power]
   */
  _spawnUnit(side, x, y, power = 1) {
    const hp = 36 * power;
    /** @type {Unit} */
    const u = {
      id: nid(),
      side,
      x,
      y,
      hp,
      maxHp: hp,
      speed: 48 + Math.random() * 12,
      dmg: 8 * power,
      range: 52,
      cool: 0.2 + Math.random() * 0.3,
      r: 7,
      flash: 0,
      targetId: null,
      targetKind: null,
    };
    this.units.push(u);
    return u;
  }

  /**
   * @param {number} dt
   */
  tick(dt) {
    this.events = [];
    if (this.status !== "playing") return this.events;

    this.time += dt;
    for (const f of this.factions) {
      if (f.raidCool > 0) f.raidCool -= dt;
    }
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 8);

    this._tickIncome(dt);
    this._tickAllAi(dt);
    this._tickTurrets(dt);
    this._tickUnits(dt);
    this._tickShots(dt);
    this._tickFx(dt);
    this._tickCamera();
    this._checkEnd();

    return this.events;
  }

  /** @param {number} dt */
  _tickIncome(dt) {
    this.incomeT += dt;
    if (this.incomeT < 1.6) return;
    this.incomeT = 0;
    /** @type {number[]} */
    const add = this.factions.map(() => 2);
    for (const b of this.buildings) {
      if (b.kind !== "extractor") continue;
      add[b.side] += 6;
    }
    for (let i = 0; i < this.factions.length; i++) {
      if (this.factions[i].alive) this.factions[i].spice += add[i];
    }
  }

  /** @param {number} dt */
  _tickAllAi(dt) {
    for (const f of this.factions) {
      if (!f.alive) continue;
      const isYouHosted = f.human && this.hosted;
      const isCpu = !f.human;
      if (!isYouHosted && !isCpu) continue;

      f.aiBuildT -= dt;
      f.aiRaidT -= dt;
      if (f.aiBuildT <= 0) {
        f.aiBuildT = (isYouHosted ? 2.2 : 4.2) + Math.random() * 1.6;
        this._aiTryBuild(f.id);
      }
      if (f.aiRaidT <= 0) {
        f.aiRaidT = (isYouHosted ? 4.5 : 9) + Math.random() * 3;
        this._aiTryRaid(f.id);
      }
    }
  }

  /**
   * @param {Side} side
   */
  _aiTryBuild(side) {
    const f = this.factions[side];
    if (!f?.alive) return;
    const own = this.buildings.filter((b) => b.side === side);
    const nExt = own.filter((b) => b.kind === "extractor").length;
    const nTur = own.filter((b) => b.kind === "turret").length;
    const nBar = own.filter((b) => b.kind === "barracks").length;
    const hasHq = own.some((b) => b.kind === "hq");
    const z = this.zones[side];
    const threat = this.units.some(
      (u) =>
        u.side !== side &&
        u.x >= z.c0 * CELL &&
        u.x <= (z.c1 + 1) * CELL &&
        u.y >= z.r0 * CELL &&
        u.y <= (z.r1 + 1) * CELL,
    );

    /** @type {BuildingKind} */
    let kind = "turret";
    if (!hasHq && f.spice >= BUILDINGS.hq.cost) kind = "hq";
    else if (own.length === 0) {
      kind = f.spice >= BUILDINGS.extractor.cost ? "extractor" : "turret";
    } else if (threat || nTur < nExt + 1) kind = "turret";
    else if (nExt < 3) kind = "extractor";
    else if (nBar < 2) kind = "barracks";
    else if (nTur < 5) kind = "turret";
    else if (nExt < 4) kind = "extractor";
    else kind = Math.random() > 0.45 ? "turret" : "barracks";

    if (f.spice < BUILDINGS[kind].cost) {
      if (f.spice >= BUILDINGS.extractor.cost) kind = "extractor";
      else if (f.spice >= BUILDINGS.turret.cost) kind = "turret";
      else return;
    }

    const cells = [];
    for (let r = z.r0; r <= z.r1; r++) {
      for (let c = z.c0; c <= z.c1; c++) {
        if (!this.occupied(c, r)) cells.push({ c, r });
      }
    }
    if (!cells.length) return;

    const midR = (z.r0 + z.r1) / 2;
    const midC = (z.c0 + z.c1) / 2;
    cells.sort((a, b) => {
      if (kind === "turret") {
        // Prefer toward map center
        const da = Math.hypot(a.c - (COLS - 1) / 2, a.r - (ROWS - 1) / 2);
        const db = Math.hypot(b.c - (COLS - 1) / 2, b.r - (ROWS - 1) / 2);
        return da - db || Math.random() - 0.5;
      }
      if (kind === "extractor" || kind === "hq") {
        const da = Math.hypot(a.c - midC, a.r - midR);
        const db = Math.hypot(b.c - midC, b.r - midR);
        return db - da || Math.random() - 0.5;
      }
      return Math.random() - 0.5;
    });

    for (let i = 0; i < Math.min(10, cells.length); i++) {
      const pick = cells[i];
      if (!this.canBuild(side, kind, pick.c, pick.r)) continue;
      this._spawnBuilding(side, kind, pick.c, pick.r, false);
      if (side === this.you) {
        this.buildPick = kind;
        this.message = `託管建設：${BUILDINGS[kind].name}`;
      }
      return;
    }
  }

  /**
   * @param {Side} side
   */
  _aiTryRaid(side) {
    if (!this.canRaid(side)) return;
    const f = this.factions[side];
    const own = this.buildings.filter((b) => b.side === side);
    const foes = this.buildings.filter((b) => b.side !== side);
    if (!own.length || !foes.length) return;

    const reserve = BUILDINGS.turret.cost + 10;
    if (f.spice < this.raidCost(side) + reserve && own.length < 4) return;
    if (f.spice < this.raidCost(side) + 8) return;

    this._launchRaid(side, true);
  }

  /** @param {number} dt */
  _tickTurrets(dt) {
    for (const b of this.buildings) {
      if (b.kind !== "turret") continue;
      b.cool -= dt;
      if (b.cool > 0) continue;
      const foes = this.units.filter((u) => u.side !== b.side && u.hp > 0);
      let best = null;
      let bestD = 96;
      for (const u of foes) {
        const d = Math.hypot(u.x - b.x, u.y - b.y);
        if (d < bestD) {
          bestD = d;
          best = u;
        }
      }
      if (!best) continue;
      b.cool = 0.55;
      const shot = this.factions[b.side]?.shot ?? "#f0e6a8";
      this._fireShot(b.x, b.y, best.x, best.y, b.side, 11, shot);
      this.events.push({ type: "shoot" });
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
   */
  _fireShot(x0, y0, x1, y1, side, dmg, color) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy) || 1;
    const sp = 220;
    const luck = 0.75 + Math.random() * 0.5;
    this.shots.push({
      x: x0,
      y: y0,
      vx: (dx / len) * sp,
      vy: (dy / len) * sp,
      life: 0.9,
      dmg: dmg * luck,
      side,
      color,
    });
  }

  /** @param {number} dt */
  _tickUnits(dt) {
    for (const u of this.units) {
      if (u.hp <= 0) continue;
      u.cool -= dt;
      if (u.flash > 0) u.flash -= dt;

      this._retarget(u);
      const tgt = this._resolveTarget(u);
      if (!tgt) {
        const bias = this._raidBias(u.side);
        this._steer(u, u.x + bias.x * 80, u.y + bias.y * 80, dt);
        continue;
      }

      const d = Math.hypot(tgt.x - u.x, tgt.y - u.y);
      if (d > u.range * 0.85) {
        this._steer(u, tgt.x, tgt.y, dt);
      } else if (u.cool <= 0) {
        u.cool = 0.48 + Math.random() * 0.25;
        const color = this.factions[u.side]?.shot ?? "#eee";
        this._fireShot(u.x, u.y, tgt.x, tgt.y, u.side, u.dmg, color);
        this.events.push({ type: "shoot" });
      }
    }
    this.units = this.units.filter((u) => u.hp > 0);
  }

  /** @param {Unit} u */
  _retarget(u) {
    if (u.targetId != null) {
      const still = this._resolveTarget(u);
      if (still) return;
    }
    const foeUnits = this.units.filter((o) => o.side !== u.side && o.hp > 0);
    const foeBuild = this.buildings.filter((b) => b.side !== u.side);
    let best = null;
    let bestD = Infinity;
    /** @type {'unit'|'building'|null} */
    let kind = null;
    for (const o of foeUnits) {
      const d = Math.hypot(o.x - u.x, o.y - u.y);
      if (d < bestD) {
        bestD = d;
        best = o;
        kind = "unit";
      }
    }
    for (const b of foeBuild) {
      const d = Math.hypot(b.x - u.x, b.y - u.y) * 1.05;
      if (d < bestD) {
        bestD = d;
        best = b;
        kind = "building";
      }
    }
    if (best && kind) {
      u.targetId = best.id;
      u.targetKind = kind;
    } else {
      u.targetId = null;
      u.targetKind = null;
    }
  }

  /**
   * @param {Unit} u
   * @returns {{ x: number, y: number, id: number } | null}
   */
  _resolveTarget(u) {
    if (u.targetId == null || !u.targetKind) return null;
    if (u.targetKind === "unit") {
      return this.units.find((o) => o.id === u.targetId && o.hp > 0) || null;
    }
    return this.buildings.find((b) => b.id === u.targetId) || null;
  }

  /**
   * @param {Unit} u
   * @param {number} tx
   * @param {number} ty
   * @param {number} dt
   */
  _steer(u, tx, ty, dt) {
    const dx = tx - u.x;
    const dy = ty - u.y;
    const len = Math.hypot(dx, dy) || 1;
    let ax = dx / len;
    let ay = dy / len;
    for (const o of this.units) {
      if (o === u || o.side !== u.side) continue;
      const ddx = u.x - o.x;
      const ddy = u.y - o.y;
      const d = Math.hypot(ddx, ddy);
      if (d > 0 && d < 18) {
        ax += (ddx / d) * 0.4;
        ay += (ddy / d) * 0.4;
      }
    }
    const al = Math.hypot(ax, ay) || 1;
    u.x += (ax / al) * u.speed * dt;
    u.y += (ay / al) * u.speed * dt;
    u.x = Math.max(10, Math.min(WORLD_W - 10, u.x));
    u.y = Math.max(10, Math.min(WORLD_H - 10, u.y));
  }

  /** @param {number} dt */
  _tickShots(dt) {
    for (const s of this.shots) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;
      if (s.life <= 0) continue;

      let hit = false;
      for (const u of this.units) {
        if (u.side === s.side || u.hp <= 0) continue;
        if (Math.hypot(u.x - s.x, u.y - s.y) < u.r + 3) {
          this._damageUnit(u, s.dmg, s.side);
          hit = true;
          break;
        }
      }
      if (!hit) {
        for (const b of this.buildings) {
          if (b.side === s.side) continue;
          if (Math.hypot(b.x - s.x, b.y - s.y) < CELL * 0.42) {
            this._damageBuilding(b, s.dmg, s.side);
            hit = true;
            break;
          }
        }
      }
      if (hit) s.life = 0;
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
      this._boom(u.x, u.y, 14);
      if (from === this.you) this.score += 12;
      this.events.push({ type: "explode" });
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
      this._boom(b.x, b.y, 22);
      this.shake = 0.35;
      if (from === this.you) {
        this.score += b.kind === "hq" ? 80 : 25;
        this.factions[this.you].spice += 8;
      }
      const victim = this.factions[b.side]?.name ?? "敵方";
      this.buildings = this.buildings.filter((x) => x.id !== b.id);
      this.events.push({ type: "explode", kind: b.kind, side: b.side });
      this.message =
        b.side === this.you
          ? `${BUILDINGS[b.kind].name} 被摧毀`
          : `摧毀 ${victim} ${BUILDINGS[b.kind].name}`;
    }
  }

  /**
   * @param {number} x
   * @param {number} y
   * @param {number} r
   */
  _boom(x, y, r) {
    this.booms.push({ x, y, t: 0.35, r });
    for (let i = 0; i < 8; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 40 + Math.random() * 80;
      this.particles.push({
        x,
        y,
        life: 0.35 + Math.random() * 0.25,
        color: Math.random() > 0.5 ? "#f4d35e" : "#e07a3d",
      });
      const p = this.particles[this.particles.length - 1];
      /** @type {any} */ (p).vx = Math.cos(a) * sp;
      /** @type {any} */ (p).vy = Math.sin(a) * sp;
    }
  }

  /** @param {number} dt */
  _tickFx(dt) {
    for (const b of this.booms) b.t -= dt;
    this.booms = this.booms.filter((b) => b.t > 0);
    for (const p of this.particles) {
      const any = /** @type {any} */ (p);
      if (any.vx != null) {
        p.x += any.vx * dt;
        p.y += any.vy * dt;
        any.vx *= 0.92;
        any.vy *= 0.92;
      }
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const b of this.buildings) {
      if (b.flash > 0) b.flash -= dt;
    }
  }

  _checkEnd() {
    for (const f of this.factions) {
      if (!f.alive) continue;
      const left = this.buildings.some((b) => b.side === f.id);
      if (!left && f.spice < CHEAPEST) {
        f.alive = false;
        this.units = this.units.filter((u) => u.side !== f.id);
        this.events.push({ type: "eliminate", side: f.id });
        this.message = `${f.name} 出局`;
      } else if (!left && f.spice >= CHEAPEST && f.id === this.you) {
        this.message = `設施盡毀！速在己方區重建（香料 ${Math.floor(f.spice)}）`;
      }
    }

    const alive = this.factions.filter((f) => f.alive);
    if (alive.length <= 1 && this.status === "playing") {
      const winner = alive[0];
      if (winner && winner.id === this.you) {
        this.status = "won";
        this.message = `戰線勝利（${this.playerCount} 方）· 分數 ${this.score}`;
        this.events.push({ type: "win" });
      } else {
        this.status = "lost";
        const name = winner?.name ?? "無人";
        this.message = `戰線失守 · ${name} 勝出 · 分數 ${this.score}`;
        this.events.push({ type: "lose" });
      }
    }
  }

  cheapestCost() {
    return CHEAPEST;
  }
}
