import { AvatarLook, Dir, EmoteId, ExitDef, NpcDef, PropDef, RemotePlayerState, RoomDef, WallDecorDef, WallSide } from './types';
import { AV_AX, AV_AY, AV_H, getAvatarFrame } from './engine/avatar';
import { PET_AX, PET_AY, getPetFrame } from './engine/pet';
import { WALL_CANVAS_H, decorSize, drawHourglassFill, drawWallDecor, getFloorTile, makeWallCanvas } from './engine/art_floor';
import { PropSprite, drawGlow, drawPropAnim, drawRug, getPropSprite, propHasAnim } from './engine/art_props';
import { HTH, HTW, cameraFor, dirFromDelta, isoPoint, screenToGrid } from './engine/iso';
import { alpha, cText, hash, makeCanvas, measureText } from './engine/pixel';
import { findPath, findPathToAdjacent, idx, type Tile } from './engine/pathfinding';
import { audio } from './engine/audio';
import { GOAL_POINTS, furnitureById } from './data/items';
import { ROOMS } from './data/rooms';
import { NPCS, type NpcInfo } from './data/npcs';
import * as S from './state';

const ACTION_ICON: Record<string, string> = {
  duel: '⚔️', cup: '🏆', potions: '🧪', spells: '🪄', quiz: '📚', quidditch: '🧹',
  shop_wands: '🪄', shop_outfits: '👗', shop_frogs: '🐸',
};

const EXIT_ICON: Record<string, string> = {
  door: '🚪', floo: '✨', stairs: '🪜', broom: '🧹', arch: '🏛️',
};

const BG: Record<string, [string, string]> = {
  salao: ['#221c3c', '#0b0d20'],
  patio: ['#1d2a50', '#0b0d20'],
  masmorras: ['#16142c', '#070812'],
  torre: ['#201c50', '#0b0d20'],
  biblioteca: ['#2a1e32', '#0b0d20'],
  quadribol: ['#182650', '#0b0d20'],
  beco: ['#1f2650', '#0b0d20'],
  comunal: ['#1c1e42', '#0b0d20'],
};

const PLAYER_SPEED = 4.9; // tiles por segundo
const NPC_SPEED = 2.1;

const SEAT_KINDS = new Set(['cadeira', 'poltrona', 'banco']);

export const EMOTE_LIST: { id: EmoteId; icon: string; label: string }[] = [
  { id: 'wave', icon: '👋', label: 'Acenar' },
  { id: 'dance', icon: '💃', label: 'Dançar' },
  { id: 'laugh', icon: '😂', label: 'Rir' },
  { id: 'sit', icon: '🪑', label: 'Sentar' },
];

const EMOTE_ICON: Record<EmoteId, string> = { wave: '👋', dance: '🎵', laugh: '😂', sit: '🪑' };
const EMOTE_MS: Record<EmoteId, number> = { wave: 2.2, dance: 2.8, laugh: 2.0, sit: 0 };

function dirVec(d: Dir): [number, number] {
  return d === 'SE' ? [1, 1] : d === 'SW' ? [-1, 1] : d === 'NE' ? [1, -1] : [-1, -1];
}

export type NetPlayer = RemotePlayerState & { sit?: { x: number; y: number } | null };

export interface RoomHandlers {
  onDialogue(npcId: string): void;
  onAction(action: string): void;
  onExit(exit: ExitDef): void;
  onMessage(text: string, kind?: 'good' | 'warn' | 'bad'): void;
  onPlaceEnd(): void;
  /** Eventos do jogador local para o servidor online (opcional: modo offline). */
  onNet?(type: 'move' | 'chat' | 'emote' | 'sit', data?: any): void;
  /** Primeira caminhada concluida (tutorial). */
  onWalk?(): void;
}

interface PropEntry {
  def: PropDef;
  kind: string;
  x: number;
  y: number;
  fw: number;
  fh: number;
  solid: boolean;
  floor: boolean;
  sprite: PropSprite | null;
  anim: boolean;
  seed: number;
  depth: number;
  rugVariant: number;
  action: string | null;
  name: string | null;
}

interface BubbleData {
  text: string;
  t: number;
  dur: number;
}

interface NpcState {
  id: string;
  info: NpcInfo;
  look: AvatarLook;
  homeX: number;
  homeY: number;
  px: number;
  py: number;
  radius: number;
  facing: Dir;
  path: Tile[];
  walkT: number;
  waitT: number;
  ambientT: number;
  bubble: BubbleData | null;
}

type Hit =
  | { type: 'npc'; i: number }
  | { type: 'prop'; i: number }
  | { type: 'exit'; exit: ExitDef }
  | { type: 'placed'; uid: number }
  | { type: 'player' };

interface Ent {
  depth: number;
  type: 'prop' | 'placed' | 'npc' | 'player' | 'remote';
  i: number;
}

interface RemoteState extends RemotePlayerState {
  rx: number;
  ry: number;
  bubble: BubbleData | null;
  emoteId: EmoteId | null;
  emoteT: number;
  sit: { x: number; y: number } | null;
}

interface Placement {
  itemId: string;
  x: number;
  y: number;
  valid: boolean;
}

// ============================================================ HELPERS DE DESENHO

function roundRectPath(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const rad = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + rad, y);
  g.arcTo(x + w, y, x + w, y + h, rad);
  g.arcTo(x + w, y + h, x, y + h, rad);
  g.arcTo(x, y + h, x, y, rad);
  g.arcTo(x, y, x + w, y, rad);
  g.closePath();
}

function tag(g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color: string, strokeW = 3): void {
  g.font = `700 ${size}px "Pixelify Sans", "Trebuchet MS", sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.lineWidth = strokeW;
  g.strokeStyle = 'rgba(8, 12, 30, 0.92)';
  g.strokeText(text, Math.round(x), Math.round(y));
  g.fillStyle = color;
  g.fillText(text, Math.round(x), Math.round(y));
}

function wrapLines(g: CanvasRenderingContext2D, text: string, maxW: number, size: number, weight: 400 | 700, maxLines: number): string[] {
  g.font = `${weight} ${size}px "Pixelify Sans", "Trebuchet MS", sans-serif`;
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const wd of words) {
    const t = line ? line + ' ' + wd : wd;
    if (g.measureText(t).width > maxW && line) {
      lines.push(line);
      line = wd;
    } else {
      line = t;
    }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = kept[maxLines - 1].slice(0, -1) + '…';
    return kept;
  }
  return lines;
}

function drawBubble(g: CanvasRenderingContext2D, cx: number, feetY: number, text: string, alphaMul: number, viewW: number): void {
  const size = 10;
  const lines = wrapLines(g, text, 148, size, 700, 4);
  let tw = 0;
  for (const l of lines) tw = Math.max(tw, measureText(g, l, size, 700));
  const w = Math.ceil(tw) + 14;
  const h = lines.length * 12 + 8;
  let x = Math.round(cx - w / 2);
  x = Math.max(4, Math.min(viewW - w - 4, x));
  const y = Math.round(feetY - AV_H - 8 - h);
  g.save();
  g.globalAlpha = Math.max(0, Math.min(1, alphaMul));
  roundRectPath(g, x + 1, y + 2, w, h, 5);
  g.fillStyle = 'rgba(0, 0, 0, 0.32)';
  g.fill();
  roundRectPath(g, x, y, w, h, 5);
  g.fillStyle = '#fffdf4';
  g.fill();
  g.strokeStyle = '#241a27';
  g.lineWidth = 1.5;
  g.stroke();
  const tx = Math.max(x + 10, Math.min(x + w - 10, Math.round(cx)));
  g.beginPath();
  g.moveTo(tx - 4, y + h - 1);
  g.lineTo(tx + 4, y + h - 1);
  g.lineTo(tx, y + h + 6);
  g.closePath();
  g.fillStyle = '#fffdf4';
  g.fill();
  g.beginPath();
  g.moveTo(tx - 4, y + h - 0.5);
  g.lineTo(tx, y + h + 6);
  g.lineTo(tx + 4, y + h - 0.5);
  g.strokeStyle = '#241a27';
  g.lineWidth = 1.5;
  g.stroke();
  g.font = `700 ${size}px "Pixelify Sans", "Trebuchet MS", sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'top';
  g.fillStyle = '#241a27';
  for (let i = 0; i < lines.length; i++) g.fillText(lines[i], x + w / 2, y + 5 + i * 12);
  g.restore();
}

