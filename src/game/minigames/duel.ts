import { RIVALS, TOUR_LEGENDS } from '../../data/items';
import { AvatarLook } from '../../types';
import { getAvatarFrame, drawPortrait } from '../../engine/avatar';
import { HOUSE_COLORS, alpha, makeCanvas, pixEllipse } from '../../engine/pixel';
import { audio } from '../../engine/audio';
import * as S from '../../state';
import { type MiniHost, openMini, localPos, rr, txt, setFont, drawBtn, hit } from '../mini';

type Phase = 'select' | 'tour' | 'choose' | 'timing' | 'resolve' | 'over';
type Intent = 'attack' | 'heavy' | 'defend' | 'heal';
type Quality = 'perfect' | 'good' | 'miss';
type Mode = 'ladder' | 'tour';

interface SpellDef {
  id: string;
  name: string;
  sub: string;
  desc: string;
  zone: number;
  cd: number;
}

const SPELLS: SpellDef[] = [
  { id: 'expel', name: 'Expelliarmus', sub: 'Dano 10', desc: 'Perfeito desarma', zone: 0.075, cd: 0 },
  { id: 'stupefy', name: 'Estupefaço', sub: 'Dano 18', desc: 'Perfeito atordoa', zone: 0.045, cd: 2 },
  { id: 'protego', name: 'Protego', sub: 'Escudo', desc: 'Bloqueia o rival', zone: 0.065, cd: 0 },
  { id: 'episkey', name: 'Episkey', sub: 'Cura 16', desc: 'Recupera vida', zone: 0.065, cd: 2 },
  { id: 'petrificus', name: 'Petrificus', sub: 'Atordoa', desc: 'Paralisa o rival', zone: 0.05, cd: 2 },
];

const INTENT_LABEL: Record<Intent, string> = {
  attack: '⚔️ Vai atacar!',
  heavy: '💥 Ataque forte!',
  defend: '🛡️ Vai se defender',
  heal: '💚 Vai se curar',
};

interface AiWeights { attack: number; heavy: number; defend: number; heal: number; label: string }
const RIVAL_AI: Record<string, AiWeights> = {
  'Draco Malfoy': { attack: 5, heavy: 2, defend: 2, heal: 1, label: 'Impulsivo' },
  'Cedrico Diggory': { attack: 4, heavy: 2, defend: 2, heal: 2, label: 'Equilibrado' },
  'Severo Snape': { attack: 3, heavy: 3, defend: 3, heal: 1, label: 'Estrategista' },
  'Lord Voldemort': { attack: 4, heavy: 4, defend: 1, heal: 1, label: 'Implacável' },
  'Alvo Dumbledore': { attack: 3, heavy: 3, defend: 3, heal: 2, label: 'Lendário' },
};
const DEFAULT_AI: AiWeights = { attack: 4, heavy: 2, defend: 2, heal: 1, label: 'Equilibrado' };

interface Fighter {
  name: string;
  title: string;
  hp: number;
  dmg: number;
  taunt: string;
  look: AvatarLook;
}

// Ordem do torneio: Draco -> Cedrico -> Snape -> Dumbledore (do mais fraco ao mais forte).
const TOUR_FIGHTERS: Fighter[] = [...TOUR_LEGENDS].reverse().map((d, i) => {
  const base = RIVALS.find((r) => r.name === d.name);
  return {
    name: d.name,
    title: ['Primeiro combate', 'Semifinal', 'Final antecipada', 'Grande final'][i] || 'Combate',
    hp: base ? base.hp : 132,
    dmg: base ? base.dmg : 13,
    taunt: base ? base.taunt : 'Você chegou longe, mas eu sou uma lenda de Hogwarts!',
    look: d.look,
  };
});
const TOUR_PTS = [40, 70, 110, 180];

const CARD_X = (i: number): number => 8 + i * 105;
const CARD_Y = 184;
const CARD_W = 100;
const CARD_H = 50;

function arch(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  g.fillStyle = color;
  const r = Math.floor(w / 2);
  for (let yy = 0; yy < h; yy++) {
    let inset = 0;
    if (yy < r) {
      const k = r - yy;
      inset = Math.round(r - Math.sqrt(Math.max(0, r * r - k * k)));
    }
    g.fillRect(x + inset, y + yy, w - inset * 2, 1);
  }
}

