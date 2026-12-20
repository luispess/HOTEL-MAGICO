import { audio } from '../../engine/audio';
import { alpha, makeCanvas } from '../../engine/pixel';
import * as S from '../../state';
import { type MiniHost, openMini, localPos, rr, txt, setFont, drawBtn, hit } from '../mini';
import { evalGesture, resamplePolyline, type Pt2 } from '../logic';

interface SpellRound {
  name: string;
  hint: string;
  ctrl: [number, number][];
}

const ROUNDS: SpellRound[] = [
  {
    name: 'Wingardium Leviosa',
    hint: 'Swish and flick: deslize em S e termine subindo.',
    ctrl: [[110, 160], [175, 92], [255, 68], [330, 100], [385, 142], [445, 142], [500, 88], [545, 52]],
  },
  {
    name: 'Lumos',
    hint: 'Faça um laço no ar e termine para a direita.',
    ctrl: [[150, 160], [190, 104], [260, 64], [340, 68], [374, 110], [344, 150], [288, 150], [258, 106], [282, 62], [350, 44], [440, 46], [510, 72]],
  },
  {
    name: 'Expelliarmus',
    hint: 'Zigue-zague firme: direita, baixo, direita.',
    ctrl: [[120, 162], [250, 72], [390, 160], [520, 52]],
  },
];

const NEXT_BTN = { x: 472, y: 182, w: 150, h: 36 };
const SUM_AGAIN = { x: 160, y: 186, w: 150, h: 28 };
const SUM_LEAVE = { x: 330, y: 186, w: 130, h: 28 };

function spline(ctrl: [number, number][], perSeg = 14): Pt2[] {
  const out: Pt2[] = [];
  for (let i = 0; i < ctrl.length - 1; i++) {
    const p0 = ctrl[Math.max(0, i - 1)];
    const p1 = ctrl[i];
    const p2 = ctrl[i + 1];
    const p3 = ctrl[Math.min(ctrl.length - 1, i + 2)];
    for (let k = 0; k < perSeg; k++) {
      const t = k / perSeg;
      const t2 = t * t;
      const t3 = t2 * t;
      const x = 0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
      const y = 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
      out.push({ x, y });
    }
  }
  const last = ctrl[ctrl.length - 1];
  out.push({ x: last[0], y: last[1] });
  return out;
}

function buildBg(): HTMLCanvasElement {
  const c = makeCanvas(640, 240);
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 0, 240);
  grad.addColorStop(0, '#1b1746');
  grad.addColorStop(0.55, '#141a3e');
  grad.addColorStop(1, '#0a0e24');
  g.fillStyle = grad;
  g.fillRect(0, 0, 640, 240);
  // arcos da torre ao fundo
  g.fillStyle = alpha('#2a2a62', 0.55);
  for (const x of [40, 250, 460]) {
    g.beginPath();
    g.moveTo(x, 240); g.lineTo(x, 100); g.quadraticCurveTo(x + 65, 20, x + 130, 100); g.lineTo(x + 130, 240);
    g.closePath(); g.fill();
    g.fillStyle = alpha('#0a0e24', 0.55);
    g.beginPath();
    g.moveTo(x + 14, 240); g.lineTo(x + 14, 106); g.quadraticCurveTo(x + 65, 44, x + 116, 106); g.lineTo(x + 116, 240);
    g.closePath(); g.fill();
    g.fillStyle = alpha('#2a2a62', 0.55);
  }
  // estrelas
  for (let i = 0; i < 70; i++) {
    const sx = (i * 97 + 11) % 640;
    const sy = (i * 53 + 5) % 240;
    g.fillStyle = alpha('#ffffff', 0.1 + ((i * 31) % 10) / 45);
    g.fillRect(sx, sy, 1, 1);
  }
  // vinheta
  const v = g.createRadialGradient(320, 110, 60, 320, 120, 360);
  v.addColorStop(0, 'rgba(255,255,255,0.05)');
  v.addColorStop(1, 'rgba(0,0,0,0.42)');
  g.fillStyle = v;
  g.fillRect(0, 0, 640, 240);
  return c;
}

interface RoundResult {
  acc: number;
  passed: boolean;
}