// ============================================================ ROOM VIEW

export class RoomView {
  def: RoomDef = ROOMS.salao;
  ox = 0;
  oy = 0;
  viewW = 800;

  private house = 0;
  private blocked: boolean[] = [];
  private props: PropEntry[] = [];
  private staticCanvas: HTMLCanvasElement = makeCanvas(1, 1);
  private staticLeft = 0;
  private staticTop = 0;
  private torches: { x: number; y: number; seed: number }[] = [];
  private placar: { x: number; y: number } | null = null;
  private npcs: NpcState[] = [];

  // jogador
  px = 4.5;
  py = 4.5;
  private facing: Dir = 'SE';
  private phase = 0;
  private path: Tile[] = [];
  private moving = false;
  private walkT = 0;
  private stepSfx = 0;
  private onArrive: (() => void) | null = null;
  private pBubble: BubbleData | null = null;
  private sitting: { x: number; y: number; floor: boolean } | null = null;
  private emoteId: EmoteId | null = null;
  private emoteT = 0;
  private petX = 4.5;
  private petY = 4.5;
  private netT = 0;
  private remote: RemoteState[] = [];

  // modos
  private arrange = false;
  private place: Placement | null = null;
  private hoverHit: Hit | null = null;
  private cursor = 'default';

  private measureCtx: CanvasRenderingContext2D;

  constructor(
    private canvas: HTMLCanvasElement,
    private handlers: RoomHandlers,
  ) {
    this.measureCtx = makeCanvas(1, 1).getContext('2d')!;
  }

  get isHome(): boolean {
    return this.def.home === true;
  }

  get isArranging(): boolean {
    return this.arrange;
  }

  get isPlacing(): boolean {
    return this.place !== null;
  }

  get isSitting(): boolean {
    return this.sitting !== null;
  }

  playerTile(): [number, number] {
    const t = this.nearestTile();
    return [t.x, t.y];
  }

  /** Posicao atual do jogador local para enviar ao servidor online. */
  netPos(): { x: number; y: number; dir: Dir } {
    return {
      x: Math.round(this.px * 100) / 100,
      y: Math.round(this.py * 100) / 100,
      dir: this.facing,
    };
  }

  // ---------------------------------------------------------- CARREGAR SALA

  enter(def: RoomDef, spawn: [number, number], viewW: number): void {
    this.def = def;
    this.house = S.save.house;
    this.viewW = viewW;
    const cam = cameraFor(def.w, def.h, viewW);
    this.ox = cam.ox;
    this.oy = cam.oy;

    this.props = def.props.map((p, i) => {
      const fw = p.fw ?? 1;
      const fh = p.fh ?? 1;
      const floor = p.layer === 'floor' || p.kind === 'tapete';
      const solid = !floor && p.solid !== false;
      const sprite = floor ? null : getPropSprite(p.kind, { variant: p.variant ?? 0, house: p.houseTint ? this.house : undefined });
      return {
        def: p, kind: p.kind, x: p.x, y: p.y, fw, fh, solid, floor, sprite,
        anim: !floor && propHasAnim(p.kind),
        seed: (i + 1) * 1.37,
        depth: p.x + fw / 2 + p.y + fh / 2,
        rugVariant: p.houseTint ? this.house : (p.variant ?? 0),
        action: p.action || null,
        name: p.name || null,
      };
    });
    this.buildBlocked();
    this.npcs = def.npcs.map((d, i) => this.makeNpc(d, i));

    const tx = Math.max(0, Math.min(def.w - 1, spawn[0]));
    const ty = Math.max(0, Math.min(def.h - 1, spawn[1]));
    const st = this.resolveSpawn(tx, ty);
    this.px = st.x + 0.5;
    this.py = st.y + 0.5;
    this.facing = 'SE';
    this.phase = 0;
    this.path = [];
    this.moving = false;
    this.onArrive = null;
    this.pBubble = null;
    this.sitting = null;
    this.emoteId = null;
    this.emoteT = 0;
    this.petX = this.px;
    this.petY = this.py;
    this.netT = 0;
    this.remote = [];
    this.arrange = false;
    this.place = null;
    this.hoverHit = null;
    this.cursor = 'default';

    this.buildStatic();
    this.applyCursor();
  }

  private spawnOk(x: number, y: number): boolean {
    const { def } = this;
    if (x < 0 || y < 0 || x >= def.w || y >= def.h) return false;
    if (this.blocked[idx(def.w, x, y)]) return false;
    for (const e of def.exits) if (e.x === x && e.y === y) return false;
    for (const n of this.npcs) if (Math.floor(n.px) === x && Math.floor(n.py) === y) return false;
    if (def.home) {
      for (const pl of S.save.placed) {
        const f = furnitureById(pl.itemId);
        if (!f.solid) continue;
        for (let dy = 0; dy < f.fh; dy++) for (let dx = 0; dx < f.fw; dx++) {
          if (pl.x + dx === x && pl.y + dy === y) return false;
        }
      }
    }
    return true;
  }

  /** Tile livre mais proximo do ponto preferido (evita moveis, NPCs e saidas). */
  private resolveSpawn(tx: number, ty: number): Tile {
    if (this.spawnOk(tx, ty)) return { x: tx, y: ty };
    const { def } = this;
    let best: Tile | null = null;
    let bestD = Infinity;
    for (let y = 0; y < def.h; y++) {
      for (let x = 0; x < def.w; x++) {
        if (!this.spawnOk(x, y)) continue;
        const d = (x - tx) * (x - tx) + (y - ty) * (y - ty);
        if (d < bestD) {
          bestD = d;
          best = { x, y };
        }
      }
    }
    return best || { x: tx, y: ty };
  }

  resize(viewW: number): void {
    if (viewW === this.viewW) return;
    this.viewW = viewW;
    const cam = cameraFor(this.def.w, this.def.h, viewW);
    this.ox = cam.ox;
    this.oy = cam.oy;
    this.buildStatic();
  }

  private makeNpc(d: NpcDef, i: number): NpcState {
    const info = NPCS[d.id] || NPCS.colega_comunal;
    return {
      id: d.id,
      info,
      look: S.npcLook(d.id),
      homeX: d.x + 0.5,
      homeY: d.y + 0.5,
      px: d.x + 0.5,
      py: d.y + 0.5,
      radius: d.radius ?? 0,
      facing: d.facing || 'SE',
      path: [],
      walkT: 0,
      waitT: 1.5 + (i * 1.1) % 4,
      ambientT: 5 + ((i * 5.3 + 3) % 17),
      bubble: null,
    };
  }

  private buildBlocked(): void {
    const { def } = this;
    const b = new Array<boolean>(def.w * def.h).fill(false);
    for (const p of this.props) {
      if (!p.solid) continue;
      for (let dy = 0; dy < p.fh; dy++) {
        for (let dx = 0; dx < p.fw; dx++) {
          const x = p.x + dx;
          const y = p.y + dy;
          if (x >= 0 && y >= 0 && x < def.w && y < def.h) b[idx(def.w, x, y)] = true;
        }
      }
    }
    this.blocked = b;
  }

