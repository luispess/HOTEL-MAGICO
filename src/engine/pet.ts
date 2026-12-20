import { Dir } from '../types';
import { flipH, makeCanvas, withOutline } from './pixel';

export const PET_W = 18;
export const PET_H = 16;
export const PET_AX = 9;
export const PET_AY = 15;

type R = (x: number, y: number, w: number, h: number, c: string) => void;

function paintPet(id: string, R: R): void {
  if (id === 'coruja') {
    const b = '#9b6a35';
    const d = '#6e4620';
    const l = '#e6cfa4';
    R(3, 1, 3, 3, b); R(10, 1, 3, 3, b);
    R(3, 0, 2, 1, d); R(11, 0, 2, 1, d);
    R(3, 3, 10, 5, b); R(4, 2, 8, 1, b);
    R(5, 8, 6, 4, b); R(6, 8, 4, 3, l);
    R(2, 5, 2, 4, d); R(12, 5, 2, 4, d);
    R(5, 4, 2, 2, '#ffe08a'); R(9, 4, 2, 2, '#ffe08a');
    R(5, 5, 1, 1, '#241a27'); R(10, 5, 1, 1, '#241a27');
    R(7, 6, 2, 2, '#e8a03a');
    R(5, 12, 2, 1, '#e8a03a'); R(9, 12, 2, 1, '#e8a03a');
  } else if (id === 'gato') {
    const b = '#d98a3a';
    const d = '#a8621f';
    const l = '#f2cf9a';
    R(2, 6, 10, 5, b); R(7, 6, 5, 2, d);
    R(9, 3, 5, 4, b); R(9, 2, 2, 1, d); R(13, 2, 1, 1, d);
    R(10, 5, 1, 1, '#241a27'); R(12, 5, 1, 1, '#241a27');
    R(14, 6, 1, 1, '#f08a9a');
    R(10, 7, 3, 1, l);
    R(3, 10, 2, 2, d); R(6, 10, 2, 2, d); R(10, 10, 2, 2, d);
    R(1, 5, 1, 4, d); R(0, 4, 1, 2, d);
  } else if (id === 'sapo') {
    const b = '#5fae4a';
    const d = '#3f7f32';
    const l = '#a8dc7a';
    R(2, 6, 12, 5, b); R(3, 5, 10, 1, b);
    R(3, 3, 4, 3, b); R(9, 3, 4, 3, b);
    R(4, 3, 2, 2, '#fff6c8'); R(10, 3, 2, 2, '#fff6c8');
    R(4, 4, 1, 1, '#241a27'); R(11, 4, 1, 1, '#241a27');
    R(5, 8, 6, 2, l);
    R(5, 7, 6, 1, d);
    R(1, 10, 3, 2, b); R(12, 10, 3, 2, b);
    R(2, 9, 2, 1, d); R(12, 9, 2, 1, d);
  } else {
    // rato
    const b = '#9aa0b0';
    const d = '#6f7588';
    const p = '#f0a8b8';
    R(4, 6, 8, 5, b); R(10, 5, 4, 4, b); R(9, 4, 2, 2, p); R(12, 3, 2, 3, p);
    R(12, 6, 1, 1, '#241a27'); R(14, 7, 1, 1, p);
    R(4, 10, 2, 1, d); R(8, 10, 2, 1, d);
    R(1, 8, 3, 1, p); R(0, 7, 1, 1, p); R(2, 9, 1, 2, p);
  }
}

const cache = new Map<string, HTMLCanvasElement>();

export function getPetFrame(petId: string, dir: Dir, phase: number): HTMLCanvasElement {
  const mirror = dir === 'SW' || dir === 'NW';
  const key = petId + '|' + (mirror ? 1 : 0);
  const hit = cache.get(key);
  if (hit) return hit;
  const inner = makeCanvas(PET_W - 2, PET_H - 2);
  const g = inner.getContext('2d')!;
  const bob = phase > 0 ? 1 : 0;
  const R: R = (x, y, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(x + 1, y + 1 + bob, w, h);
  };
  if (petId === 'coruja' || petId === 'gato' || petId === 'sapo' || petId === 'rato') {
    paintPet(petId, R);
  } else {
    paintPet('gato', R);
  }
  const framed = withOutline(inner, '#241a27', 1, 30);
  const out = mirror ? flipH(framed) : framed;
  cache.set(key, out);
  return out;
}
