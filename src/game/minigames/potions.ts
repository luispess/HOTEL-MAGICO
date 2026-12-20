import { RECIPES, type Recipe } from '../../data/items';
import { audio } from '../../engine/audio';
import { alpha, lighten, makeCanvas } from '../../engine/pixel';
import * as S from '../../state';
import { type MiniHost, openMini, localPos, rr, txt, setFont, drawBtn, hit } from '../mini';
import { potionQuality, shuffle } from '../logic';

type Step = 'recipe' | 'ingredients' | 'stir' | 'heat' | 'result';

const CX = 312;
const CY = 128;
const CARD_X = (i: number): number => 16 + i * 206;
const CARD_Y = 22;
const CARD_W = 196;
const CARD_H = 190;
const OPT_X = (c: number): number => 424 + c * 103;
const OPT_Y = (r: number): number => 44 + r * 56;
const OPT_W = 98;
const OPT_H = 44;
const RES_RECIPE = { x: 180, y: 170, w: 140, h: 26 };
const RES_LEAVE = { x: 330, y: 170, w: 130, h: 26 };

interface Opt {
  name: string;
  ok: boolean;
}

function buildBg(): HTMLCanvasElement {
  const c = makeCanvas(640, 240);
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 0, 240);
  grad.addColorStop(0, '#131a3c');
  grad.addColorStop(1, '#090d20');
  g.fillStyle = grad;
  g.fillRect(0, 0, 640, 240);
  for (let row = 0; row < 12; row++) {
    const off = (row % 2) * 22;
    for (let x = -off; x < 640; x += 44) {
      g.fillStyle = alpha('#ffffff', 0.025);
      g.fillRect(x + off, 6 + row * 20, 40, 1);
      g.fillStyle = alpha('#000000', 0.14);
      g.fillRect(x + off, 6 + row * 20 + 19, 40, 1);
      g.fillStyle = alpha('#000000', 0.1);
      g.fillRect(x + off + 40, 6 + row * 20, 1, 19);
    }
  }
  // brilho esverdeado no centro
  const gl = g.createRadialGradient(312, 140, 10, 312, 140, 150);
  gl.addColorStop(0, 'rgba(90, 220, 140, 0.16)');
  gl.addColorStop(1, 'rgba(90, 220, 140, 0)');
  g.fillStyle = gl;
  g.fillRect(0, 0, 640, 240);
  return c;
}