  private placementBlocked(): boolean[] {
    const { def } = this;
    const b = this.blocked.slice();
    for (const ex of def.exits) if (ex.x >= 0 && ex.y >= 0 && ex.x < def.w && ex.y < def.h) b[idx(def.w, ex.x, ex.y)] = true;
    const pt = this.nearestTile();
    b[idx(def.w, pt.x, pt.y)] = true;
    if (def.home) {
      for (const pl of S.save.placed) {
        const f = furnitureById(pl.itemId);
        if (!f.solid) continue;
        for (let dy = 0; dy < f.fh; dy++) {
          for (let dx = 0; dx < f.fw; dx++) {
            const x = pl.x + dx;
            const y = pl.y + dy;
            if (x >= 0 && y >= 0 && x < def.w && y < def.h) b[idx(def.w, x, y)] = true;
          }
        }
      }
    }
    return b;
  }

  // ---------------------------------------------------------- CENA ESTATICA

  private makeWall(side: WallSide): HTMLCanvasElement {
    const { def, house } = this;
    const len = (side === 'L' ? def.h : def.w) * HTW;
    const style = side === 'L' ? def.wallL : def.wallR;
    const base = makeWallCanvas(style, len, house);
    const wc = makeCanvas(len, WALL_CANVAS_H);
    const g = wc.getContext('2d')!;
    g.drawImage(base, 0, 0);
    const decor = (side === 'L' ? def.decorL : def.decorR) || [];
    for (const d of decor) {
      // variante -1 significa "cor da casa do jogador"
      const resolved: WallDecorDef = d.variant === -1 ? { ...d, variant: house } : d;
      drawWallDecor(g, resolved, len);
    }
    return wc;
  }

  private buildStatic(): void {
    const { def, ox, oy } = this;
    const left = ox - def.h * HTW;
    const top = oy - WALL_CANVAS_H;
    const width = (def.w + def.h) * HTW;
    const height = (def.w + def.h) * HTH + WALL_CANVAS_H;
    const c = makeCanvas(width, height);
    const g = c.getContext('2d')!;
    g.imageSmoothingEnabled = false;
    g.translate(-left, -top);

    // piso
    for (let y = 0; y < def.h; y++) {
      for (let x = 0; x < def.w; x++) {
        const variant = ((x + y) % 2) + (hash(x, y, 9) > 0.6 ? 2 : 0);
        const tile = getFloorTile(def.floor, variant);
        const tx = ox + (x - y) * HTW;
        const ty = oy + (x + y) * HTH;
        g.drawImage(tile, tx - HTW, ty);
      }
    }

    // paredes (cisalhadas coluna a coluna)
    const blit = (side: WallSide, wc: HTMLCanvasElement): void => {
      const len = wc.width;
      for (let col = 0; col < len; col++) {
        const sx = side === 'L' ? ox - col - 1 : ox + col;
        const by = oy + Math.floor(col / 2);
        g.drawImage(wc, col, 0, 1, WALL_CANVAS_H, sx, by - WALL_CANVAS_H, 1, WALL_CANVAS_H);
      }
    };
    const wl = this.makeWall('L');
    const wr = this.makeWall('R');
    blit('L', wl);
    blit('R', wr);

    // tapetes fixos da sala
    for (const p of this.props) {
      if (p.floor) drawRug(g, ox, oy, p.x, p.y, p.fw, p.fh, p.rugVariant);
    }

    // tochas / placar para overlays dinamicos
    this.torches = [];
    this.placar = null;
    for (const side of ['L', 'R'] as WallSide[]) {
      const len = (side === 'L' ? def.h : def.w) * HTW;
      const decor = (side === 'L' ? def.decorL : def.decorR) || [];
      for (const d of decor) {
        const sz = decorSize(d.kind, d.text);
        const w = d.w ?? sz.w;
        const above = d.above ?? sz.above;
        const cx = Math.max(w / 2 + 1, Math.min(len - w / 2 - 1, d.u));
        const baseY = oy + Math.floor(cx / 2);
        const sx = side === 'L' ? ox - cx - 1 : ox + cx;
        if (d.kind === 'tocha') this.torches.push({ x: sx, y: baseY - above, seed: cx * 0.7 });
        else if (d.kind === 'placar_casas') this.placar = { x: sx, y: baseY };
      }
    }

    this.staticCanvas = c;
    this.staticLeft = left;
    this.staticTop = top;
  }

  // ---------------------------------------------------------- NAVEGACAO / ACOES

  private nearestTile(): Tile {
    return {
      x: Math.max(0, Math.min(this.def.w - 1, Math.round(this.px - 0.5))),
      y: Math.max(0, Math.min(this.def.h - 1, Math.round(this.py - 0.5))),
    };
  }

  private tileAt(sx: number, sy: number): Tile | null {
    const g = screenToGrid(this.ox, this.oy, sx, sy);
    const x = Math.floor(g.x);
    const y = Math.floor(g.y);
    if (x < 0 || y < 0 || x >= this.def.w || y >= this.def.h) return null;
    return { x, y };
  }

  private setPath(path: Tile[], onArrive?: () => void): void {
    if (path.length && this.sitting) {
      this.sitting = null;
      this.handlers.onNet?.('sit', null);
    }
    if (path.length) {
      this.emoteId = null;
      this.emoteT = 0;
    }
    this.onArrive = onArrive || null;
    this.path = path;
    if (!path.length) {
      const nt = this.nearestTile();
      this.px = nt.x + 0.5;
      this.py = nt.y + 0.5;
      this.moving = false;
      this.phase = 0;
      const cb = this.onArrive;
      this.onArrive = null;
      if (cb) cb();
    } else {
      this.moving = true;
    }
  }

  say(text: string): void {
    this.pBubble = { text, t: 4.6, dur: 4.6 };
    this.handlers.onNet?.('chat', text);
    let best: NpcState | null = null;
    let bd = 5;
    const pt = this.nearestTile();
    for (const n of this.npcs) {
      const d = Math.hypot(Math.floor(n.px) - pt.x, Math.floor(n.py) - pt.y);
      if (d < bd) {
        bd = d;
        best = n;
      }
    }
    if (best) {
      const pool = Math.random() < 0.5 ? best.info.ambient : best.info.lines;
      if (pool.length) {
        let line = pool[Math.floor(Math.random() * pool.length)];
        if (line.length > 96) line = line.slice(0, 94) + '…';
        best.bubble = { text: line, t: 4.4, dur: 4.4 };
      }
    }
  }

  // ---------------------------------------------------------- EMOTES, SENTAR E PET

  doEmote(id: EmoteId): void {
    if (id === 'sit') {
      if (this.sitting) {
        this.sitting = null;
        this.handlers.onNet?.('sit', null);
      } else {
        const t = this.nearestTile();
        this.sitAt(t.x, t.y, true);
      }
      return;
    }
    this.emoteId = id;
    this.emoteT = EMOTE_MS[id];
    this.handlers.onNet?.('emote', id);
  }

  private sitAt(x: number, y: number, floor: boolean): void {
    this.path = [];
    this.onArrive = null;
    this.moving = false;
    this.phase = 0;
    this.emoteId = null;
    this.emoteT = 0;
    this.sitting = { x, y, floor };
    if (!floor) {
      this.px = x + 0.5;
      this.py = y + 0.5;
      this.facing = 'SE';
    } else {
      this.px = x + 0.5;
      this.py = y + 0.5;
    }
    audio.sfx('click');
    this.handlers.onNet?.('sit', { x, y });
  }

