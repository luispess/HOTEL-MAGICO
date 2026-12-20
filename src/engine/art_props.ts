import {
  Ctx,
  HOUSE_COLORS,
  OUTLINE,
  alpha,
  darken,
  fillPolyPx,
  hash,
  lighten,
  makeCanvas,
  mix,
  pixEllipse,
  pixLine,
  withOutline,
} from './pixel';
import { isoPoint } from './iso';

export interface PropOpts {
  variant?: number;
  house?: number;
  color?: string;
}

export interface PropSprite {
  canvas: HTMLCanvasElement;
  ax: number;
  ay: number;
}

type R = (x: number, y: number, w: number, h: number, c: string) => void;

interface RawSprite {
  w: number;
  h: number;
  ax: number;
  ay: number;
  draw: (ctx: Ctx, R: R, o: PropOpts) => void;
}

function mkR(ctx: Ctx): R {
  return (x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };
}

/** Caixa isometrica centrada em (cx, cy) no topo, com meia-largura hw e meia-altura hh. */
function miniBox(
  ctx: Ctx,
  cx: number,
  cy: number,
  hw: number,
  hh: number,
  d: number,
  cT: string,
  cL: string,
  cR: string,
): void {
  const top: [number, number][] = [
    [cx, cy - hh],
    [cx + hw, cy],
    [cx, cy + hh],
    [cx - hw, cy],
  ];
  fillPolyPx(ctx, [[cx - hw, cy], [cx, cy + hh], [cx, cy + hh + d], [cx - hw, cy + d]], cL);
  fillPolyPx(ctx, [[cx + hw, cy], [cx, cy + hh], [cx, cy + hh + d], [cx + hw, cy + d]], cR);
  fillPolyPx(ctx, top, cT);
  pixLine(ctx, cx - hw, cy, cx, cy - hh, lighten(cT, 0.28));
  pixLine(ctx, cx, cy - hh, cx + hw, cy, lighten(cT, 0.16));
  pixLine(ctx, cx - hw, cy, cx, cy + hh, alpha('#000000', 0.14));
}

/** Prisma isometrico com pegada fw x fh, topo centrado em (cx, cy) e espessura d para baixo. */
function prism(
  ctx: Ctx,
  cx: number,
  cy: number,
  fw: number,
  fh: number,
  d: number,
  cT: string,
  cL: string,
  cR: string,
): { A: [number, number]; B: [number, number]; C: [number, number]; D: [number, number] } {
  const A: [number, number] = [cx - (fw - fh) * 16, cy - (fw + fh) * 8];
  const B: [number, number] = [A[0] + fw * 32, A[1] + fw * 16];
  const C: [number, number] = [A[0] + fw * 32 - fh * 32, A[1] + fw * 16 + fh * 16];
  const D: [number, number] = [A[0] - fh * 32, A[1] + fh * 16];
  fillPolyPx(ctx, [D, C, [C[0], C[1] + d], [D[0], D[1] + d]], cL);
  fillPolyPx(ctx, [B, C, [C[0], C[1] + d], [B[0], B[1] + d]], cR);
  fillPolyPx(ctx, [A, B, C, D], cT);
  pixLine(ctx, D[0], D[1], A[0], A[1], lighten(cT, 0.3));
  pixLine(ctx, A[0], A[1], B[0], B[1], lighten(cT, 0.16));
  pixLine(ctx, D[0], D[1], C[0], C[1], alpha('#000000', 0.16));
  return { A, B, C, D };
}

function ring(ctx: Ctx, cx: number, cy: number, ro: number, ri: number, color: string): void {
  ctx.fillStyle = color;
  for (let y = -ro; y <= ro; y++) {
    const ho = Math.floor(Math.sqrt(Math.max(0, ro * ro - y * y)));
    if (Math.abs(y) < ri) {
      const hi = Math.floor(Math.sqrt(Math.max(0, ri * ri - y * y - 0.5)));
      const lw = ho - hi;
      if (lw > 0) {
        ctx.fillRect(cx - ho, cy + y, lw, 1);
        ctx.fillRect(cx + hi + 1, cy + y, lw, 1);
      }
    } else {
      ctx.fillRect(cx - ho, cy + y, ho * 2 + 1, 1);
    }
  }
}

function booksRow(ctx: Ctx, R: R, x0: number, x1: number, baseY: number, rowH: number, seed: number): void {
  const cols = ['#b83a3a', '#2f7d46', '#3456b0', '#e0a030', '#7a3fa0', '#2a8f96', '#d46a9a', '#e8e2d2', '#8a5a34'];
  let x = x0;
  let k = seed;
  while (x < x1 - 3) {
    const bw = 3 + (k % 2);
    const bh = Math.min(rowH - 3, rowH - 4 - (k % 3));
    const col = cols[(k * 7 + seed) % cols.length];
    if (x + bw > x1) break;
    R(x, baseY - bh, bw, bh, col);
    R(x, baseY - bh, bw, 1, lighten(col, 0.3));
    R(x + bw - 1, baseY - bh + 1, 1, bh - 1, darken(col, 0.25));
    if (k % 4 === 0) R(x, baseY - bh + 3, bw, 1, '#e8c25a');
    x += bw + (k % 5 === 0 ? 2 : 0);
    k++;
  }
}

const BALCAO_COLS = ['#6d4a9c', '#b0567a', '#3f7a52', '#3f6699'];

