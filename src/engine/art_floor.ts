import { WallDecorDef, WallSide } from '../types';
import {
  Ctx,
  HOUSE_COLORS,
  alpha,
  cText,
  darken,
  fillPolyPx,
  hash,
  hexToRgb,
  lighten,
  makeCanvas,
  mix,
  pixEllipse,
  rgbToHex,
} from './pixel';
import { TH, TW, WALL_H, WALL_TRIM, WALL_FULL } from './consts';

export const WALL_CANVAS_H = WALL_TRIM + WALL_H;

// ============================================================ PISO

type FloorFn = (x: number, y: number, variant: number) => [number, number, number];

function rgbaOf(hex: string): [number, number, number] {
  return hexToRgb(hex);
}

const FLOORS: Record<string, FloorFn> = {
  stone(x, y, v) {
    const base = rgbaOf(v % 2 === 0 ? '#9892a2' : '#8f8999');
    const n = (hash(x, y, 11 + v) - 0.5) * 14;
    const moss = hash(x >> 1, y >> 1, 7 + v) > 0.965 ? -18 : 0;
    return [base[0] + n + moss * 0.4, base[1] + n + Math.abs(moss) * 0.7, base[2] + n + moss * 0.4];
  },
  stone_dark(x, y, v) {
    const base = rgbaOf(v % 2 === 0 ? '#514b60' : '#4a4458');
    const n = (hash(x, y, 23 + v) - 0.5) * 12;
    const moss = hash(x >> 2, y >> 1, 5 + v) > 0.94 ? 1 : 0;
    if (moss) return [base[0] - 6 + n, base[1] + 14 + n, base[2] - 4 + n];
    return [base[0] + n, base[1] + n, base[2] + n + 2];
  },
  checker(x, y, v) {
    const base = rgbaOf(v % 2 === 0 ? '#dccba6' : '#7d5a43');
    const n = (hash(x, y, 31 + v) - 0.5) * 10;
    return [base[0] + n, base[1] + n, base[2] + n];
  },
  wood(x, y, v) {
    const band = ((2 * y - x + 1024) >> 4) & 1;
    const base = rgbaOf(band ? '#8c5b33' : '#7f522d');
    const joint = (x + 2 * y + 64 * (v % 2)) % 64 < 2 ? -16 : 0;
    const n = (hash(x, y, 41 + v) - 0.5) * 8 + joint;
    return [base[0] + n, base[1] + n * 0.8, base[2] + n * 0.6];
  },
  wood_dark(x, y, v) {
    const band = ((2 * y - x + 1024) >> 4) & 1;
    const base = rgbaOf(band ? '#6f4224' : '#643a1f');
    const joint = (x + 2 * y + 64 * (v % 2)) % 64 < 2 ? -14 : 0;
    const n = (hash(x, y, 43 + v) - 0.5) * 7 + joint;
    return [base[0] + n, base[1] + n * 0.8, base[2] + n * 0.6];
  },
  grass(x, y, v) {
    const base = rgbaOf(v % 2 === 0 ? '#4f9c3f' : '#438c36');
    const n = (hash(x, y, 53 + v) - 0.5) * 16;
    const blade = hash(x >> 1, y, 59 + v) > 0.93 ? 16 : 0;
    return [base[0] + n + blade * 0.5, base[1] + n + blade, base[2] + n * 0.5];
  },
  cobble(x, y, v) {
    const base = rgbaOf(v % 2 === 0 ? '#b5a289' : '#a8947b');
    const n = (hash(x >> 1, y >> 1, 61 + v) - 0.5) * 18;
    return [base[0] + n, base[1] + n * 0.9, base[2] + n * 0.8];
  },
  carpet(x, y, v) {
    const base = rgbaOf(v % 2 === 0 ? '#8f2c33' : '#84272e');
    const n = (hash(x, y, 67 + v) - 0.5) * 8;
    return [base[0] + n, base[1] + n * 0.6, base[2] + n * 0.6];
  },
};

const floorCache = new Map<string, HTMLCanvasElement>();