  /** Procura um assento (cadeira, poltrona ou banco) sob o ponteiro. */
  private seatHit(sx: number, sy: number): { x: number; y: number } | null {
    const t = this.tileAt(sx, sy);
    const inside = (px: number, py: number, fw: number, fh: number): boolean =>
      !!t && t.x >= px && t.x < px + fw && t.y >= py && t.y < py + fh;
    const spriteHit = (px: number, py: number, fw: number, fh: number, kind: string, tint: boolean): boolean => {
      const sp = getPropSprite(kind, { variant: 0, house: tint ? this.house : undefined });
      const a = isoPoint(this.ox, this.oy, px + fw / 2, py + fh / 2);
      return sx >= a.x - sp.ax + 3 && sx <= a.x - sp.ax + sp.canvas.width - 3 && sy >= a.y - sp.ay + 3 && sy <= a.y - sp.ay + sp.canvas.height;
    };
    for (const p of this.props) {
      if (p.floor || !SEAT_KINDS.has(p.kind)) continue;
      if (!inside(p.x, p.y, p.fw, p.fh) && !spriteHit(p.x, p.y, p.fw, p.fh, p.kind, !!p.def.houseTint)) continue;
      return {
        x: inside(p.x, p.y, p.fw, p.fh) ? t!.x : Math.floor(p.x + p.fw / 2),
        y: inside(p.x, p.y, p.fw, p.fh) ? t!.y : Math.floor(p.y + p.fh / 2),
      };
    }
    if (this.def.home) {
      for (const pl of S.save.placed) {
        const f = furnitureById(pl.itemId);
        if (!SEAT_KINDS.has(f.sprite)) continue;
        if (!inside(pl.x, pl.y, f.fw, f.fh) && !spriteHit(pl.x, pl.y, f.fw, f.fh, f.sprite, !!f.houseTint)) continue;
        return {
          x: inside(pl.x, pl.y, f.fw, f.fh) ? t!.x : Math.floor(pl.x + f.fw / 2),
          y: inside(pl.x, pl.y, f.fw, f.fh) ? t!.y : Math.floor(pl.y + f.fh / 2),
        };
      }
    }
    return null;
  }

  private goSit(seat: { x: number; y: number }): void {
    const sit = (): void => this.sitAt(seat.x, seat.y, false);
    const res = findPathToAdjacent(this.def.w, this.def.h, this.blocked, this.nearestTile(), [seat]);
    if (res && res.path.length) this.setPath(res.path, sit);
    else sit();
  }

  // ---------------------------------------------------------- MULTIPLAYER (JOGADORES REMOTOS)

  netSnapshot(players: NetPlayer[]): void {
    const prev = new Map(this.remote.map((r) => [r.id, r]));
    this.remote = players.map((p) => {
      const old = prev.get(p.id);
      return {
        ...p,
        rx: old ? old.rx : p.x,
        ry: old ? old.ry : p.y,
        bubble: old ? old.bubble : null,
        emoteId: old ? old.emoteId : null,
        emoteT: old ? old.emoteT : 0,
        sit: p.sit || null,
      };
    });
  }

  netJoin(p: NetPlayer): void {
    if (this.remote.some((r) => r.id === p.id)) return;
    this.remote.push({
      ...p, rx: p.x, ry: p.y, bubble: null, emoteId: null, emoteT: 0, sit: p.sit || null,
    });
  }

  netLeave(id: string): void {
    this.remote = this.remote.filter((r) => r.id !== id);
  }

  netMove(id: string, x: number, y: number, dir: Dir): void {
    const r = this.remote.find((p) => p.id === id);
    if (!r) return;
    r.x = x;
    r.y = y;
    r.dir = dir;
    r.sit = null;
  }

  netChat(id: string, text: string): void {
    const r = this.remote.find((p) => p.id === id);
    if (r) r.bubble = { text: text.slice(0, 90), t: 4.6, dur: 4.6 };
  }

  netEmote(id: string, emote: EmoteId): void {
    const r = this.remote.find((p) => p.id === id);
    if (!r || emote === 'sit' || !EMOTE_MS[emote]) return;
    r.emoteId = emote;
    r.emoteT = EMOTE_MS[emote];
  }

  netSit(id: string, sit: { x: number; y: number } | null): void {
    const r = this.remote.find((p) => p.id === id);
    if (!r) return;
    r.sit = sit;
    if (sit) {
      r.x = sit.x;
      r.y = sit.y;
      r.rx = sit.x;
      r.ry = sit.y;
      r.emoteId = null;
      r.emoteT = 0;
    }
  }

  netPet(id: string, pet: string): void {
    const r = this.remote.find((p) => p.id === id);
    if (r) r.pet = pet;
  }

  netLook(id: string, look: AvatarLook, house: number): void {
    const r = this.remote.find((p) => p.id === id);
    if (r) {
      r.look = look;
      r.house = house;
    }
  }

  /** Assento sob um clique em prop/placed (cadeira, poltrona, banco). */
  private seatForClick(p: { x: number; y: number; fw: number; fh: number }, sx: number, sy: number): { x: number; y: number } {
    const t = this.tileAt(sx, sy);
    const inside = !!t && t.x >= p.x && t.x < p.x + p.fw && t.y >= p.y && t.y < p.y + p.fh;
    return inside
      ? { x: t!.x, y: t!.y }
      : { x: Math.floor(p.x + p.fw / 2), y: Math.floor(p.y + p.fh / 2) };
  }

  startPlacement(itemId: string): void {
    const f = furnitureById(itemId);
    const { def } = this;
    const t = this.nearestTile();
    const x = Math.max(0, Math.min(def.w - f.fw, Math.floor(t.x + 1 - f.fw / 2)));
    const y = Math.max(0, Math.min(def.h - f.fh, Math.floor(t.y + 1 - f.fh / 2)));
    this.arrange = false;
    this.place = { itemId, x, y, valid: false };
    this.place.valid = S.canPlaceFurniture(itemId, x, y, this.placementBlocked(), def.w, def.h);
    this.path = [];
    this.onArrive = null;
    this.moving = false;
    this.phase = 0;
    this.cursor = 'crosshair';
    this.applyCursor();
  }

  cancelPlacement(): void {
    if (!this.place) return;
    this.place = null;
    this.cursor = 'default';
    this.applyCursor();
    this.handlers.onPlaceEnd();
  }

  setArrange(on: boolean): void {
    this.arrange = on;
    if (on) {
      this.place = null;
      this.path = [];
      this.onArrive = null;
      this.moving = false;
      this.phase = 0;
    }
    this.hoverHit = null;
    this.cursor = on ? 'pointer' : 'default';
    this.applyCursor();
  }

  private commitPlace(): void {
    const pl = this.place;
    if (!pl) return;
    if (!pl.valid) {
      audio.sfx('error');
      return;
    }
    const f = furnitureById(pl.itemId);
    const item = S.placeItem(pl.itemId, pl.x, pl.y);
    if (!item) {
      audio.sfx('error');
      return;
    }
    audio.sfx('coin');
    this.handlers.onMessage(`${f.name} colocado!`, 'good');
    if (S.inventoryCount(pl.itemId) <= 0) {
      this.place = null;
      this.cursor = 'default';
      this.applyCursor();
      this.handlers.onPlaceEnd();
    } else {
      pl.valid = S.canPlaceFurniture(pl.itemId, pl.x, pl.y, this.placementBlocked(), this.def.w, this.def.h);
    }
  }

  private pickup(uid: number): void {
    const itemId = S.pickupPlaced(uid);
    if (!itemId) return;
    audio.sfx('flip');
    this.handlers.onMessage(`${furnitureById(itemId).name} guardado no inventário.`, 'good');
    this.hoverHit = null;
  }

  // ---------------------------------------------------------- PONTEIRO

  private applyCursor(): void {
    this.canvas.style.cursor = this.cursor;
  }

  private updateGhost(sx: number, sy: number): void {
    const pl = this.place;
    if (!pl) return;
    const f = furnitureById(pl.itemId);
    const { def } = this;
    const g = screenToGrid(this.ox, this.oy, sx, sy);
    pl.x = Math.max(0, Math.min(def.w - f.fw, Math.floor(g.x - f.fw / 2 + 0.5)));
    pl.y = Math.max(0, Math.min(def.h - f.fh, Math.floor(g.y - f.fh / 2 + 0.5)));
    pl.valid = S.canPlaceFurniture(pl.itemId, pl.x, pl.y, this.placementBlocked(), def.w, def.h);
  }

