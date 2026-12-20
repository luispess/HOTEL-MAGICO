import { QUIZ, type QuizQ } from '../../data/items';
import { audio } from '../../engine/audio';
import { alpha, makeCanvas } from '../../engine/pixel';
import * as S from '../../state';
import { type MiniHost, openMini, localPos, rr, txt, setFont, drawBtn, hit } from '../mini';
import { shuffle } from '../logic';

const TOTAL = 5;
const OPT_W = 292;
const OPT_H = 42;
const OPT_X = (c: number): number => 22 + c * 304;
const OPT_Y = (r: number): number => 92 + r * 48;
const NEXT_BTN = { x: 484, y: 196, w: 132, h: 30 };
const AGAIN_BTN = { x: 172, y: 172, w: 145, h: 28 };
const LEAVE_BTN = { x: 333, y: 172, w: 135, h: 28 };

function buildBg(): HTMLCanvasElement {
  const c = makeCanvas(640, 240);
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 0, 240);
  grad.addColorStop(0, '#1c2650');
  grad.addColorStop(0.6, '#141b3c');
  grad.addColorStop(1, '#0b1026');
  g.fillStyle = grad;
  g.fillRect(0, 0, 640, 240);
  // estantes laterais estilizadas
  for (const sx of [0, 606]) {
    g.fillStyle = alpha('#3a2618', 0.85);
    g.fillRect(sx, 0, 34, 240);
    const cols = ['#8a3a3a', '#3a5a8a', '#3a7a4e', '#8a7a3a', '#6a3a8a', '#a35a2e'];
    for (let y = 6; y < 240; y += 26) {
      g.fillStyle = alpha('#1a0f08', 0.8);
      g.fillRect(sx + 2, y + 20, 30, 3);
      for (let x = 4; x < 30; x += 6) {
        g.fillStyle = cols[((x * 7 + y) / 3 | 0) % cols.length];
        g.fillRect(sx + x, y + 3 + ((x + y) % 4), 4, 16 - ((x + y) % 4));
      }
    }
  }
  return c;
}

interface Answer {
  chosen: number;
  correct: boolean;
}