function buildArena(): HTMLCanvasElement {
  const c = makeCanvas(640, 176);
  const g = c.getContext('2d')!;
  // parede de pedra
  const grad = g.createLinearGradient(0, 0, 0, 122);
  grad.addColorStop(0, '#1d2348');
  grad.addColorStop(0.6, '#3a3f70');
  grad.addColorStop(1, '#575079');
  g.fillStyle = grad;
  g.fillRect(0, 0, 640, 122);
  for (let row = 0; row < 9; row++) {
    const off = (row % 2) * 24;
    for (let x = -off; x < 640; x += 48) {
      g.fillStyle = alpha('#000000', 0.12);
      g.fillRect(x + off, 10 + row * 13, 47, 1);
      g.fillStyle = alpha('#ffffff', 0.04);
      g.fillRect(x + off, 11 + row * 13, 47, 1);
    }
  }
  // janelas arqueadas com ceu estrelado
  const win = (wx: number): void => {
    arch(g, wx, 12, 56, 84, '#7d7796');
    arch(g, wx + 4, 16, 48, 78, '#111a38');
    g.fillStyle = alpha('#3b62b0', 0.5);
    g.fillRect(wx + 8, 46, 40, 48);
    g.fillStyle = '#fff6d8';
    for (const [sx, sy] of [[12, 12], [30, 8], [40, 24], [16, 34], [34, 40]]) {
      g.fillRect(wx + sx, 16 + sy, 1, 1);
    }
    pixEllipse(g, wx + 36, 30, 6, 6, '#fff2c0');
    pixEllipse(g, wx + 39, 28, 5, 5, '#16224a');
    g.fillStyle = '#6d6788';
    g.fillRect(wx + 27, 16, 2, 78);
    g.fillRect(wx + 4, 52, 48, 2);
  };
  win(70);
  win(516);
  // estandartes
  const ban = (bx: number, hi: number): void => {
    const hc = HOUSE_COLORS[hi];
    g.fillStyle = '#d9a933';
    g.fillRect(bx - 4, 16, 36, 4);
    g.fillStyle = hc.main;
    g.beginPath();
    g.moveTo(bx, 20); g.lineTo(bx + 28, 20); g.lineTo(bx + 28, 84); g.lineTo(bx + 14, 74); g.lineTo(bx, 84);
    g.closePath(); g.fill();
    g.fillStyle = hc.trim;
    g.fillRect(bx + 2, 22, 2, 56);
    g.fillRect(bx + 24, 22, 2, 56);
  };
  ban(160, 0);
  ban(206, 1);
  ban(402, 2);
  ban(448, 3);
  // piso
  const fg = g.createLinearGradient(0, 116, 0, 176);
  fg.addColorStop(0, '#443b66');
  fg.addColorStop(1, '#241f3d');
  g.fillStyle = fg;
  g.fillRect(0, 118, 640, 58);
  g.fillStyle = alpha('#000000', 0.28);
  g.fillRect(0, 118, 640, 2);
  g.strokeStyle = alpha('#ffffff', 0.07);
  g.lineWidth = 1;
  for (let i = -6; i <= 6; i++) {
    g.beginPath();
    g.moveTo(320 + i * 26, 118);
    g.lineTo(320 + i * 78, 176);
    g.stroke();
  }
  g.strokeStyle = alpha('#000000', 0.16);
  for (const yy of [130, 146, 164]) {
    g.beginPath();
    g.moveTo(0, yy);
    g.lineTo(640, yy);
    g.stroke();
  }
  // tapete central
  g.fillStyle = alpha('#8f2c33', 0.35);
  g.beginPath();
  g.moveTo(240, 120); g.lineTo(400, 120); g.lineTo(470, 176); g.lineTo(170, 176);
  g.closePath(); g.fill();
  g.strokeStyle = alpha('#e8b53a', 0.4);
  g.lineWidth = 2;
  g.stroke();
  // pilastras laterais
  for (const px of [6, 606]) {
    g.fillStyle = '#5b567a';
    g.fillRect(px, 0, 28, 176);
    g.fillStyle = alpha('#ffffff', 0.1);
    g.fillRect(px + 3, 0, 3, 176);
    g.fillStyle = alpha('#000000', 0.25);
    g.fillRect(px + 22, 0, 6, 176);
    g.fillStyle = '#756f96';
    g.fillRect(px - 2, 108, 32, 8);
  }
  return c;
}