  private hitItemBox(x: number, y: number, fw: number, fh: number, sprite: string, house: number, sx: number, sy: number): boolean {
    if (sprite === 'tapete') {
      const t = this.tileAt(sx, sy);
      return !!t && t.x >= x && t.x < x + fw && t.y >= y && t.y < y + fh;
    }
    const f = furnitureById(sprite);
    const sp = getPropSprite(sprite, { variant: 0, house: house >= 0 ? house : undefined });
    void f;
    const a = isoPoint(this.ox, this.oy, x + fw / 2, y + fh / 2);
    if (sx >= a.x - sp.ax + 3 && sx <= a.x - sp.ax + sp.canvas.width - 3 && sy >= a.y - sp.ay + 3 && sy <= a.y - sp.ay + sp.canvas.height) return true;
    const t = this.tileAt(sx, sy);
    return !!t && t.x >= x && t.x < x + fw && t.y >= y && t.y < y + fh;
  }

  private exitLabel(e: ExitDef): { text: string; rect: { x: number; y: number; w: number; h: number } } {
    const c = isoPoint(this.ox, this.oy, e.x + 0.5, e.y + 0.5);
    const text = `${EXIT_ICON[e.icon || 'door'] || '🚪'} ${e.label}`;
    return { text, rect: this.layoutChip(text, c.x, c.y - 26, 9.5) };
  }

  private layoutChip(text: string, cx: number, cy: number, size = 9.5): { x: number; y: number; w: number; h: number } {
    const tw = measureText(this.measureCtx, text, size, 700);
    const w = Math.round(tw) + 12;
    const h = Math.round(size) + 7;
    const x = Math.round(Math.max(4, Math.min(this.viewW - w - 4, cx - w / 2)));
    const y = Math.round(Math.max(30, Math.min(360 - h - 48, cy - h / 2)));
    return { x, y, w, h };
  }

  private hitTest(sx: number, sy: number, mode: 'normal' | 'arrange' = 'normal'): Hit | null {
    const { ox, oy, def } = this;
    if (mode === 'arrange') {
      if (!def.home) return null;
      const placed = S.save.placed;
      for (let k = placed.length - 1; k >= 0; k--) {
        const pl = placed[k];
        const f = furnitureById(pl.itemId);
        if (this.hitItemBox(pl.x, pl.y, f.fw, f.fh, f.sprite, f.houseTint ? this.house : -1, sx, sy)) {
          return { type: 'placed', uid: pl.uid };
        }
      }
      return null;
    }
    // NPCs mais a frente primeiro
    const order = this.npcs.map((n, i) => ({ n, i })).sort((a, b) => (b.n.px + b.n.py) - (a.n.px + a.n.py));
    for (const { n, i } of order) {
      const p = isoPoint(ox, oy, n.px, n.py);
      if (sx >= p.x - 17 && sx <= p.x + 17 && sy >= p.y - AV_H + 4 && sy <= p.y + 8) return { type: 'npc', i };
    }
    // objetos com acao
    const act = this.props.map((p, i) => ({ p, i })).filter((o) => o.p.action && !o.p.floor).sort((a, b) => b.p.depth - a.p.depth);
    for (const { p, i } of act) {
      const a = isoPoint(ox, oy, p.x + p.fw / 2, p.y + p.fh / 2);
      const sp = p.sprite!;
      if (sx >= a.x - sp.ax + 4 && sx <= a.x - sp.ax + sp.canvas.width - 4 && sy >= a.y - sp.ay + 4 && sy <= a.y - sp.ay + sp.canvas.height) {
        return { type: 'prop', i };
      }
      const t = this.tileAt(sx, sy);
      if (t && t.x >= p.x && t.x < p.x + p.fw && t.y >= p.y && t.y < p.y + p.fh) return { type: 'prop', i };
    }
    // saidas (rotulo ou tile)
    for (const e of def.exits) {
      const r = this.exitLabel(e).rect;
      if (sx >= r.x && sx <= r.x + r.w && sy >= r.y && sy <= r.y + r.h) return { type: 'exit', exit: e };
    }
    const t = this.tileAt(sx, sy);
    if (t) {
      for (const e of def.exits) if (e.x === t.x && e.y === t.y) return { type: 'exit', exit: e };
    }
    // jogador
    const pp = isoPoint(ox, oy, this.px, this.py);
    if (sx >= pp.x - 17 && sx <= pp.x + 17 && sy >= pp.y - AV_H + 4 && sy <= pp.y + 8) return { type: 'player' };
    return null;
  }

  onMove(sx: number, sy: number): void {
    if (this.place) {
      this.updateGhost(sx, sy);
      this.cursor = 'crosshair';
      this.applyCursor();
      return;
    }
    if (this.arrange) {
      this.hoverHit = this.hitTest(sx, sy, 'arrange');
      this.cursor = this.hoverHit ? 'pointer' : 'default';
      this.applyCursor();
      return;
    }
    this.hoverHit = this.hitTest(sx, sy, 'normal');
    this.cursor = this.hoverHit && this.hoverHit.type !== 'player' ? 'pointer' : 'default';
    this.applyCursor();
  }

  onLeave(): void {
    this.hoverHit = null;
    if (!this.place) {
      this.cursor = 'default';
      this.applyCursor();
    }
  }

  onDown(sx: number, sy: number): void {
    audio.unlock();
    if (this.place) {
      this.updateGhost(sx, sy);
      this.commitPlace();
      return;
    }
    if (this.arrange) {
      const hit = this.hitTest(sx, sy, 'arrange');
      if (hit && hit.type === 'placed') this.pickup(hit.uid);
      return;
    }
    const hit = this.hitTest(sx, sy, 'normal');
    if (!hit) {
      const seat = this.seatHit(sx, sy);
      if (seat) {
        this.goSit(seat);
        return;
      }
      const t = this.tileAt(sx, sy);
      if (!t) return;
      if (this.blocked[idx(this.def.w, t.x, t.y)]) return;
      const path = findPath(this.def.w, this.def.h, this.blocked, this.nearestTile(), t);
      if (path) this.setPath(path);
      return;
    }
    if (hit.type === 'player') return;
    if (hit.type === 'npc') {
      const n = this.npcs[hit.i];
      const id = n.id;
      const open = (): void => this.handlers.onDialogue(id);
      const res = findPathToAdjacent(this.def.w, this.def.h, this.blocked, this.nearestTile(), [{ x: Math.floor(n.px), y: Math.floor(n.py) }]);
      if (res && res.path.length) this.setPath(res.path, open);
      else open();
      return;
    }
    if (hit.type === 'prop') {
      const p = this.props[hit.i];
      if (SEAT_KINDS.has(p.kind)) {
        this.goSit(this.seatForClick(p, sx, sy));
        return;
      }
      const action = p.action || '';
      const go = (): void => this.handlers.onAction(action);
      const targets: Tile[] = [];
      for (let dy = 0; dy < p.fh; dy++) for (let dx = 0; dx < p.fw; dx++) targets.push({ x: p.x + dx, y: p.y + dy });
      const res = findPathToAdjacent(this.def.w, this.def.h, this.blocked, this.nearestTile(), targets);
      if (res && res.path.length) this.setPath(res.path, go);
      else go();
      return;
    }
    if (hit.type === 'placed') {
      const pl = S.save.placed.find((x) => x.uid === hit.uid);
      const f = pl ? furnitureById(pl.itemId) : null;
      if (pl && f && SEAT_KINDS.has(f.sprite)) {
        this.goSit(this.seatForClick({ x: pl.x, y: pl.y, fw: f.fw, fh: f.fh }, sx, sy));
      }
      return;
    }
    if (hit.type === 'exit') {
      const ex = hit.exit;
      const go = (): void => this.handlers.onExit(ex);
      const path = findPath(this.def.w, this.def.h, this.blocked, this.nearestTile(), { x: ex.x, y: ex.y });
      if (path && path.length) this.setPath(path, go);
      else go();
    }
  }

