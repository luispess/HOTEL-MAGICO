export type Ctx = CanvasRenderingContext2D;

export function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}

function clamp255(v: number): number {
  return Math.max(0, Math.min(255, Math.round(v)));
}

export function hexToRgb(hex: string): [number, number, number] {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map((v) => clamp255(v).toString(16).padStart(2, '0')).join('');
}

export function darken(hex: string, f: number): string {
  const [r, g, b] = hexToRgb(hex);
  return rgbToHex(r * (1 - f), g * (1 - f), b * (1 - f));
}

export function lighten(hex: string, f: number): string {
  const [r, g, b] = hexToRgb(hex);
  return rgbToHex(r + (255 - r) * f, g + (255 - g) * f, b + (255 - b) * f);
}

export function mix(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

export function alpha(hex: string, a: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}

/** Retangulo com cantos "pixelados" (1 ou 2 px recortados). */
export function pixRound(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  cut = 1,
): void {
  ctx.fillStyle = color;
  if (cut <= 0) {
    ctx.fillRect(x, y, w, h);
    return;
  }
  ctx.fillRect(x + cut, y, w - cut * 2, h);
  ctx.fillRect(x, y + cut, cut, h - cut * 2);
  ctx.fillRect(x + w - cut, y + cut, cut, h - cut * 2);
}

/** Elipse preenchida em scanlines inteiras (estilo pixel art). */
export function pixEllipse(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, color: string): void {
  ctx.fillStyle = color;
  for (let y = -ry; y <= ry; y++) {
    const k = 1 - (y * y) / (ry * ry + 0.0001);
    const hw = Math.floor(rx * Math.sqrt(Math.max(0, k)));
    if (hw >= 0) ctx.fillRect(Math.round(cx - hw), Math.round(cy + y), hw * 2 + 1, 1);
  }
}

/** Linha de pixels (Bresenham). */
export function pixLine(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, color: string, thick = 1): void {
  ctx.fillStyle = color;
  x0 = Math.round(x0);
  y0 = Math.round(y0);
  x1 = Math.round(x1);
  y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;
  let guard = 0;
  while (guard++ < 2000) {
    ctx.fillRect(x0, y0, thick, thick);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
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

/** Desenha um poligono preenchido com coordenadas inteiras. */
export function poly(ctx: Ctx, pts: [number, number][], color: string): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(Math.round(pts[0][0]), Math.round(pts[0][1]));
  for (let i = 1; i < pts.length; i++) ctx.lineTo(Math.round(pts[i][0]), Math.round(pts[i][1]));
  ctx.closePath();
  ctx.fill();
}

/** Contorno de 1px ao redor da silhueta (alpha > threshold). */
export function withOutline(
  src: HTMLCanvasElement,
  color = '#241a27',
  pad = 1,
  threshold = 40,
): HTMLCanvasElement {
  const w = src.width + pad * 2;
  const h = src.height + pad * 2;
  const sctx = src.getContext('2d')!;
  const sd = sctx.getImageData(0, 0, src.width, src.height).data;
  const out = makeCanvas(w, h);
  const o = out.getContext('2d')!;
  // mascara de silhueta
  const solid = (x: number, y: number): boolean => {
    if (x < 0 || y < 0 || x >= src.width || y >= src.height) return false;
    return sd[(y * src.width + x) * 4 + 3] > threshold;
  };
  // desenha contorno primeiro, depois o sprite por cima
  const id = o.createImageData(w, h);
  const [cr, cg, cb] = hexToRgb(color);
  let any = false;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const sx = x - pad;
      const sy = y - pad;
      if (solid(sx, sy)) continue;
      // vizinho solido? (4 direcionais + diagonais para contorno fechado)
      if (
        solid(sx - 1, sy) ||
        solid(sx + 1, sy) ||
        solid(sx, sy - 1) ||
        solid(sx, sy + 1) ||
        solid(sx - 1, sy - 1) ||
        solid(sx + 1, sy - 1) ||
        solid(sx - 1, sy + 1) ||
        solid(sx + 1, sy + 1)
      ) {
        const i = (y * w + x) * 4;
        id.data[i] = cr;
        id.data[i + 1] = cg;
        id.data[i + 2] = cb;
        id.data[i + 3] = 255;
        any = true;
      }
    }
  }
  if (any) o.putImageData(id, 0, 0);
  o.drawImage(src, pad, pad);
  return out;
}

export function flipH(src: HTMLCanvasElement): HTMLCanvasElement {
  const c = makeCanvas(src.width, src.height);
  const x = c.getContext('2d')!;
  x.imageSmoothingEnabled = false;
  x.translate(src.width, 0);
  x.scale(-1, 1);
  x.drawImage(src, 0, 0);
  return c;
}

/** Preenche poligono com scanlines inteiras (sem antialias), estilo pixel art. */
export function fillPolyPx(ctx: Ctx, pts: [number, number][], color: string): void {
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    if (p[1] < minY) minY = p[1];
    if (p[1] > maxY) maxY = p[1];
  }
  const y0 = Math.floor(minY);
  const y1 = Math.ceil(maxY);
  ctx.fillStyle = color;
  for (let y = y0; y < y1; y++) {
    const yc = y + 0.5;
    const xs: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      if ((a[1] <= yc && b[1] > yc) || (b[1] <= yc && a[1] > yc)) {
        xs.push(a[0] + ((yc - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      }
    }
    xs.sort((p, q) => p - q);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const xa = Math.round(xs[i]);
      const xb = Math.round(xs[i + 1]);
      if (xb > xa) ctx.fillRect(xa, y, xb - xa, 1);
    }
  }
}

/** Texto com fonte pixel (Pixelify Sans). */
export function cText(
  ctx: Ctx,
  text: string,
  x: number,
  y: number,
  size: number,
  color: string,
  align: CanvasTextAlign = 'center',
  baseline: CanvasTextBaseline = 'middle',
  weight = 700,
): void {
  ctx.font = `${weight} ${size}px "Pixelify Sans", "Trebuchet MS", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillStyle = color;
  ctx.fillText(text, Math.round(x), Math.round(y));
}

export function measureText(ctx: Ctx, text: string, size: number, weight = 700): number {
  ctx.font = `${weight} ${size}px "Pixelify Sans", "Trebuchet MS", sans-serif`;
  return ctx.measureText(text).width;
}

/** Ruido deterministico simples 0..1 */
export function hash(x: number, y: number, seed = 1337): number {
  let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  h = h ^ (h >>> 16);
  return ((h >>> 0) % 10000) / 10000;
}

// Paleta compartilhada
export const OUTLINE = '#241a27';

export const HOUSE_COLORS: { id: string; name: string; main: string; trim: string; dark: string; mascot: string }[] = [
  { id: 'grifinoria', name: 'Grifinória', main: '#b0262c', trim: '#e8b53a', dark: '#701a21', mascot: '🦁' },
  { id: 'sonserina', name: 'Sonserina', main: '#1f7a45', trim: '#cdd6dd', dark: '#124a2b', mascot: '🐍' },
  { id: 'corvina', name: 'Corvina', main: '#2d4f9e', trim: '#b9763a', dark: '#1b3068', mascot: '🦅' },
  { id: 'lufalufa', name: 'Lufa-Lufa', main: '#e3b021', trim: '#2a2a2e', dark: '#99710f', mascot: '🦡' },
];
