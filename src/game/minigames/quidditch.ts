import { audio } from '../../engine/audio';
import { alpha, makeCanvas } from '../../engine/pixel';
import { getAvatarFrame } from '../../engine/avatar';
import * as S from '../../state';
import { type MiniHost, openMini, localPos, rr, txt, drawBtn, hit } from '../mini';

const DURATION = 30;
const AGAIN_BTN = { x: 172, y: 166, w: 145, h: 28 };
const LEAVE_BTN = { x: 333, y: 166, w: 135, h: 28 };

interface Snitch {
  x: number;
  y: number;
  vx: number;
  vy: number;
  seed: number;
  respawn: number;
}

interface Bludger {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

interface Cloud {
  x: number;
  y: number;
  s: number;
  v: number;
}

const PX_MIN = 28;
const PX_MAX = 612;
const PY_MIN = 58;
const PY_MAX = 214;
const SNITCH_X_MIN = 44;
const SNITCH_X_MAX = 596;
const SNITCH_Y_MIN = 56;
const SNITCH_Y_MAX = 204;

function buildSky(): HTMLCanvasElement {
  const c = makeCanvas(640, 240);
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 0, 240);
  grad.addColorStop(0, '#141d4c');
  grad.addColorStop(0.4, '#3a3a86');
  grad.addColorStop(0.7, '#9a5a92');
  grad.addColorStop(0.86, '#e08a5e');
  grad.addColorStop(1, '#2c4a3c');
  g.fillStyle = grad;
  g.fillRect(0, 0, 640, 240);
  // estrelas no topo
  for (let i = 0; i < 60; i++) {
    const sx = (i * 97 + 23) % 640;
    const sy = (i * 41 + 3) % 120;
    g.fillStyle = alpha('#ffffff', 0.15 + ((i * 29) % 10) / 40);
    g.fillRect(sx, sy, 1, 1);
  }
  // lua
  g.fillStyle = '#fff2c0';
  g.beginPath(); g.arc(540, 52, 16, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#f2dba0';
  g.beginPath(); g.arc(535, 48, 4, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(546, 58, 3, 0, Math.PI * 2); g.fill();
  // torres do estadio ao fundo
  const stand = (x: number, w: number, h: number): void => {
    g.fillStyle = '#231d3e';
    g.fillRect(x, 240 - h, w, h);
    g.fillStyle = '#332a58';
    g.fillRect(x, 240 - h, w, 5);
    for (let i = 0; i < w - 10; i += 9) {
      for (let j = 0; j < h - 16; j += 9) {
        const cols = ['#c9484e', '#e8b53a', '#3f7ad0', '#3f9a58', '#d8d0e8', '#9a5ac8'];
        g.fillStyle = cols[(i / 9 + j / 9 + x) % cols.length | 0];
        g.fillRect(x + 5 + i, 240 - h + 9 + j, 4, 4);
      }
    }
  };
  stand(0, 150, 34);
  stand(490, 150, 34);
  stand(210, 90, 22);
  stand(340, 90, 22);
  // torres com aneis (hoops) ao fundo
  for (const hx of [110, 530]) {
    g.fillStyle = '#6b5a44';
    g.fillRect(hx - 2, 150, 4, 58);
    g.strokeStyle = '#e8b53a';
    g.lineWidth = 4;
    g.beginPath(); g.ellipse(hx, 148, 13, 19, 0, 0, Math.PI * 2); g.stroke();
  }
  // campo escuro na base
  g.fillStyle = '#1d3a2c';
  g.fillRect(0, 222, 640, 18);
  g.fillStyle = alpha('#000000', 0.25);
  g.fillRect(0, 222, 640, 3);
  return c;
}

export function startQuidditch(): void {
  const host: MiniHost = openMini('🧹 Campo de Quadribol', 662);
  const ctx = host.ctx;
  const sky = buildSky();
  const avatar = getAvatarFrame(S.save.look, 'SE', 0);

  let phase: 'ready' | 'play' | 'over' = 'ready';
  let readyT = 1.5;
  let timeLeft = DURATION;
  let lives = 3;
  let catches = 0;
  let score = 0;
  let px = 300;
  let py = 130;
  let tx = 300;
  let ty = 130;
  let dragging = false;
  let invulnT = 0;
  let shakeT = 0;
  let hitFlashT = 0;
  let bludgerTimer = 1.8;
  let time = 0;
  let result: { gold: number; points: number } | null = null;

  const clouds: Cloud[] = [
    { x: 80, y: 46, s: 1.0, v: 9 }, { x: 300, y: 34, s: 0.75, v: 6 }, { x: 520, y: 84, s: 1.15, v: 11 },
    { x: 180, y: 120, s: 0.65, v: 13 }, { x: 430, y: 150, s: 0.9, v: 8 },
  ];
  let bludgers: Bludger[] = [];
  const snitch: Snitch = { x: 480, y: 90, vx: -60, vy: 20, seed: 1, respawn: 0 };

  function placeSnitch(): void {
    let nx = 480;
    let ny = 90;
    for (let i = 0; i < 12; i++) {
      nx = SNITCH_X_MIN + Math.random() * (SNITCH_X_MAX - SNITCH_X_MIN);
      ny = SNITCH_Y_MIN + Math.random() * (SNITCH_Y_MAX - SNITCH_Y_MIN);
      if (Math.hypot(nx - px, ny - py) > 150) break;
    }
    const speed = Math.min(195, 92 + catches * 9 + (DURATION - timeLeft) * 1.1);
    const ang = Math.random() * Math.PI * 2;
    snitch.x = nx;
    snitch.y = ny;
    snitch.vx = Math.cos(ang) * speed;
    snitch.vy = Math.sin(ang) * speed * 0.62;
    snitch.seed = Math.random() * 10;
    snitch.respawn = 0;
  }

  function startGame(): void {
    phase = 'ready';
    readyT = 1.5;
    timeLeft = DURATION;
    lives = 3;
    catches = 0;
    score = 0;
    px = 300;
    py = 130;
    tx = px;
    ty = py;
    dragging = false;
    invulnT = 0;
    shakeT = 0;
    hitFlashT = 0;
    bludgerTimer = 1.8;
    bludgers = [];
    result = null;
    placeSnitch();
  }

  function finish(): void {
    if (phase === 'over') return;
    phase = 'over';
    dragging = false;
    result = S.rewardQuidditch(score, catches);
    audio.sfx(lives > 0 ? 'win' : 'lose');
  }

  function onDown(e: PointerEvent): void {
    e.preventDefault();
    audio.unlock();
    const p = localPos(host.canvas, e);
    if (phase === 'play') {
      dragging = true;
      tx = Math.max(PX_MIN, Math.min(PX_MAX, p.x));
      ty = Math.max(PY_MIN, Math.min(PY_MAX, p.y));
      return;
    }
    if (phase === 'over') {
      if (hit(p.x, p.y, AGAIN_BTN)) {
        audio.sfx('click');
        startGame();
      } else if (hit(p.x, p.y, LEAVE_BTN)) {
        host.close();
      }
    }
  }

  function onMove(e: PointerEvent): void {
    if (phase !== 'play' || !dragging) return;
    const p = localPos(host.canvas, e);
    tx = Math.max(PX_MIN, Math.min(PX_MAX, p.x));
    ty = Math.max(PY_MIN, Math.min(PY_MAX, p.y));
  }

  function onUp(): void {
    dragging = false;
  }

  function onKey(e: KeyboardEvent): void {
    if (e.code !== 'Enter' && e.code !== 'Space') return;
    if (phase === 'over') {
      e.preventDefault();
      startGame();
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

  // ============================================================ ATUALIZACAO

  function update(dt: number): void {
    time += dt;
    for (const c of clouds) {
      c.x += c.v * dt;
      if (c.x > 700) c.x = -80;
    }
    if (phase === 'ready') {
      readyT -= dt;
      if (readyT <= 0) {
        phase = 'play';
        audio.sfx('sparkle');
      }
      return;
    }
    if (phase !== 'play') return;

    timeLeft = Math.max(0, timeLeft - dt);
    invulnT = Math.max(0, invulnT - dt);
    shakeT = Math.max(0, shakeT - dt);
    hitFlashT = Math.max(0, hitFlashT - dt);

    // jogador persegue o alvo
    const dx = tx - px;
    const dy = ty - py;
    const d = Math.hypot(dx, dy);
    if (d > 0.5) {
      const step = Math.min(d, 470 * dt);
      px += (dx / d) * step;
      py += (dy / d) * step;
    }

    // pomo de ouro
    if (snitch.respawn > 0) {
      snitch.respawn -= dt;
      if (snitch.respawn <= 0) placeSnitch();
    } else {
      snitch.x += snitch.vx * dt;
      snitch.y += (snitch.vy + Math.sin(time * 5 + snitch.seed) * 46) * dt;
      if (snitch.x < SNITCH_X_MIN) { snitch.x = SNITCH_X_MIN; snitch.vx = Math.abs(snitch.vx); }
      if (snitch.x > SNITCH_X_MAX) { snitch.x = SNITCH_X_MAX; snitch.vx = -Math.abs(snitch.vx); }
      if (snitch.y < SNITCH_Y_MIN) { snitch.y = SNITCH_Y_MIN; snitch.vy = Math.abs(snitch.vy); }
      if (snitch.y > SNITCH_Y_MAX) { snitch.y = SNITCH_Y_MAX; snitch.vy = -Math.abs(snitch.vy); }
      if (Math.hypot(snitch.x - px, snitch.y - (py - 20)) < 30) {
        catches++;
        const bonus = 10 + Math.floor(timeLeft);
        score += bonus;
        audio.sfx('catch');
        snitch.respawn = 0.4;
        // acelera um pouco o pomo seguinte
        snitch.x = -999;
      }
    }

    // balacos
    bludgerTimer -= dt;
    const elapsed = DURATION - timeLeft;
    if (bludgerTimer <= 0 && bludgers.length < 9) {
      bludgerTimer = Math.max(0.62, 1.55 - elapsed * 0.028);
      const fromRight = Math.random() < 0.72;
      const by = 58 + Math.random() * 140;
      const speed = 118 + elapsed * 2.6 + Math.random() * 70;
      bludgers.push({
        x: fromRight ? 666 : -26,
        y: by,
        vx: fromRight ? -speed : speed,
        vy: (py - by) * (0.25 + Math.random() * 0.25),
      });
    }
    for (const b of bludgers) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y < 44 || b.y > 226) b.vy = -b.vy;
    }
    bludgers = bludgers.filter((b) => b.x > -40 && b.x < 680);

    if (invulnT <= 0) {
      for (const b of bludgers) {
        if (Math.hypot(b.x - px, b.y - (py - 18)) < 27) {
          lives--;
          invulnT = 1.5;
          shakeT = 0.35;
          hitFlashT = 0.18;
          audio.sfx('hit');
          b.x = -9999;
          break;
        }
      }
    }

    if (timeLeft <= 0 || lives <= 0) finish();
  }

  // ============================================================ DESENHO

  function drawCloud(cx: number, cy: number, s: number): void {
    ctx.fillStyle = alpha('#ffe8d8', 0.2);
    ctx.beginPath(); ctx.ellipse(cx, cy, 30 * s, 10 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx - 16 * s, cy + 3 * s, 18 * s, 8 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 18 * s, cy + 3 * s, 20 * s, 8 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 2 * s, cy - 6 * s, 16 * s, 9 * s, 0, 0, Math.PI * 2); ctx.fill();
  }

  function drawSnitch(x: number, y: number): void {
    const flap = Math.sin(time * 34 + snitch.seed) * 6;
    // brilho
    const gl = ctx.createRadialGradient(x, y, 2, x, y, 30);
    gl.addColorStop(0, 'rgba(255, 225, 120, 0.5)');
    gl.addColorStop(1, 'rgba(255, 225, 120, 0)');
    ctx.fillStyle = gl;
    ctx.fillRect(x - 30, y - 30, 60, 60);
    // asas
    ctx.fillStyle = alpha('#f4f8ff', 0.92);
    ctx.beginPath();
    ctx.moveTo(x - 4, y - 2); ctx.quadraticCurveTo(x - 20, y - 12 - flap, x - 24, y - 2 + flap * 0.3); ctx.quadraticCurveTo(x - 14, y + 2, x - 4, y + 2);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 4, y - 2); ctx.quadraticCurveTo(x + 20, y - 12 - flap, x + 24, y - 2 + flap * 0.3); ctx.quadraticCurveTo(x + 14, y + 2, x + 4, y + 2);
    ctx.closePath(); ctx.fill();
    // bola dourada
    ctx.fillStyle = '#b8801a';
    ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd75e';
    ctx.beginPath(); ctx.arc(x, y, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff6c8';
    ctx.beginPath(); ctx.arc(x - 2, y - 2, 2, 0, Math.PI * 2); ctx.fill();
  }

  function drawBludger(b: Bludger): void {
    // rastro
    ctx.fillStyle = alpha('#ff5a4a', 0.22);
    ctx.beginPath(); ctx.ellipse(b.x - Math.sign(b.vx) * 16, b.y, 18, 7, 0, 0, Math.PI * 2); ctx.fill();
    // espinhos
    ctx.strokeStyle = '#3a3a4a';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const a = time * 6 + (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(b.x + Math.cos(a) * 9, b.y + Math.sin(a) * 9);
      ctx.lineTo(b.x + Math.cos(a) * 15, b.y + Math.sin(a) * 15);
      ctx.stroke();
    }
    ctx.fillStyle = '#15151f';
    ctx.beginPath(); ctx.arc(b.x, b.y, 11.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3c3c52';
    ctx.beginPath(); ctx.arc(b.x - 1, b.y - 1, 8.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6a6a8a';
    ctx.beginPath(); ctx.arc(b.x - 4, b.y - 4, 3.2, 0, Math.PI * 2); ctx.fill();
  }

  function drawPlayer(): void {
    const blink = invulnT > 0 && Math.floor(invulnT * 12) % 2 === 0;
    const vx = tx - px;
    const vy = ty - py;
    const tilt = Math.max(-0.22, Math.min(0.22, vy / 500));
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(tilt);
    // vassoura
    ctx.fillStyle = '#6b4426';
    ctx.clearRect(-0, 0, 0, 0);
    ctx.fillStyle = '#8a5a34';
    ctx.fillRect(-34, -8, 62, 5);
    ctx.fillStyle = '#6b4426';
    ctx.fillRect(-34, -4, 62, 1);
    ctx.fillStyle = '#e8b53a';
    ctx.fillRect(14, -9, 4, 7);
    // cerdas
    ctx.fillStyle = '#c9964c';
    ctx.beginPath();
    ctx.moveTo(-30, -12); ctx.lineTo(-56, -14); ctx.lineTo(-54, -2); ctx.lineTo(-30, -1);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8a6230';
    ctx.fillRect(-50, -3, 18, 2);
    ctx.fillRect(-52, -8, 20, 1);
    // avatar
    ctx.imageSmoothingEnabled = false;
    if (!blink) {
      ctx.drawImage(avatar, -22, -60, 44, 68);
    } else {
      ctx.globalAlpha = 0.35;
      ctx.drawImage(avatar, -22, -60, 44, 68);
      ctx.globalAlpha = 1;
    }
    // inclinacao da vassoura (indicador de direcao)
    if (vx > 20) {
      ctx.fillStyle = alpha('#fff3b0', 0.5);
      ctx.fillRect(-40, -2, 6, 2);
    } else if (vx < -20) {
      ctx.fillStyle = alpha('#fff3b0', 0.5);
      ctx.fillRect(30, -7, 6, 2);
    }
    ctx.restore();
  }

  function renderPlay(): void {
    ctx.clearRect(0, 0, 640, 240);
    ctx.save();
    if (shakeT > 0) ctx.translate(Math.round((Math.random() - 0.5) * 6), Math.round((Math.random() - 0.5) * 4));
    ctx.drawImage(sky, 0, 0);
    for (const c of clouds) drawCloud(c.x, c.y, c.s);
    // balacos e pomo
    for (const b of bludgers) drawBludger(b);
    if (snitch.respawn <= 0 && snitch.x > 0) drawSnitch(snitch.x, snitch.y);
    // rastro de velocidade do jogador
    if (dragging) {
      ctx.fillStyle = alpha('#fff3b0', 0.28);
      ctx.beginPath(); ctx.ellipse(px - Math.max(-22, Math.min(22, (tx - px) * 0.12)), py - 16, 26, 6, 0, 0, Math.PI * 2); ctx.fill();
    }
    drawPlayer();
    if (hitFlashT > 0) {
      ctx.fillStyle = alpha('#ff5a4a', hitFlashT * 2.2);
      ctx.fillRect(-8, 0, 656, 244);
    }
    ctx.restore();

    // HUD
    ctx.fillStyle = 'rgba(10,16,40,0.78)';
    ctx.fillRect(0, 0, 640, 28);
    ctx.fillStyle = alpha('#8fb0ff', 0.45);
    ctx.fillRect(0, 28, 640, 1);
    // vidas
    for (let i = 0; i < 3; i++) {
      txt(ctx, i < lives ? '❤️' : '🖤', 14 + i * 22, 5, { size: 15 });
    }
    // tempo
    const bx = 220;
    const bw = 196;
    const frac = Math.max(0, timeLeft / DURATION);
    rr(ctx, bx - 2, 7, bw + 4, 14, 6, '#0a1024', '#8fb0ff', 1);
    const col = frac > 0.5 ? '#4fd06a' : frac > 0.22 ? '#ffd75e' : '#f06a6a';
    ctx.fillStyle = col;
    ctx.fillRect(bx, 9, Math.round(bw * frac), 10);
    txt(ctx, `${timeLeft.toFixed(1)}s`, bx + bw / 2, 8, { size: 11, color: '#ffffff', align: 'center', outline: '#0a1024' });
    // placar
    txt(ctx, `🟡 ${catches}`, 500, 6, { size: 13, color: '#ffe08a', align: 'center', outline: '#0a1024' });
    txt(ctx, `⭐ ${score}`, 606, 6, { size: 13, color: '#ffffff', align: 'center', outline: '#0a1024' });

    if (phase === 'ready') {
      ctx.fillStyle = 'rgba(6,9,24,0.55)';
      ctx.fillRect(0, 0, 640, 240);
      txt(ctx, '🧹 Prepare-se!', 320, 70, { size: 34, color: '#ffe08a', align: 'center', outline: '#0a1024' });
      txt(ctx, 'Arraste o dedo ou o mouse para pilotar a vassoura', 320, 122, { size: 15, color: '#ffffff', align: 'center', outline: '#0a1024' });
      txt(ctx, 'Pegue o pomo de ouro 🟡 e desvie dos balaços ⚫ — você tem 3 vidas e 30 segundos!', 320, 148, { size: 11.5, color: '#c7d6fa', align: 'center', weight: 400, outline: '#0a1024' });
      const n = Math.ceil(readyT);
      txt(ctx, String(n), 320, 174, { size: 40, color: '#ffffff', align: 'center', outline: '#0a1024' });
    }
  }

  function renderOver(): void {
    ctx.clearRect(0, 0, 640, 240);
    ctx.drawImage(sky, 0, 0);
    ctx.fillStyle = 'rgba(6,9,24,0.72)';
    ctx.fillRect(0, 0, 640, 240);
    rr(ctx, 120, 24, 400, 196, 9, '#16244a', '#e8b53a', 3);
    const outOfLives = lives <= 0;
    txt(ctx, outOfLives ? '💥 Fim de jogo!' : '🏁 Fim de jogo!', 320, 36, { size: 26, color: '#ffe08a', align: 'center' });
    txt(ctx, `${catches} pomo${catches === 1 ? '' : 's'} de ouro capturado${catches === 1 ? '' : 's'} · Pontuação ${score}`, 320, 74, { size: 13, color: '#ffffff', align: 'center' });
    const msg = outOfLives ? 'Você levou balaços demais... desvie para o lado!' :
      catches >= 8 ? 'Voo excepcional! Madame Hooch aplaudiu de pé.' :
      catches >= 5 ? 'Muito bem! Você tem talento de Apanhador.' :
      catches >= 3 ? 'Bom voo! Dá para pegar ainda mais pomos.' :
      'Continue treinando: desvie dos balaços e persiga o pomo!';
    txt(ctx, msg, 320, 94, { size: 10.5, color: '#c7d6fa', align: 'center', weight: 400 });
    if (result) {
      txt(ctx, `Recompensa: 🪙 +${result.gold} galeões   🏆 +${result.points} pts`, 320, 118, { size: 13, color: '#ffe08a', align: 'center' });
    }
    txt(ctx, '🟡 10 pontos + bônus por segundo restante', 320, 140, { size: 9.5, color: '#8fa6d8', align: 'center', weight: 400 });
    drawBtn(ctx, AGAIN_BTN.x, AGAIN_BTN.y, AGAIN_BTN.w, AGAIN_BTN.h, 'Jogar de novo', 'gold', 12.5);
    drawBtn(ctx, LEAVE_BTN.x, LEAVE_BTN.y, LEAVE_BTN.w, LEAVE_BTN.h, 'Sair', 'blue', 12.5);
  }

  startGame();

  let last = performance.now();
  function frame(now: number): void {
    if (host.closed) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    if (phase === 'over') renderOver();
    else renderPlay();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