  // ---------------------------------------------------------- ATUALIZACAO

  private npcBlocked(self: NpcState): boolean[] {
    const { def } = this;
    const b = this.blocked.slice();
    for (const e of def.exits) b[idx(def.w, e.x, e.y)] = true;
    const pt = this.nearestTile();
    b[idx(def.w, pt.x, pt.y)] = true;
    for (const other of this.npcs) {
      if (other === self) continue;
      const ox = Math.max(0, Math.min(def.w - 1, Math.floor(other.px)));
      const oy = Math.max(0, Math.min(def.h - 1, Math.floor(other.py)));
      b[idx(def.w, ox, oy)] = true;
    }
    if (def.home) {
      for (const pl of S.save.placed) {
        const f = furnitureById(pl.itemId);
        if (!f.solid) continue;
        for (let dy = 0; dy < f.fh; dy++) {
          for (let dx = 0; dx < f.fw; dx++) {
            const x = pl.x + dx;
            const y = pl.y + dy;
            if (x >= 0 && y >= 0 && x < def.w && y < def.h) b[idx(def.w, x, y)] = true;
          }
        }
      }
    }
    return b;
  }

  private updateNpc(n: NpcState, dt: number): void {
    if (n.bubble) {
      n.bubble.t -= dt;
      if (n.bubble.t <= 0) n.bubble = null;
    }
    n.ambientT -= dt;
    if (n.ambientT <= 0) {
      n.ambientT = 13 + Math.random() * 17;
      if (!n.bubble && n.info.ambient.length) {
        const line = n.info.ambient[Math.floor(Math.random() * n.info.ambient.length)];
        n.bubble = { text: line, t: 3.8, dur: 3.8 };
      }
    }
    if (n.path.length) {
      const next = n.path[0];
      const gx = next.x + 0.5;
      const gy = next.y + 0.5;
      const dx = gx - n.px;
      const dy = gy - n.py;
      const d = Math.hypot(dx, dy);
      const step = NPC_SPEED * dt;
      if (d <= step) {
        n.px = gx;
        n.py = gy;
        n.path.shift();
        if (!n.path.length) n.waitT = 1.8 + Math.random() * 3.6;
      } else {
        n.px += (dx / d) * step;
        n.py += (dy / d) * step;
        n.facing = dirFromDelta(dx, dy, n.facing);
      }
      n.walkT += dt;
      return;
    }
    n.walkT = 0;
    if (n.radius > 0) {
      n.waitT -= dt;
      if (n.waitT > 0) return;
      const { def } = this;
      const hx = Math.floor(n.homeX);
      const hy = Math.floor(n.homeY);
      const cx = Math.floor(n.px);
      const cy = Math.floor(n.py);
      const r = Math.ceil(n.radius);
      const targets: Tile[] = [];
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const tx = hx + dx;
          const ty = hy + dy;
          if (tx === cx && ty === cy) continue;
          if (tx < 0 || ty < 0 || tx >= def.w || ty >= def.h) continue;
          if (Math.hypot(tx - n.homeX, ty - n.homeY) > n.radius + 0.01) continue;
          targets.push({ x: tx, y: ty });
        }
      }
      const b = this.npcBlocked(n);
      let moved = false;
      for (let tries = 0; tries < 4 && targets.length; tries++) {
        const k = Math.floor(Math.random() * targets.length);
        const t = targets.splice(k, 1)[0];
        if (b[idx(def.w, t.x, t.y)]) continue;
        const path = findPath(def.w, def.h, b, { x: cx, y: cy }, t);
        if (path && path.length) {
          n.path = path.slice(0, 5);
          moved = true;
          break;
        }
      }
      n.waitT = moved ? 0 : 0.9;
    } else {
      const dx = this.px - n.px;
      const dy = this.py - n.py;
      if (Math.hypot(dx, dy) < 2.5) n.facing = dirFromDelta(dx, dy, n.facing);
    }
  }

  private sendNetMove(dt: number, force: boolean): void {
    this.netT += dt;
    if (!force && this.netT < 0.12) return;
    this.netT = 0;
    this.handlers.onNet?.('move', {
      x: Math.round(this.px * 100) / 100,
      y: Math.round(this.py * 100) / 100,
      dir: this.facing,
    });
  }

  private updatePet(dt: number): void {
    const [fx, fy] = dirVec(this.facing);
    const tx = Math.max(0.15, Math.min(this.def.w - 0.15, this.px - fx * 0.42));
    const ty = Math.max(0.15, Math.min(this.def.h - 0.15, this.py - fy * 0.42));
    const k = Math.min(1, dt * (this.moving ? 6 : 2.5));
    this.petX += (tx - this.petX) * k;
    this.petY += (ty - this.petY) * k;
  }

  update(dt: number): void {
    if (this.pBubble) {
      this.pBubble.t -= dt;
      if (this.pBubble.t <= 0) this.pBubble = null;
    }
    if (this.emoteT > 0) {
      this.emoteT -= dt;
      if (this.emoteT <= 0) this.emoteId = null;
    }
    for (const n of this.npcs) this.updateNpc(n, dt);
    for (const r of this.remote) {
      if (r.bubble) {
        r.bubble.t -= dt;
        if (r.bubble.t <= 0) r.bubble = null;
      }
      if (r.emoteT > 0) {
        r.emoteT -= dt;
        if (r.emoteT <= 0) r.emoteId = null;
      }
      if (!r.sit) {
        const k = Math.min(1, dt * 10);
        r.rx += (r.x - r.rx) * k;
        r.ry += (r.y - r.ry) * k;
      }
    }
    this.updatePet(dt);
    if (!this.path.length) {
      this.moving = false;
      this.phase = 0;
      return;
    }
    const next = this.path[0];
    const gx = next.x + 0.5;
    const gy = next.y + 0.5;
    const dx = gx - this.px;
    const dy = gy - this.py;
    const d = Math.hypot(dx, dy);
    const step = PLAYER_SPEED * dt;
    this.stepSfx -= dt;
    if (this.stepSfx <= 0) {
      audio.sfx('step');
      this.stepSfx = 0.27;
    }
    if (d <= step) {
      this.px = gx;
      this.py = gy;
      this.path.shift();
      if (!this.path.length) {
        this.moving = false;
        this.phase = 0;
        this.sendNetMove(0, true);
        const cb = this.onArrive;
        this.onArrive = null;
        if (cb) cb();
        this.handlers.onWalk?.();
      } else {
        this.sendNetMove(dt, false);
      }
    } else {
      const vx = dx / d;
      const vy = dy / d;
      this.px += vx * step;
      this.py += vy * step;
      this.facing = dirFromDelta(vx, vy, this.facing);
      this.walkT += dt;
      this.phase = 1 + (Math.floor(this.walkT * 9) % 4);
      this.sendNetMove(dt, false);
    }
  }

  // ---------------------------------------------------------- DESENHO

  private drawChipAt(
    g: CanvasRenderingContext2D, text: string, r: { x: number; y: number; w: number; h: number },
    border: string, fill: string, ink: string, size: number, alphaMul = 1,
  ): void {
    g.save();
    g.globalAlpha = alphaMul;
    roundRectPath(g, r.x + 1, r.y + 1, r.w, r.h, 4);
    g.fillStyle = 'rgba(0, 0, 0, 0.35)';
    g.fill();
    roundRectPath(g, r.x, r.y, r.w, r.h, 4);
    g.fillStyle = fill;
    g.fill();
    g.strokeStyle = border;
    g.lineWidth = 1.5;
    g.stroke();
    cText(g, text, r.x + r.w / 2, r.y + r.h / 2 + 0.5, size, ink, 'center', 'middle', 700);
    g.restore();
  }

  private drawShadow(g: CanvasRenderingContext2D, x: number, y: number): void {
    g.fillStyle = 'rgba(0, 0, 0, 0.3)';
    g.beginPath();
    g.ellipse(Math.round(x), Math.round(y), 14, 5, 0, 0, Math.PI * 2);
    g.fill();
  }

  private drawPet(g: CanvasRenderingContext2D, petId: string, gx: number, gy: number, dir: Dir, moving: boolean, time: number): void {
    if (!petId) return;
    const p = isoPoint(this.ox, this.oy, gx, gy);
    g.fillStyle = 'rgba(0,0,0,0.25)';
    g.beginPath();
    g.ellipse(Math.round(p.x), Math.round(p.y), 7, 3, 0, 0, Math.PI * 2);
    g.fill();
    const phase = moving ? 1 + (Math.floor(time * 8) % 2) : 0;
    g.drawImage(getPetFrame(petId, dir, phase), Math.round(p.x) - PET_AX, Math.round(p.y) - PET_AY);
  }

  private drawEmoteIcon(g: CanvasRenderingContext2D, cx: number, feetY: number, id: EmoteId, time: number): void {
    const icon = EMOTE_ICON[id];
    if (!icon) return;
    const y = Math.round(feetY - AV_H - 22 + Math.sin(time * 7) * 2);
    g.save();
    g.font = '700 18px "Pixelify Sans", "Trebuchet MS", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 3;
    g.strokeStyle = 'rgba(8,12,30,0.85)';
    g.strokeText(icon, Math.round(cx), y);
    g.fillStyle = '#fff6d0';
    g.fillText(icon, Math.round(cx), y);
    g.restore();
  }

  render(g: CanvasRenderingContext2D, w: number, h: number, time: number): void {
    const { def, ox, oy } = this;
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, w, h);

    // fundo ambiente
    const bg = BG[def.ambient || ''] || ['#141c3a', '#070a18'];
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, bg[0]);
    grad.addColorStop(1, bg[1]);
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);

    // cena estatica (piso + paredes + tapetes fixos)
    g.drawImage(this.staticCanvas, this.staticLeft, this.staticTop);

    // tochas
    for (const t of this.torches) {
      const fl = 0.5 + 0.5 * Math.sin(time * 7 + t.seed);
      drawGlow(g, t.x, t.y, 46, '#ffb54a', 0.2 + fl * 0.08);
    }

    // placar das casas (ampulhetas)
    if (this.placar) {
      for (let i = 0; i < 4; i++) {
        drawHourglassFill(g, this.placar.x, this.placar.y - 33, i, S.save.housePoints[i] / GOAL_POINTS);
      }
    }

    // tapetes colocados na Sala Comunal
    if (def.home) {
      for (const pl of S.save.placed) {
        const f = furnitureById(pl.itemId);
        if (f.sprite === 'tapete') drawRug(g, ox, oy, pl.x, pl.y, f.fw, f.fh, this.house);
      }
    }

    // tiles de saida (chao)
    for (const e of def.exits) {
      const p0 = isoPoint(ox, oy, e.x, e.y);
      const p1 = isoPoint(ox, oy, e.x + 1, e.y);
      const p2 = isoPoint(ox, oy, e.x + 1, e.y + 1);
      const p3 = isoPoint(ox, oy, e.x, e.y + 1);
      const pulse = 0.5 + 0.5 * Math.sin(time * 3.2 + e.x * 1.7 + e.y * 0.9);
      g.beginPath();
      g.moveTo(p0.x, p0.y);
      g.lineTo(p1.x, p1.y);
      g.lineTo(p2.x, p2.y);
      g.lineTo(p3.x, p3.y);
      g.closePath();
      g.fillStyle = alpha(e.color, 0.2 + pulse * 0.13);
      g.fill();
      g.strokeStyle = alpha(e.color, 0.9);
      g.lineWidth = 2;
      g.stroke();
      g.beginPath();
      g.moveTo((p0.x + p2.x) / 2, (p0.y + p2.y) / 2);
      g.lineTo((p1.x + p3.x) / 2, (p1.y + p3.y) / 2);
      g.strokeStyle = alpha(e.color, 0.35 + pulse * 0.2);
      g.lineWidth = 1.5;
      g.stroke();
    }

    // destaque de espaco ocupado no modo arrumar
    if (this.arrange && this.hoverHit && this.hoverHit.type === 'placed') {
      const pl = S.save.placed.find((p) => p.uid === (this.hoverHit as { uid: number }).uid);
      if (pl) {
        const f = furnitureById(pl.itemId);
        for (let dy = 0; dy < f.fh; dy++) {
          for (let dx = 0; dx < f.fw; dx++) {
            this.drawTileDiamond(g, pl.x + dx, pl.y + dy, 'rgba(255, 215, 102, 0.28)', '#ffd766');
          }
        }
      }
    }

    // celulas do modo colocar
    if (this.place) {
      const pl = this.place;
      const f = furnitureById(pl.itemId);
      for (let dy = 0; dy < f.fh; dy++) {
        for (let dx = 0; dx < f.fw; dx++) {
          this.drawTileDiamond(
            g, pl.x + dx, pl.y + dy,
            pl.valid ? 'rgba(79, 208, 106, 0.34)' : 'rgba(224, 72, 72, 0.36)',
            pl.valid ? '#8af0a0' : '#ff9a8f',
          );
        }
      }
    }

    // entidades ordenadas por profundidade
    const ents: Ent[] = [];
    for (let i = 0; i < this.props.length; i++) {
      const p = this.props[i];
      if (!p.floor) ents.push({ depth: p.depth, type: 'prop', i });
    }
    if (def.home) {
      const placed = S.save.placed;
      for (let i = 0; i < placed.length; i++) {
        const f = furnitureById(placed[i].itemId);
        if (f.sprite === 'tapete') continue;
        ents.push({ depth: placed[i].x + f.fw / 2 + placed[i].y + f.fh / 2, type: 'placed', i });
      }
    }
    for (let i = 0; i < this.npcs.length; i++) ents.push({ depth: this.npcs[i].px + this.npcs[i].py, type: 'npc', i });
    for (let i = 0; i < this.remote.length; i++) {
      const r = this.remote[i];
      ents.push({ depth: r.rx + r.ry, type: 'remote', i });
    }
    ents.push({
      depth: this.px + this.py + (this.sitting && !this.sitting.floor ? 0.06 : 0),
      type: 'player', i: 0,
    });
    ents.sort((a, b) => a.depth - b.depth);

    const tags: { x: number; y: number; text: string; color: string }[] = [];
    for (const e of ents) {
      if (e.type === 'prop') {
        const p = this.props[e.i];
        const a = isoPoint(ox, oy, p.x + p.fw / 2, p.y + p.fh / 2);
        const sp = p.sprite!;
        g.drawImage(sp.canvas, Math.round(a.x - sp.ax), Math.round(a.y - sp.ay));
        if (p.anim) drawPropAnim(g, p.kind, a.x, a.y, time, p.seed);
      } else if (e.type === 'placed') {
        const pl = S.save.placed[e.i];
        const f = furnitureById(pl.itemId);
        const a = isoPoint(ox, oy, pl.x + f.fw / 2, pl.y + f.fh / 2);
        const sp = getPropSprite(f.sprite, { variant: 0, house: f.houseTint ? this.house : undefined });
        g.drawImage(sp.canvas, Math.round(a.x - sp.ax), Math.round(a.y - sp.ay));
        if (propHasAnim(f.sprite)) drawPropAnim(g, f.sprite, a.x, a.y, time, pl.uid * 1.3);
      } else if (e.type === 'npc') {
        const n = this.npcs[e.i];
        const p = isoPoint(ox, oy, n.px, n.py);
        this.drawShadow(g, p.x, p.y + 1);
        const phase = n.path.length ? 1 + (Math.floor(n.walkT * 8) % 4) : 0;
        const fr = getAvatarFrame(n.look, n.facing, phase);
        g.drawImage(fr, Math.round(p.x) - AV_AX, Math.round(p.y) - AV_AY);
        tags.push({ x: p.x, y: p.y + 10, text: n.info.name, color: '#ffffff' });
      } else if (e.type === 'remote') {
        const r = this.remote[e.i];
        const p = isoPoint(ox, oy, r.rx, r.ry);
        const sitY = r.sit ? 8 : 0;
        this.drawShadow(g, p.x, p.y + 1);
        const moving = !r.sit && (Math.abs(r.x - r.rx) + Math.abs(r.y - r.ry) > 0.08);
        let phase = moving ? 1 + (Math.floor(time * 9) % 4) : 0;
        let bobX = 0;
        let bobY = 0;
        if (!moving && !r.sit && r.emoteT > 0) {
          if (r.emoteId === 'dance') {
            phase = 1 + (Math.floor(time * 8) % 4);
            bobX = Math.round(Math.sin(time * 10) * 3);
          } else {
            bobY = Math.round(Math.sin(time * 14) * 1.5);
          }
        }
        const fr = getAvatarFrame(r.look, r.dir, phase);
        g.drawImage(fr, Math.round(p.x) - AV_AX + bobX, Math.round(p.y) - AV_AY - sitY + bobY);
        this.drawPet(g, r.pet, r.rx - 0.42, r.ry - 0.42, r.dir, moving, time);
        tags.push({ x: p.x, y: p.y + 10, text: r.name, color: '#bfe3ff' });
      } else {
        const p = isoPoint(ox, oy, this.px, this.py);
        const sitY = this.sitting ? (this.sitting.floor ? 2 : 8) : 0;
        let phase = this.phase;
        let bobX = 0;
        let bobY = 0;
        if (!this.moving && !this.sitting && this.emoteT > 0) {
          if (this.emoteId === 'dance') {
            phase = 1 + (Math.floor(time * 8) % 4);
            bobX = Math.round(Math.sin(time * 10) * 3);
          } else {
            bobY = Math.round(Math.sin(time * 14) * 1.5);
          }
        }
        this.drawShadow(g, p.x, p.y + 1);
        const fr = getAvatarFrame(S.save.look, this.facing, phase);
        g.drawImage(fr, Math.round(p.x) - AV_AX + bobX, Math.round(p.y) - AV_AY - sitY + bobY);
        this.drawPet(g, S.save.pet, this.petX, this.petY, this.facing, this.moving, time);
        tags.push({ x: p.x, y: p.y + 10, text: S.save.name || 'Você', color: '#ffe9a8' });
      }
    }

    // nomes por cima de tudo (como no Habbo, nao somem atras de balcoes)
    for (const t of tags) tag(g, t.text, t.x, t.y, 9.5, t.color);

    // emotes e baloes dos outros jogadores
    if (this.emoteId && this.emoteT > 0 && !this.pBubble) {
      const pp = isoPoint(ox, oy, this.px, this.py);
      const lift = this.sitting ? (this.sitting.floor ? 2 : 8) : 0;
      this.drawEmoteIcon(g, pp.x, pp.y - lift, this.emoteId, time);
    }
    for (const r of this.remote) {
      const p = isoPoint(ox, oy, r.rx, r.ry);
      const lift = r.sit ? 8 : 0;
      if (r.bubble) drawBubble(g, p.x, p.y - lift, r.bubble.text, r.bubble.t / 0.45, this.viewW);
      else if (r.emoteId && r.emoteT > 0) this.drawEmoteIcon(g, p.x, p.y - lift, r.emoteId, time);
    }

    // rotulos de objetos com acao (balcoes ficam sem placa: o nome do vendedor ja identifica a loja)
    for (const p of this.props) {
      if (!p.action || p.kind === 'balcao') continue;
      const a = isoPoint(ox, oy, p.x + p.fw / 2, p.y + p.fh / 2);
      const sp = p.sprite!;
      const bob = Math.sin(time * 2.4 + p.seed) * 1.5;
      const text = `${ACTION_ICON[p.action] || '✨'} ${p.name || 'Interagir'}`;
      const r = this.layoutChip(text, a.x, a.y - sp.ay - 4 + bob, 9.5);
      this.drawChipAt(g, text, r, '#ffd766', 'rgba(12, 18, 44, 0.9)', '#fff3c8', 9.5);
    }

    // icones de acao / baloes dos NPCs
    for (let i = 0; i < this.npcs.length; i++) {
      const n = this.npcs[i];
      const p = isoPoint(ox, oy, n.px, n.py);
      if (n.bubble) {
        drawBubble(g, p.x, p.y, n.bubble.text, n.bubble.t / 0.45, this.viewW);
      } else if (n.info.action) {
        const icon = ACTION_ICON[n.info.action] || '✨';
        const bob = Math.sin(time * 3 + i * 1.3) * 2;
        const cy = Math.round(p.y - AV_H - 9 + bob);
        g.save();
        g.beginPath();
        g.arc(Math.round(p.x), cy, 10, 0, Math.PI * 2);
        g.fillStyle = 'rgba(10, 16, 40, 0.72)';
        g.fill();
        g.strokeStyle = 'rgba(255, 215, 102, 0.85)';
        g.lineWidth = 1.5;
        g.stroke();
        g.font = '700 14px "Pixelify Sans", "Trebuchet MS", sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillStyle = '#ffe08a';
        g.fillText(icon, Math.round(p.x), cy + 1);
        g.restore();
      }
    }

    // balao do jogador
    if (this.pBubble) {
      const p = isoPoint(ox, oy, this.px, this.py);
      drawBubble(g, p.x, p.y, this.pBubble.text, this.pBubble.t / 0.45, this.viewW);
    }

    // rotulos das saidas
    for (const e of def.exits) {
      const { text, rect } = this.exitLabel(e);
      this.drawChipAt(g, text, rect, e.color, 'rgba(10, 16, 40, 0.9)', '#ffffff', 9.5);
    }

    // fantasma da colocacao
    if (this.place) {
      const pl = this.place;
      const f = furnitureById(pl.itemId);
      g.save();
      g.globalAlpha = 0.72;
      if (f.sprite === 'tapete') {
        drawRug(g, ox, oy, pl.x, pl.y, f.fw, f.fh, this.house);
      } else {
        const a = isoPoint(ox, oy, pl.x + f.fw / 2, pl.y + f.fh / 2);
        const sp = getPropSprite(f.sprite, { variant: 0, house: f.houseTint ? this.house : undefined });
        g.drawImage(sp.canvas, Math.round(a.x - sp.ax), Math.round(a.y - sp.ay));
      }
      g.restore();
    }
  }

  private drawTileDiamond(g: CanvasRenderingContext2D, x: number, y: number, fill: string, stroke: string): void {
    const { ox, oy } = this;
    const p0 = isoPoint(ox, oy, x, y);
    const p1 = isoPoint(ox, oy, x + 1, y);
    const p2 = isoPoint(ox, oy, x + 1, y + 1);
    const p3 = isoPoint(ox, oy, x, y + 1);
    g.beginPath();
    g.moveTo(p0.x, p0.y);
    g.lineTo(p1.x, p1.y);
    g.lineTo(p2.x, p2.y);
    g.lineTo(p3.x, p3.y);
    g.closePath();
    g.fillStyle = fill;
    g.fill();
    g.strokeStyle = stroke;
    g.lineWidth = 1.5;
    g.stroke();
  }
}