export function startPotions(): void {
  const host: MiniHost = openMini('🧪 Aula de Poções', 662);
  const ctx = host.ctx;
  const bg = buildBg();

  let step: Step = 'recipe';
  let recipeIdx = 0;
  let recipe: Recipe = RECIPES[0];
  let options: Opt[] = [];
  let usedOpts: boolean[] = [];
  let added = 0;
  let mistakes = 0;
  let wrongFlash = -1;
  let wrongT = 0;
  let shakeT = 0;
  let dragging = false;
  let lastAngle = 0;
  let totalAngle = 0;
  let heat = 0;
  let heatDir = 1;
  let result: { gold: number; points: number; quality: number } | null = null;
  let time = 0;

  function pickRecipe(i: number): void {
    recipeIdx = i;
    recipe = RECIPES[i];
    const all: Opt[] = [
      ...recipe.ingredients.map((name) => ({ name, ok: true })),
      ...recipe.decoys.map((name) => ({ name, ok: false })),
    ];
    options = shuffle(all);
    usedOpts = options.map(() => false);
    added = 0;
    mistakes = 0;
    wrongFlash = -1;
    totalAngle = 0;
    dragging = false;
    heat = 0;
    heatDir = 1;
    result = null;
    step = 'ingredients';
  }

  function clickOption(idx: number): void {
    if (step !== 'ingredients' || usedOpts[idx]) return;
    const o = options[idx];
    if (o.ok && o.name === recipe.ingredients[added]) {
      usedOpts[idx] = true;
      added++;
      audio.sfx('bubble');
      if (added >= recipe.ingredients.length) {
        step = 'stir';
        dragging = false;
        totalAngle = 0;
        audio.sfx('click');
      }
    } else {
      mistakes++;
      wrongFlash = idx;
      wrongT = 0.45;
      shakeT = 0.18;
      audio.sfx('error');
    }
  }

  function lockHeat(): void {
    if (step !== 'heat') return;
    const q = potionQuality(mistakes, heat, recipe.heat[0], recipe.heat[1]);
    const r = S.rewardPotions(recipeIdx, q);
    result = { gold: r.gold, points: r.points, quality: q };
    step = 'result';
    audio.sfx(q >= 0.65 ? 'win' : 'lose');
  }

  function onDown(e: PointerEvent): void {
    e.preventDefault();
    audio.unlock();
    const p = localPos(host.canvas, e);
    if (step === 'recipe') {
      if (p.y >= CARD_Y && p.y <= CARD_Y + CARD_H) {
        for (let i = 0; i < RECIPES.length; i++) {
          if (hit(p.x, p.y, { x: CARD_X(i), y: CARD_Y, w: CARD_W, h: CARD_H })) {
            audio.sfx('click');
            pickRecipe(i);
            return;
          }
        }
      }
      return;
    }
    if (step === 'ingredients') {
      for (let i = 0; i < options.length; i++) {
        const r = Math.floor(i / 2);
        const c = i % 2;
        if (hit(p.x, p.y, { x: OPT_X(c), y: OPT_Y(r), w: OPT_W, h: OPT_H })) {
          clickOption(i);
          return;
        }
      }
      return;
    }
    if (step === 'stir') {
      const d = Math.hypot(p.x - CX, p.y - CY);
      if (d > 20 && d < 160) {
        dragging = true;
        lastAngle = Math.atan2(p.y - CY, p.x - CX);
      }
      return;
    }
    if (step === 'heat') {
      lockHeat();
      return;
    }
    if (step === 'result') {
      if (hit(p.x, p.y, RES_RECIPE)) {
        audio.sfx('click');
        result = null;
        step = 'recipe';
        return;
      }
      if (hit(p.x, p.y, RES_LEAVE)) host.close();
    }
  }

  function onMove(e: PointerEvent): void {
    if (step !== 'stir' || !dragging) return;
    const p = localPos(host.canvas, e);
    const ang = Math.atan2(p.y - CY, p.x - CX);
    let d = ang - lastAngle;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    lastAngle = ang;
    totalAngle += d;
    const need = recipe.stirs * Math.PI * 2;
    if (Math.abs(totalAngle) >= need) {
      totalAngle = need;
      dragging = false;
      step = 'heat';
      heat = 0;
      heatDir = 1;
      audio.sfx('sparkle');
    }
  }

  function onUp(): void {
    dragging = false;
  }

  function onKey(e: KeyboardEvent): void {
    if (e.code !== 'Space' && e.code !== 'Enter') return;
    if (step === 'heat') {
      e.preventDefault();
      lockHeat();
    }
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

  function ell(x: number, y: number, rx: number, ry: number, color: string): void {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawCauldron(liquid: string, fill: number, t: number, boiling: number): void {
    const cx = CX;
    const cy = CY;
    const h = Math.max(0, Math.min(1, fill));
    // chamas
    for (let i = -2; i <= 2; i++) {
      const fh = 10 + Math.abs(Math.sin(t * 8 + i * 1.7)) * (6 + boiling * 8);
      const fx = cx + i * 14;
      ctx.fillStyle = '#ff8c2e';
      ctx.beginPath(); ctx.ellipse(fx, cy + 46 - fh / 2, 6, fh / 2 + 2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd75e';
      ctx.beginPath(); ctx.ellipse(fx, cy + 45 - fh / 4, 3, fh / 3 + 1, 0, 0, Math.PI * 2); ctx.fill();
    }
    // corpo
    ell(cx, cy + 10, 60, 48, '#12111c');
    ell(cx, cy + 8, 55, 43, '#2b2a3c');
    ctx.fillStyle = alpha('#ffffff', 0.08);
    ctx.beginPath(); ctx.ellipse(cx - 27, cy + 2, 11, 26, -0.3, 0, Math.PI * 2); ctx.fill();
    // boca
    ell(cx, cy - 26, 62, 19, '#3d3b52');
    ell(cx, cy - 26, 54, 14, '#0e0d16');
    // liquido
    const lry = Math.round(3 + 9 * h);
    ell(cx, cy - 24, 47, lry, liquid);
    ell(cx - 15, cy - 27, 21, Math.max(1, Math.round(lry * 0.32)), lighten(liquid, 0.35));
    // bolhas
    if (h > 0.05) {
      for (let i = 0; i < 6; i++) {
        const ph = (t * (0.6 + boiling * 0.5) + i * 0.19) % 1;
        const bx = cx + Math.sin(i * 2.3 + t * 1.5) * (28 - i * 2);
        const r = 2 + (i % 3);
        ell(bx, cy - 27 - ph * (16 + boiling * 18), r, r, alpha(lighten(liquid, 0.5), 1 - ph));
      }
    }
    // pes
    ctx.fillStyle = '#12111c';
    ctx.fillRect(cx - 46, cy + 42, 16, 10);
    ctx.fillRect(cx + 30, cy + 42, 16, 10);
  }

  function drawSidePanels(): void {
    rr(ctx, 8, 8, 196, 224, 6, 'rgba(14,22,50,0.88)', '#3f5aa0', 2);
    if (step !== 'recipe') rr(ctx, 420, 8, 212, 224, 6, 'rgba(14,22,50,0.88)', '#3f5aa0', 2);
  }

  function drawFlask(x: number, y: number, color: string): void {
    ctx.fillStyle = '#cfe0f8';
    ctx.fillRect(x - 4, y - 18, 8, 12);
    ctx.fillStyle = color;
    ell(x, y, 15, 13, color);
    ctx.fillStyle = '#cfe0f8';
    ctx.beginPath(); ctx.ellipse(x, y - 11, 17, 5, 0, 0, Math.PI); ctx.stroke();
    ctx.fillStyle = '#e8f0ff';
    ctx.fillRect(x - 8, y - 5, 3, 3);
    ctx.fillStyle = '#8a5a34';
    ctx.fillRect(x - 5, y - 22, 10, 4);
  }

  function renderRecipeSelect(): void {
    ctx.drawImage(bg, 0, 0);
    txt(ctx, 'Escolha uma receita para preparar', 320, 3, { size: 12, color: '#ffe08a', align: 'center', outline: '#0a1024' });
    for (let i = 0; i < RECIPES.length; i++) {
      const r = RECIPES[i];
      const x = CARD_X(i);
      const y = CARD_Y;
      const g = ctx.createLinearGradient(0, y, 0, y + CARD_H);
      g.addColorStop(0, '#1c2c5e');
      g.addColorStop(1, '#111a3e');
      rr(ctx, x, y, CARD_W, CARD_H, 7, g, r.color, 2);
      ctx.fillStyle = alpha(r.color, 0.25);
      ctx.fillRect(x + 2, y + 2, CARD_W - 4, 44);
      drawFlask(x + CARD_W / 2, y + 28, r.color);
      txt(ctx, r.name, x + CARD_W / 2, y + 52, { size: 15, color: '#ffffff', align: 'center', outline: '#0a1024' });
      // descricao
      setFont(ctx, 9.5, 400);
      ctx.fillStyle = '#c7d6fa';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const words = r.desc.split(' ');
      let line = '';
      let ly = y + 74;
      for (const wd of words) {
        const t = line ? line + ' ' + wd : wd;
        if (ctx.measureText(t).width > CARD_W - 22 && line) {
          ctx.fillText(line, x + CARD_W / 2, ly);
          ly += 11;
          line = wd;
        } else line = t;
      }
      if (line) { ctx.fillText(line, x + CARD_W / 2, ly); ly += 11; }
      // ingredientes
      let iy = Math.max(ly + 3, y + 104);
      txt(ctx, 'Ingredientes (na ordem):', x + 12, iy, { size: 9.5, color: '#ffe08a' });
      iy += 13;
      for (let k = 0; k < r.ingredients.length; k++) {
        txt(ctx, `${k + 1}. ${r.ingredients[k]}`, x + 16, iy, { size: 10, color: '#e8f0ff', weight: 400 });
        iy += 12;
      }
      txt(ctx, `🔥 Zona de fogo: ${Math.round(r.heat[0] * 100)}% a ${Math.round(r.heat[1] * 100)}%`, x + 12, y + 162, { size: 9, color: '#a9c7e8', weight: 400 });
      txt(ctx, `🥄 Mexer ${r.stirs}x · 🪙 recompensa x${r.mult}`, x + CARD_W / 2, y + 174, { size: 10, color: '#ffe08a', align: 'center' });
    }
    txt(ctx, 'Clique em uma receita para começar. Erros nos ingredientes e fogo fora da zona reduzem a qualidade!', 320, 222, {
      size: 9.5, color: '#c0cdf0', align: 'center', weight: 400,
    });
  }

  function drawLeftPanel(): void {
    txt(ctx, recipe.name, 18, 16, { size: 12.5, color: '#ffe08a' });
    txt(ctx, 'Adicione os ingredientes na ordem:', 18, 36, { size: 9.5, color: '#c7d6fa', weight: 400 });
    for (let i = 0; i < 3; i++) {
      const y = 54 + i * 42;
      const done = i < added;
      const cur = i === added;
      rr(ctx, 16, y, 180, 34, 5, done ? '#1d4a34' : cur ? '#2a3d78' : '#161f42', done ? '#4fcf7a' : cur ? '#ffd766' : '#39456e', 2);
      txt(ctx, `${i + 1}`, 24, y + 10, { size: 13, color: done ? '#7fe08f' : cur ? '#ffd766' : '#7e8ab0', align: 'center' });
      txt(ctx, recipe.ingredients[i], 36, y + 11, { size: 10.5, color: done ? '#b8f0c8' : cur ? '#ffffff' : '#7e8ab0', weight: cur ? 700 : 400 });
      if (done) txt(ctx, '✓', 186, y + 9, { size: 13, color: '#7fe08f', align: 'right' });
    }
    txt(ctx, `Adicionados: ${added}/3`, 18, 186, { size: 11, color: '#c7d6fa' });
    txt(ctx, `Erros: ${mistakes}`, 18, 204, { size: 11, color: mistakes > 0 ? '#ff9a8f' : '#8f9cc4' });
    txt(ctx, mistakes > 0 ? `Qualidade máx.: ${Math.max(15, Math.round((1 - mistakes * 0.18) * 100))}%` : 'Sem erros até agora!', 18, 220, {
      size: 9, color: '#8f9cc4', weight: 400,
    });
  }

  function renderIngredients(): void {
    ctx.drawImage(bg, 0, 0);
    drawSidePanels();
    drawLeftPanel();
    // caldeirao
    ctx.save();
    if (shakeT > 0) ctx.translate(Math.round((Math.random() - 0.5) * 5), 0);
    drawCauldron(recipe.color, 0.12 + added * 0.25, time, 0.15 + added * 0.2);
    ctx.restore();
    txt(ctx, `${added}/3`, CX, 24, { size: 14, color: '#ffffff', align: 'center', outline: '#0a1024' });
    // painel direito
    txt(ctx, 'Ingredientes disponíveis', 526, 16, { size: 11.5, color: '#ffe08a', align: 'center' });
    txt(ctx, 'Cuidado com os intrusos!', 526, 30, { size: 9, color: '#8f9cc4', align: 'center', weight: 400 });
    for (let i = 0; i < options.length; i++) {
      const c = i % 2;
      const r = Math.floor(i / 2);
      const x = OPT_X(c);
      const y = OPT_Y(r);
      const o = options[i];
      const used = usedOpts[i];
      const wrong = wrongFlash === i;
      const g = ctx.createLinearGradient(0, y, 0, y + OPT_H);
      if (used) { g.addColorStop(0, '#2c5a44'); g.addColorStop(1, '#1b3a2c'); }
      else if (wrong) { g.addColorStop(0, '#a83a3a'); g.addColorStop(1, '#6e2020'); }
      else { g.addColorStop(0, '#4c86e8'); g.addColorStop(0.55, '#2a5bc2'); g.addColorStop(1, '#1d44a0'); }
      rr(ctx, x, y, OPT_W, OPT_H, 5, g, used ? '#4fcf7a' : wrong ? '#ffb4a8' : '#0b1430', 2);
      if (used) {
        txt(ctx, '✓', x + OPT_W / 2, y + 9, { size: 16, color: '#b8f0c8', align: 'center' });
      } else {
        const words = o.name.split(' ');
        const lines: string[] = [];
        let line = '';
        setFont(ctx, 10, 700);
        for (const wd of words) {
          const t = line ? line + ' ' + wd : wd;
          if (ctx.measureText(t).width > OPT_W - 10 && line) { lines.push(line); line = wd; } else line = t;
        }
        if (line) lines.push(line);
        const startY = y + OPT_H / 2 - (Math.min(2, lines.length) * 12) / 2 - 1;
        for (let k = 0; k < Math.min(2, lines.length); k++) {
          txt(ctx, lines[k], x + OPT_W / 2, startY + k * 12, { size: 10, color: '#ffffff', align: 'center' });
        }
      }
    }
  }

  function renderStir(): void {
    ctx.drawImage(bg, 0, 0);
    drawSidePanels();
    const need = recipe.stirs * Math.PI * 2;
    const frac = Math.max(0, Math.min(1, Math.abs(totalAngle) / need));
    const revs = Math.abs(totalAngle) / (Math.PI * 2);
    txt(ctx, recipe.name, 18, 16, { size: 12.5, color: '#ffe08a' });
    txt(ctx, 'Mexa a poção!', 18, 40, { size: 14, color: '#ffffff' });
    setFont(ctx, 10, 400);
    ctx.fillStyle = '#c7d6fa';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const ins = 'Pressione e arraste o dedo ou o mouse em círculos ao redor do caldeirão.';
    let line = '';
    let ly = 60;
    for (const wd of ins.split(' ')) {
      const t = line ? line + ' ' + wd : wd;
      if (ctx.measureText(t).width > 172 && line) { ctx.fillText(line, 18, ly); ly += 12; line = wd; } else line = t;
    }
    if (line) { ctx.fillText(line, 18, ly); ly += 12; }
    txt(ctx, `${revs.toFixed(1)} / ${recipe.stirs}`, 106, 122, { size: 24, color: '#ffe08a', align: 'center', outline: '#0a1024' });
    txt(ctx, 'voltas completas', 106, 150, { size: 9.5, color: '#8f9cc4', align: 'center', weight: 400 });
    rr(ctx, 24, 170, 164, 12, 6, '#0d1430', '#3f5aa0', 1);
    if (frac > 0) {
      ctx.fillStyle = '#e8b53a';
      ctx.fillRect(26, 172, Math.round(160 * frac), 8);
    }
    txt(ctx, `Pode girar para qualquer lado.`, 106, 194, { size: 9, color: '#8f9cc4', align: 'center', weight: 400 });
    txt(ctx, `Erros: ${mistakes}`, 106, 208, { size: 10, color: mistakes > 0 ? '#ff9a8f' : '#8f9cc4', align: 'center' });

    ctx.save();
    ctx.translate(CX, CY);
    if (shakeT > 0) ctx.translate(Math.round((Math.random() - 0.5) * 4), 0);
    ctx.translate(-CX, -CY);
    drawCauldron(recipe.color, 0.86, time, 0.65);
    ctx.restore();

    // anel de mexer
    const R = 74;
    ctx.save();
    ctx.strokeStyle = alpha('#ffffff', 0.22);
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.arc(CX, CY, R, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    if (frac > 0) {
      ctx.strokeStyle = '#e8b53a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(CX, CY, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
      ctx.stroke();
    }
    if (dragging) {
      const px = CX + Math.cos(lastAngle) * R;
      const py = CY + Math.sin(lastAngle) * R;
      ell(px, py, 6, 6, '#fff3b0');
      ell(px, py, 3, 3, '#e8b53a');
    }
    ctx.restore();

    txt(ctx, 'Mexer', 526, 16, { size: 12, color: '#ffe08a', align: 'center' });
    txt(ctx, '🔄', 526, 70, { size: 46, color: '#ffffff', align: 'center' });
    txt(ctx, 'Siga o anel ao redor', 526, 136, { size: 10.5, color: '#ffffff', align: 'center' });
    txt(ctx, 'do caldeirão.', 526, 150, { size: 10.5, color: '#ffffff', align: 'center' });
    txt(ctx, 'A poção borbulha enquanto', 526, 176, { size: 9, color: '#8f9cc4', align: 'center', weight: 400 });
    txt(ctx, 'você mistura os ingredientes.', 526, 188, { size: 9, color: '#8f9cc4', align: 'center', weight: 400 });
  }

  function renderHeat(): void {
    ctx.drawImage(bg, 0, 0);
    drawSidePanels();
    txt(ctx, recipe.name, 18, 16, { size: 12.5, color: '#ffe08a' });
    txt(ctx, 'Controle o fogo!', 18, 40, { size: 14, color: '#ffffff' });
    setFont(ctx, 10, 400);
    ctx.fillStyle = '#c7d6fa';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const ins = 'O marcador sobe e desce. Clique, toque ou aperte Espaço quando ele estiver na zona verde.';
    let line = '';
    let ly = 60;
    for (const wd of ins.split(' ')) {
      const t = line ? line + ' ' + wd : wd;
      if (ctx.measureText(t).width > 172 && line) { ctx.fillText(line, 18, ly); ly += 12; line = wd; } else line = t;
    }
    if (line) { ctx.fillText(line, 18, ly); ly += 12; }
    txt(ctx, `Zona ideal: ${Math.round(recipe.heat[0] * 100)}% a ${Math.round(recipe.heat[1] * 100)}%`, 106, 150, { size: 11, color: '#8af0a0', align: 'center' });
    txt(ctx, `Erros: ${mistakes}`, 106, 174, { size: 10.5, color: mistakes > 0 ? '#ff9a8f' : '#8f9cc4', align: 'center' });
    txt(ctx, '🔥', 106, 190, { size: 20, align: 'center' });

    // caldeirao reduzido
    ctx.save();
    ctx.translate(CX, CY - 26);
    ctx.scale(0.8, 0.8);
    ctx.translate(-CX, -CY);
    if (shakeT > 0) ctx.translate(Math.round((Math.random() - 0.5) * 4), 0);
    drawCauldron(recipe.color, 0.92, time, 1);
    ctx.restore();

    // barra de calor
    const bx = 214;
    const by = 172;
    const bw = 196;
    const bh = 20;
    rr(ctx, bx - 3, by - 3, bw + 6, bh + 6, 5, '#0a1024', '#e8b53a', 2);
    const g = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    g.addColorStop(0, '#3a6fd8');
    g.addColorStop(0.35, '#3fd06a');
    g.addColorStop(0.65, '#ffd75e');
    g.addColorStop(1, '#e04848');
    ctx.fillStyle = g;
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = alpha('#000000', 0.35);
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = alpha('#3fd06a', 0.55);
    ctx.fillRect(bx + recipe.heat[0] * bw, by, (recipe.heat[1] - recipe.heat[0]) * bw, bh);
    ctx.fillStyle = '#b8ffd0';
    ctx.fillRect(bx + recipe.heat[0] * bw - 1, by - 4, 2, bh + 8);
    ctx.fillRect(bx + recipe.heat[1] * bw - 1, by - 4, 2, bh + 8);
    const mx = Math.round(bx + heat * bw);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(mx - 2, by - 6, 4, bh + 12);
    ctx.fillStyle = '#0a1024';
    ctx.fillRect(mx - 1, by - 4, 2, bh + 8);
    txt(ctx, 'Frio', bx, by + bh + 6, { size: 9, color: '#9cc0ff', weight: 400 });
    txt(ctx, 'Quente', bx + bw, by + bh + 6, { size: 9, color: '#ffb09a', align: 'right', weight: 400 });
    txt(ctx, `${Math.round(heat * 100)}%`, CX, 118, { size: 18, color: '#ffffff', align: 'center', outline: '#0a1024' });

    txt(ctx, 'Fogo', 526, 16, { size: 12, color: '#ffe08a', align: 'center' });
    txt(ctx, 'Clique ou Espaço', 526, 70, { size: 12, color: '#ffffff', align: 'center' });
    txt(ctx, 'para parar o marcador', 526, 86, { size: 11, color: '#ffffff', align: 'center' });
    txt(ctx, 'na zona verde.', 526, 101, { size: 11, color: '#ffffff', align: 'center' });
    txt(ctx, 'Quanto mais perto do centro', 526, 132, { size: 9, color: '#8f9cc4', align: 'center', weight: 400 });
    txt(ctx, 'da zona, melhor a poção —', 526, 144, { size: 9, color: '#8f9cc4', align: 'center', weight: 400 });
    txt(ctx, 'mas dentro dela já é perfeito!', 526, 156, { size: 9, color: '#8f9cc4', align: 'center', weight: 400 });
  }

  function renderResult(): void {
    ctx.drawImage(bg, 0, 0);
    drawSidePanels();
    drawCauldron(recipe.color, 0.92, time, 1);
    if (!result) return;
    ctx.fillStyle = 'rgba(6,9,24,0.8)';
    ctx.fillRect(0, 0, 640, 240);
    const x = 130;
    const y = 26;
    const wPanel = 380;
    const hPanel = 196;
    rr(ctx, x, y, wPanel, hPanel, 9, '#16244a', '#e8b53a', 3);
    txt(ctx, '🧪 Poção pronta!', 320, y + 12, { size: 23, color: '#ffe08a', align: 'center' });
    txt(ctx, recipe.name, 320, y + 44, { size: 13.5, color: '#ffffff', align: 'center' });
    const q = result.quality;
    const grade = q >= 0.9 ? 'PERFEITA!' : q >= 0.65 ? 'Boa poção!' : 'Instável...';
    const gcol = q >= 0.9 ? '#ffe08a' : q >= 0.65 ? '#8af0a0' : '#ff9a8f';
    txt(ctx, grade, 320, y + 64, { size: 24, color: gcol, align: 'center', outline: '#0a1024' });
    // barra de qualidade
    const bx = 200;
    const bw = 240;
    rr(ctx, bx - 2, y + 98, bw + 4, 14, 7, '#0d1430', '#3f5aa0', 1);
    ctx.fillStyle = gcol;
    ctx.fillRect(bx, y + 100, Math.round(bw * q), 10);
    txt(ctx, `Qualidade: ${Math.round(q * 100)}%`, 320, y + 116, { size: 10, color: '#c7d6fa', align: 'center', weight: 400 });
    txt(ctx, `Recompensa: 🪙 +${result.gold} galeões   🏆 +${result.points} pts`, 320, y + 132, { size: 12, color: '#ffe08a', align: 'center' });
    txt(ctx, q >= 0.9 ? 'Ingredientes na ordem e fogo certeiro!' : q >= 0.65 ? 'Bom trabalho! Dá para caprichar ainda mais.' : 'Errou ingredientes ou o fogo. Tente de novo!', 320, y + 150, {
      size: 9.5, color: '#b8c8ee', align: 'center', weight: 400,
    });
    drawBtn(ctx, RES_RECIPE.x, RES_RECIPE.y, RES_RECIPE.w, RES_RECIPE.h, 'Preparar outra', 'gold', 11.5);
    drawBtn(ctx, RES_LEAVE.x, RES_LEAVE.y, RES_LEAVE.w, RES_LEAVE.h, 'Sair', 'blue', 11.5);
  }

  function update(dt: number): void {
    time += dt;
    shakeT = Math.max(0, shakeT - dt);
    if (wrongT > 0) {
      wrongT -= dt;
      if (wrongT <= 0) wrongFlash = -1;
    }
    if (step === 'heat') {
      const speed = 0.45 + recipeIdx * 0.1;
      heat += heatDir * speed * dt;
      if (heat >= 1) { heat = 1; heatDir = -1; }
      if (heat <= 0) { heat = 0; heatDir = 1; }
    }
  }

  function render(): void {
    if (step === 'recipe') renderRecipeSelect();
    else if (step === 'ingredients') renderIngredients();
    else if (step === 'stir') renderStir();
    else if (step === 'heat') renderHeat();
    else renderResult();
  }

  let last = performance.now();
  function frame(now: number): void {
    if (host.closed) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
