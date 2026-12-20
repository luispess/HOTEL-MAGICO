import { Dir, RoomDef } from '../types';
import { TW, TH, HTW, HTH, WALL_H, WALL_TRIM, WALL_FULL, VIEW_H } from './consts';

export { TW, TH, HTW, HTH, WALL_H, WALL_TRIM, WALL_FULL, VIEW_H };

export interface Pt {
  x: number;
  y: number;
}

/** Converte coordenadas fracionarias de grade (unidades de tile, centro do tile em x+0.5) para tela. */
export function isoPoint(ox: number, oy: number, gx: number, gy: number): Pt {
  return { x: ox + (gx - gy) * HTW, y: oy + (gx + gy) * HTH };
}

export function tileCenter(ox: number, oy: number, tx: number, ty: number): Pt {
  return isoPoint(ox, oy, tx + 0.5, ty + 0.5);
}

export function screenToGrid(ox: number, oy: number, sx: number, sy: number): Pt {
  const dx = (sx - ox) / HTW;
  const dy = (sy - oy) / HTH;
  return { x: (dx + dy) / 2, y: (dy - dx) / 2 };
}

export function cameraFor(w: number, h: number, viewW: number): { ox: number; oy: number } {
  const sum = w + h;
  const ox = Math.round(viewW / 2 - (w - h) * 16);
  const oy = Math.round(Math.min(94, 306 - (sum - 1) * 16));
  return { ox, oy };
}

/** Direcao do sprite a partir do deslocamento em tiles de grade. */
export function dirFromDelta(dx: number, dy: number, prev: Dir): Dir {
  const sx = dx - dy;
  const sy = dx + dy;
  if (Math.abs(sx) < 0.001 && Math.abs(sy) < 0.001) return prev;
  const ang = Math.atan2(sy, sx); // -PI..PI, y para baixo
  // direcoes dos sprites: SE=26.6deg, SW=153.4deg, NW=206.6deg, NE=333.4deg
  const dirs: { d: Dir; a: number }[] = [
    { d: 'SE', a: 0.4636 },
    { d: 'SW', a: 2.6779 },
    { d: 'NW', a: 3.6052 },
    { d: 'NE', a: 5.8195 },
  ];
  let best: Dir = prev;
  let bestScore = -Infinity;
  for (const { d, a } of dirs) {
    const diff = Math.abs(Math.atan2(Math.sin(ang - a), Math.cos(ang - a)));
    let score = -diff;
    if (d === prev) score += 0.08; // empate favorece manter a direcao
    if (score > bestScore) {
      bestScore = score;
      best = d;
    }
  }
  return best;
}

export interface Camera {
  ox: number;
  oy: number;
  viewW: number;
}

export function roomBounds(def: Pick<RoomDef, 'w' | 'h'>, cam: Camera): { left: number; right: number; top: number; bottom: number } {
  return {
    left: cam.ox - def.h * HTW,
    right: cam.ox + def.w * HTW,
    top: cam.oy - WALL_H - WALL_TRIM,
    bottom: cam.oy + (def.w + def.h) * HTH,
  };
}
