export interface Tile {
  x: number;
  y: number;
}

const DIRS8: [number, number][] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];

export function idx(w: number, x: number, y: number): number {
  return y * w + x;
}

export function inBounds(w: number, h: number, x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < w && y < h;
}

/**
 * BFS em 8 direcoes (sem cortar cantos). Retorna caminho incluindo o destino, excluindo a origem.
 * Se goal for bloqueado, retorna null.
 */
export function findPath(
  w: number,
  h: number,
  blocked: boolean[],
  from: Tile,
  to: Tile,
): Tile[] | null {
  if (!inBounds(w, h, to.x, to.y)) return null;
  if (blocked[idx(w, to.x, to.y)]) return null;
  if (from.x === to.x && from.y === to.y) return [];
  const prev = new Int32Array(w * h).fill(-1);
  const seen = new Uint8Array(w * h);
  const q: number[] = [];
  const start = idx(w, from.x, from.y);
  const goal = idx(w, to.x, to.y);
  seen[start] = 1;
  q.push(start);
  let head = 0;
  let found = false;
  while (head < q.length) {
    const cur = q[head++];
    if (cur === goal) {
      found = true;
      break;
    }
    const cx = cur % w;
    const cy = (cur / w) | 0;
    for (const [dx, dy] of DIRS8) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (!inBounds(w, h, nx, ny)) continue;
      const ni = idx(w, nx, ny);
      if (seen[ni] || blocked[ni]) continue;
      if (dx !== 0 && dy !== 0) {
        // nao atravessar cantos
        if (blocked[idx(w, cx + dx, cy)] || blocked[idx(w, cx, cy + dy)]) continue;
      }
      seen[ni] = 1;
      prev[ni] = cur;
      q.push(ni);
    }
  }
  if (!found) return null;
  const path: Tile[] = [];
  let cur = goal;
  while (cur !== start) {
    path.push({ x: cur % w, y: (cur / w) | 0 });
    cur = prev[cur];
    if (cur < 0) return null;
  }
  path.reverse();
  return path;
}

/** Caminha ate um tile alcancavel adjacente (8 vizinhos) a qualquer tile de `targets`. */
export function findPathToAdjacent(
  w: number,
  h: number,
  blocked: boolean[],
  from: Tile,
  targets: Tile[],
): { path: Tile[]; stand: Tile } | null {
  const isAdj = (t: Tile): boolean => {
    for (const g of targets) {
      if (Math.abs(t.x - g.x) <= 1 && Math.abs(t.y - g.y) <= 1 && !(t.x === g.x && t.y === g.y)) return true;
    }
    return false;
  };
  const targetSet = new Set(targets.map((t) => idx(w, t.x, t.y)));
  const blockedSet = (x: number, y: number): boolean => blocked[idx(w, x, y)] || targetSet.has(idx(w, x, y));
  if (isAdj(from)) return { path: [], stand: from };
  const prev = new Int32Array(w * h).fill(-1);
  const seen = new Uint8Array(w * h);
  const q: number[] = [];
  const start = idx(w, from.x, from.y);
  seen[start] = 1;
  q.push(start);
  let head = 0;
  let goal = -1;
  while (head < q.length) {
    const cur = q[head++];
    const cx = cur % w;
    const cy = (cur / w) | 0;
    if (isAdj({ x: cx, y: cy }) && !blocked[cur]) {
      goal = cur;
      break;
    }
    for (const [dx, dy] of DIRS8) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (!inBounds(w, h, nx, ny)) continue;
      const ni = idx(w, nx, ny);
      if (seen[ni] || blockedSet(nx, ny)) continue;
      if (dx !== 0 && dy !== 0) {
        if (blockedSet(cx + dx, cy) || blockedSet(cx, cy + dy)) continue;
      }
      seen[ni] = 1;
      prev[ni] = cur;
      q.push(ni);
    }
  }
  if (goal < 0) return null;
  const path: Tile[] = [];
  let cur = goal;
  while (cur !== start) {
    path.push({ x: cur % w, y: (cur / w) | 0 });
    cur = prev[cur];
    if (cur < 0) return null;
  }
  path.reverse();
  return { path, stand: { x: goal % w, y: (goal / w) | 0 } };
}
