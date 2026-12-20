import test from 'node:test';
import assert from 'node:assert/strict';
import tk from './testkit.cjs';

const { logic } = tk;

function line(n = 20) {
  return Array.from({ length: n }, (_, i) => ({ x: i * 10, y: 50 }));
}

test('evalGesture: gesto identico ao modelo passa com precisao 1', () => {
  const tpl = line();
  const r = logic.evalGesture(tpl, tpl);
  assert.equal(r.passed, true);
  assert.ok(r.accuracy > 0.999, `accuracy=${r.accuracy}`);
  assert.ok(r.meanDist < 1e-6);
});

test('evalGesture: ruido pequeno passa, desvio grande reprova', () => {
  const tpl = line();
  const small = tpl.map((p) => ({ x: p.x, y: p.y + 4 }));
  const r1 = logic.evalGesture(tpl, small);
  assert.equal(r1.passed, true, `acc=${r1.accuracy}`);

  const far = tpl.map((p) => ({ x: p.x, y: p.y + 120 }));
  const r2 = logic.evalGesture(tpl, far);
  assert.equal(r2.passed, false, `acc=${r2.accuracy}`);
});

test('evalGesture: mais tolerancia (varinha) aumenta a precisao', () => {
  const tpl = line();
  const off = tpl.map((p) => ({ x: p.x, y: p.y + 20 }));
  const base = logic.evalGesture(tpl, off, logic.GESTURE_BASE_TOLERANCE);
  const wand = logic.evalGesture(tpl, off, logic.GESTURE_BASE_TOLERANCE + 13);
  assert.ok(wand.accuracy > base.accuracy);
  assert.equal(base.passed, false);
  assert.equal(wand.passed, true);
});

test('evalGesture: traco degenerado reprova', () => {
  const tpl = line();
  assert.equal(logic.evalGesture(tpl, [{ x: 0, y: 0 }]).passed, false);
  assert.equal(logic.evalGesture(tpl, []).passed, false);
  assert.equal(logic.evalGesture(tpl, [{ x: 5, y: 5 }, { x: 5, y: 5 }]).passed, false);
});

test('evalGesture: direcao invertida nao passa', () => {
  const tpl = line();
  const rev = tpl.slice().reverse();
  const r = logic.evalGesture(tpl, rev);
  assert.equal(r.passed, false);
});

test('potionQuality: pontos e limites', () => {
  assert.equal(logic.potionQuality(0, 0.5, 0.4, 0.66), 1);
  assert.ok(logic.potionQuality(0, 0.3, 0.4, 0.66) < 1);
  assert.ok(logic.potionQuality(1, 0.5, 0.4, 0.66) < 1);
  assert.ok(logic.potionQuality(3, 0.0, 0.4, 0.66) >= 0.15);
  assert.ok(logic.potionQuality(0, 0.39, 0.4, 0.66) < 1);
  assert.ok(logic.potionQuality(0, 0.67, 0.4, 0.66) < 1);
  assert.equal(logic.potionQuality(-5, 0.5, 0.4, 0.66), 1);
  assert.ok(Math.abs(logic.potionQuality(1, 0.5, 0.4, 0.66) - 0.82) < 1e-9);
});

test('resamplePolyline: n pontos uniformes ao longo do comprimento', () => {
  const pts = logic.resamplePolyline([{ x: 0, y: 0 }, { x: 100, y: 0 }], 5);
  assert.equal(pts.length, 5);
  assert.deepEqual(pts[0], { x: 0, y: 0 });
  assert.deepEqual(pts[4], { x: 100, y: 0 });
  assert.ok(Math.abs(pts[2].x - 50) < 1e-6);
});

test('shuffle: permutacao e nao muta a entrada', () => {
  const src = [1, 2, 3, 4, 5, 6, 7, 8];
  const out = logic.shuffle(src);
  assert.deepEqual(src, [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(out.slice().sort((a, b) => a - b), src);
});

test('clamp', () => {
  assert.equal(logic.clamp(5, 0, 3), 3);
  assert.equal(logic.clamp(-1, 0, 3), 0);
  assert.equal(logic.clamp(2, 0, 3), 2);
});