export function startSpells(): void {
  const host: MiniHost = openMini('🪄 Torre de Feitiços', 662);
  const ctx = host.ctx;
  const bg = buildBg();
  const wnd = S.wand();
  const tolerance = 34 + wnd.gestureBonus;
  const templates = ROUNDS.map((r) => spline(r.ctrl));
  const dots = templates.map((t) => resamplePolyline(t, 44));

  let phase: 'draw' | 'result' | 'summary' = 'draw';
  let roundIdx = 0;
  let drawing = false;
  let stroke: Pt2[] = [];
  let results: RoundResult[] = [];
  let lastAcc = 0;
  let lastPassed = false;
  let summary: { gold: number; points: number; avgAcc: number; passed: number } | null = null;
  let time = 0;

  const curTemplate = (): Pt2[] => templates[roundIdx];

  function reset(): void {
    phase = 'draw';
    roundIdx = 0;
    stroke = [];
    drawing = false;
    results = [];
    summary = null;
  }

  function finishStroke(): void {
    if (!drawing) return;
    drawing = false;
    const r = evalGesture(curTemplate(), stroke, tolerance);
    lastAcc = r.accuracy;
    lastPassed = r.passed;
    results[roundIdx] = { acc: r.accuracy, passed: r.passed };
    audio.sfx(r.passed ? (r.accuracy >= 0.93 ? 'win' : 'magic') : 'error');
    phase = 'result';
  }

  function advance(): void {
    if (roundIdx + 1 >= ROUNDS.length) {
      const passed = results.filter((r) => r && r.passed).length;
      const avg = results.reduce((s, r) => s + (r ? r.acc : 0), 0) / ROUNDS.length;
      const rew = S.rewardSpells(passed, ROUNDS.length, avg);
      summary = { ...rew, avgAcc: avg, passed };
      phase = 'summary';
      audio.sfx(passed >= 2 ? 'win' : 'lose');
    } else {
      roundIdx++;
      stroke = [];
      drawing = false;
      phase = 'draw';
      audio.sfx('click');
    }
  }

  function onDown(e: PointerEvent): void {
    e.preventDefault();
    audio.unlock();
    const p = localPos(host.canvas, e);
    if (phase === 'draw') {
      if (p.x < 0 || p.x > 640 || p.y < 0 || p.y > 240) return;
      drawing = true;
      stroke = [p];
      audio.sfx('bubble');
      return;
    }
    if (phase === 'result') {
      if (hit(p.x, p.y, NEXT_BTN)) {
        audio.sfx('click');
        advance();
      }
      return;
    }
    if (phase === 'summary') {
      if (hit(p.x, p.y, SUM_AGAIN)) {
        audio.sfx('click');
        reset();
        return;
      }
      if (hit(p.x, p.y, SUM_LEAVE)) host.close();
    }
  }

  function onMove(e: PointerEvent): void {
    if (phase !== 'draw' || !drawing) return;
    const p = localPos(host.canvas, e);
    const lastP = stroke[stroke.length - 1];
    if (!lastP || Math.hypot(p.x - lastP.x, p.y - lastP.y) >= 1.6) stroke.push(p);
  }

  function onUp(): void {
    if (phase === 'draw' && drawing) finishStroke();
  }

  function onKey(e: KeyboardEvent): void {
    if (e.code !== 'Space' && e.code !== 'Enter') return;
    if (phase === 'result') { e.preventDefault(); advance(); }
    else if (phase === 'summary') { e.preventDefault(); reset(); }
  }

  host.canvas.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  window.addEventListener('keydown', onKey);
  host.onClose(() => {
    host.canvas.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    window.removeEventListener('keydown', onKey);
  });

  // ============================================================ DESENHO

  function drawTrace(): void {
    if (stroke.length < 2) return;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(stroke[0].x, stroke[0].y);
    for (let i = 1; i < stroke.length; i++) ctx.lineTo(stroke[i].x, stroke[i].y);
    ctx.strokeStyle = alpha('#ffd75e', 0.28);
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.strokeStyle = '#ffe9a8';
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.restore();
    if (drawing && stroke.length) {
      const lastP = stroke[stroke.length - 1];
      ctx.fillStyle = '#fff8d8';
      ctx.beginPath(); ctx.arc(lastP.x, lastP.y, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e8b53a';
      ctx.beginPath(); ctx.arc(lastP.x, lastP.y, 2.5, 0, Math.PI * 2); ctx.fill();
    }
  }

  function renderPlay(): void {
    ctx.drawImage(bg, 0, 0);
    const rd = ROUNDS[roundIdx];
    const tpl = curTemplate();
    const dotPts = dots[roundIdx];

    // titulo
    txt(ctx, rd.name, 22, 10, { size: 22, color: '#ffe08a', outline: '#0a1024' });
    txt(ctx, `Feitiço ${roundIdx + 1} de ${ROUNDS.length}`, 618, 12, { size: 12, color: '#c7d6fa', align: 'right', outline: '#0a1024' });
    txt(ctx, `Tolerância da varinha: ${tolerance}px · aproveitamento mínimo 80%`, 618, 28, { size: 9.5, color: '#9fb2e0', align: 'right', weight: 400, outline: '#0a1024' });

    // caminho pontilhado
    for (let i = 0; i < dotPts.length; i++) {
      const d = dotPts[i];
      const pulse = 0.72 + Math.sin(time * 4 - i * 0.35) * 0.2;
      ctx.fillStyle = alpha('#9fc4ff', pulse);
      ctx.beginPath(); ctx.arc(d.x, d.y, i === 0 || i === dotPts.length - 1 ? 4 : 2.6, 0, Math.PI * 2); ctx.fill();
    }
    // marcadores inicio / fim
    const start = tpl[0];
    const end = tpl[tpl.length - 1];
    ctx.strokeStyle = '#7fe08f';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(start.x, start.y, 10, 0, Math.PI * 2); ctx.stroke();
    txt(ctx, 'INÍCIO', start.x, start.y + 13, { size: 9, color: '#9af0aa', align: 'center', outline: '#0a1024' });
    const ePulse = 10 + Math.sin(time * 6) * 1.5;
    ctx.strokeStyle = '#ffd75e';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(end.x, end.y, ePulse, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffd75e';
    ctx.beginPath(); ctx.arc(end.x, end.y, 3.5, 0, Math.PI * 2); ctx.fill();
    txt(ctx, 'FIM', end.x, end.y + 14, { size: 9, color: '#ffe08a', align: 'center', outline: '#0a1024' });

    drawTrace();

    // rodape
    if (phase === 'draw') {
      rr(ctx, 14, 196, 612, 36, 6, 'rgba(10,16,40,0.82)', '#3f5aa0', 2);
      txt(ctx, `✍️ ${rd.hint}`, 26, 202, { size: 11.5, color: '#ffffff', outline: '#0a1024' });
      txt(ctx, 'Pressione e arraste sem soltar do INÍCIO até o FIM. Ao soltar, o feitiço é avaliado.', 26, 217, { size: 9.5, color: '#9fb2e0', weight: 400 });
    } else {
      const col = lastPassed ? (lastAcc >= 0.93 ? '#ffe08a' : '#8af0a0') : '#ff9a8f';
      rr(ctx, 14, 190, 446, 42, 7, 'rgba(10,16,40,0.9)', col, 2);
      txt(ctx, `${lastPassed ? 'FEITIÇO DOMINADO!' : 'Quase lá...'}  ${Math.round(lastAcc * 100)}%`, 26, 196, { size: 16, color: col, outline: '#0a1024' });
      // barra de precisao
      rr(ctx, 26, 217, 250, 8, 4, '#0d1430', '#3f5aa0', 1);
      ctx.fillStyle = col;
      ctx.fillRect(28, 219, Math.round(246 * Math.max(0, Math.min(1, lastAcc))), 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(28 + Math.round(246 * 0.8) - 1, 215, 2, 12);
      txt(ctx, lastPassed ? 'Aprovado ✓' : 'Mínimo 80% ✗', 290, 214, { size: 10, color: lastPassed ? '#9af0aa' : '#ff9a8f', weight: 400 });
      drawBtn(ctx, NEXT_BTN.x, NEXT_BTN.y, NEXT_BTN.w, NEXT_BTN.h, roundIdx + 1 >= ROUNDS.length ? 'Ver resultado ▸' : 'Próximo feitiço ▸', 'gold', 12.5);
    }
  }

  function renderSummary(): void {
    ctx.drawImage(bg, 0, 0);
    if (!summary) return;
    ctx.fillStyle = 'rgba(6,9,24,0.65)';
    ctx.fillRect(0, 0, 640, 240);
    rr(ctx, 120, 10, 400, 220, 9, '#16244a', '#e8b53a', 3);
    txt(ctx, '✨ Sessão de Feitiços', 320, 20, { size: 23, color: '#ffe08a', align: 'center' });
    for (let i = 0; i < ROUNDS.length; i++) {
      const res = results[i];
      const y = 56 + i * 17;
      txt(ctx, ROUNDS[i].name, 150, y, { size: 12, color: '#ffffff' });
      txt(ctx, res ? `${Math.round(res.acc * 100)}%` : '—', 412, y, { size: 12, color: res && res.passed ? '#8af0a0' : '#ff9a8f', align: 'right' });
      txt(ctx, res && res.passed ? '✓' : '✗', 462, y, { size: 13, color: res && res.passed ? '#8af0a0' : '#ff9a8f', align: 'center' });
    }
    txt(ctx, `Aprovados: ${summary.passed}/${ROUNDS.length} · Precisão média: ${Math.round(summary.avgAcc * 100)}%`, 320, 114, { size: 12, color: '#c7d6fa', align: 'center' });
    txt(ctx, `Recompensa: 🪙 +${summary.gold} galeões   🏆 +${summary.points} pts`, 320, 136, { size: 13, color: '#ffe08a', align: 'center' });
    txt(ctx, summary.passed === ROUNDS.length ? 'Todos os feitiços dominados! A varinha está orgulhosa.' : 'Passe de 80% em cada feitiço para dominá-lo. Treine de novo!', 320, 158, {
      size: 9.5, color: '#9fb2e0', align: 'center', weight: 400,
    });
    drawBtn(ctx, SUM_AGAIN.x, SUM_AGAIN.y, SUM_AGAIN.w, SUM_AGAIN.h, 'Treinar de novo', 'blue', 12);
    drawBtn(ctx, SUM_LEAVE.x, SUM_LEAVE.y, SUM_LEAVE.w, SUM_LEAVE.h, 'Sair', 'gold', 12);
  }

  let last = performance.now();
  function frame(now: number): void {
    if (host.closed) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    time += dt;
    if (phase === 'summary') renderSummary();
    else renderPlay();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// export para testes de logica (modulo sem DOM)
export { ROUNDS as SPELL_ROUNDS, spline };
void setFont;