const BUILDERS: Record<string, (o: PropOpts) => RawSprite> = {
  cadeira: () => ({
    w: 34, h: 46, ax: 16, ay: 40,
    draw(ctx, R) {
      // perna traseira
      R(13, 15, 3, 14, '#6e4524');
      // encosto
      R(6, 4, 17, 15, '#9a6234');
      R(6, 4, 17, 2, '#bb824c');
      R(6, 9, 17, 1, '#7c4d27');
      R(6, 13, 17, 1, '#7c4d27');
      R(6, 4, 2, 15, '#7c4d27');
      R(21, 4, 2, 15, '#7c4d27');
      // assento
      miniBox(ctx, 16, 21, 12, 6, 3, '#b0763f', '#8f5f33', '#7a4e28');
      // pernas
      R(4, 26, 3, 13, '#6e4524');
      R(4, 26, 1, 13, '#8a5a2f');
      R(25, 26, 3, 13, '#5c3a1e');
      R(14, 32, 3, 10, '#5c3a1e');
      R(14, 32, 1, 10, '#7a4d2a');
    },
  }),

  poltrona: (o) => ({
    w: 42, h: 44, ax: 20, ay: 38,
    draw(ctx, R) {
      const neutral = ['#8a4a3a', '#3f6b8a', '#4d7a45', '#7a4a8a', '#a05a2c'];
      const main = o.house !== undefined && o.house >= 0 ? HOUSE_COLORS[o.house].main : neutral[(o.variant ?? 0) % neutral.length];
      const trim = o.house !== undefined && o.house >= 0 ? HOUSE_COLORS[o.house].trim : lighten(main, 0.4);
      // encosto
      R(6, 3, 28, 19, main);
      R(6, 3, 28, 2, lighten(main, 0.3));
      R(6, 3, 2, 19, darken(main, 0.22));
      R(32, 3, 2, 19, darken(main, 0.3));
      R(9, 7, 10, 9, lighten(main, 0.1));
      R(21, 7, 10, 9, lighten(main, 0.1));
      R(13, 11, 2, 2, darken(main, 0.35));
      R(25, 11, 2, 2, darken(main, 0.35));
      R(19, 14, 2, 2, darken(main, 0.35));
      R(8, 4, 24, 1, trim);
      // assento
      miniBox(ctx, 20, 22, 14, 7, 5, lighten(main, 0.14), darken(main, 0.16), darken(main, 0.3));
      R(8, 29, 24, 3, main);
      R(8, 29, 24, 1, lighten(main, 0.22));
      // bracos
      R(2, 15, 6, 17, main);
      R(2, 15, 6, 2, lighten(main, 0.32));
      R(2, 17, 1, 15, darken(main, 0.2));
      R(3, 26, 4, 6, darken(main, 0.12));
      R(32, 15, 6, 17, main);
      R(32, 15, 6, 2, lighten(main, 0.32));
      R(37, 17, 1, 15, darken(main, 0.3));
      R(33, 26, 4, 6, darken(main, 0.2));
      // pes
      R(3, 38, 4, 3, '#3a2618');
      R(33, 38, 4, 3, '#3a2618');
      void ctx;
    },
  }),

  mesa: () => ({
    w: 74, h: 48, ax: 37, ay: 36,
    draw(ctx, R) {
      miniBox(ctx, 37, 20, 30, 15, 4, '#b0763f', '#93602f', '#7c4f27');
      // tabuas
      pixLine(ctx, 20, 9, 54, 26, alpha('#000000', 0.14));
      pixLine(ctx, 32, 6, 64, 22, alpha('#000000', 0.12));
      // pernas
      R(7, 24, 4, 18, '#7c4f27');
      R(7, 24, 1, 18, '#9a6a3a');
      R(60, 24, 4, 18, '#6b4422');
      R(35, 38, 4, 8, '#6b4422');
      // reflexo
      R(30, 7, 8, 1, '#d09a5c');
    },
  }),

  mesa_grande: () => ({
    w: 106, h: 72, ax: 52, ay: 42,
    draw(ctx, R) {
      const { D, B, C } = prism(ctx, 52, 24, 2, 1, 5, '#b0763f', '#93602f', '#7c4f27');
      // tabuas do tampo
      pixLine(ctx, 44, 12, 84, 32, alpha('#000000', 0.12));
      pixLine(ctx, 56, 10, 96, 30, alpha('#000000', 0.12));
      // pernas
      R(D[0] + 2, D[1] + 5, 4, 14, '#7c4f27');
      R(D[0] + 2, D[1] + 5, 1, 14, '#9a6a3a');
      R(B[0] - 7, B[1] + 5, 4, 14, '#6b4422');
      R(C[0] - 3, C[1] + 5, 4, 12, '#6b4422');
      R(C[0] - 3, C[1] + 5, 1, 12, '#8a5a2f');
    },
  }),

  mesa_festa: () => ({
    w: 108, h: 80, ax: 52, ay: 42,
    draw(ctx, R) {
      const { A, D, B, C } = prism(ctx, 52, 24, 2, 1, 10, '#ece4d0', '#cfc5ae', '#b9ae95');
      // barra dourada na toalha
      fillPolyPx(ctx, [[D[0], D[1] + 5], [C[0], C[1] + 5], [C[0], C[1] + 7], [D[0], D[1] + 7]], '#c9a03a');
      fillPolyPx(ctx, [[B[0], B[1] + 5], [C[0], C[1] + 5], [C[0], C[1] + 7], [B[0], B[1] + 7]], '#a8852c');
      // pratos (pontos no tampo: A + s*u + t*v)
      const pt = (s: number, t: number): [number, number] => [
        A[0] + s * (B[0] - A[0]) + t * (D[0] - A[0]),
        A[1] + s * (B[1] - A[1]) + t * (D[1] - A[1]),
      ];
      const plates: [number, number][] = [[0.3, 0.3], [0.7, 0.3], [0.3, 0.72], [0.72, 0.72]];
      for (const [s, t] of plates) {
        const [px, py] = pt(s, t);
        pixEllipse(ctx, px, py, 5, 2, '#f8f4ea');
        pixEllipse(ctx, px, py, 3, 1, '#d9d0bc');
      }
      // tacas douradas
      for (const [s, t] of [[0.52, 0.18], [0.5, 0.86], [0.14, 0.52], [0.88, 0.5]] as [number, number][]) {
        const [px, py] = pt(s, t);
        R(px - 1, py - 5, 3, 4, '#e8b53a');
        R(px - 2, py - 6, 5, 1, '#f8dc7e');
        R(px, py - 1, 1, 2, '#b8872f');
      }
      // castical central
      const [cx, cy] = pt(0.5, 0.5);
      R(cx - 4, cy - 2, 8, 2, '#d9a933');
      R(cx - 1, cy - 12, 3, 10, '#f6f1e2');
      R(cx - 1, cy - 12, 1, 10, '#ffffff');
      R(cx - 1, cy - 4, 2, 2, '#e0d6bd');
      R(cx - 1, cy - 16, 2, 4, '#ffd75e');
      R(cx - 1, cy - 14, 1, 2, '#ff9a35');
    },
  }),

  mesa_leitura: () => ({
    w: 66, h: 56, ax: 33, ay: 42,
    draw(ctx, R) {
      miniBox(ctx, 33, 24, 27, 13, 4, '#b0763f', '#93602f', '#7c4f27');
      pixLine(ctx, 18, 17, 48, 32, alpha('#000000', 0.12));
      R(8, 29, 4, 18, '#7c4f27');
      R(8, 29, 1, 18, '#9a6a3a');
      R(53, 29, 4, 18, '#6b4422');
      R(31, 41, 4, 9, '#6b4422');
      // livro aberto
      R(24, 18, 12, 8, '#f4ecd8');
      R(30, 18, 1, 8, '#c9bfa8');
      R(25, 20, 4, 1, '#8a8a94');
      R(25, 22, 4, 1, '#8a8a94');
      R(32, 20, 3, 1, '#8a8a94');
      R(32, 22, 3, 1, '#8a8a94');
      // tinteiro e pena
      R(45, 17, 4, 5, '#2a2438');
      R(47, 11, 1, 6, '#f0ead8');
      R(48, 10, 2, 2, '#f0ead8');
      // vela
      R(14, 12, 3, 8, '#f4efe0');
      R(14, 10, 3, 2, '#ffd75e');
      R(15, 9, 1, 1, '#ff9a35');
    },
  }),

  banco: () => ({
    w: 106, h: 70, ax: 52, ay: 40,
    draw(ctx, R) {
      const { D, B, C } = prism(ctx, 52, 26, 2, 1, 4, '#a3683a', '#85522c', '#6f4424');
      pixLine(ctx, 44, 14, 84, 34, alpha('#000000', 0.12));
      R(D[0] + 2, D[1] + 4, 4, 12, '#6f4424');
      R(D[0] + 2, D[1] + 4, 1, 12, '#8a5a2f');
      R(B[0] - 7, B[1] + 4, 4, 12, '#5c3a1e');
      R(C[0] - 3, C[1] + 4, 4, 12, '#5c3a1e');
      R(C[0] - 3, C[1] + 4, 1, 12, '#7a4d2a');
    },
  }),

  bau: () => ({
    w: 50, h: 46, ax: 25, ay: 36,
    draw(ctx, R) {
      miniBox(ctx, 25, 22, 19, 10, 10, '#9a6234', '#7c4d27', '#683f20');
      // tampa
      R(6, 12, 38, 2, '#bb824c');
      // cintas douradas
      fillPolyPx(ctx, [[8, 22], [12, 24], [12, 34], [8, 32]], '#d9a933');
      fillPolyPx(ctx, [[22, 34], [26, 32], [26, 42], [22, 44]], '#b8872f');
      fillPolyPx(ctx, [[40, 22], [44, 20], [44, 30], [40, 32]], '#b8872f');
      R(22, 25, 5, 5, '#e8b53a');
      R(23, 27, 2, 2, '#3a2618');
      R(23, 25, 1, 5, '#f8dc7e');
    },
  }),

  estante: (o) => ({
    w: 58, h: 88, ax: 28, ay: 80,
    draw(ctx, R) {
      const wood = ['#6b4426', '#7b4d2a', '#5f5a70'][(o.variant ?? 0) % 3];
      const woodL = lighten(wood, 0.22);
      const woodD = darken(wood, 0.25);
      R(4, 4, 48, 76, wood);
      R(52, 6, 4, 74, woodD);
      R(6, 8, 44, 68, '#33211a');
      R(2, 0, 54, 7, woodL);
      R(2, 0, 54, 2, lighten(wood, 0.4));
      R(2, 78, 54, 8, woodD);
      R(4, 53, 2, 27, woodL);
      for (let i = 0; i < 4; i++) {
        const baseY = 25 + i * 17;
        R(6, baseY, 46, 3, woodL);
        R(6, baseY + 2, 46, 1, woodD);
        booksRow(ctx, R, 8, 47, baseY, 17, i * 3 + ((o.variant ?? 0) % 3));
        R(48, baseY - 15, 2, 15, woodD);
      }
    },
  }),

  armario: () => ({
    w: 58, h: 92, ax: 28, ay: 84,
    draw(ctx, R) {
      R(4, 6, 48, 78, '#7b4d2a');
      R(51, 8, 3, 76, '#55351d');
      R(2, 1, 54, 7, '#9a6234');
      R(2, 1, 54, 2, '#bd854e');
      R(2, 82, 54, 8, '#5b3a22');
      R(6, 10, 20, 68, '#8f5c34');
      R(29, 10, 20, 68, '#84542f');
      R(9, 14, 14, 26, '#a06a3d');
      R(9, 45, 14, 27, '#a06a3d');
      R(32, 14, 14, 26, '#95603a');
      R(32, 45, 14, 27, '#95603a');
      R(10, 16, 12, 1, '#b97d48');
      R(33, 16, 12, 1, '#a87041');
      R(24, 40, 2, 8, '#e8b53a');
      R(29, 40, 2, 8, '#e8b53a');
      R(24, 40, 1, 8, '#f8dc7e');
    },
  }),

  cama: (o) => ({
    w: 106, h: 84, ax: 52, ay: 56,
    draw(ctx, R) {
      const hc = o.house !== undefined && o.house >= 0 ? HOUSE_COLORS[o.house] : { main: '#8a3a3a', trim: '#e8b53a' };
      const main = hc.main;
      const trim = hc.trim;
      // colchao + base
      const { A, D, C, B } = prism(ctx, 52, 42, 1, 2, 12, '#ece4d2', '#cfc5ae', '#b9ae95');
      // cobertor (t de 0.34 a 1)
      const mixPt = (p: [number, number], q: [number, number], t: number): [number, number] => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      const t0 = 0.36;
      const a0 = mixPt(A, D, t0);
      const b0 = mixPt(B, C, t0);
      fillPolyPx(ctx, [a0, b0, C, D], main);
      // barra da coberta
      fillPolyPx(ctx, [mixPt(a0, b0, 0.0), mixPt(a0, b0, 1), mixPt(b0, C, 0.08), mixPt(a0, D, 0.08)], trim);
      // coberta caindo na lateral esquerda (D-C)
      fillPolyPx(ctx, [mixPt(a0, D, 0.0), D, [D[0], D[1] + 12], [a0[0], a0[1] + 12]], main);
      fillPolyPx(ctx, [a0, mixPt(a0, D, 0.1), [mixPt(a0, D, 0.1)[0], mixPt(a0, D, 0.1)[1] + 12], [a0[0], a0[1] + 12]], trim);
      // dobra lateral direita
      fillPolyPx(ctx, [[b0[0], b0[1]], C, [C[0], C[1] + 12], [b0[0], b0[1] + 12]], darken(main, 0.2));
      // travesseiro
      const pc = mixPt(mixPt(A, B, 0.5), mixPt(D, C, 0.5), 0.17);
      pixEllipse(ctx, pc[0], pc[1] + 1, 13, 7, '#d9d0bc');
      pixEllipse(ctx, pc[0], pc[1] - 1, 13, 6, '#f8f4ea');
      R(pc[0] - 9, pc[1] - 5, 8, 1, '#ffffff');
      // cabeceira
      const head: [number, number][] = [
        [A[0] + 2, A[1] - 20], [D[0] + 2, D[1] - 20], [D[0] + 2, D[1] + 10], [A[0] + 2, A[1] + 10],
      ];
      fillPolyPx(ctx, head, '#7b4d2a');
      fillPolyPx(ctx, [[A[0] - 2, A[1] - 21], [D[0] + 4, D[1] - 21], [D[0] + 4, D[1] - 17], [A[0] - 2, A[1] - 17]], '#a3683a');
      fillPolyPx(ctx, [[A[0] + 6, A[1] - 15], [D[0] + 6, D[1] - 15], [D[0] + 6, D[1] - 2], [A[0] + 6, A[1] - 2]], '#9a6234');
      // bola dourada no poste
      R(A[0] - 3, A[1] - 25, 5, 5, '#e8b53a');
      R(A[0] - 3, A[1] - 25, 2, 2, '#fff0b0');
    },
  }),

  caldeirao: () => ({
    w: 46, h: 48, ax: 22, ay: 38,
    draw(ctx, R) {
      R(10, 38, 6, 5, '#1f1c27');
      R(28, 38, 6, 5, '#1f1c27');
      pixEllipse(ctx, 22, 28, 16, 12, '#2f2b38');
      R(4, 22, 3, 5, '#47425a');
      R(37, 22, 3, 5, '#47425a');
      // barriga mais clara
      R(9, 23, 3, 10, '#4a4560');
      R(12, 20, 8, 2, '#47425a');
      // borda e liquido
      R(5, 15, 34, 4, '#47425a');
      R(7, 15, 30, 1, '#6f6988');
      pixEllipse(ctx, 22, 16, 13, 4, '#3fd06a');
      pixEllipse(ctx, 19, 15, 7, 2, '#7de89a');
      R(13, 13, 4, 1, '#c4ffd4');
      R(29, 12, 3, 2, '#b6ffc9');
      R(24, 11, 2, 2, '#b6ffc9');
      R(8, 28, 12, 2, '#221f2b');
    },
  }),

  caldeirao_grande: () => ({
    w: 134, h: 104, ax: 66, ay: 66,
    draw(ctx, R) {
      // anel de pedra e lenha
      miniBox(ctx, 66, 78, 36, 18, 5, '#5a5468', '#454052', '#383444');
      // foguinho base (estatico)
      pixEllipse(ctx, 66, 84, 22, 6, '#ff8c2e');
      pixEllipse(ctx, 66, 84, 14, 4, '#ffd75e');
      // pote
      pixEllipse(ctx, 66, 56, 42, 27, '#2f2b38');
      R(26, 34, 80, 8, '#4a4560');
      R(30, 34, 72, 2, '#6f6988');
      R(20, 46, 7, 12, '#454052');
      R(105, 46, 7, 12, '#454052');
      R(34, 48, 5, 16, '#4a4560');
      R(40, 44, 10, 3, '#47425a');
      // liquido
      pixEllipse(ctx, 66, 38, 35, 8, '#3fd06a');
      pixEllipse(ctx, 58, 36, 20, 3, '#7de89a');
      pixEllipse(ctx, 82, 40, 10, 2, '#2aa856');
      R(44, 34, 8, 2, '#c4ffd4');
      R(74, 33, 6, 2, '#c4ffd4');
      // colher de pau
      pixLine(ctx, 86, 14, 98, 40, '#9a6234', 3);
      pixEllipse(ctx, 98, 42, 6, 3, '#7b4d2a');
    },
  }),

  lareira: () => ({
    w: 68, h: 86, ax: 32, ay: 64,
    draw(ctx, R) {
      // estrutura de pedra
      R(4, 10, 56, 58, '#8a8296');
      for (let y = 18; y < 66; y += 8) R(6, y, 52, 1, '#6f6880');
      R(4, 10, 6, 58, '#a29ab0');
      R(54, 10, 6, 58, '#6f6880');
      R(0, 4, 64, 8, '#b5adc0');
      R(0, 4, 64, 2, '#d8d2e2');
      R(0, 11, 64, 1, '#7d7590');
      // abertura
      archOpening(ctx, 16, 30, 34, 36, '#241a20');
      // lenha
      R(22, 56, 24, 4, '#5b3a22');
      R(25, 53, 18, 4, '#6b4426');
      // chamas estaticas
      pixEllipse(ctx, 33, 52, 11, 9, '#f26a1e');
      pixEllipse(ctx, 33, 53, 8, 7, '#ff8c2e');
      pixEllipse(ctx, 33, 55, 5, 4, '#ffd75e');
      // base
      R(6, 66, 52, 6, '#6b6478');
      R(6, 66, 52, 1, '#8a829e');
      // enfeites na lareira
      R(14, 14, 10, 8, '#d9a933');
      R(16, 16, 6, 4, '#e85a5a');
      R(44, 14, 8, 6, '#3f8a58');
      R(46, 16, 4, 2, '#e8f5e0');
    },
  }),

  mandragora: () => ({
    w: 42, h: 54, ax: 20, ay: 44,
    draw(ctx, R) {
      pixEllipse(ctx, 20, 8, 10, 7, '#3f8a45');
      pixEllipse(ctx, 14, 13, 6, 5, '#57a545');
      pixEllipse(ctx, 27, 13, 6, 5, '#4f9a3f');
      R(11, 5, 4, 2, '#7de06a');
      R(18, 15, 2, 6, '#4f8a3a');
      R(25, 4, 2, 2, '#8fdc7e');
      pixEllipse(ctx, 20, 28, 8, 6, '#7a5a3a');
      R(18, 25, 2, 2, '#2a1a15');
      R(22, 25, 2, 2, '#2a1a15');
      R(19, 30, 3, 1, '#3a2618');
      // vaso
      fillPolyPx(ctx, [[8, 34], [32, 34], [28, 46], [12, 46]], '#b56a45');
      R(6, 31, 28, 4, '#c97a52');
      R(8, 31, 24, 1, '#e09a72');
      R(13, 38, 2, 6, '#96543a');
      R(26, 36, 2, 8, '#96543a');
      R(10, 33, 20, 2, '#4a3223');
    },
  }),

  candelabro: () => ({
    w: 38, h: 86, ax: 18, ay: 76,
    draw(ctx, R) {
      miniBox(ctx, 18, 68, 11, 5, 4, '#d9a933', '#a67c1f', '#8a6518');
      R(17, 26, 3, 43, '#d9a933');
      R(17, 26, 1, 43, '#f6d76a');
      R(6, 32, 24, 3, '#d9a933');
      R(6, 32, 24, 1, '#f6d76a');
      R(6, 32, 2, 7, '#d9a933');
      R(28, 32, 2, 7, '#b8872f');
      // casticais
      R(4, 29, 6, 3, '#c9a03a');
      R(14, 28, 8, 3, '#c9a03a');
      R(26, 29, 6, 3, '#c9a03a');
      // velas
      R(5, 19, 4, 11, '#f4efe0');
      R(16, 15, 4, 13, '#f4efe0');
      R(27, 19, 4, 11, '#f4efe0');
      R(6, 19, 1, 10, '#ffffff');
      R(17, 15, 1, 12, '#ffffff');
      R(28, 19, 1, 10, '#ffffff');
      // chamas
      for (const [fx, fy] of [[6, 15], [17, 11], [28, 15]] as [number, number][]) {
        R(fx, fy, 2, 4, '#ffd75e');
        R(fx, fy + 3, 2, 1, '#ff9a35');
        R(fx, fy - 1, 2, 1, '#fff3b0');
      }
    },
  }),

  trofeu: () => ({
    w: 42, h: 66, ax: 20, ay: 56,
    draw(ctx, R) {
      miniBox(ctx, 20, 46, 12, 6, 8, '#d8d2df', '#b3acc0', '#9992a8');
      R(16, 43, 8, 4, '#e8b53a');
      R(17, 44, 6, 1, '#3a2618');
      R(18, 31, 4, 7, '#d9a933');
      R(19, 31, 1, 7, '#f6d76a');
      // taca
      R(11, 18, 18, 10, '#e8b53a');
      R(10, 16, 20, 3, '#f6d76a');
      R(14, 28, 12, 3, '#b8872f');
      R(13, 19, 2, 6, '#fff0b0');
      // alcas
      R(7, 19, 4, 2, '#d9a933');
      R(6, 21, 2, 6, '#d9a933');
      R(29, 19, 4, 2, '#d9a933');
      R(32, 21, 2, 6, '#b8872f');
      // brilho
      R(20, 20, 2, 2, '#fff6c8');
    },
  }),

  coruja: () => ({
    w: 50, h: 64, ax: 24, ay: 54,
    draw(ctx, R) {
      miniBox(ctx, 24, 48, 12, 6, 4, '#8a5a34', '#6b4426', '#5b3a22');
      R(22, 26, 4, 22, '#7b4d2a');
      R(22, 26, 1, 22, '#9a6a3a');
      R(9, 27, 30, 3, '#8a5a34');
      R(9, 27, 30, 1, '#b07c4c');
      // coruja
      R(15, 2, 4, 5, '#cfc4b0');
      R(29, 2, 4, 5, '#cfc4b0');
      pixEllipse(ctx, 24, 14, 10, 11, '#e8e0d0');
      pixEllipse(ctx, 24, 17, 6, 7, '#cfc4b0');
      R(13, 12, 3, 10, '#cfc4b0');
      R(32, 12, 3, 10, '#bfb4a0');
      pixEllipse(ctx, 19, 11, 3, 3, '#f2c94c');
      pixEllipse(ctx, 29, 11, 3, 3, '#f2c94c');
      R(19, 11, 2, 2, '#2a1a15');
      R(29, 11, 2, 2, '#2a1a15');
      R(23, 14, 3, 3, '#e08a2e');
      R(20, 25, 3, 2, '#e08a2e');
      R(26, 25, 3, 2, '#e08a2e');
      R(24, 6, 1, 3, '#cfc4b0');
    },
  }),

  vassoura: () => ({
    w: 58, h: 46, ax: 28, ay: 38,
    draw(ctx, R) {
      R(8, 16, 3, 20, '#6b4426');
      R(46, 16, 3, 20, '#6b4426');
      R(4, 34, 48, 4, '#8a5a34');
      R(4, 34, 48, 1, '#b07c4c');
      // vassoura
      fillPolyPx(ctx, [[12, 11], [2, 9], [2, 23], [12, 21]], '#d9b05a');
      R(3, 11, 2, 10, '#b88f3e');
      R(6, 10, 2, 12, '#b88f3e');
      R(11, 11, 3, 10, '#c9372e');
      R(14, 13, 30, 3, '#b0763f');
      R(14, 13, 30, 1, '#d09a5c');
      R(43, 12, 5, 5, '#e8b53a');
    },
  }),

  pocao_mesa: () => ({
    w: 56, h: 58, ax: 26, ay: 46,
    draw(ctx, R) {
      miniBox(ctx, 26, 34, 20, 10, 4, '#8a5a34', '#6b4426', '#5b3a22');
      R(7, 38, 3, 10, '#6b4426');
      R(42, 38, 3, 10, '#5b3a22');
      R(24, 43, 3, 7, '#5b3a22');
      // frascos
      R(11, 25, 6, 8, '#8fe07a');
      R(11, 25, 2, 8, '#c4ffd4');
      R(12, 22, 4, 3, '#8fe07a');
      R(13, 20, 2, 2, '#c9a06a');
      pixEllipse(ctx, 26, 25, 5, 5, '#b66be0');
      R(25, 19, 2, 3, '#b66be0');
      R(25, 17, 2, 2, '#c9a06a');
      R(22, 23, 2, 2, '#e0b0ff');
      R(36, 21, 5, 9, '#e85a5a');
      R(36, 21, 1, 9, '#ff9a9a');
      R(37, 18, 3, 3, '#e85a5a');
      R(38, 16, 2, 2, '#c9a06a');
      // pergaminho
      R(30, 31, 9, 2, '#f0e6cf');
      R(31, 30, 1, 1, '#f0e6cf');
    },
  }),

  fonte: () => ({
    w: 134, h: 112, ax: 66, ay: 74,
    draw(ctx, R) {
      const { A, B, C, D } = prism(ctx, 66, 58, 2, 2, 16, '#c9c2d4', '#a49bb2', '#8a829e');
      // agua no topo
      const mixPt = (p: number[], q: number[], t: number): [number, number] => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      fillPolyPx(ctx, [mixPt(A, B, 0.12), mixPt(B, C, 0.12), mixPt(C, D, 0.12), mixPt(D, A, 0.12)], '#4aa8e8');
      fillPolyPx(ctx, [mixPt(A, B, 0.2), mixPt(B, C, 0.2), mixPt(C, D, 0.2), mixPt(D, A, 0.2)], '#6cc0f0');
      for (const [s, t] of [[0.3, 0.4], [0.65, 0.3], [0.5, 0.7], [0.25, 0.7]] as [number, number][]) {
        const p = mixPt(mixPt(A, B, s), mixPt(D, C, s), t);
        R(p[0], p[1], 5, 1, '#a8e0fa');
      }
      // coluna e taca superior
      R(62, 26, 8, 26, '#b3acc0');
      R(62, 26, 2, 26, '#d8d2df');
      R(68, 26, 2, 26, '#8a829e');
      miniBox(ctx, 66, 34, 14, 7, 4, '#d8d2df', '#b3acc0', '#9992a8');
      // jato de agua
      R(65, 16, 2, 12, '#8fd4f8');
      R(63, 28, 2, 2, '#c4ecff');
      R(67, 28, 2, 2, '#c4ecff');
      R(64, 12, 4, 2, '#c4ecff');
      // faixa decorativa na borda
      fillPolyPx(ctx, [[D[0], D[1] + 11], [C[0], C[1] + 11], [C[0], C[1] + 13], [D[0], D[1] + 13]], '#b8aed0');
      fillPolyPx(ctx, [[B[0], B[1] + 11], [C[0], C[1] + 11], [C[0], C[1] + 13], [B[0], B[1] + 13]], '#8f86a8');
    },
  }),

  malas: () => ({
    w: 52, h: 44, ax: 25, ay: 34,
    draw(ctx, R) {
      R(13, 5, 8, 4, '#4a2f1b');
      R(2, 9, 30, 6, '#9a6234');
      R(2, 9, 30, 1, '#bb824c');
      R(4, 14, 26, 18, '#7b4d2a');
      R(8, 9, 3, 23, '#d9a933');
      R(23, 9, 3, 23, '#b8872f');
      R(4, 22, 26, 1, '#5b3a22');
      R(28, 24, 18, 14, '#a33a3a');
      R(28, 24, 18, 5, '#bf4a4a');
      R(35, 28, 4, 4, '#e8b53a');
      R(36, 29, 2, 2, '#5b3a22');
    },
  }),

  armadura: () => ({
    w: 46, h: 86, ax: 22, ay: 76,
    draw(ctx, R) {
      miniBox(ctx, 22, 68, 12, 6, 5, '#8a829e', '#6b6478', '#575066');
      R(20, 5, 4, 4, '#b83a3a');
      R(18, 4, 8, 3, '#d04a4a');
      R(15, 52, 5, 13, '#a8b0c0');
      R(24, 52, 5, 13, '#98a0b2');
      R(13, 64, 9, 4, '#b8c0d0');
      R(23, 64, 9, 4, '#98a0b2');
      R(13, 47, 18, 7, '#b8c0d0');
      R(11, 30, 22, 18, '#b8c0d0');
      R(13, 32, 3, 12, '#e0e6f0');
      R(29, 32, 3, 14, '#8a92a4');
      R(11, 44, 22, 3, '#6b5a44');
      R(20, 44, 4, 3, '#e8b53a');
      pixEllipse(ctx, 9, 32, 6, 5, '#c9d0de');
      pixEllipse(ctx, 35, 32, 6, 5, '#a8b0c0');
      R(4, 36, 5, 16, '#a8b0c0');
      R(4, 36, 1, 16, '#c9d0de');
      R(35, 36, 5, 16, '#98a0b2');
      R(4, 50, 5, 5, '#c9d0de');
      R(35, 50, 5, 5, '#b8c0d0');
      pixEllipse(ctx, 22, 21, 9, 10, '#c9d0de');
      R(13, 21, 18, 4, '#2a2438');
      R(16, 22, 2, 2, '#8a92a4');
      R(21, 22, 2, 2, '#8a92a4');
      R(26, 22, 2, 2, '#8a92a4');
      R(17, 13, 8, 2, '#e0e6f0');
      R(19, 25, 6, 1, '#8a92a4');
    },
  }),

  hoops: () => ({
    w: 192, h: 132, ax: 95, ay: 92,
    draw(ctx, R) {
      const gold = '#d9a933';
      const goldL = '#f6d76a';
      const goldD = '#a67c1f';
      // mastro esquerdo
      R(48, 38, 5, 48, gold);
      R(48, 38, 1, 48, goldL);
      R(46, 84, 9, 4, goldD);
      ring(ctx, 50, 30, 14, 9, gold);
      ring(ctx, 50, 30, 14, 13, goldL);
      // mastro central (mais alto)
      R(93, 34, 6, 58, gold);
      R(93, 34, 2, 58, goldL);
      R(90, 88, 12, 4, goldD);
      ring(ctx, 96, 24, 16, 11, gold);
      ring(ctx, 96, 24, 16, 15, goldL);
      // mastro direito
      R(139, 48, 5, 50, gold);
      R(139, 48, 1, 50, goldL);
      R(137, 94, 9, 4, goldD);
      ring(ctx, 141, 41, 14, 9, gold);
      ring(ctx, 141, 41, 14, 13, goldL);
    },
  }),

  bau_quadribol: () => ({
    w: 58, h: 48, ax: 28, ay: 38,
    draw(ctx, R) {
      R(4, 6, 44, 11, '#9a6234');
      R(6, 9, 40, 7, '#5b3a22');
      R(6, 20, 40, 17, '#7b4d2a');
      R(12, 18, 3, 19, '#d9a933');
      R(37, 18, 3, 19, '#b8872f');
      R(4, 6, 44, 2, '#bb824c');
      // gomo / balao
      pixEllipse(ctx, 27, 15, 9, 8, '#c9372e');
      R(22, 9, 5, 2, '#e86a5a');
      R(24, 15, 6, 1, '#8a2420');
      pixEllipse(ctx, 45, 19, 5, 5, '#3a3342');
      R(43, 16, 2, 2, '#5c5468');
    },
  }),

  planta: () => ({
    w: 38, h: 50, ax: 18, ay: 40,
    draw(ctx, R) {
      pixEllipse(ctx, 18, 18, 10, 9, '#3f8a45');
      pixEllipse(ctx, 15, 14, 6, 6, '#57a545');
      pixEllipse(ctx, 23, 21, 6, 5, '#4f9a3f');
      R(11, 12, 3, 2, '#8fdc7e');
      R(22, 17, 2, 2, '#7de06a');
      fillPolyPx(ctx, [[10, 28], [26, 28], [23, 40], [13, 40]], '#b56a45');
      R(8, 25, 20, 4, '#c97a52');
      R(10, 25, 16, 1, '#e09a72');
      R(14, 32, 2, 7, '#96543a');
      R(22, 30, 2, 9, '#96543a');
    },
  }),

  balcao: (o) => ({
    w: 108, h: 82, ax: 52, ay: 42,
    draw(ctx, R) {
      const v = (o.variant ?? 0) % 4;
      const col = BALCAO_COLS[v];
      const colD = darken(col, 0.28);
      const colL = lighten(col, 0.16);
      const { A, B, C, D } = prism(ctx, 52, 24, 2, 1, 24, '#b0763f', col, colD);
      // detalhes do tampo
      pixLine(ctx, 44, 12, 84, 32, alpha('#000000', 0.12));
      // painel frontal (face esquerda D-C)
      fillPolyPx(ctx, [[D[0] + 4, D[1] + 5], [C[0] - 3, C[1] - 2], [C[0] - 3, C[1] + 22], [D[0] + 4, D[1] + 29]], colL);
      fillPolyPx(ctx, [[D[0] + 7, D[1] + 9], [C[0] - 6, C[1] + 2], [C[0] - 6, C[1] + 18], [D[0] + 7, D[1] + 25]], col);
      // moldura dourada
      R(C[0] - 3, C[1] + 21, 2, 4, '#d9a933');
      // prateleira/objetos no tampo
      const pt = (s: number, t: number): [number, number] => [
        A[0] + s * (B[0] - A[0]) + t * (D[0] - A[0]),
        A[1] + s * (B[1] - A[1]) + t * (D[1] - A[1]),
      ];
      if (v === 0) {
        // Olivaras: caixas de varinha
        for (const [s, t] of [[0.25, 0.4], [0.55, 0.3], [0.7, 0.62], [0.35, 0.72]] as [number, number][]) {
          const [px, py] = pt(s, t);
          R(px - 8, py - 3, 16, 4, '#7a3fa0');
          R(px - 8, py - 3, 16, 1, '#a66fd0');
          R(px - 5, py - 5, 10, 2, '#5a2c7a');
          R(px - 7, py - 7, 14, 2, '#f0e6d0');
        }
        const [px, py] = pt(0.5, 0.5);
        pixLine(ctx, px - 10, py + 2, px + 8, py - 5, '#6b4226', 2);
        R(px + 8, py - 7, 3, 2, '#ffffff');
      } else if (v === 1) {
        // Malkin: tecidos dobrados e chapeu
        const [p1x, p1y] = pt(0.3, 0.45);
        R(p1x - 9, p1y - 2, 18, 5, '#2a9d8f');
        R(p1x - 9, p1y - 2, 18, 1, '#5ccfc2');
        R(p1x - 8, p1y - 6, 16, 4, '#d46a9a');
        R(p1x - 8, p1y - 6, 16, 1, '#f09cc0');
        R(p1x - 8, p1y - 5, 3, 3, '#b84f7e');
        const [p2x, p2y] = pt(0.68, 0.55);
        R(p2x - 10, p2y, 20, 4, '#7a3fa0');
        R(p2x - 6, p2y - 6, 12, 6, '#7a3fa0');
        R(p2x - 4, p2y - 10, 8, 4, '#7a3fa0');
        R(p2x - 1, p2y - 13, 3, 3, '#7a3fa0');
        R(p2x - 6, p2y - 2, 12, 2, '#e8b53a');
      } else if (v === 2) {
        // Sapos: caixas e sapos
        for (const [s, t] of [[0.28, 0.5], [0.62, 0.32]] as [number, number][]) {
          const [px, py] = pt(s, t);
          R(px - 9, py - 2, 18, 7, '#3f8a45');
          R(px - 9, py - 2, 18, 2, '#7dc46f');
          R(px - 9, py + 3, 18, 2, '#2a5e30');
          R(px - 7, py, 14, 2, '#e8b53a');
        }
        const [px, py] = pt(0.35, 0.62);
        R(px - 6, py - 5, 12, 7, '#5aae45');
        R(px - 5, py - 8, 4, 4, '#e8f5e0');
        R(px + 1, py - 8, 4, 4, '#e8f5e0');
        R(px - 4, py - 7, 2, 2, '#2a1a15');
        R(px + 2, py - 7, 2, 2, '#2a1a15');
        R(px - 3, py - 1, 6, 1, '#2f6b28');
      } else {
        // Corujaria: gaiola com coruja
        const [px, py] = pt(0.5, 0.5);
        R(px - 11, py + 4, 22, 3, '#b8872f');
        R(px - 11, py - 16, 22, 2, '#d9a933');
        for (const bx of [-11, -4, 4, 9]) R(px + bx, py - 14, 2, 18, '#d9a933');
        R(px - 9, py - 9, 18, 13, '#e8e0d0');
        R(px - 6, py - 13, 4, 4, '#e8e0d0');
        R(px + 2, py - 13, 4, 4, '#e8e0d0');
        pixEllipse(ctx, px - 4, py - 5, 2, 2, '#f2c94c');
        pixEllipse(ctx, px + 4, py - 5, 2, 2, '#f2c94c');
        R(px - 4, py - 5, 1, 1, '#2a1a15');
        R(px + 4, py - 5, 1, 1, '#2a1a15');
        R(px - 1, py - 2, 2, 2, '#e08a2e');
        R(px - 10, py - 18, 20, 2, '#e8b53a');
      }
    },
  }),
};