export function startDuel(): void {
  const host: MiniHost = openMini('🤺 Clube de Duelos', 662);
  const ctx = host.ctx;
  const W = 640;
  const wnd = S.wand();
  const arena = buildArena();
  const rank = S.save.flags.duelRank || 0;
  const ladderMax = Math.min(RIVALS.length - 1, rank);
  const playerLook = S.save.look;
  const playerMax = 70 + wnd.hpBonus;
  const playerFrame = getAvatarFrame(playerLook, 'SW', 0);

  let phase: Phase = 'select';
  let mode: Mode = 'ladder';
  let rivalIdx = ladderMax;
  let tourRound = 0;
  let rivalHp = 1;
  let rivalMax = 1;
  let playerHp = playerMax;
  let rivalStun = 0;
  let rivalDisarm = 0;
  let intent: Intent = 'attack';
  let cds: number[] = SPELLS.map(() => 0);
  let spell = -1;
  let marker = 0;
  let markerDir = 1;
  let resolveT = 0;
  let pendingOver = false;
  let result: { win: boolean; gold: number; points: number; firstClear?: boolean; tourPts?: number; champion?: boolean } | null = null;
  let logs: string[] = [];
  let floats: { x: number; y: number; text: string; color: string; t: number }[] = [];
  let shakeT = 0;
  let flashT = 0;
  let flashColor = '#ffffff';
  let lastQ: Quality = 'good';
  let time = 0;

  function curRival(): Fighter {
    return mode === 'tour' ? TOUR_FIGHTERS[tourRound] : RIVALS[rivalIdx];
  }

  function rivalTier(): number {
    return mode === 'tour' ? tourRound + 1 : rivalIdx;
  }

  function pickIntent(): Intent {
    const ai = RIVAL_AI[curRival().name] || DEFAULT_AI;
    const frac = rivalHp / rivalMax;
    const w = { attack: ai.attack, heavy: ai.heavy, defend: ai.defend, heal: ai.heal };
    if (frac < 0.4) { w.heal *= 3; w.defend *= 1.4; }
    const total = w.attack + w.heavy + w.defend + w.heal;
    let r = Math.random() * total;
    if ((r -= w.heal) < 0) return 'heal';
    if ((r -= w.defend) < 0) return 'defend';
    if ((r -= w.heavy) < 0) return 'heavy';
    return 'attack';
  }

  function begin(i: number, keepHp = false): void {
    mode = 'ladder';
    rivalIdx = i;
    const r = RIVALS[i];
    rivalMax = r.hp;
    rivalHp = r.hp;
    if (!keepHp) playerHp = playerMax;
    rivalStun = 0;
    rivalDisarm = 0;
    cds = SPELLS.map(() => 0);
    logs = [`${r.name}: "${r.taunt}"`];
    floats = [];
    result = null;
    pendingOver = false;
    lastQ = 'good';
    startRound();
    syncFoot();
  }

  function beginTour(round: number, keepHp = false): void {
    mode = 'tour';
    tourRound = Math.max(0, Math.min(TOUR_FIGHTERS.length - 1, round));
    const r = curRival();
    rivalMax = r.hp;
    rivalHp = r.hp;
    if (!keepHp) {
      playerHp = playerMax;
    } else {
      // entre lutas do torneio recupera 30% da vida maxima
      playerHp = Math.min(playerMax, playerHp + Math.round(playerMax * 0.3));
    }
    rivalStun = 0;
    rivalDisarm = 0;
    cds = SPELLS.map(() => 0);
    logs = [`${r.name}: "${r.taunt}"`];
    floats = [];
    result = null;
    pendingOver = false;
    lastQ = 'good';
    startRound();
    syncFoot();
  }

  function startRound(): void {
    for (let i = 0; i < SPELLS.length; i++) if (cds[i] > 0) cds[i]--;
    intent = pickIntent();
    spell = -1;
    phase = 'choose';
  }

  function syncFoot(): void {
    if (phase === 'select') {
      host.foot.innerHTML = '<span class="hint" style="flex:1">Escolha um rival na escada ou dispute o torneio.</span><button class="btn small gold" id="duel-foot-tour">🏆 Torneio dos Campeões</button>';
      host.foot.querySelector('#duel-foot-tour')?.addEventListener('click', () => {
        audio.sfx('click');
        mode = 'tour';
        phase = 'tour';
        syncFoot();
      });
    } else if (phase === 'tour') {
      host.foot.innerHTML = '<button class="btn small" id="duel-foot-back">◀ Voltar aos duelos</button><span class="hint" style="flex:1"></span><button class="btn small gold" id="duel-foot-start">🏆 Iniciar torneio</button>';
      host.foot.querySelector('#duel-foot-back')?.addEventListener('click', () => {
        audio.sfx('click');
        phase = 'select';
        syncFoot();
      });
      host.foot.querySelector('#duel-foot-start')?.addEventListener('click', () => {
        audio.sfx('click');
        beginTour(0);
      });
    } else {
      host.foot.innerHTML = '<span class="hint" style="flex:1">Dica: cada rival tem um estilo de luta próprio.</span>';
    }
  }

  function chooseSpell(i: number): void {
    if (phase !== 'choose') return;
    if (cds[i] > 0) { audio.sfx('error'); return; }
    spell = i;
    phase = 'timing';
    marker = 0;
    markerDir = 1;
    audio.sfx('click');
  }

  function lockTiming(): void {
    if (phase !== 'timing') return;
    const sp = SPELLS[spell];
    const half = sp.zone + wnd.timingBonus;
    const dist = Math.abs(marker - 0.5);
    const q: Quality = dist <= half * 0.38 ? 'perfect' : dist <= half ? 'good' : 'miss';
    lastQ = q;
    const r = curRival();
    cds[spell] = sp.cd;
    const out: string[] = [];
    let shield: 'full' | 'half' | 'none' = 'none';

    if (sp.id === 'petrificus') {
      if (q === 'miss') {
        out.push('Petrificus Totalus falhou...');
        audio.sfx('error');
      } else {
        const turns = q === 'perfect' ? 2 : 1;
        rivalStun = Math.max(rivalStun, turns);
        out.push(q === 'perfect'
          ? `PERFEITO! ${r.name} ficou petrificado por 2 rodadas!`
          : `${r.name} ficou petrificado por 1 rodada!`);
        floats.push({ x: 150, y: 96, text: '💫', color: '#e0c8ff', t: 0 });
        flashT = 0.12;
        flashColor = '#b08cff';
        audio.sfx('magic');
      }
    } else if (sp.id === 'expel' || sp.id === 'stupefy') {
      const base = (sp.id === 'expel' ? 10 : 18) * wnd.dmgMult;
      let dmg = base * (q === 'perfect' ? 1.5 : q === 'good' ? 1 : 0.4);
      if (intent === 'defend') dmg *= 0.4;
      dmg = Math.max(1, Math.round(dmg));
      rivalHp = Math.max(0, rivalHp - dmg);
      floats.push({ x: 150, y: 96, text: `-${dmg}`, color: '#ff8f7a', t: 0 });
      out.push(`${q === 'perfect' ? 'PERFEITO! ' : q === 'miss' ? 'Fraco... ' : ''}${sp.name}: ${dmg} de dano!`);
      if (sp.id === 'stupefy' && q === 'perfect' && rivalHp > 0) {
        rivalStun = Math.max(rivalStun, 1);
        out.push(`${r.name} ficou atordoado!`);
      }
      if (sp.id === 'expel' && q === 'perfect' && rivalHp > 0) {
        rivalDisarm = Math.max(rivalDisarm, 1);
        out.push(`${r.name} foi desarmado e perdeu a varinha!`);
      }
      if (rivalHp <= 0) out.push(`Você venceu ${r.name}!`);
      shakeT = 0.18;
      flashT = 0.12;
      flashColor = q === 'miss' ? '#8a90a8' : '#ffd98a';
      audio.sfx(q === 'perfect' ? 'magic' : 'hit');
    } else if (sp.id === 'protego') {
      if (q === 'perfect') shield = 'full';
      else if (q === 'good') shield = 'half';
      out.push(q === 'miss' ? 'Protego fraco...' : q === 'perfect' ? 'Protego perfeito! Escudo total!' : 'Protego! Escudo parcial.');
      audio.sfx(q === 'miss' ? 'error' : 'shield');
    } else {
      const heal = q === 'perfect' ? 24 : q === 'good' ? 16 : 7;
      const before = playerHp;
      playerHp = Math.min(playerMax, playerHp + heal);
      floats.push({ x: 494, y: 98, text: `+${playerHp - before}`, color: '#8af0a0', t: 0 });
      out.push(`${q === 'perfect' ? 'Episkey perfeito! ' : 'Episkey: '}+${playerHp - before} de vida.`);
      audio.sfx('heal');
    }

    if (rivalHp > 0) {
      if (rivalStun > 0) {
        rivalStun--;
        out.push(`💫 ${r.name} está atordoado e não conseguiu agir!`);
      } else if (intent === 'defend') {
        out.push(`${r.name} se protegeu.`);
      } else if (intent === 'heal') {
        const h = Math.round(rivalMax * 0.14);
        const before = rivalHp;
        rivalHp = Math.min(rivalMax, rivalHp + h);
        floats.push({ x: 150, y: 82, text: `+${rivalHp - before}`, color: '#8af0a0', t: 0 });
        out.push(`${r.name} curou ${rivalHp - before} de vida.`);
        audio.sfx('heal');
      } else if (rivalDisarm > 0) {
        rivalDisarm = 0;
        out.push(`🪄 ${r.name} foi desarmado e gastou a vez recuperando a varinha!`);
      } else {
        let dmg = r.dmg + Math.floor(Math.random() * 3);
        if (intent === 'heavy') dmg = Math.round(dmg * 1.8);
        if (shield === 'full') dmg = 0;
        else if (shield === 'half') dmg = Math.max(1, Math.round(dmg * 0.3));
        if (dmg > 0) {
          playerHp = Math.max(0, playerHp - dmg);
          floats.push({ x: 494, y: 98, text: `-${dmg}`, color: '#ff8f7a', t: 0 });
          out.push(intent === 'heavy' ? `Ataque forte de ${r.name}: ${dmg} de dano!` : `${r.name} atacou: ${dmg} de dano.`);
          if (shield !== 'none') out.push('O escudo amenizou o golpe!');
          shakeT = 0.22;
          audio.sfx('hit');
        } else {
          out.push('Protego bloqueou todo o ataque!');
          audio.sfx('shield');
        }
      }
    }

    logs = out.slice(-2);
    pendingOver = playerHp <= 0 || rivalHp <= 0;
    resolveT = 0.95;
    phase = 'resolve';
  }

  function overButtons(): { rect: { x: number; y: number; w: number; h: number }; label: string; style: 'blue' | 'gold' | 'green' | 'red' | 'dark'; act: () => void }[] {
    const res = result;
    const out: { rect: { x: number; y: number; w: number; h: number }; label: string; style: 'blue' | 'gold' | 'green' | 'red' | 'dark'; act: () => void }[] = [];
    if (!res) return out;
    if (mode === 'tour') {
      if (res.win && tourRound < TOUR_FIGHTERS.length - 1) {
        out.push({ rect: { x: 190, y: 164, w: 150, h: 26 }, label: 'Próximo combate ▸', style: 'gold', act: () => beginTour(tourRound + 1, true) });
        out.push({ rect: { x: 350, y: 164, w: 100, h: 26 }, label: 'Abandonar', style: 'dark', act: () => host.close() });
      } else if (res.win) {
        out.push({ rect: { x: 180, y: 164, w: 140, h: 26 }, label: 'Ver ranking', style: 'gold', act: () => { phase = 'tour'; syncFoot(); } });
        out.push({ rect: { x: 330, y: 164, w: 120, h: 26 }, label: 'Sair', style: 'dark', act: () => host.close() });
      } else {
        out.push({ rect: { x: 180, y: 164, w: 140, h: 26 }, label: 'Novo torneio', style: 'blue', act: () => beginTour(0) });
        out.push({ rect: { x: 330, y: 164, w: 130, h: 26 }, label: 'Voltar ao ranking', style: 'gold', act: () => { phase = 'tour'; syncFoot(); } });
        out.push({ rect: { x: 470, y: 164, w: 70, h: 26 }, label: 'Sair', style: 'dark', act: () => host.close() });
      }
      return out;
    }
    const nextIdx = rivalIdx + 1;
    const canNext = res.win && nextIdx < RIVALS.length && nextIdx <= Math.min(RIVALS.length - 1, S.save.flags.duelRank || 0);
    if (canNext) {
      out.push({ rect: { x: 160, y: 158, w: 100, h: 26 }, label: 'Revanche', style: 'blue', act: () => begin(rivalIdx) });
      out.push({ rect: { x: 270, y: 158, w: 120, h: 26 }, label: 'Próximo rival ▸', style: 'gold', act: () => begin(nextIdx) });
      out.push({ rect: { x: 400, y: 158, w: 90, h: 26 }, label: 'Sair', style: 'dark', act: () => host.close() });
    } else {
      out.push({ rect: { x: 180, y: 164, w: 130, h: 26 }, label: res.win ? 'Revanche' : 'Tentar de novo', style: 'blue', act: () => begin(rivalIdx) });
      out.push({ rect: { x: 320, y: 164, w: 130, h: 26 }, label: res.win ? 'Escolher rival' : 'Sair', style: res.win ? 'gold' : 'dark', act: () => { if (res.win) { phase = 'select'; syncFoot(); } else host.close(); } });
    }
    return out;
  }

  function onDown(e: PointerEvent): void {
    e.preventDefault();
    const p = localPos(host.canvas, e);
    if (phase === 'select') {
      if (p.y >= 40 && p.y <= 226) {
        for (let i = 0; i < RIVALS.length; i++) {
          const x = 16 + i * 153;
          if (p.x >= x && p.x <= x + 146 && i <= ladderMax) {
            audio.sfx('click');
            begin(i);
            return;
          }
        }
      }
      return;
    }
    if (phase === 'choose') {
      if (p.y >= CARD_Y - 2 && p.y <= 240) {
        for (let i = 0; i < SPELLS.length; i++) {
          if (hit(p.x, p.y, { x: CARD_X(i), y: CARD_Y, w: CARD_W, h: CARD_H })) {
            chooseSpell(i);
            return;
          }
        }
      }
      return;
    }
    if (phase === 'timing') {
      lockTiming();
      return;
    }
    if (phase === 'over') {
      for (const b of overButtons()) {
        if (hit(p.x, p.y, b.rect)) {
          audio.sfx('click');
          b.act();
          return;
        }
      }
    }
  }

  function onKey(e: KeyboardEvent): void {
    if (e.code !== 'Space' && e.code !== 'Enter') return;
    if (phase === 'timing') {
      e.preventDefault();
      lockTiming();
    } else if (phase === 'choose' && e.code !== 'Enter') {
      e.preventDefault();
    }
  }

  host.canvas.addEventListener('pointerdown', onDown);
  window.addEventListener('keydown', onKey);
  host.onClose(() => {
    host.canvas.removeEventListener('pointerdown', onDown);
    window.removeEventListener('keydown', onKey);
  });

  // ============================================================ ATUALIZACAO

  function update(dt: number): void {
    time += dt;
    shakeT = Math.max(0, shakeT - dt);
    flashT = Math.max(0, flashT - dt);
    for (const f of floats) f.t += dt;
    floats = floats.filter((f) => f.t < 0.9);
    if (phase === 'timing') {
      const speed = 1.1 + rivalTier() * 0.13;
      marker += markerDir * speed * dt;
      if (marker >= 1) { marker = 1; markerDir = -1; }
      if (marker <= 0) { marker = 0; markerDir = 1; }
    } else if (phase === 'resolve') {
      resolveT -= dt;
      if (resolveT <= 0) {
        if (pendingOver) {
          phase = 'over';
          const win = playerHp > 0;
          result = mode === 'tour'
            ? { win, ...S.rewardTournament(tourRound, win) }
            : { win, ...S.rewardDuel(win, rivalIdx) };
          audio.sfx(win ? 'win' : 'lose');
        } else {
          startRound();
        }
      }
    }
  }

  // ============================================================ DESENHO

  function drawBar(x: number, y: number, w: number, h: number, hp: number, max: number, from: string, to: string, label: string): void {
    rr(ctx, x, y, w, h, 4, '#0d1430', '#e8b53a', 2);
    const frac = Math.max(0, Math.min(1, hp / max));
    if (frac > 0) {
      const g = ctx.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, from);
      g.addColorStop(1, to);
      ctx.fillStyle = g;
      ctx.fillRect(x + 2, y + 2, Math.round((w - 4) * frac), h - 4);
    }
    txt(ctx, label, x + w / 2, y + 1, { size: 10, color: '#ffffff', align: 'center', outline: '#0a1024' });
  }

  function renderSelect(): void {
    const g = ctx.createLinearGradient(0, 0, 0, 240);
    g.addColorStop(0, '#1a2452');
    g.addColorStop(1, '#0c1230');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, 240);
    // estrelas de fundo
    for (let i = 0; i < 40; i++) {
      const sx = (i * 97 + 13) % 640;
      const sy = (i * 53 + 7) % 240;
      ctx.fillStyle = alpha('#ffffff', 0.12 + ((i * 37) % 10) / 50);
      ctx.fillRect(sx, sy, 1, 1);
    }
    txt(ctx, 'Escolha seu adversário', 320, 8, { size: 20, color: '#ffe08a', align: 'center', outline: '#0a1024' });
    for (let i = 0; i < RIVALS.length; i++) {
      const r = RIVALS[i];
      const x = 16 + i * 153;
      const y = 40;
      const wCard = 146;
      const hCard = 186;
      const unlocked = i <= ladderMax;
      const beaten = i < rank;
      const next = i === ladderMax && rank < RIVALS.length;
      const fill = unlocked ? (next ? '#243a7a' : '#1b2b5e') : '#141a32';
      rr(ctx, x, y, wCard, hCard, 7, fill, unlocked ? (next ? '#ffd766' : '#7f9fe0') : '#2c3556', unlocked ? 2 : 1);
      if (!unlocked) {
        txt(ctx, '🔒', x + wCard / 2, y + 40, { size: 34, align: 'center' });
        txt(ctx, 'Bloqueado', x + wCard / 2, y + 86, { size: 13, color: '#8c98bc', align: 'center' });
        const prevName = RIVALS[i - 1].name;
        let yy = y + 104;
        setFont(ctx, 9.5, 400);
        const words = `Vença ${prevName} para desbloquear`.split(' ');
        let line = '';
        for (const wd of words) {
          const t = line ? line + ' ' + wd : wd;
          if (ctx.measureText(t).width > 126 && line) {
            txt(ctx, line, x + wCard / 2, yy, { size: 9.5, color: '#8c98bc', align: 'center', weight: 400 });
            yy += 12;
            line = wd;
          } else line = t;
        }
        if (line) txt(ctx, line, x + wCard / 2, yy, { size: 9.5, color: '#8c98bc', align: 'center', weight: 400 });
        continue;
      }
      drawPortrait(ctx, r.look, x + 45, y + 8, 56);
      txt(ctx, next ? 'PRÓXIMO' : beaten ? 'DERROTADO' : 'RIVAL', x + wCard / 2, y + 68, {
        size: 9, color: next ? '#ffd766' : beaten ? '#7fe08f' : '#aebde6', align: 'center',
      });
      txt(ctx, r.name, x + wCard / 2, y + 81, { size: 12.5, color: '#ffffff', align: 'center' });
      let ty = y + 98;
      setFont(ctx, 9, 400);
      ctx.fillStyle = '#c0cdf0';
      ctx.textAlign = 'center';
      const words = r.title.split(' ');
      let line = '';
      for (const wd of words) {
        const t = line ? line + ' ' + wd : wd;
        if (ctx.measureText(t).width > 128 && line) {
          ctx.fillText(line, x + wCard / 2, ty);
          ty += 11;
          line = wd;
        } else line = t;
      }
      if (line) { ctx.fillText(line, x + wCard / 2, ty); ty += 11; }
      rr(ctx, x + 14, y + 146, wCard - 28, 30, 5, 'rgba(0,0,0,0.28)', '#44548a', 1);
      txt(ctx, `❤️ ${r.hp}`, x + 36, y + 154, { size: 12, color: '#ffb4a8', align: 'center' });
      txt(ctx, `⚔️ ${r.dmg}`, x + wCard - 36, y + 154, { size: 12, color: '#ffe08a', align: 'center' });
    }
    txt(ctx, 'Dica: observe a intenção do rival e use Protego contra ataques fortes. Clique em um rival para duelar!', 320, 230, {
      size: 10, color: '#c0cdf0', align: 'center', weight: 400,
    });
  }

  function renderTour(): void {
    const g = ctx.createLinearGradient(0, 0, 0, 240);
    g.addColorStop(0, '#1a2452');
    g.addColorStop(1, '#0c1230');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, 240);
    for (let i = 0; i < 40; i++) {
      const sx = (i * 97 + 13) % 640;
      const sy = (i * 53 + 7) % 240;
      ctx.fillStyle = alpha('#ffffff', 0.12 + ((i * 37) % 10) / 50);
      ctx.fillRect(sx, sy, 1, 1);
    }
    txt(ctx, '🏆 Torneio dos Campeões', 320, 4, { size: 19, color: '#ffe08a', align: 'center', outline: '#0a1024' });
    txt(ctx, '4 combates em sequência: a vida é recuperada em 30% entre lutas.', 320, 30, { size: 9.5, color: '#c0cdf0', align: 'center', weight: 400 });
    // campanha
    rr(ctx, 10, 46, 304, 184, 7, '#16244a', '#7f9fe0', 2);
    txt(ctx, 'Sua campanha', 22, 52, { size: 12, color: '#ffe08a' });
    for (let i = 0; i < TOUR_FIGHTERS.length; i++) {
      const f = TOUR_FIGHTERS[i];
      const y = 76 + i * 38;
      rr(ctx, 20, y - 4, 284, 34, 5, 'rgba(0,0,0,0.22)', '#44548a', 1);
      drawPortrait(ctx, f.look, 26, y - 2, 30);
      txt(ctx, `${i + 1}. ${f.name}`, 64, y, { size: 11.5, color: '#ffffff' });
      txt(ctx, f.title, 64, y + 14, { size: 8.5, color: '#aebde6', weight: 400 });
      txt(ctx, `❤️ ${f.hp}  ⚔️ ${f.dmg}`, 298, y, { size: 9, color: '#ffd0c8', align: 'right' });
      txt(ctx, `+${TOUR_PTS[i]} pts no ranking`, 298, y + 14, { size: 8.5, color: '#ffe08a', align: 'right' });
    }
    // ranking
    rr(ctx, 326, 46, 304, 184, 7, '#16244a', '#e8b53a', 2);
    txt(ctx, 'Ranking do Torneio', 338, 52, { size: 12, color: '#ffe08a' });
    const rank = S.tourRanking();
    for (let i = 0; i < rank.length; i++) {
      const e = rank[i];
      const y = 76 + i * 29;
      rr(ctx, 336, y - 4, 284, 26, 5, e.you ? 'rgba(120,86,20,0.5)' : 'rgba(0,0,0,0.22)', e.you ? '#ffd766' : '#44548a', e.you ? 2 : 1);
      txt(ctx, `${i + 1}º`, 346, y + 2, { size: 11, color: i === 0 ? '#ffe08a' : '#c0cdf0' });
      drawPortrait(ctx, e.look, 370, y - 2, 22);
      txt(ctx, e.you ? `${e.name} (você)` : e.name, 398, y + 2, { size: 10.5, color: e.you ? '#fff3c8' : '#ffffff' });
      txt(ctx, `${e.pts} pts`, 610, y + 2, { size: 10.5, color: '#ffe08a', align: 'right' });
    }
    txt(ctx, `Suas vitórias no torneio: ${S.save.flags.tourChampion || 0} título(s) de campeão · ${S.save.flags.tourPts || 0} pts`, 320, 234, {
      size: 9.5, color: '#c0cdf0', align: 'center', weight: 400,
    });
  }

  function renderArena(): void {
    const r = curRival();
    ctx.clearRect(0, 0, W, 240);
    ctx.save();
    if (shakeT > 0) {
      ctx.translate(Math.round((Math.random() - 0.5) * 5), Math.round((Math.random() - 0.5) * 3));
    }
    ctx.drawImage(arena, 0, 0);
    // sombras
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(146, 152, 40, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(514, 152, 40, 12, 0, 0, Math.PI * 2); ctx.fill();
    // avatares 2x
    const bob = Math.round(Math.sin(time * 2.6) * 1.5);
    ctx.drawImage(getAvatarFrame(r.look, 'SE', 0), 146 - 44, 152 - 128 + bob, 88, 136);
    ctx.drawImage(playerFrame, 514 - 44, 152 - 128 - bob, 88, 136);
    // brilho de feitico no centro
    if (phase === 'resolve' && resolveT > 0.45) {
      const k = (resolveT - 0.45) / 0.5;
      const glowId = SPELLS[spell]?.id;
      const sx = glowId === 'expel' || glowId === 'stupefy' || glowId === 'petrificus' ? 320 : 514;
      ctx.save();
      ctx.globalAlpha = Math.min(1, k);
      const grad = ctx.createRadialGradient(sx, 104, 0, sx, 104, 46);
      grad.addColorStop(0, '#fff8d0');
      grad.addColorStop(0.4, lastQ === 'miss' ? '#8a90a8' : '#ffd75e');
      grad.addColorStop(1, 'rgba(255,215,94,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(sx - 50, 54, 100, 100);
      ctx.restore();
    }
    if (flashT > 0) {
      ctx.fillStyle = alpha(flashColor, Math.min(0.45, flashT * 3));
      ctx.fillRect(-8, 0, W + 16, 176);
    }
    ctx.restore();

    // HUD: barras de vida
    drawBar(14, 8, 236, 16, rivalHp, rivalMax, '#ff8a7a', '#b22c2c', `${r.name}  ${rivalHp}/${rivalMax}`);
    drawBar(W - 14 - 236, 8, 236, 16, playerHp, playerMax, '#7fe08f', '#2f8a4a', `${S.save.name || 'Você'}  ${playerHp}/${playerMax}`);

    if (phase !== 'over') {
      // intencao / estado do rival
      const txtW = 104;
      const stunLabel = rivalStun > 0 ? `💫 Atordoado (${rivalStun})` : '';
      const disarmLabel = rivalDisarm > 0 && (intent === 'attack' || intent === 'heavy') ? '🪄 Desarmado' : '';
      const badge = stunLabel || disarmLabel || INTENT_LABEL[intent];
      const heavy = !stunLabel && !disarmLabel && intent === 'heavy';
      rr(ctx, 14, 28, txtW, 16, 4, heavy ? 'rgba(120,24,24,0.9)' : 'rgba(14,22,50,0.86)', heavy ? '#ff8a7a' : stunLabel ? '#b08cff' : '#7f9fe0', 1);
      txt(ctx, badge, 14 + txtW / 2, 31, { size: 9.5, color: heavy ? '#ffd0c8' : '#dfe8ff', align: 'center' });
      if (mode === 'tour') {
        rr(ctx, W - 14 - 104, 28, 104, 16, 4, 'rgba(14,22,50,0.86)', '#e8b53a', 1);
        txt(ctx, `🏆 Torneio ${tourRound + 1}/${TOUR_FIGHTERS.length}`, W - 14 - 52, 31, { size: 9.5, color: '#ffe08a', align: 'center' });
      }

      if (phase === 'choose') {
        txt(ctx, 'Sua vez! Escolha um feitiço abaixo', 320, 36, { size: 13, color: '#fff3c8', align: 'center', outline: '#0a1024' });
      } else if (phase === 'timing') {
        txt(ctx, 'Pare o marcador na zona dourada!', 320, 34, { size: 13, color: '#ffe08a', align: 'center', outline: '#0a1024' });
        const sp = SPELLS[spell];
        const half = sp.zone + wnd.timingBonus;
        const bx = 220;
        const by = 82;
        const bw = 200;
        const bh = 20;
        rr(ctx, bx - 3, by - 3, bw + 6, bh + 6, 5, '#0a1024', '#e8b53a', 2);
        ctx.fillStyle = '#131c3c';
        ctx.fillRect(bx, by, bw, bh);
        ctx.fillStyle = alpha('#e8b53a', 0.9);
        ctx.fillRect(bx + (0.5 - half) * bw, by, half * 2 * bw, bh);
        ctx.fillStyle = '#fff6c8';
        ctx.fillRect(bx + (0.5 - half * 0.38) * bw, by, half * 0.76 * bw, bh);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(bx + marker * bw) - 2, by - 4, 4, bh + 8);
        ctx.fillStyle = '#0a1024';
        ctx.fillRect(Math.round(bx + marker * bw) - 1, by - 2, 2, bh + 4);
        txt(ctx, `${sp.name} — clique, toque ou aperte Espaço`, 320, by + bh + 8, { size: 10, color: '#dfe8ff', align: 'center', outline: '#0a1024', weight: 400 });
      } else if (phase === 'resolve') {
        const qCol = lastQ === 'perfect' ? '#ffe08a' : lastQ === 'good' ? '#8af0a0' : '#ff9a8f';
        const qTxt = lastQ === 'perfect' ? 'PERFEITO!' : lastQ === 'good' ? 'BOM!' : 'ERROU!';
        txt(ctx, qTxt, 320, 70, { size: 26, color: qCol, align: 'center', outline: '#0a1024' });
      }

      // log de batalha
      const ly = 132;
      rr(ctx, 150, ly - 4, 340, 40, 5, 'rgba(8,12,30,0.62)', undefined);
      for (let i = 0; i < logs.length; i++) {
        txt(ctx, logs[i], 320, ly + i * 15, { size: 11, color: i === logs.length - 1 ? '#ffffff' : '#c7d4f5', align: 'center', weight: 400 });
      }
    }

    // numeros flutuantes
    for (const f of floats) {
      txt(ctx, f.text, f.x, f.y - f.t * 34, {
        size: 20, color: f.color, align: 'center', outline: '#0a1024',
        weight: 700,
      });
    }

    // faixa inferior com feiticos
    ctx.fillStyle = '#0d1630';
    ctx.fillRect(0, 176, W, 64);
    ctx.fillStyle = '#5a7ed0';
    ctx.fillRect(0, 176, W, 2);
    for (let i = 0; i < SPELLS.length; i++) {
      const sp = SPELLS[i];
      const x = CARD_X(i);
      const y = CARD_Y;
      const active = phase === 'timing' && spell === i;
      const locked = cds[i] > 0;
      const usable = phase === 'choose' && !locked;
      const g = ctx.createLinearGradient(0, y, 0, y + CARD_H);
      if (active) { g.addColorStop(0, '#ffe48a'); g.addColorStop(0.55, '#e2a126'); g.addColorStop(1, '#b37813'); }
      else if (usable) { g.addColorStop(0, '#4c86e8'); g.addColorStop(0.55, '#2a5bc2'); g.addColorStop(1, '#1d44a0'); }
      else { g.addColorStop(0, '#2a355c'); g.addColorStop(1, '#1a2244'); }
      rr(ctx, x, y, CARD_W, CARD_H, 5, g, active ? '#fff3b0' : locked ? '#39456e' : '#0b1430', 2);
      const ink = active ? '#3a2404' : locked ? '#7e8ab0' : '#ffffff';
      txt(ctx, sp.name, x + 5, y + 3, { size: 10.5, color: ink });
      txt(ctx, sp.sub, x + 5, y + 16, { size: 8.5, color: active ? '#5a3604' : locked ? '#8f9cc4' : '#ffe08a' });
      txt(ctx, sp.desc, x + 5, y + 27, { size: 8, color: active ? '#4d3008' : locked ? '#7e8ab0' : '#c7d6fa', weight: 400 });
      if (locked) {
        rr(ctx, x + 5, y + 34, CARD_W - 10, 13, 3, 'rgba(8,12,30,0.86)');
        txt(ctx, `Recarga: ${cds[i]} rodada${cds[i] > 1 ? 's' : ''}`, x + CARD_W / 2, y + 35.5, { size: 8, color: '#ffb4a8', align: 'center' });
      }
    }

    if (phase === 'over' && result) {
      ctx.fillStyle = 'rgba(6,9,24,0.8)';
      ctx.fillRect(0, 0, W, 240);
      rr(ctx, 100, 26, 440, 186, 9, '#16244a', '#e8b53a', 3);
      const title = mode === 'tour'
        ? (result.win ? (result.champion ? '🏆 CAMPEÃO DO TORNEIO!' : '🏆 Vitória no torneio!') : '💀 Eliminado do torneio')
        : (result.win ? '🏆 Vitória!' : '💀 Derrota...');
      txt(ctx, title, 320, 36, { size: mode === 'tour' && result.champion ? 24 : 26, color: result.win ? '#ffe08a' : '#ff9a8f', align: 'center' });
      txt(ctx, result.win ? `Você derrotou ${r.name}!` : `${r.name} venceu desta vez.`, 320, 76, { size: 12.5, color: '#ffffff', align: 'center' });
      if (result.win) {
        if (mode === 'tour') {
          txt(ctx, `Recompensa: 🪙 +${result.gold} galeões   🏆 +${result.points} pts na Taça`, 320, 96, { size: 11.5, color: '#ffe08a', align: 'center' });
          txt(ctx, `Ranking do torneio: +${result.tourPts || 0} pts`, 320, 113, { size: 11, color: '#ffe08a', align: 'center' });
          txt(ctx, result.champion
            ? `✨ Você venceu os 4 campeões e entrou para a lenda!`
            : 'Próximo combate: a vida é recuperada em 30%.', 320, 131, { size: 10, color: '#b8c8ee', align: 'center', weight: 400 });
        } else {
          txt(ctx, `Recompensa: 🪙 +${result.gold} galeões   🏆 +${result.points} pts`, 320, 102, { size: 12, color: '#ffe08a', align: 'center' });
          txt(ctx, result.firstClear ? '✨ Primeira vitória contra este rival!' : 'Revanche: recompensa reduzida.', 320, 122, { size: 10, color: '#b8c8ee', align: 'center', weight: 400 });
        }
      } else {
        txt(ctx, `Consolação: 🪙 +${result.gold} galeões. Treine e tente de novo!`, 320, 102, { size: 11.5, color: '#ffe08a', align: 'center' });
        txt(ctx, mode === 'tour'
          ? 'Dica: use Petrificus ou Protego para segurar os ataques mais fortes.'
          : 'Dica: use Protego quando o rival anunciar ataque forte.', 320, 122, { size: 10, color: '#b8c8ee', align: 'center', weight: 400 });
      }
      for (const b of overButtons()) {
        drawBtn(ctx, b.rect.x, b.rect.y, b.rect.w, b.rect.h, b.label, b.style, 11.5);
      }
    }
  }

  function render(): void {
    if (phase === 'select') renderSelect();
    else if (phase === 'tour') renderTour();
    else renderArena();
  }

  syncFoot();
  let last = performance.now();
  function frame(now: number): void {
    if (host.closed) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (phase !== 'select' && phase !== 'tour') update(dt);
    else time += dt;
    render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
