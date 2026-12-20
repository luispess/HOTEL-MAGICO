import type { Ctx } from '../engine/pixel';
import { openModal, closeModal } from '../ui/ui';

export interface MiniHost {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  head: HTMLElement;
  foot: HTMLElement;
  readonly closed: boolean;
  onClose(fn: () => void): void;
  close(): void;
}

/** Janela de minigame: cabecalho, canvas 640x240 e rodape. */
export function openMini(title: string, width = 660): MiniHost {
  let closed = false;
  const closeFns: (() => void)[] = [];
  const m = openModal({
    title, width, cls: 'mini-window',
    onClose: () => {
      closed = true;
      for (const fn of closeFns) fn();
    },
  });
  m.body.innerHTML = '<div class="mini-head"></div><canvas class="mini-stage" width="640" height="240"></canvas><div class="mini-foot"></div>';
  const head = m.body.querySelector('.mini-head') as HTMLElement;
  const foot = m.body.querySelector('.mini-foot') as HTMLElement;
  const canvas = m.body.querySelector('canvas') as HTMLCanvasElement;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return {
    canvas, ctx, head, foot,
    get closed() { return closed; },
    onClose(fn) { closeFns.push(fn); },
    close() { closeModal(); },
  };
}

export function localPos(canvas: HTMLCanvasElement, e: { clientX: number; clientY: number }): { x: number; y: number } {
  const r = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - r.left) * canvas.width) / Math.max(1, r.width),
    y: ((e.clientY - r.top) * canvas.height) / Math.max(1, r.height),
  };
}

export function setFont(ctx: Ctx, size: number, weight: 400 | 700 = 700): void {
  ctx.font = `${weight} ${size}px "Pixelify Sans", "Trebuchet MS", sans-serif`;
}

export function rr(
  ctx: Ctx, x: number, y: number, w: number, h: number, r: number,
  fill?: string | CanvasGradient, stroke?: string, lw = 2,
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

export interface TxtOpts {
  size?: number;
  color?: string;
  align?: CanvasTextAlign;
  weight?: 400 | 700;
  outline?: string;
  baseline?: CanvasTextBaseline;
}

export function txt(ctx: Ctx, text: string, x: number, y: number, o: TxtOpts = {}): void {
  const size = o.size ?? 13;
  setFont(ctx, size, o.weight ?? 700);
  ctx.textAlign = o.align ?? 'left';
  ctx.textBaseline = o.baseline ?? 'top';
  if (o.outline) {
    ctx.strokeStyle = o.outline;
    ctx.lineWidth = Math.max(2, Math.round(size / 5));
    ctx.lineJoin = 'round';
    ctx.strokeText(text, x, y);
  }
  ctx.fillStyle = o.color ?? '#fff';
  ctx.fillText(text, x, y);
}

/** Quebra texto em varias linhas; retorna o Y final. */
export function wrapText(
  ctx: Ctx, text: string, x: number, y: number, maxW: number,
  size: number, color: string, lineH = Math.round(size * 1.25),
  align: CanvasTextAlign = 'left', weight: 400 | 700 = 400,
): number {
  setFont(ctx, size, weight);
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'top';
  const words = text.split(/\s+/);
  let line = '';
  let cy = y;
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, cy);
      cy += lineH;
      line = w;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, cy);
    cy += lineH;
  }
  return cy;
}

export type BtnStyle = 'blue' | 'gold' | 'red' | 'green' | 'dark';

const BTN_COLORS: Record<BtnStyle, [string, string, string, string, string]> = {
  blue: ['#6aa6ff', '#2b62cc', '#1b3f92', '#0b1a40', '#ffffff'],
  gold: ['#ffe48a', '#e2a126', '#bb7d14', '#6b4708', '#3a2404'],
  red: ['#ff8f8f', '#cf4444', '#9c2c2c', '#4d1010', '#ffffff'],
  green: ['#86ec9f', '#2f9a4e', '#1f7539', '#0f3a1e', '#ffffff'],
  dark: ['#43507c', '#27335c', '#1a2447', '#0a1028', '#d6e0ff'],
};

export function drawBtn(
  ctx: Ctx, x: number, y: number, w: number, h: number, label: string,
  style: BtnStyle = 'blue', size = 13, disabled = false,
): void {
  const [c1, c2, c3, border, ink] = BTN_COLORS[style];
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, disabled ? '#5a6484' : c1);
  g.addColorStop(0.55, disabled ? '#3b4563' : c2);
  g.addColorStop(1, disabled ? '#2c3450' : c3);
  rr(ctx, x, y, w, h, 5, g, border, 2);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(x + 3, y + 2, w - 6, 1);
  txt(ctx, label, x + w / 2, y + Math.round((h - size) / 2) - 1, {
    size, color: disabled ? '#9aa4c0' : ink, align: 'center',
  });
}

export function hit(x: number, y: number, r: { x: number; y: number; w: number; h: number }): boolean {
  return x >= r.x && y >= r.y && x <= r.x + r.w && y <= r.y + r.h;
}