export function startQuiz(): void {
  const host: MiniHost = openMini('📚 Biblioteca — Quiz', 662);
  const ctx = host.ctx;
  const bg = buildBg();

  let questions: QuizQ[] = [];
  let phase: 'play' | 'over' = 'play';
  let qIdx = 0;
  let answers: (Answer | null)[] = [];
  let summary: { gold: number; points: number; correct: number } | null = null;

  function reset(): void {
    questions = shuffle(QUIZ).slice(0, TOTAL);
    phase = 'play';
    qIdx = 0;
    answers = Array.from({ length: TOTAL }, () => null);
    summary = null;
  }

  function correctCount(): number {
    return answers.filter((a) => a && a.correct).length;
  }

  function choose(i: number): void {
    if (phase !== 'play' || answers[qIdx]) return;
    const q = questions[qIdx];
    const ok = i === q.a;
    answers[qIdx] = { chosen: i, correct: ok };
    audio.sfx(ok ? 'coin' : 'error');
  }

  function next(): void {
    if (phase !== 'play' || !answers[qIdx]) return;
    if (qIdx + 1 >= TOTAL) {
      const c = correctCount();
      const r = S.rewardQuiz(c, TOTAL);
      summary = { gold: r.gold, points: r.points, correct: c };
      phase = 'over';
      audio.sfx(c >= 4 ? 'win' : c >= 2 ? 'sparkle' : 'lose');
    } else {
      qIdx++;
      audio.sfx('click');
    }
  }

  function onDown(e: PointerEvent): void {
    e.preventDefault();
    audio.unlock();
    const p = localPos(host.canvas, e);
    if (phase === 'over') {
      if (hit(p.x, p.y, AGAIN_BTN)) { audio.sfx('click'); reset(); return; }
      if (hit(p.x, p.y, LEAVE_BTN)) host.close();
      return;
    }
    if (answers[qIdx]) {
      if (hit(p.x, p.y, NEXT_BTN)) { audio.sfx('click'); next(); }
      return;
    }
    for (let i = 0; i < 4; i++) {
      const r = Math.floor(i / 2);
      const c = i % 2;
      if (hit(p.x, p.y, { x: OPT_X(c), y: OPT_Y(r), w: OPT_W, h: OPT_H })) {
        choose(i);
        return;
      }
    }
  }

  function onKey(e: KeyboardEvent): void {
    if (phase === 'over') {
      if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); reset(); }
      return;
    }
    const q = questions[qIdx];
    const ans = answers[qIdx];
    if (ans) {
      if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); next(); }
      return;
    }
    const map: Record<string, number> = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, KeyA: 0, KeyB: 1, KeyC: 2, KeyD: 3 };
    if (q && e.code in map) {
      e.preventDefault();
      choose(map[e.code]);
    }
  }

  host.canvas.addEventListener('pointerdown', onDown);
  window.addEventListener('keydown', onKey);
  host.onClose(() => {
    host.canvas.removeEventListener('pointerdown', onDown);
    window.removeEventListener('keydown', onKey);
  });

  function drawLines(text: string, x: number, y: number, maxW: number, size: number, color: string, lineH: number, align: CanvasTextAlign, weight: 400 | 700, maxLines = 2): number {
    setFont(ctx, size, weight);
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'top';
    const words = text.split(' ');
    const lines: string[] = [];
    let line = '';
    for (const wd of words) {
      const t = line ? line + ' ' + wd : wd;
      if (ctx.measureText(t).width > maxW && line) {
        lines.push(line);
        line = wd;
      } else line = t;
    }
    if (line) lines.push(line);
    const shown = lines.slice(0, maxLines);
    if (lines.length > maxLines) shown[maxLines - 1] = shown[maxLines - 1].slice(0, -1) + '…';
    for (let i = 0; i < shown.length; i++) ctx.fillText(shown[i], x, y + i * lineH);
    return y + shown.length * lineH;
  }

  function renderPlay(): void {
    ctx.drawImage(bg, 0, 0);
    const q = questions[qIdx];
    const ans = answers[qIdx];

    // cabecalho
    txt(ctx, `Pergunta ${qIdx + 1} de ${TOTAL}`, 46, 12, { size: 14, color: '#ffe08a' });
    txt(ctx, `✅ ${correctCount()}`, 594, 12, { size: 14, color: '#8af0a0', align: 'right' });
    for (let i = 0; i < TOTAL; i++) {
      const dx = 300 + i * 16;
      ctx.fillStyle = '#0a1024';
      ctx.beginPath(); ctx.arc(dx, 20, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = i < qIdx ? (answers[i] && answers[i]!.correct ? '#4fd06a' : '#e04848') : i === qIdx ? '#ffd75e' : '#3a477a';
      ctx.beginPath(); ctx.arc(dx, 20, 4, 0, Math.PI * 2); ctx.fill();
    }
    // pergunta
    drawLines(q.q, 320, 40, 560, 16, '#ffffff', 20, 'center', 700, 2);

    // opcoes
    const letters = ['A', 'B', 'C', 'D'];
    for (let i = 0; i < 4; i++) {
      const r = Math.floor(i / 2);
      const c = i % 2;
      const x = OPT_X(c);
      const y = OPT_Y(r);
      let fill1 = '#3f76d8', fill2 = '#2248a0', border = '#0b1430', ink = '#ffffff';
      if (ans) {
        if (i === q.a) { fill1 = '#3fae62'; fill2 = '#1f7539'; border = '#b8ffd0'; }
        else if (i === ans.chosen) { fill1 = '#c9484e'; fill2 = '#8a262c'; border = '#ffc0c0'; }
        else { fill1 = '#28325a'; fill2 = '#1a2244'; border = '#39456e'; ink = '#8f9cc4'; }
      }
      const g = ctx.createLinearGradient(0, y, 0, y + OPT_H);
      g.addColorStop(0, fill1);
      g.addColorStop(0.55, fill2);
      g.addColorStop(1, fill2);
      rr(ctx, x, y, OPT_W, OPT_H, 6, g, border, 2);
      // letra
      ctx.fillStyle = alpha('#000000', 0.25);
      ctx.beginPath(); ctx.arc(x + 23, y + OPT_H / 2, 13, 0, Math.PI * 2); ctx.fill();
      txt(ctx, letters[i], x + 23, y + OPT_H / 2 - 7, { size: 15, color: i === q.a && ans ? '#d8ffe4' : ink, align: 'center' });
      if (ans && i === q.a) txt(ctx, '✓', x + OPT_W - 16, y + OPT_H / 2 - 9, { size: 16, color: '#d8ffe4', align: 'center' });
      else if (ans && i === ans.chosen) txt(ctx, '✗', x + OPT_W - 16, y + OPT_H / 2 - 9, { size: 16, color: '#ffd8d8', align: 'center' });
      drawLines(q.opts[i], x + 42, y + 8, OPT_W - 70, 12.5, ink, 15, 'left', 700, 2);
    }

    // rodape
    if (!ans) {
      txt(ctx, 'Clique na resposta correta (ou use as teclas 1-4 / A-D). Cada acerto rende galeões e pontos para sua casa!', 320, 208, {
        size: 10, color: '#9fb2e0', align: 'center', weight: 400,
      });
    } else {
      const ok = ans.correct;
      rr(ctx, 14, 186, 612, 48, 7, ok ? 'rgba(24,70,44,0.92)' : 'rgba(84,26,30,0.92)', ok ? '#4fd06a' : '#e04848', 2);
      txt(ctx, ok ? '✅ Resposta correta!' : '❌ Resposta errada.', 26, 192, { size: 14, color: ok ? '#b8ffd0' : '#ffd0d0' });
      drawLines(q.why, 26, 212, 440, 10.5, '#e8f0ff', 13, 'left', 400, 2);
      drawBtn(ctx, NEXT_BTN.x, NEXT_BTN.y, NEXT_BTN.w, NEXT_BTN.h, qIdx + 1 >= TOTAL ? 'Ver resultado ▸' : 'Próxima ▸', 'gold', 12);
    }
  }

  function renderOver(): void {
    ctx.drawImage(bg, 0, 0);
    if (!summary) return;
    ctx.fillStyle = 'rgba(6,9,24,0.72)';
    ctx.fillRect(0, 0, 640, 240);
    rr(ctx, 120, 18, 400, 204, 9, '#16244a', '#e8b53a', 3);
    txt(ctx, '📚 Resultado do Quiz', 320, 28, { size: 23, color: '#ffe08a', align: 'center' });
    const c = summary.correct;
    txt(ctx, `${c} / ${TOTAL} acertos`, 320, 62, { size: 24, color: c >= 4 ? '#8af0a0' : c >= 2 ? '#ffe08a' : '#ff9a8f', align: 'center' });
    for (let i = 0; i < TOTAL; i++) {
      const a = answers[i];
      const dx = 250 + i * 35;
      ctx.fillStyle = a && a.correct ? '#2f9a4e' : '#a8323a';
      ctx.beginPath(); ctx.arc(dx, 100, 11, 0, Math.PI * 2); ctx.fill();
      txt(ctx, a && a.correct ? '✓' : '✗', dx, 92, { size: 14, color: '#ffffff', align: 'center' });
    }
    txt(ctx, `Recompensa: 🪙 +${summary.gold} galeões   🏆 +${summary.points} pts`, 320, 124, { size: 13, color: '#ffe08a', align: 'center' });
    const msg = c === TOTAL ? 'Perfeito! Madame Pince quase sorriu.' : c >= 4 ? 'Excelente! Você conhece bem o mundo bruxo.' : c >= 2 ? 'Bom começo — estude um pouco mais na Biblioteca.' : 'Psiu! Que tal reler um livro e tentar de novo?';
    drawLines(msg, 320, 148, 350, 10.5, '#c7d6fa', 13, 'center', 400, 2);
    drawBtn(ctx, AGAIN_BTN.x, AGAIN_BTN.y, AGAIN_BTN.w, AGAIN_BTN.h, 'Jogar de novo', 'blue', 12);
    drawBtn(ctx, LEAVE_BTN.x, LEAVE_BTN.y, LEAVE_BTN.w, LEAVE_BTN.h, 'Sair', 'gold', 12);
  }

  reset();

  let last = performance.now();
  function frame(now: number): void {
    if (host.closed) return;
    last = now;
    if (phase === 'over') renderOver();
    else renderPlay();
    requestAnimationFrame(frame);
  }
  void last;
  requestAnimationFrame(frame);
}