function archOpening(ctx: Ctx, x: number, y: number, w: number, h: number, color: string): void {
  const r = Math.floor(w / 2);
  ctx.fillStyle = color;
  for (let yy = 0; yy < h; yy++) {
    let inset = 0;
    if (yy < r) {
      const k = r - yy;
      inset = Math.round(r - Math.sqrt(Math.max(0, r * r - k * k)));
    }
    ctx.fillRect(x + inset, y + yy, w - inset * 2, 1);
  }
}

const spriteCache = new Map<string, PropSprite>();

export function getPropSprite(kind: string, opts: PropOpts = {}): PropSprite {
  const key = kind + '|' + (opts.variant ?? 0) + '|' + (opts.house ?? 'n');
  const cached = spriteCache.get(key);
  if (cached) return cached;
  const b = BUILDERS[kind] || BUILDERS.crate;
  const raw = b(opts);
  const c = makeCanvas(raw.w, raw.h);
  const ctx = c.getContext('2d')!;
  b(opts).draw(ctx, mkR(ctx), opts);
  const out = withOutline(c, OUTLINE, 1, 30);
  const sprite: PropSprite = { canvas: out, ax: raw.ax + 1, ay: raw.ay + 1 };
  spriteCache.set(key, sprite);
  return sprite;
}