export function getFloorTile(style: string, variant: number): HTMLCanvasElement {
  const key = style + '|' + variant;
  const cached = floorCache.get(key);
  if (cached) return cached;
  const fn = FLOORS[style] || FLOORS.stone;
  const c = makeCanvas(TW, TH);
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(TW, TH);
  const data = img.data;
  for (let y = 0; y < TH; y++) {
    const wRow = y < 16 ? 4 * y + 2 : 4 * (32 - y) - 2;
    const x0 = 32 - wRow / 2;
    for (let x = 0; x < TW; x++) {
      if (x < x0 || x >= x0 + wRow) continue;
      let [r, g, b] = fn(x, y, variant);
      // rejunte / borda do tile
      const isEdge = x === x0 || x >= x0 + wRow - 2 || y === 0 || y === 31 || (y < 16 ? x - x0 < 2 : x0 + wRow - 1 - x < 2);
      if (isEdge) {
        r *= 0.86;
        g *= 0.86;
        b *= 0.88;
      }
      const i = (y * TW + x) * 4;
      data[i] = Math.max(0, Math.min(255, Math.round(r)));
      data[i + 1] = Math.max(0, Math.min(255, Math.round(g)));
      data[i + 2] = Math.max(0, Math.min(255, Math.round(b)));
      data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  floorCache.set(key, c);
  return c;
}

// ============================================================ PAREDES

interface WallTheme {
  kind: 'brick' | 'wood' | 'plaster';
  base: string;
  mortar: string;
  trim: string;
  baseTrim: string; // rodape
  brickW: number;
  brickH: number;
  moss?: boolean;
}

function wallTheme(style: string, house: number): WallTheme {
  if (style === 'stone') {
    return { kind: 'brick', base: '#9790a2', mortar: '#7b7488', trim: '#bdb6c9', baseTrim: '#4c3a2e', brickW: 28, brickH: 15 };
  }
  if (style === 'stone_dark') {
    return { kind: 'brick', base: '#4f4962', mortar: '#3a3549', trim: '#68617c', baseTrim: '#2c2838', brickW: 28, brickH: 15, moss: true };
  }
  if (style === 'tower') {
    return { kind: 'brick', base: '#a79a9e', mortar: '#887b84', trim: '#c9bcc0', baseTrim: '#4c3a2e', brickW: 26, brickH: 14 };
  }
  if (style === 'brick') {
    return { kind: 'brick', base: '#bda384', mortar: '#9b8163', trim: '#d8c1a0', baseTrim: '#5d4530', brickW: 22, brickH: 11 };
  }
  if (style === 'wood') {
    return { kind: 'wood', base: '#7c5130', mortar: '#5c3a20', trim: '#9b6c42', baseTrim: '#49301b', brickW: 10, brickH: 0 };
  }
  if (style === 'stadium') {
    return { kind: 'wood', base: '#a23a36', mortar: '#7a2826', trim: '#e0b030', baseTrim: '#5b3a22', brickW: 32, brickH: 0 };
  }
  if (style === 'comunal') {
    return { kind: 'plaster', base: '#d9cbb0', mortar: '#b9a98c', trim: '#6b4426', baseTrim: '#5b3a22', brickW: 32, brickH: 0 };
  }
  // fallback
  return { kind: 'brick', base: '#9790a2', mortar: '#7b7488', trim: '#bdb6c9', baseTrim: '#4c3a2e', brickW: 28, brickH: 15 };
}

const wallCache = new Map<string, HTMLCanvasElement>();

export function makeWallCanvas(style: string, lengthPx: number, house = 0): HTMLCanvasElement {
  const key = style + '|' + lengthPx + '|' + house;
  const cached = wallCache.get(key);
  if (cached) return cached;
  const th = wallTheme(style, house);
  const W = lengthPx;
  const H = WALL_CANVAS_H;
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d')!;
  const R = (x: number, y: number, w: number, h: number, col: string): void => {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };

  // corpo
  const bodyTop = WALL_TRIM;
  const bodyBottom = H - 6;
  if (th.kind === 'brick') {
    R(0, bodyTop, W, H - bodyTop, th.mortar);
    let row = 0;
    for (let y = bodyTop; y < bodyBottom; y += th.brickH, row++) {
      const off = row % 2 === 0 ? 0 : Math.floor(th.brickW / 2);
      for (let x = -off; x < W; x += th.brickW) {
        const hv = hash(Math.floor(x / th.brickW), row, 3 + house);
        const shade = 0.9 + hv * 0.2;
        const [r, g, b] = hexToRgb(th.base);
        let col = rgbToHex(r * shade, g * shade, b * shade);
        if (th.moss && hash(Math.floor(x / th.brickW), row, 17) > 0.78) col = mix(col, '#4f7a52', 0.35);
        const bx = x + 1;
        const bw = th.brickW - 2;
        const bh = Math.min(th.brickH - 2, bodyBottom - y - 1);
        R(bx, y + 1, bw, bh, col);
        R(bx, y + 1, bw, 1, lighten(col, 0.12));
        if (th.moss && hash(Math.floor(x / th.brickW), row, 29) > 0.86) {
          R(bx + 3, y + bh - 2, 5, 2, '#3f6a4a');
          R(bx + bw - 8, y + 2, 4, 1, '#5d8a5c');
        }
      }
    }
  } else if (th.kind === 'wood') {
    R(0, bodyTop, W, H - bodyTop, th.base);
    for (let x = 0; x < W; x += th.brickW) {
      const hv = hash(x, 1, 9 + house);
      const col = mix(th.base, hv > 0.5 ? '#ffffff' : '#000000', hv > 0.5 ? 0.05 : 0.08);
      R(x, bodyTop, th.brickW, H - bodyTop, col);
      R(x, bodyTop, 2, H - bodyTop, th.mortar);
      R(x + 2, bodyTop, 1, H - bodyTop, alpha('#ffffff', 0.07));
      // pregos
      R(x + 5, bodyTop + 12, 1, 1, darken(th.mortar, 0.2));
      R(x + th.brickW - 6, bodyTop + 50, 1, 1, darken(th.mortar, 0.2));
    }
  } else {
    // reboco (comunal)
    const hc = HOUSE_COLORS[house] || HOUSE_COLORS[0];
    R(0, bodyTop, W, H - bodyTop, th.base);
    // ruido suave
    for (let i = 0; i < Math.floor(W * 0.7); i++) {
      const x = Math.floor(hash(i, 1, 4) * W);
      const y = bodyTop + Math.floor(hash(i, 2, 4) * (bodyBottom - bodyTop));
      R(x, y, 1, 1, hash(i, 3, 4) > 0.5 ? lighten(th.base, 0.12) : darken(th.base, 0.07));
    }
    // painel inferior com a cor da casa
    R(0, 58, W, bodyBottom - 58, hc.main);
    R(0, 58, W, 2, lighten(hc.main, 0.22));
    R(0, 60, W, 2, darken(hc.main, 0.25));
    for (let x = 0; x < W; x += 16) R(x, 62, 1, bodyBottom - 62, darken(hc.main, 0.22));
    // vigas de madeira
    R(0, bodyTop + 4, W, 4, '#6b4426');
    R(0, bodyTop + 8, W, 1, '#4d3019');
    for (let x = 6; x < W; x += 48) {
      R(x, bodyTop, 7, 58, '#6b4426');
      R(x + 6, bodyTop, 1, 58, '#4d3019');
      R(x, bodyTop, 1, 58, '#8a5d38');
    }
    // emblema da casa entre vigas
    for (let x = 30; x < W - 12; x += 48) {
      R(x, 26, 14, 18, hc.main);
      R(x + 2, 28, 10, 14, hc.trim);
      R(x + 4, 31, 6, 8, hc.main);
      R(x + 6, 34, 2, 2, hc.trim);
    }
    R(0, bodyBottom - 2, W, 2, '#4d3019');
  }

  // topo (espessura da parede)
  R(0, 0, W, WALL_TRIM, th.trim);
  R(0, 0, W, 2, lighten(th.trim, 0.25));
  R(0, WALL_TRIM - 2, W, 2, darken(th.trim, 0.3));
  // cantos
  R(0, 0, 2, H, alpha('#000000', 0.16));
  R(W - 1, 0, 1, H, alpha('#ffffff', 0.06));

  // rodape
  R(0, H - 6, W, 6, th.baseTrim);
  R(0, H - 6, W, 1, lighten(th.baseTrim, 0.3));
  R(0, H - 1, W, 1, alpha('#000000', 0.35));

  wallCache.set(key, c);
  return c;
}

// ============================================================ DECORACAO DE PAREDE

export function decorSize(kind: string, text?: string): { w: number; h: number; above: number } {
  switch (kind) {
    case 'janela':
      return { w: 30, h: 48, above: 46 };
    case 'vitral':
      return { w: 32, h: 52, above: 48 };
    case 'estandarte':
      return { w: 22, h: 44, above: 46 };
    case 'tocha':
      return { w: 14, h: 24, above: 40 };
    case 'quadro':
      return { w: 26, h: 32, above: 42 };
    case 'placa': {
      const w = Math.max(30, (text || '').length * 5.8 + 16);
      return { w, h: 17, above: 52 };
    }
    case 'estante_poes':
      return { w: 46, h: 42, above: 44 };
    case 'estante_livros':
      return { w: 44, h: 58, above: 28 };
    case 'fachada':
      return { w: 58, h: 62, above: 31 };
    case 'placar_casas':
      return { w: 88, h: 46, above: 48 };
    default:
      return { w: 20, h: 20, above: 40 };
  }
}

function archShape(ctx: Ctx, tx: number, ty: number, w: number, h: number, color: string): void {
  // retangulo com topo arredondado (arco)
  const r = Math.floor(w / 2);
  ctx.fillStyle = color;
  for (let y = 0; y < h; y++) {
    let inset = 0;
    if (y < r) {
      const k = r - y;
      inset = Math.round(r - Math.sqrt(Math.max(0, r * r - k * k)));
    }
    ctx.fillRect(tx + inset, ty + y, w - inset * 2, 1);
  }
}

export function drawWallDecor(ctx: Ctx, d: WallDecorDef, wallLenPx: number): void {
  const sz = decorSize(d.kind, d.text);
  const w = d.w ?? sz.w;
  const h = d.h ?? sz.h;
  const above = d.above ?? sz.above;
  const cx = Math.max(w / 2 + 1, Math.min(wallLenPx - w / 2 - 1, d.u));
  const cy = WALL_CANVAS_H - above;
  const tx = Math.round(cx - w / 2);
  const ty = Math.round(cy - h / 2);
  const R = (x: number, y: number, ww: number, hh: number, c: string): void => {
    ctx.fillStyle = c;
    ctx.fillRect(tx + x, ty + y, ww, hh);
  };

  switch (d.kind) {
    case 'janela': {
      archShape(ctx, tx, ty, w, h, '#cfc7d8');
      archShape(ctx, tx + 3, ty + 3, w - 6, h - 6, '#1a2748');
      // ceu noturno em degrade + estrelas + lua
      for (let y = 3; y < h - 3; y++) {
        const t = y / h;
        const col = mix('#111a38', '#2b4480', t);
        const inset = insetForArch(w - 6, h - 6, y - 3);
        R(3 + inset, y, w - 6 - inset * 2, 1, col);
      }
      R(8, 10, 1, 1, '#fff6d8');
      R(19, 17, 1, 1, '#fff6d8');
      R(6, 24, 1, 1, '#dfe8ff');
      R(21, 30, 1, 1, '#fff6d8');
      R(9, 36, 1, 1, '#dfe8ff');
      pixEllipse(ctx, tx + 19, ty + 12, 4, 4, '#fff2c0');
      pixEllipse(ctx, tx + 21, ty + 11, 3, 3, '#1c2c56');
      // caixilhos
      R(Math.floor(w / 2) - 1, 3, 2, h - 8, '#c4bbd0');
      R(3, Math.floor(h * 0.58), w - 6, 2, '#c4bbd0');
      // peitoril
      R(-2, h - 4, w + 4, 4, '#b7aec4');
      R(-2, h - 4, w + 4, 1, '#e3dcec');
      break;
    }
    case 'vitral': {
      archShape(ctx, tx, ty, w, h, '#3a3348');
      archShape(ctx, tx + 3, ty + 3, w - 6, h - 6, '#261f35');
      const cols = ['#c8373e', '#2f66c4', '#e8b53a', '#3f9a58', '#8a48b5', '#37a6b0'];
      const gx0 = tx + 4;
      const gy0 = ty + 5;
      const gw = w - 8;
      const gh = h - 9;
      let i = 0;
      for (let y = 0; y < gh - 3; y += 6) {
        for (let x = 0; x < gw - 3; x += 6) {
          // dentro do arco?
          const yy = y + 3;
          const inset = insetForArch(gw, gh, yy);
          if (x + 3 < inset + 1 || x + 3 > gw - inset - 1) {
            i++;
            continue;
          }
          const col = cols[(i + Math.floor(x / 6)) % cols.length];
          R(4 + x, 5 + y, 5, 5, col);
          R(4 + x, 5 + y, 5, 1, lighten(col, 0.3));
          R(4 + x + 4, 5 + y, 1, 5, darken(col, 0.25));
          i++;
        }
      }
      break;
    }
    case 'estandarte': {
      const hIdx = d.variant ?? 0;
      const hc = HOUSE_COLORS[hIdx % 4];
      // haste dourada
      R(-2, 0, w + 4, 3, '#d9a933');
      R(-2, 0, w + 4, 1, '#f6d76a');
      R(-3, 0, 2, 3, '#8a6418');
      R(w + 1, 0, 2, 3, '#8a6418');
      // tecido com ponta em V
      const bx = tx + 2;
      const by = ty + 3;
      const bw = w - 4;
      const bh = h - 4;
      fillPolyPx(ctx, [[bx, by], [bx + bw, by], [bx + bw, by + bh], [bx + bw / 2, by + bh - 7], [bx, by + bh]], hc.main);
      // borda
      R(2, 4, 1, bh - 5, hc.trim);
      R(w - 3, 4, 1, bh - 5, hc.trim);
      R(2, 4, bw, 2, hc.trim);
      // sombra lateral
      R(w - 5, 4, 2, bh - 10, alpha('#000000', 0.18));
      // brilho do tecido
      R(4, 6, 1, bh - 12, alpha('#ffffff', 0.14));
      // escudo
      const sx = tx + Math.floor(w / 2) - 5;
      const sy = ty + 16;
      fillPolyPx(ctx, [[sx, sy], [sx + 10, sy], [sx + 10, sy + 9], [sx + 5, sy + 14], [sx, sy + 9]], hc.trim);
      fillPolyPx(ctx, [[sx + 2, sy + 2], [sx + 8, sy + 2], [sx + 8, sy + 8], [sx + 5, sy + 11], [sx + 2, sy + 8]], hc.main);
      // mascote simplificado
      if (hIdx % 4 === 0) {
        // leao (grifinoria)
        R(4, 5, 2, 2, '#f2c94c'); R(3, 6, 4, 3, '#f2c94c'); R(4, 9, 2, 1, '#f2c94c');
      } else if (hIdx % 4 === 1) {
        // serpente (sonserina)
        R(4, 4, 2, 2, '#cdd6dd'); R(3, 6, 3, 1, '#cdd6dd'); R(4, 7, 3, 1, '#cdd6dd'); R(5, 8, 2, 1, '#cdd6dd');
      } else if (hIdx % 4 === 2) {
        // aguia (corvina)
        R(3, 4, 4, 2, '#e0a060'); R(4, 6, 2, 3, '#e0a060'); R(2, 5, 2, 1, '#e0a060'); R(6, 5, 2, 1, '#e0a060');
      } else {
        // texugo (lufa-lufa)
        R(3, 5, 4, 4, '#f2e8d0'); R(4, 5, 2, 3, '#2a2a2e'); R(4, 9, 2, 1, '#f2e8d0');
      }
      break;
    }
    case 'tocha': {
      // suporte
      R(4, 14, 6, 3, '#39323f');
      R(6, 16, 3, 6, '#4a4152');
      R(5, 21, 5, 2, '#6b5a44');
      // chama
      R(5, 2, 5, 3, '#ff9a35');
      R(4, 4, 7, 6, '#ff8c2e');
      R(5, 9, 5, 4, '#f26a1e');
      R(6, 4, 3, 5, '#ffd75e');
      R(6, 8, 3, 2, '#ffb23e');
      R(7, 5, 1, 3, '#fff3b0');
      break;
    }
    case 'quadro': {
      const v = d.variant ?? 0;
      const bgs = ['#2f4a3a', '#3c3155', '#4b2a2a', '#2d3c55'];
      const hairCols = ['#e8e5df', '#2b1d16', '#b5651d', '#8a8a94'];
      const skinCols = ['#e8c39e', '#f0cfa8', '#d9a97c', '#e3bb95'];
      R(0, 0, w, h, '#b8872f');
      R(0, 0, w, 2, '#e8c25a');
      R(1, 1, 2, h - 2, '#8a6418');
      R(w - 2, 2, 1, h - 3, '#7a5512');
      R(3, 3, w - 6, h - 6, '#6b4a1f');
      R(4, 4, w - 8, h - 8, bgs[v % 4]);
      // brilho do vidro
      R(5, 5, w - 14, 1, alpha('#ffffff', 0.1));
      // busto
      const fx = w / 2 - 1;
      const fy = h / 2 + 1;
      pixEllipse(ctx, tx + fx, ty + fy + 9, 8, 5, '#3a2c3f');
      pixEllipse(ctx, tx + fx, ty + fy, 6, 7, skinCols[v % 4]);
      // cabelo
      const hc = hairCols[v % 4];
      R(Math.round(w / 2 - 7), Math.round(h / 2 - 8), 12, 4, hc);
      R(Math.round(w / 2 - 8), Math.round(h / 2 - 6), 3, 7, hc);
      R(Math.round(w / 2 + 4), Math.round(h / 2 - 6), 3, 7, hc);
      // olhos e boca
      R(Math.round(w / 2 - 4), Math.round(h / 2 - 1), 2, 2, '#2a1a15');
      R(Math.round(w / 2 + 1), Math.round(h / 2 - 1), 2, 2, '#2a1a15');
      R(Math.round(w / 2 - 2), Math.round(h / 2 + 4), 3, 1, '#8a4a3f');
      break;
    }
    case 'placa': {
      R(0, 0, w, h, '#5b3a22');
      R(1, 1, w - 2, h - 2, '#8a5a34');
      R(1, 1, w - 2, 1, '#b07c4c');
      R(1, h - 2, w - 2, 1, '#6a4325');
      R(3, 3, 2, 2, '#3a2618');
      R(w - 5, 3, 2, 2, '#3a2618');
      R(3, h - 5, 2, 2, '#3a2618');
      R(w - 5, h - 5, 2, 2, '#3a2618');
      cText(ctx, d.text || '', tx + w / 2, ty + h / 2 + 1, 10, '#f6e7c4', 'center', 'middle');
      break;
    }
    case 'estante_poes': {
      R(0, 0, w, h, '#3f2a1b');
      R(0, 0, w, 2, '#6b4a2f');
      R(0, h - 2, w, 2, '#6b4a2f');
      const shelfY = [12, 26, 39];
      const cols = ['#5fd07a', '#b66be0', '#e85a5a', '#5aa8e8', '#e8c04a', '#7de0c9'];
      let idx = 0;
      for (const sy of shelfY) {
        R(0, sy, w, 3, '#6b4a2f');
        R(0, sy, w, 1, '#8f6845');
        for (let x = 4; x < w - 8; x += 10) {
          const hh = 7 + (idx % 3);
          const col = cols[idx % cols.length];
          R(x, sy - hh, 6, hh, col);
          R(x, sy - hh, 6, 1, lighten(col, 0.35));
          R(x + 1, sy - hh - 2, 4, 2, '#c9a06a');
          R(x + 1, sy - hh + 3, 4, 2, alpha('#000000', 0.18));
          idx++;
        }
      }
      break;
    }
    case 'estante_livros': {
      R(0, 0, w, h, '#4a2f1b');
      R(0, 0, w, 3, '#7a4f2b');
      R(0, 0, w, 1, '#9b6c42');
      R(2, 4, 2, h - 6, '#6b4426');
      R(w - 4, 4, 2, h - 6, '#6b4426');
      const rowH = (h - 8) / 4;
      const bookCols = ['#b83a3a', '#2f7d46', '#3456b0', '#e0a030', '#7a3fa0', '#2a8f96', '#d46a9a', '#e8e2d2', '#8a5a34'];
      for (let rIdx = 0; rIdx < 4; rIdx++) {
        const baseY = 5 + (rIdx + 1) * rowH - 2;
        R(4, baseY, w - 8, 2, '#7a4f2b');
        let x = 5;
        let k = rIdx * 5;
        while (x < w - 8) {
          const bw = 3 + (k % 2);
          const bh = Math.floor(rowH) - 4 - (k % 3);
          const col = bookCols[(k * 7 + rIdx) % bookCols.length];
          if (x + bw > w - 5) break;
          R(x, baseY - bh, bw, bh, col);
          R(x, baseY - bh, bw, 1, lighten(col, 0.3));
          R(x + bw - 1, baseY - bh + 1, 1, bh - 1, darken(col, 0.25));
          if (k % 4 === 0) R(x, baseY - bh + 3, bw, 1, '#e8c25a');
          x += bw + (k % 5 === 0 ? 2 : 0);
          k++;
        }
      }
      break;
    }
    case 'fachada': {
      const v = d.variant ?? 0;
      const pal = [
        { wall: '#5d4a86', dark: '#3b2d59', a: '#f2e6c8', b: '#7a4fb0' },
        { wall: '#b0567a', dark: '#77344e', a: '#f6e7e0', b: '#2a9d8f' },
        { wall: '#3f7a52', dark: '#285137', a: '#f4e6b8', b: '#c98a2e' },
        { wall: '#3f6699', dark: '#274166', a: '#e8eef7', b: '#3f6699' },
      ][v % 4];
      R(0, 0, 58, 62, pal.wall);
      // textura de tijolos
      for (let y = 14; y < 56; y += 10) {
        R(0, y, 58, 1, alpha('#000000', 0.12));
        for (let x = (y / 10) % 2 ? 0 : 8; x < 58; x += 16) R(x, y, 1, 10, alpha('#000000', 0.1));
      }
      R(0, 0, 58, 3, lighten(pal.wall, 0.3));
      R(0, 3, 58, 4, pal.dark);
      R(2, 7, 4, 55, pal.dark);
      R(52, 7, 4, 55, pal.dark);
      R(2, 7, 1, 55, lighten(pal.wall, 0.18));
      // janela / vitrine
      R(8, 24, 24, 30, pal.dark);
      R(10, 26, 20, 26, '#f2c96b');
      R(10, 26, 20, 2, '#fff0b8');
      R(10, 48, 20, 4, '#d9a441');
      // prateleira e icone
      R(11, 43, 18, 2, '#8a5a34');
      if (v % 4 === 0) {
        // varinha
        R(14, 38, 2, 2, '#6b4226'); R(16, 36, 2, 2, '#6b4226'); R(18, 34, 2, 2, '#6b4226');
        R(20, 32, 4, 2, '#6b4226'); R(23, 30, 2, 2, '#f8f4ea');
        R(13, 30, 1, 1, '#fff'); R(24, 36, 1, 1, '#fff'); R(17, 29, 1, 1, '#fff');
      } else if (v % 4 === 1) {
        // chapeu
        R(16, 39, 8, 3, '#7a3fa0'); R(17, 36, 6, 3, '#7a3fa0'); R(18, 33, 4, 3, '#7a3fa0');
        R(19, 31, 2, 2, '#7a3fa0'); R(13, 41, 14, 2, '#5a2c7a'); R(16, 38, 8, 1, '#e8b53a');
      } else if (v % 4 === 2) {
        // sapo de chocolate
        R(15, 36, 10, 7, '#5aae45'); R(14, 39, 12, 4, '#5aae45'); R(15, 43, 3, 2, '#3f8a34'); R(22, 43, 3, 2, '#3f8a34');
        R(15, 33, 4, 4, '#e8f5e0'); R(16, 34, 2, 2, '#2a1a15'); R(21, 33, 4, 4, '#e8f5e0'); R(22, 34, 2, 2, '#2a1a15');
        R(18, 40, 4, 1, '#2f6b28');
      } else {
        // coruja
        R(16, 32, 8, 10, '#e8e0d0'); R(15, 34, 10, 6, '#e8e0d0');
        R(16, 30, 3, 3, '#c9bfae'); R(21, 30, 3, 3, '#c9bfae');
        R(17, 35, 3, 3, '#f2c94c'); R(17, 36, 1, 1, '#222'); R(21, 35, 3, 3, '#f2c94c'); R(22, 36, 1, 1, '#222');
        R(19, 38, 2, 2, '#e08a2e'); R(17, 42, 2, 2, '#e08a2e');
      }
      // porta
      R(36, 30, 16, 31, pal.dark);
      R(38, 32, 12, 29, '#6b4226');
      R(38, 32, 12, 2, '#8a5a34');
      R(38, 32, 1, 29, '#8a5a34');
      R(41, 36, 6, 8, alpha('#000000', 0.22));
      R(41, 48, 6, 8, alpha('#000000', 0.22));
      R(47, 46, 2, 2, '#e8b53a');
      // degrau
      R(34, 60, 20, 2, '#b7aec4');
      // toldo listrado
      for (let i = 0; i < 8; i++) {
        R(1 + i * 7, 9, 7, 11, i % 2 === 0 ? pal.a : pal.b);
        R(1 + i * 7, 20, 7, 2, i % 2 === 0 ? darken(pal.a, 0.15) : darken(pal.b, 0.2));
      }
      R(0, 8, 58, 2, '#d9a933');
      R(0, 8, 58, 1, '#f6d76a');
      R(0, 22, 58, 1, alpha('#000000', 0.3));
      break;
    }
    case 'placar_casas': {
      R(0, 0, w, h, '#5b3a22');
      R(1, 1, w - 2, h - 2, '#3a2618');
      R(1, 1, w - 2, 1, '#8a5a34');
      R(2, 2, 2, h - 4, '#d9a933');
      R(w - 4, 2, 2, h - 4, '#d9a933');
      R(2, 2, w - 4, 2, '#d9a933');
      R(2, h - 4, w - 4, 2, '#d9a933');
      for (let i = 0; i < 4; i++) {
        const hc = HOUSE_COLORS[i];
        const gx = 12 + i * 21;
        // hastes e tampas
        R(gx - 6, 5, 12, 3, '#e8b53a');
        R(gx - 6, 5, 12, 1, '#f8dc7e');
        R(gx - 6, 38, 12, 3, '#e8b53a');
        R(gx - 3, 3, 6, 2, '#b8872f');
        // vidro
        fillPolyPx(ctx, [
          [gx - 5, 8], [gx + 5, 8], [gx + 1, 23], [gx + 5, 38], [gx - 5, 38], [gx - 1, 23],
        ], '#1d2433');
        // contorno do vidro
        R(gx - 5, 10, 1, 3, '#a9c7d6');
        R(gx + 5, 10, 1, 3, '#a9c7d6');
        R(gx - 5, 34, 1, 3, '#a9c7d6');
        R(gx + 5, 34, 1, 3, '#a9c7d6');
        // areia colorida da casa (metade inferior)
        R(gx - 3, 34, 7, 4, hc.main);
        R(gx - 2, 31, 5, 3, hc.main);
        R(gx - 3, 34, 2, 1, hc.trim);
        R(gx - 2, 31, 1, 1, hc.trim);
      }
      break;
    }
  }
}

function insetForArch(w: number, h: number, y: number): number {
  const r = Math.floor(w / 2);
  if (y >= r || y < 0) return 0;
  const k = r - y;
  return Math.round(r - Math.sqrt(Math.max(0, r * r - k * k)));
}

/** Preenchimento dinamico dos graficos da Taça das Casas (coordenadas de tela). */
export function drawHourglassFill(
  ctx: Ctx,
  screenX: number,
  screenY: number,
  houseIdx: number,
  frac: number,
): void {
  const hc = HOUSE_COLORS[houseIdx];
  // centro do decor = (screenX, screenY); cada ampulheta tem gx local = -32 + i*21, vidro de y -15 a +15
  const gx = Math.round(screenX - 32 + houseIdx * 21);
  const top = Math.round(screenY - 15);
  const f = Math.max(0, Math.min(1, frac));
  const total = 26; // linhas uteis (de +1 a +14 e -14 a -1)
  const fillRows = Math.round(f * total);
  ctx.save();
  // areia na base (de baixo para cima)
  let left = fillRows;
  for (let r = 0; r < 13 && left > 0; r++) {
    // linhas do bulbo inferior: y local +14 (largo) subindo
    const y = 14 - r;
    const half = y > 8 ? 4 : 3;
    ctx.fillStyle = hc.main;
    ctx.fillRect(gx - half, top + 1 + y, half * 2 + 1, 1);
    ctx.fillStyle = hc.trim;
    ctx.fillRect(gx - half, top + 1 + y, 2, 1);
    left--;
  }
  for (let r = 0; r < 13 && left > 0; r++) {
    // bulbo superior esvaziando? areia restante no topo
    const y = -14 + (12 - r);
    const half = 3 - Math.floor(r / 4);
    ctx.fillStyle = hc.main;
    ctx.fillRect(gx - half, top + 1 + y, half * 2 + 1, 1);
    ctx.fillStyle = hc.trim;
    ctx.fillRect(gx - half, top + 1 + y, 2, 1);
    left--;
  }
  ctx.restore();
}

export function floorStyleExists(style: string): boolean {
  return Object.prototype.hasOwnProperty.call(FLOORS, style);
}

export function wallStyleExists(style: string): boolean {
  return ['stone', 'stone_dark', 'tower', 'brick', 'wood', 'stadium', 'comunal'].includes(style);
}

export function wallDecorKindExists(kind: string): boolean {
  return [
    'janela', 'vitral', 'estandarte', 'tocha', 'quadro', 'placa',
    'estante_poes', 'estante_livros', 'fachada', 'placar_casas',
  ].includes(kind);
}

export type { WallDecorDef, WallSide };
