export interface Pt2 {
  x: number;
  y: number;
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function resamplePolyline(pts: Pt2[], n: number): Pt2[] {
  if (pts.length === 0) return [];
  if (pts.length === 1) return Array.from({ length: n }, () => ({ x: pts[0].x, y: pts[0].y }));
  const cum: number[] = [0];
  for (let i = 1; i < pts.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  }
  const total = cum[cum.length - 1];
  if (total <= 0.0001) return Array.from({ length: n }, () => ({ x: pts[0].x, y: pts[0].y }));
  const out: Pt2[] = [];
  let seg = 1;
  for (let i = 0; i < n; i++) {
    const target = (i / (n - 1)) * total;
    while (seg < pts.length - 1 && cum[seg] < target) seg++;
    const t0 = cum[seg - 1];
    const t1 = cum[seg];
    const f = t1 > t0 ? (target - t0) / (t1 - t0) : 0;
    out.push({
      x: pts[seg - 1].x + (pts[seg].x - pts[seg - 1].x) * f,
      y: pts[seg - 1].y + (pts[seg].y - pts[seg - 1].y) * f,
    });
  }
  return out;
}

export const GESTURE_POINTS = 24;
export const GESTURE_BASE_TOLERANCE = 34;
export const GESTURE_PASS = 0.8;

/** Precisao do gesto: 1 - distancia_media / (tolerancia * 2.3). */
export function evalGesture(
  template: Pt2[],
  stroke: Pt2[],
  tolerance = GESTURE_BASE_TOLERANCE,
  n = GESTURE_POINTS,
): { accuracy: number; meanDist: number; passed: boolean } {
  if (stroke.length < 2 || template.length < 2) return { accuracy: 0, meanDist: Infinity, passed: false };
  const a = resamplePolyline(template, n);
  const b = resamplePolyline(stroke, n);
  let sum = 0;
  for (let i = 0; i < n; i++) sum += Math.hypot(a[i].x - b[i].x, a[i].y - b[i].y);
  const meanDist = sum / n;
  const accuracy = clamp(1 - meanDist / (tolerance * 2.3), 0, 1);
  return { accuracy, meanDist, passed: accuracy >= GESTURE_PASS };
}

/** Qualidade final da pocao (0.15..1): erros de ingrediente e distancia da zona de fogo. */
export function potionQuality(mistakes: number, heat: number, lo: number, hi: number): number {
  const dist = heat < lo ? lo - heat : heat > hi ? heat - hi : 0;
  const heatPenalty = Math.min(0.5, dist * 2.4);
  return clamp(1 - Math.max(0, mistakes) * 0.18 - heatPenalty, 0.15, 1);
}

export function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = a[i];
    a[i] = a[j];
    a[j] = t;
  }
  return a;
}