function crateBuilder(): RawSprite {
  return {
    w: 44, h: 40, ax: 22, ay: 30,
    draw(ctx, R) {
      miniBox(ctx, 22, 20, 16, 8, 10, '#a3763f', '#855c30', '#6f4c27');
      R(9, 22, 26, 2, '#6f4c27');
      pixLine(ctx, 9, 21, 35, 30, '#855c30');
    },
  };
}
// fallback
(BUILDERS as any).crate = crateBuilder;

const ANIM_KINDS = new Set([
  'caldeirao', 'caldeirao_grande', 'lareira', 'candelabro', 'mesa_leitura',
  'mesa_festa', 'fonte', 'pocao_mesa', 'trofeu', 'coruja',
]);

export function hasPropSprite(kind: string): boolean {
  return kind === 'tapete' || Object.prototype.hasOwnProperty.call(BUILDERS, kind);
}

export function propHasAnim(kind: string): boolean {
  return ANIM_KINDS.has(kind);
}

export function drawGlow(ctx: Ctx, x: number, y: number, r: number, color: string, strength: number): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, alpha(color, strength));
  g.addColorStop(0.5, alpha(color, strength * 0.45));
  g.addColorStop(1, alpha(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

/** Overlays animados (chamas, brilhos, bolhas). sx,sy = ponto de ancora do sprite na tela. */
export function drawPropAnim(ctx: Ctx, kind: string, sx: number, sy: number, t: number, seed = 0): void {
  const fl = Math.sin(t * 9 + seed) * 0.5 + 0.5;
  const fl2 = Math.sin(t * 13 + seed * 2.3) * 0.5 + 0.5;
  switch (kind) {
    case 'candelabro': {
      drawGlow(ctx, sx, sy - 58, 34, '#ffd98a', 0.34 + fl * 0.08);
      ctx.fillStyle = alpha('#fff3b0', 0.5 + fl * 0.4);
      for (const dx of [-12, 0, 12]) {
        const h = 3 + ((Math.sin(t * 11 + dx) + 1) * 1.2);
        ctx.fillRect(sx + dx, sy - 62 - Math.round(h), 1, Math.round(h) + 2);
      }
      break;
    }
    case 'mesa_leitura': {
      drawGlow(ctx, sx - 19, sy - 28, 26, '#ffd98a', 0.3 + fl * 0.08);
      const h = 3 + fl * 2;
      ctx.fillStyle = '#fff3b0';
      ctx.fillRect(sx - 19, sy - 30 - Math.round(h), 1, Math.round(h));
      break;
    }
    case 'mesa_festa': {
      drawGlow(ctx, sx, sy - 32, 26, '#ffd98a', 0.3 + fl2 * 0.08);
      ctx.fillStyle = '#fff3b0';
      ctx.fillRect(sx - 1, sy - 38 - Math.round(fl * 2), 1, 2 + Math.round(fl * 2));
      break;
    }
    case 'caldeirao': {
      for (let i = 0; i < 4; i++) {
        const ph = (t * 0.55 + i * 0.27 + seed) % 1;
        const bx = sx + Math.sin(i * 2.4 + seed) * 8 + Math.sin(t * 3 + i) * 2;
        const by = sy - 22 - ph * 26;
        const r = ph < 0.6 ? 2 : 1;
        ctx.fillStyle = alpha('#9af5b0', (1 - ph) * 0.85);
        ctx.fillRect(Math.round(bx), Math.round(by), r + 1, r + 1);
        ctx.fillStyle = alpha('#e0ffe8', (1 - ph) * 0.7);
        ctx.fillRect(Math.round(bx), Math.round(by), 1, 1);
      }
      drawGlow(ctx, sx, sy - 20, 30, '#5fe08a', 0.16);
      break;
    }
    case 'pocao_mesa': {
      const ph = (t * 0.6 + seed) % 1;
      ctx.fillStyle = alpha('#d9b0ff', 1 - ph);
      ctx.fillRect(Math.round(sx + Math.sin(t * 2 + seed) * 2), Math.round(sy - 28 - ph * 12), 2, 2);
      break;
    }
    case 'caldeirao_grande': {
      // chamas por baixo
      drawGlow(ctx, sx, sy + 16, 56, '#ffb04a', 0.3 + fl * 0.1);
      for (let i = -3; i <= 3; i++) {
        const fx = sx + i * 10;
        const h = 8 + Math.abs(Math.sin(t * 8 + i * 1.7)) * 8;
        pixEllipse(ctx, fx, sy + 20 - Math.round(h / 2), 4, Math.round(h / 2), alpha('#ff8c2e', 0.85));
        pixEllipse(ctx, fx, sy + 20 - Math.round(h / 3), 2, Math.round(h / 3), alpha('#ffd75e', 0.9));
      }
      // bolhas e vapor
      for (let i = 0; i < 7; i++) {
        const ph = (t * 0.5 + i * 0.143) % 1;
        const bx = sx + Math.sin(i * 2.1 + seed) * 26 + Math.sin(t * 2 + i) * 3;
        const by = sy - 32 - ph * 46;
        const r = ph < 0.5 ? 2 : 1;
        ctx.fillStyle = alpha(i % 2 ? '#9af5b0' : '#d8ffe2', (1 - ph) * 0.85);
        ctx.fillRect(Math.round(bx), Math.round(by), r + 1, r + 1);
      }
      drawGlow(ctx, sx, sy - 26, 46, '#5fe08a', 0.18);
      break;
    }
    case 'lareira': {
      drawGlow(ctx, sx, sy - 16, 54, '#ffb04a', 0.32 + fl * 0.1);
      for (let i = -2; i <= 2; i++) {
        const fx = sx + i * 6;
        const h = 9 + Math.abs(Math.sin(t * 9 + i * 1.9)) * 9;
        pixEllipse(ctx, fx, sy - 8 - Math.round(h / 2), 3, Math.round(h / 2), alpha('#ff8c2e', 0.8));
        pixEllipse(ctx, fx, sy - 8 - Math.round(h / 3), 1, Math.round(h / 3), alpha('#ffe27a', 0.9));
      }
      // fagulhas
      for (let i = 0; i < 3; i++) {
        const ph = (t * 0.7 + i * 0.33 + seed) % 1;
        ctx.fillStyle = alpha('#ffd75e', 1 - ph);
        ctx.fillRect(Math.round(sx + Math.sin(t * 4 + i * 2) * 10), Math.round(sy - 24 - ph * 34), 1, 1);
      }
      break;
    }
    case 'fonte': {
      drawGlow(ctx, sx, sy - 46, 36, '#8fd4f8', 0.12 + fl * 0.04);
      for (let i = 0; i < 9; i++) {
        const ph = (t * 0.8 + i * 0.111 + seed) % 1;
        const ang = (i / 9) * Math.PI * 2;
        const rad = 8 + ph * 28;
        const px = sx + Math.cos(ang) * rad * 1.4;
        const py = sy - 54 + Math.sin(ang) * rad * 0.55 + ph * ph * 26;
        ctx.fillStyle = alpha('#c4ecff', (1 - ph) * 0.9);
        ctx.fillRect(Math.round(px), Math.round(py), 2, 2);
      }
      break;
    }
    case 'trofeu': {
      const tw = Math.max(0, Math.sin(t * 2.2 + seed * 3));
      if (tw > 0.92) {
        const k = (tw - 0.92) / 0.08;
        ctx.fillStyle = alpha('#fff6c8', k);
        ctx.fillRect(Math.round(sx + 4), Math.round(sy - 40), 2, 2);
        ctx.fillRect(Math.round(sx - 7), Math.round(sy - 32), 1, 1);
      }
      break;
    }
    case 'coruja': {
      // piscada ocasional
      const blink = (t + seed) % 4.2 < 0.14;
      if (blink) {
        ctx.fillStyle = '#e8e0d0';
        ctx.fillRect(Math.round(sx - 6), Math.round(sy - 44), 3, 2);
        ctx.fillRect(Math.round(sx + 4), Math.round(sy - 44), 3, 2);
      }
      break;
    }
  }
}

/** Tapete desenhado diretamente no piso (camada decorativa). */
export function drawRug(
  ctx: Ctx,
  ox: number,
  oy: number,
  x: number,
  y: number,
  fw: number,
  fh: number,
  variant = 0,
): void {
  const pal = [
    { field: '#8f2c33', border: '#e8b53a', motif: '#c9484e' },
    { field: '#2d3f7e', border: '#cdd6dd', motif: '#3f56a0' },
    { field: '#1f6a42', border: '#e8b53a', motif: '#2f8a58' },
    { field: '#5b2d7a', border: '#e8b53a', motif: '#7a44a0' },
  ][variant % 4];
  const P = (gx: number, gy: number): [number, number] => {
    const p = isoPoint(ox, oy, gx, gy);
    return [p.x, p.y];
  };
  const m = 0.1;
  const x0 = x + m;
  const y0 = y + m;
  const x1 = x + fw - m;
  const y1 = y + fh - m;
  fillPolyPx(ctx, [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)], pal.border);
  const b = 0.22;
  fillPolyPx(ctx, [P(x0 + b, y0 + b), P(x1 - b, y0 + b), P(x1 - b, y1 - b), P(x0 + b, y1 - b)], pal.field);
  // motivo central: losangos
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const cell = 0.42;
  for (let gx = cx - 1.5; gx <= cx + 1.5; gx += cell) {
    for (let gy = cy - 1.5; gy <= cy + 1.5; gy += cell) {
      if (gx < x0 + 0.35 || gx > x1 - 0.35 || gy < y0 + 0.35 || gy > y1 - 0.35) continue;
      const s = 0.11;
      const cxx = Math.round((gx - x0) / cell) * cell + 0.06;
      void cxx;
      fillPolyPx(ctx, [P(gx, gy - s), P(gx + s, gy), P(gx, gy + s), P(gx - s, gy)], pal.motif);
      fillPolyPx(ctx, [P(gx, gy - s * 0.4), P(gx + s * 0.4, gy), P(gx, gy + s * 0.4), P(gx - s * 0.4, gy)], pal.border);
    }
  }
  // franjas nas pontas
  ctx.fillStyle = pal.border;
  for (let t = 0.2; t <= 0.85; t += 0.14) {
    const p1 = P(x0, y0 + (y1 - y0) * t);
    ctx.fillRect(Math.round(p1[0] - 2), Math.round(p1[1]), 2, 1);
    const p2 = P(x1, y0 + (y1 - y0) * t);
    ctx.fillRect(Math.round(p2[0]), Math.round(p2[1]), 2, 1);
  }
  void hash;
  void mix;
}
