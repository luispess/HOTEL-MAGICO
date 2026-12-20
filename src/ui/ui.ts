import { ACC, AvatarLook, CardDef, EmoteId, FurnitureDef, RoomId } from '../types';
import { HOUSE_COLORS, cText, makeCanvas, mix, lighten, pixEllipse } from '../engine/pixel';
import {
  AV_H, AV_W, BOTTOM_COLORS, HAIR_COLORS, HAIR_STYLES, SHOE_COLORS, SKINS, TOP_COLORS,
  defaultLook, drawPortrait, getAvatarFrame,
} from '../engine/avatar';
import { getPropSprite, drawRug } from '../engine/art_props';
import { audio } from '../engine/audio';
import { bus } from '../bus';
import {
  CARDS, FURNITURE, GOAL_POINTS, OUTFITS, PETS, QUESTS, RARITY_COLOR, RARITY_WEIGHT, WANDS,
} from '../data/items';
import { ROOM_INFO } from '../data/rooms';
import { EMOTE_LIST } from '../room';
import { npcInfo, npcLook } from '../state';
import * as S from '../state';
import type { FrogResult } from '../state';

export interface UIHandlers {
  travel: (room: RoomId) => void;
  action: (action: string, npcId?: string) => void;
  startPlace: (itemId: string) => void;
  setArrange: (on: boolean) => void;
  isArrange: () => boolean;
  inHome: () => boolean;
  currentRoom: () => RoomId;
  chat: (text: string) => void;
  emote: (id: EmoteId) => void;
  onlineConnect: (url: string) => void;
  onlineDisconnect: () => void;
  onlineInfo: () => { status: string; detail: string; count: number; url: string };
  fullscreen: () => void;
  resetGame: () => void;
}

let H: UIHandlers | null = null;

const TOP_STYLES = ['Suéter', 'Robe fechada', 'Robe aberta', 'Casaco'];
const ACC_LIST: [number, string][] = [
  [ACC.GLASSES, 'Óculos'], [ACC.HAT, 'Chapéu'], [ACC.BEARD, 'Barba'],
  [ACC.LONGBEARD, 'Barba longa'], [ACC.SCARF, 'Cachecol'], [ACC.SCAR, 'Cicatriz'],
];

function qs<T extends Element>(sel: string, root: ParentNode = document): T {
  return root.querySelector(sel) as unknown as T;
}
function qsa<T extends Element>(sel: string, root: ParentNode = document): T[] {
  return Array.from(root.querySelectorAll(sel)) as unknown as T[];
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// ============================================================ TOASTS

export function toast(text: string, kind: 'good' | 'warn' | 'bad' | '' = ''): void {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const el = document.createElement('div');
  el.className = 'toast ' + kind;
  el.textContent = text;
  root.appendChild(el);
  while (root.children.length > 3) root.firstElementChild?.remove();
  window.setTimeout(() => {
    el.classList.add('out');
    window.setTimeout(() => el.remove(), 320);
  }, 3200);
}

// ============================================================ HUD

export function refreshHUD(): void {
  const nameEl = document.getElementById('hud-name');
  const goldEl = document.getElementById('hud-gold');
  const cupEl = document.getElementById('hud-cup-txt');
  const badge = document.getElementById('hud-house');
  const face = document.getElementById('hud-face') as HTMLCanvasElement | null;
  const mute = document.getElementById('btn-mute');
  const chip = document.getElementById('quest-chip');
  if (!nameEl || !goldEl || !cupEl || !badge || !chip) return;
  nameEl.textContent = S.save.name || 'Aluno';
  goldEl.textContent = String(S.save.galleons);
  cupEl.textContent = `Taça ${S.save.housePoints[S.save.house]}/${GOAL_POINTS}`;
  const hc = HOUSE_COLORS[S.save.house];
  badge.textContent = hc.name;
  badge.style.background = hc.main;
  badge.style.borderColor = hc.dark;
  if (mute) mute.textContent = audio.muted ? '🔇' : '🔊';
  if (face) {
    const ctx = face.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, 22, 22);
      drawPortrait(ctx, S.save.look, 0, 0, 22, false);
    }
  }
  const q = S.questCurrent();
  if (q) {
    const prog = S.questProgress();
    chip.textContent = `📖 ${q.title} · ${prog}/${q.count}`;
    chip.title = `${q.desc} Recompensa: ${q.gold} galeões e +${q.points} pts.`;
  } else {
    chip.textContent = '📖 Todas as missões concluídas!';
  }
  chip.classList.toggle('hidden', S.save.name === '');
  const arr = document.getElementById('btn-arrange');
  if (arr && H) {
    arr.classList.toggle('hidden', !H.inHome());
    arr.classList.toggle('active', H.isArrange());
  }
}

// ============================================================ STATUS ONLINE NO HUD

export function setOnlineBadge(status: string, count: number): void {
  const btn = document.getElementById('btn-online');
  if (!btn) return;
  if (status === 'on') {
    btn.textContent = `🟢 ${count}`;
    btn.title = `Online: ${count} jogador(es) nesta sala`;
  } else if (status === 'connecting') {
    btn.textContent = '🟡 …';
    btn.title = 'Conectando ao servidor...';
  } else if (status === 'error') {
    btn.textContent = '🔴 Off';
    btn.title = 'Falha na conexão — clique para tentar de novo';
  } else {
    btn.textContent = '🌐 Off';
    btn.title = 'Jogo online (salas, chat e avatares)';
  }
  btn.classList.toggle('on', status === 'on');
}

// ============================================================ MODAL BASE

let modalBackdrop: HTMLElement | null = null;
let modalOnClose: (() => void) | null = null;

export function closeModal(): void {
  if (!modalBackdrop) return;
  const el = modalBackdrop;
  const cb = modalOnClose;
  modalBackdrop = null;
  modalOnClose = null;
  el.remove();
  audio.sfx('close');
  if (cb) cb();
}

export function isModalOpen(): boolean {
  return !!modalBackdrop;
}

export interface ModalHandle {
  body: HTMLElement;
  win: HTMLElement;
  close: () => void;
}

export function openModal(opts: { title: string; width?: number; cls?: string; onClose?: () => void }): ModalHandle {
  closeModal(); // fecha sem disparar o onClose do modal anterior? (dispara; ok)
  const root = document.getElementById('modal-root');
  if (!root) throw new Error('modal-root ausente');
  const back = document.createElement('div');
  back.className = 'modal-backdrop';
  const win = document.createElement('div');
  win.className = 'window' + (opts.cls ? ' ' + opts.cls : '');
  if (opts.width) win.style.width = opts.width + 'px';
  win.innerHTML = '<div class="win-bar"><span class="win-title"></span><button class="win-close" aria-label="Fechar">✕</button></div><div class="win-body"></div>';
  qs<HTMLElement>('.win-title', win).textContent = opts.title;
  back.appendChild(win);
  root.appendChild(back);
  modalBackdrop = back;
  modalOnClose = opts.onClose || null;
  audio.sfx('open');
  qs<HTMLButtonElement>('.win-close', win).addEventListener('click', () => closeModal());
  back.addEventListener('pointerdown', (e) => {
    if (e.target === back) closeModal();
  });
  return { body: qs<HTMLElement>('.win-body', win), win, close: closeModal };
}

// ============================================================ BANNER DE MODO

let modeCancel: (() => void) | null = null;

export function setModeBanner(text: string | null, cancelLabel?: string, onCancel?: () => void): void {
  const el = document.getElementById('mode-banner');
  if (!el) return;
  if (!text) {
    el.classList.add('hidden');
    el.innerHTML = '';
    modeCancel = null;
    return;
  }
  modeCancel = onCancel || null;
  el.innerHTML = `<span>${escapeHtml(text)}</span>${onCancel ? `<button class="btn small red" id="mode-cancel">${escapeHtml(cancelLabel || 'Cancelar')}</button>` : ''}`;
  el.classList.remove('hidden');
  const b = el.querySelector('#mode-cancel');
  if (b) b.addEventListener('click', () => { const cb = modeCancel; if (cb) cb(); });
}

// ============================================================ TITULO DA SALA / FADE

let titleTimer = 0;
export function showRoomTitle(name: string, subtitle?: string): void {
  const el = document.getElementById('room-title');
  if (!el) return;
  el.innerHTML = `<div class="rt-name">${escapeHtml(name)}</div>${subtitle ? `<div class="rt-sub">${escapeHtml(subtitle)}</div>` : ''}`;
  el.classList.add('show');
  window.clearTimeout(titleTimer);
  titleTimer = window.setTimeout(() => el.classList.remove('show'), 2300);
}

export function fadeOut(): void {
  document.getElementById('fade')?.classList.add('show');
}
export function fadeIn(): void {
  document.getElementById('fade')?.classList.remove('show');
}

// ============================================================ PREVIEW DE AVATAR

export function drawLookPreview(canvas: HTMLCanvasElement, look: AvatarLook, bg?: [string, string, string]): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.imageSmoothingEnabled = false;
  const hc = HOUSE_COLORS[look.house] ?? HOUSE_COLORS[0];
  const top = bg ? bg[0] : lighten(hc.main, 0.62);
  const mid = bg ? bg[1] : mix(hc.main, '#dfe9fb', 0.5);
  const bot = bg ? bg[2] : hc.dark;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, top);
  g.addColorStop(0.62, mid);
  g.addColorStop(1, bot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // brilho e piso
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(0, 0, w, Math.round(h * 0.18));
  pixEllipse(ctx, w / 2, h - 9, Math.round(w * 0.32), 6, 'rgba(16,24,52,0.32)');
  const s = Math.min(w / AV_W, (h - 6) / AV_H);
  const dw = Math.round(AV_W * s);
  const dh = Math.round(AV_H * s);
  const dx = Math.round((w - dw) / 2);
  const dy = Math.round(h - dh - 2);
  ctx.drawImage(getAvatarFrame(look, 'SE', 0), dx, dy, dw, dh);
}

// ============================================================ ICONES DE MOVEIS

export function furnitureIconCanvas(def: FurnitureDef, w = 56, h = 44): HTMLCanvasElement {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  ctx.imageSmoothingEnabled = false;
  if (def.sprite === 'tapete') {
    const tmp = makeCanvas(140, 84);
    const tctx = tmp.getContext('2d');
    if (tctx) drawRug(tctx, 70, 10, 0.1, 0.1, 1.6, 1.6, S.save.house);
    ctx.drawImage(tmp, 0, 0, 140, 84, 0, 0, w, h);
    return c;
  }
  const sp = getPropSprite(def.sprite, { variant: 0, house: def.houseTint ? S.save.house : undefined });
  const s = Math.min(w / sp.canvas.width, h / sp.canvas.height);
  const dw = sp.canvas.width * s;
  const dh = sp.canvas.height * s;
  ctx.drawImage(sp.canvas, Math.round((w - dw) / 2), Math.round(h - dh - 1), Math.round(dw), Math.round(dh));
  return c;
}

// ============================================================ MAPA

export function openMap(): void {
  if (!H) return;
  const m = openModal({ title: '🗺️ Mapa de Hogwarts', width: 580 });
  const cur = H.currentRoom();
  m.body.innerHTML = '<div class="map-grid">' + ROOM_INFO.map((r) => `
    <div class="map-card">
      <div class="mico">${r.icon}</div>
      <div class="grow"><div class="mname">${r.name}</div><div class="mdesc">${r.desc}</div></div>
      ${r.id === cur ? '<span class="tag gold">Você está aqui</span>' : `<button class="btn small" data-go="${r.id}">Viajar</button>`}
    </div>`).join('') + '</div><div class="muted" style="margin-top:5px">Dica: dentro das salas, clique nas portas, tapetes e no Floo para andar por Hogwarts — ou use este mapa como uma Rede de Pó de Flu.</div>';
  qsa<HTMLButtonElement>('[data-go]', m.body).forEach((b) => b.addEventListener('click', () => {
    const id = b.dataset.go as RoomId;
    closeModal();
    H?.travel(id);
  }));
}

// ============================================================ CATALOGO

export function openCatalog(): void {
  const m = openModal({ title: '🛋️ Catálogo de Móveis', width: 600 });
  const render = (): void => {
    const st = m.body.scrollTop;
    m.body.innerHTML = `<div class="gold-line"><span>Compre móveis e decore sua Sala Comunal. Os itens vão para o <b>Inventário</b>.</span><span>🪙 <b>${S.save.galleons}</b></span></div>
      <div class="cat-grid">${FURNITURE.map((f, i) => `
        <div class="cat-card">
          <div data-thumb="${i}"></div>
          <div class="cname">${f.name}</div>
          <div class="cdesc">${f.desc}</div>
          <div class="crow"><span class="price">🪙 ${f.price}</span><button class="btn small gold" data-buy="${f.id}" ${S.save.galleons < f.price ? 'disabled' : ''}>Comprar</button></div>
        </div>`).join('')}</div>`;
    qsa<HTMLElement>('[data-thumb]', m.body).forEach((d) => d.appendChild(furnitureIconCanvas(FURNITURE[Number(d.dataset.thumb)], 66, 46)));
    qsa<HTMLButtonElement>('[data-buy]', m.body).forEach((b) => b.addEventListener('click', () => {
      const def = FURNITURE.find((f) => f.id === b.dataset.buy);
      if (!def) return;
      const res = S.buyFurniture(def.id);
      if (res === 'poor') {
        toast('Galeões insuficientes!', 'bad');
        audio.sfx('error');
      } else {
        toast(`${def.name} comprado! Já está no seu Inventário.`, 'good');
        refreshHUD();
        render();
      }
    }));
    m.body.scrollTop = st;
  };
  render();
}

// ============================================================ INVENTARIO

export function openInventory(): void {
  if (!H) return;
  const m = openModal({ title: '🎒 Inventário de Móveis', width: 540 });
  const h = H;
  const render = (): void => {
    const ids = Object.keys(S.save.inventory).filter((id) => (S.save.inventory[id] || 0) > 0);
    const inHome = h.inHome();
    let html = inHome
      ? '<div class="gold-line"><span>Clique em <b>Colocar</b> para posicionar o móvel na sua Sala Comunal.</span></div>'
      : '<div class="gold-line"><span>Para decorar, vá até a sua <b>Sala Comunal</b> (no Pátio ou pelo Mapa).</span></div>';
    if (!ids.length) {
      html += '<div class="dlg-text">Seu inventário está vazio. Abra o <b>Catálogo</b> no menu inferior e compre móveis com seus galeões!</div>';
    } else {
      for (const id of ids) {
        const def = FURNITURE.find((f) => f.id === id);
        if (!def) continue;
        html += `<div class="row"><span data-thumb="${id}"></span><div class="grow"><div class="name">${def.name} <span class="tag blue">x${S.save.inventory[id]}</span></div><div class="desc">${def.desc} • ${def.fw}x${def.fh} ${def.solid ? '' : '• tapete (não bloqueia)'}</div></div><button class="btn small gold" data-place="${id}">Colocar</button></div>`;
      }
    }
    m.body.innerHTML = html;
    qsa<HTMLElement>('[data-thumb]', m.body).forEach((d) => {
      const def = FURNITURE.find((f) => f.id === d.dataset.thumb);
      if (def) d.appendChild(furnitureIconCanvas(def, 50, 38));
    });
    qsa<HTMLButtonElement>('[data-place]', m.body).forEach((b) => b.addEventListener('click', () => {
      if (!h.inHome()) {
        toast('Vá para a sua Sala Comunal para colocar móveis!', 'warn');
        audio.sfx('error');
        return;
      }
      const id = b.dataset.place || '';
      closeModal();
      h.startPlace(id);
    }));
  };
  render();
}

// ============================================================ ARMARIO

export function openWardrobe(): void {
  const m = openModal({ title: '👕 Armário', width: 600 });
  const render = (): void => {
    const st = m.body.scrollTop;
    const l = S.save.look;
    const hasAcc = (bit: number): boolean => (l.acc & bit) !== 0;
    m.body.innerHTML = `<div class="wardrobe">
      <div class="w-preview"><canvas id="w-prev" width="132" height="204"></canvas><div class="muted" style="text-align:center">Visualização<br>ao vivo</div></div>
      <div class="w-opts">
        <div class="w-sec"><div class="w-title">Cabelo</div>
          <div class="opt-row"><span class="opt-label">Estilo</span><span class="cycle"><button class="btn small" data-hair="-1">◀</button><span class="val">${HAIR_STYLES[l.hair] ?? ''}</span><button class="btn small" data-hair="1">▶</button></span></div>
          <div class="opt-row"><span class="opt-label">Cor</span><div class="swatches">${HAIR_COLORS.map((c, i) => `<button class="swatch ${l.hairColor === i ? 'sel' : ''}" style="background:${c}" data-haircolor="${i}" title="Cor ${i + 1}"></button>`).join('')}</div></div>
        </div>
        <div class="w-sec"><div class="w-title">Aparência e roupa (grátis)</div>
          <div class="opt-row"><span class="opt-label">Pele</span><div class="swatches">${SKINS.map((c, i) => `<button class="swatch ${l.skin === i ? 'sel' : ''}" style="background:${c}" data-skin="${i}"></button>`).join('')}</div><span class="opt-label" style="width:auto;margin-left:5px">Sapato</span><div class="swatches">${SHOE_COLORS.map((c, i) => `<button class="swatch ${l.shoes === i ? 'sel' : ''}" style="background:${c}" data-shoes="${i}"></button>`).join('')}</div></div>
          <div class="opt-row"><span class="opt-label">Parte de cima</span><div class="swatches">${TOP_STYLES.map((n, i) => `<button class="chip ${l.top === i ? 'on' : ''}" data-top="${i}">${n}</button>`).join('')}</div></div>
          <div class="opt-row"><span class="opt-label">Cor de cima</span><div class="swatches">${TOP_COLORS.map((c, i) => `<button class="swatch ${l.topColor === i ? 'sel' : ''}" style="background:${c}" data-topcolor="${i}"></button>`).join('')}</div></div>
          <div class="opt-row"><span class="opt-label">Calça</span><div class="swatches">${BOTTOM_COLORS.map((c, i) => `<button class="swatch ${l.bottomColor === i ? 'sel' : ''}" style="background:${c}" data-bottomcolor="${i}"></button>`).join('')}</div></div>
        </div>
        <div class="w-sec"><div class="w-title">Acessórios</div>
          <div class="opt-row"><span class="opt-label">Usar</span><div class="swatches">${ACC_LIST.map(([bit, label]) => `<button class="chip ${hasAcc(bit) ? 'on' : ''}" data-acc="${bit}">${label}</button>`).join('')}</div></div>
        </div>
        <div class="w-sec"><div class="w-title">Roupas especiais (Madame Malkin)</div>
          ${OUTFITS.map((o) => `<div class="opt-row" style="margin-bottom:2px"><span style="font-size:12px;width:16px;text-align:center">${o.icon}</span><span style="flex:1;min-width:0;font-size:10px;font-weight:700">${o.name}</span>${S.save.ownedOutfits.includes(o.id) ? `<button class="btn small green" data-outfit="${o.id}">Usar</button>` : `<span class="muted">Compre no Beco Diagonal (🪙 ${o.price})</span>`}</div>`).join('')}
        </div>
        <div class="w-sec"><div class="w-title">Mascotes (eles seguem você por Hogwarts)</div>
          ${PETS.map((pt) => {
            const owned = S.save.ownedPets.includes(pt.id);
            const active = S.save.pet === pt.id;
            const act = active
              ? `<button class="btn small" data-pet-off="1">Guardar</button>`
              : owned
                ? `<button class="btn small green" data-pet-equip="${pt.id}">Usar</button>`
                : `<button class="btn small gold" data-pet-buy="${pt.id}" ${S.save.galleons < pt.price ? 'disabled' : ''}>Adotar 🪙 ${pt.price}</button>`;
            return `<div class="opt-row" style="margin-bottom:2px">
              <span style="font-size:15px;width:20px;text-align:center">${pt.icon}</span>
              <span style="flex:1;min-width:0"><span style="font-size:10px;font-weight:700">${pt.name}</span>${active ? ' <span class="tag gold">Ativo</span>' : ''}<br><span class="muted" style="font-size:9px">${pt.desc}</span></span>
              ${act}
            </div>`;
          }).join('')}
        </div>
      </div></div>`;
    const prev = qs<HTMLCanvasElement>('#w-prev', m.body);
    drawLookPreview(prev, l);
    const apply = (): void => {
      S.saveGame();
      bus.emit('hud');
      render();
    };
    qsa<HTMLButtonElement>('[data-hair]', m.body).forEach((b) => b.addEventListener('click', () => {
      l.hair = (l.hair + Number(b.dataset.hair) + HAIR_STYLES.length) % HAIR_STYLES.length;
      apply();
    }));
    const bind = (attr: string, fn: (v: number) => void): void => {
      qsa<HTMLButtonElement>(`[${attr}]`, m.body).forEach((b) => b.addEventListener('click', () => { fn(Number(b.getAttribute(attr))); apply(); }));
    };
    bind('data-haircolor', (v) => { l.hairColor = v; });
    bind('data-skin', (v) => { l.skin = v; });
    bind('data-shoes', (v) => { l.shoes = v; });
    bind('data-top', (v) => { l.top = v; });
    bind('data-topcolor', (v) => { l.topColor = v; });
    bind('data-bottomcolor', (v) => { l.bottomColor = v; });
    bind('data-acc', (v) => { l.acc ^= v; });
    qsa<HTMLButtonElement>('[data-outfit]', m.body).forEach((b) => b.addEventListener('click', () => {
      S.applyOutfit(b.dataset.outfit || '');
      toast('Roupa aplicada!', 'good');
      render();
    }));
    qsa<HTMLButtonElement>('[data-pet-buy]', m.body).forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.petBuy || '';
      const pt = PETS.find((p) => p.id === id);
      const res = S.buyPet(id);
      if (res === 'poor') {
        toast('Galeões insuficientes!', 'bad');
        audio.sfx('error');
        return;
      }
      toast(`${pt?.icon} ${pt?.name} adotado! Ele vai seguir você.`, 'good');
      refreshHUD();
      render();
    }));
    qsa<HTMLButtonElement>('[data-pet-equip]', m.body).forEach((b) => b.addEventListener('click', () => {
      S.equipPet(b.dataset.petEquip || '');
      audio.sfx('click');
      render();
    }));
    qsa<HTMLButtonElement>('[data-pet-off]', m.body).forEach((b) => b.addEventListener('click', () => {
      S.equipPet('');
      audio.sfx('click');
      render();
    }));
    m.body.scrollTop = st;
  };
  render();
}

// ============================================================ DIARIO

export function openDiary(): void {
  const m = openModal({ title: '📖 Diário de Missões', width: 590 });
  const render = (): void => {
    const q = S.questCurrent();
    const prog = S.questProgress();
    const pct = q ? Math.round((prog / q.count) * 100) : 100;
    const st = S.save.stats;
    const f = S.save.flags;
    const left = `
      ${q ? `<div class="q-card">
        <div class="qtitle">Missão ${S.save.questIndex + 1} de ${QUESTS.length}: ${q.title}</div>
        <div class="qdesc">${q.desc}</div>
        <div class="bar"><i style="width:${pct}%"></i></div>
        <div class="q-rewards"><span>Progresso: <b>${prog}/${q.count}</b></span><span>Recompensa: 🪙 ${q.gold} · 🏆 +${q.points} pts</span></div>
      </div>` : `<div class="q-card"><div class="qtitle">🎉 Todas as missões concluídas!</div><div class="qdesc">Você provou ser uma lenda de Hogwarts. Continue duelando, preparando poções e ajudando sua casa a vencer a Taça!</div></div>`}
      ${QUESTS.map((qq, i) => `<div class="q-item ${i < S.save.questIndex ? 'done' : i === S.save.questIndex ? 'cur' : 'lock'}">
        <span>${i < S.save.questIndex ? '✅' : i === S.save.questIndex ? '▶️' : '🔒'}</span>
        <span>${i + 1}. ${qq.title}</span>
        <span style="margin-left:auto">${i < S.save.questIndex ? 'Concluída' : i === S.save.questIndex ? `${prog}/${qq.count}` : `${qq.count}x`}</span>
      </div>`).join('')}`;
    const stat = (label: string, val: string | number): string => `<div class="q-item"><span>${label}</span><span style="margin-left:auto;font-weight:700">${val}</span></div>`;
    const right = `
      <div class="w-title">Estatísticas do bruxo</div>
      ${stat('🏠 Casas visitadas (entradas)', st.visits)}
      ${stat('⚔️ Duelos vencidos', st.duelWins)}
      ${stat('🧪 Poções preparadas', st.potionsBrewed)}
      ${stat('🪄 Feitiços treinados', st.spellsDone)}
      ${stat('🥇 Pomos capturados', st.snitchesCaught)}
      ${stat('🧠 Respostas certas', st.quizCorrect)}
      ${stat('🐸 Sapos abertos', st.frogsOpened)}
      ${stat('🪑 Móveis colocados', st.placedTotal)}
      ${stat('🛍️ Compras feitas', st.purchases)}
      ${stat('💬 Mensagens enviadas', st.chatsSent)}
      <div class="hr"></div>
      ${stat('🃏 Cartas de sapo', `${S.cardsOwnedCount()}/${CARDS.length}`)}
      ${stat('🏆 Títulos da Taça', f.cupsWon || 0)}
      ${stat('😤 Vitórias rivais', f.rivalWins || 0)}
      ${stat('🤺 Rival atual', Math.min(4, (f.duelRank || 0) + 1) + 'º de 4')}
      ${stat('🥇 Torneio dos Campeões', `${f.tourChampion || 0} título(s) · ${f.tourPts || 0} pts`)}
      ${stat('🌍 Temporadas vencidas', f.seasonsWon || 0)}
    `;
    m.body.innerHTML = `<div style="display:flex;gap:10px"><div style="flex:1.45;min-width:0">${left}</div><div style="flex:1;min-width:0">${right}</div></div>`;
  };
  render();
}

// ============================================================ TACA DAS CASAS

export function openCup(): void {
  let timer = 0;
  const onHud = (): void => {
    if (modalBackdrop) render();
  };
  const m = openModal({
    title: '🏆 Taça das Casas', width: 540,
    onClose: () => { bus.off('hud', onHud); window.clearInterval(timer); },
  });
  const render = (): void => {
    const order = [0, 1, 2, 3].sort((a, b) => S.save.housePoints[b] - S.save.housePoints[a]);
    const sOrder = [0, 1, 2, 3].sort((a, b) => S.save.seasonPoints[b] - S.save.seasonPoints[a]);
    const sMax = Math.max(1, ...S.save.seasonPoints);
    const f = S.save.flags;
    const remaining = S.formatSeasonTime(S.seasonRemaining());
    const history = S.save.seasonHistory.slice().reverse().slice(0, 3);
    m.body.innerHTML = `
      <div class="w-title">Quadro geral — trimestre</div>
      <div class="muted" style="margin-bottom:4px">A primeira casa a alcançar <b>${GOAL_POINTS} pontos</b> vence o trimestre e leva <b>200 galeões</b> + um troféu. As casas rivais pontuam sozinhas de tempos em tempos!</div>
      ${order.map((i) => {
        const hc = HOUSE_COLORS[i];
        const pts = S.save.housePoints[i];
        const pct = Math.max(2, Math.min(100, Math.round((pts / GOAL_POINTS) * 100)));
        return `<div class="cup-row">
          <div class="cname">${hc.mascot} ${hc.name}${i === S.save.house ? ' <span class="tag gold">Você</span>' : ''}</div>
          <div class="cbar"><i style="width:${pct}%;background:linear-gradient(${lighten(hc.main, 0.3)}, ${hc.main})"></i></div>
          <div class="cpts">${pts}/${GOAL_POINTS}</div>
        </div>`;
      }).join('')}
      <div class="cup-legend"><span>🏆 Seus títulos: <b>${f.cupsWon || 0}</b></span><span>😤 Vitórias rivais: <b>${f.rivalWins || 0}</b></span></div>
      <div class="hr"></div>
      <div class="w-title">📅 Temporada ${S.save.seasonNumber} — termina em ${remaining}</div>
      <div class="muted" style="margin-bottom:4px">Os pontos da temporada valem por 7 dias e depois são zerados. No fim, a casa líder leva <b>+150 galeões e um troféu</b> (se for a sua casa, o prêmio é seu!).</div>
      ${sOrder.map((i) => {
        const hc = HOUSE_COLORS[i];
        const pts = S.save.seasonPoints[i];
        const pct = Math.max(2, Math.min(100, Math.round((pts / sMax) * 100)));
        return `<div class="cup-row">
          <div class="cname">${hc.mascot} ${hc.name}${i === S.save.house ? ' <span class="tag gold">Você</span>' : ''}</div>
          <div class="cbar"><i style="width:${pct}%;background:linear-gradient(${lighten(hc.main, 0.3)}, ${hc.main})"></i></div>
          <div class="cpts">${pts} pts</div>
        </div>`;
      }).join('')}
      <div class="muted" style="margin-top:4px">🏅 Campeões de temporadas anteriores: ${history.length
        ? history.map((r) => `<b>T${r.season}</b> ${HOUSE_COLORS[r.house].mascot} ${HOUSE_COLORS[r.house].name} (${Math.max(...r.points)} pts)`).join(' · ')
        : 'nenhum ainda — a primeira temporada está em andamento!'}</div>
      <div class="muted" style="margin-top:4px">Ganhe pontos para <b>${HOUSE_COLORS[S.save.house].name}</b> vencendo duelos, o Torneio dos Campeões, poções, feitiços, quiz, pomos e sapos.</div>`;
  };
  bus.on('hud', onHud);
  timer = window.setInterval(() => { if (modalBackdrop) render(); }, 30000);
  render();
}

function openCupWin(d: { house: number; player: boolean; gold?: number }): void {
  const hc = HOUSE_COLORS[d.house];
  const m = openModal({ title: d.player ? '🏆 A Taça das Casas é SUA!' : '😞 Fim de trimestre', width: 430 });
  m.body.innerHTML = d.player
    ? `<div style="text-align:center;padding:4px 2px">
        <div style="font-size:38px;line-height:1">🏆</div>
        <div style="font-size:16px;font-weight:700;color:${hc.dark};margin:3px 0">${hc.name} venceu o trimestre!</div>
        <div style="font-size:11px;margin-bottom:5px">Você levou <b>+200 galeões</b> e um <b>Trofeu da Casa</b> foi colocado no seu inventário. Decore sua Sala Comunal com ele!</div>
        <div class="muted">Um novo trimestre começou: os pontos de todas as casas foram zerados.</div>
      </div>
      <div class="dlg-actions" style="justify-content:center;margin-top:6px"><button class="btn gold big" id="cup-ok">Continuar</button></div>`
    : `<div style="text-align:center;padding:4px 2px">
        <div style="font-size:34px;line-height:1">🐍</div>
        <div style="font-size:15px;font-weight:700;color:${hc.dark};margin:3px 0">${hc.name} venceu o trimestre...</div>
        <div style="font-size:11px;margin-bottom:5px">A casa ${hc.name} chegou primeiro aos ${GOAL_POINTS} pontos. Não desanime: um novo trimestre começou e os pontos foram zerados. Reúna sua casa e tente de novo!</div>
      </div>
      <div class="dlg-actions" style="justify-content:center;margin-top:6px"><button class="btn gold big" id="cup-ok">Tentar de novo</button></div>`;
  qs<HTMLButtonElement>('#cup-ok', m.body).addEventListener('click', () => closeModal());
}

// ============================================================ LOJA DE VARINHAS

export function openShopWands(): void {
  const m = openModal({ title: '🪄 Olivaras — Varinhas', width: 560 });
  const render = (): void => {
    const st = m.body.scrollTop;
    m.body.innerHTML = `<div class="gold-line"><span>A varinha equipada vale em <b>Duelos</b> e <b>Feitiços</b>.</span><span>🪙 <b>${S.save.galleons}</b></span></div>` +
      WANDS.map((w) => {
        const owned = S.save.wands.includes(w.id);
        const equipped = S.save.wand === w.id;
        const btn = equipped
          ? '<button class="btn small" disabled>Equipada</button>'
          : owned
            ? `<button class="btn small green" data-wand="${w.id}">Equipar</button>`
            : `<button class="btn small gold" data-wand="${w.id}" ${S.save.galleons < w.price ? 'disabled' : ''}>Comprar 🪙 ${w.price}</button>`;
        return `<div class="row ${equipped ? 'sel' : ''}">
          <div style="font-size:20px;width:28px;text-align:center">${equipped ? '✨' : '🪄'}</div>
          <div class="grow">
            <div class="name">${w.name} ${owned ? '<span class="tag green">Sua</span>' : `<span class="price">🪙 ${w.price}</span>`}</div>
            <div class="desc">${w.desc}</div>
            <div class="desc" style="color:#34466e">❤️ +${w.hpBonus} vida · ⚔️ dano ×${w.dmgMult.toFixed(2)} · ⏱️ timing +${Math.round(w.timingBonus * 100)}% · 🪄 gesto +${w.gestureBonus}px</div>
          </div>${btn}</div>`;
      }).join('');
    qsa<HTMLButtonElement>('[data-wand]', m.body).forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.wand || '';
      const res = S.buyWand(id);
      const w = WANDS.find((x) => x.id === id);
      if (res === 'poor') {
        toast('Galeões insuficientes!', 'bad');
        audio.sfx('error');
      } else if (res === 'bought') {
        toast(`${w?.name} comprada e equipada!`, 'good');
        refreshHUD();
        render();
      } else {
        toast(`${w?.name} equipada!`, 'good');
        audio.sfx('click');
        refreshHUD();
        render();
      }
    }));
    m.body.scrollTop = st;
  };
  render();
}

// ============================================================ LOJA DE ROUPAS

export function openShopOutfits(): void {
  const m = openModal({ title: '👗 Madame Malkin — Roupas', width: 560 });
  const render = (): void => {
    const st = m.body.scrollTop;
    m.body.innerHTML = `<div class="gold-line"><span>Roupas compradas ficam para sempre no seu <b>Armário</b>.</span><span>🪙 <b>${S.save.galleons}</b></span></div>
      <div class="frog-hero" style="margin-bottom:6px;align-items:flex-start">
        <canvas id="shop-look" width="72" height="112" style="image-rendering:pixelated;border:2px solid #0b1430;border-radius:6px;flex:none"></canvas>
        <div class="frog-info">${OUTFITS.map((o) => {
          const owned = S.save.ownedOutfits.includes(o.id);
          return `<div class="row" style="margin-bottom:4px">
            <div style="font-size:19px;width:26px;text-align:center">${o.icon}</div>
            <div class="grow"><div class="name">${o.name}</div><div class="desc">${o.desc}</div></div>
            ${owned ? `<button class="btn small green" data-outfit="${o.id}">Usar</button>` : `<button class="btn small gold" data-buyoutfit="${o.id}" ${S.save.galleons < o.price ? 'disabled' : ''}>🪙 ${o.price}</button>`}
          </div>`;
        }).join('')}</div>
      </div>`;
    const lookCanvas = qs<HTMLCanvasElement>('#shop-look', m.body);
    drawLookPreview(lookCanvas, S.save.look);
    qsa<HTMLButtonElement>('[data-buyoutfit]', m.body).forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.buyoutfit || '';
      const res = S.buyOutfit(id);
      const o = OUTFITS.find((x) => x.id === id);
      if (res === 'poor') {
        toast('Galeões insuficientes!', 'bad');
        audio.sfx('error');
      } else {
        toast(`${o?.name} comprada e vestida!`, 'good');
        refreshHUD();
        render();
      }
    }));
    qsa<HTMLButtonElement>('[data-outfit]', m.body).forEach((b) => b.addEventListener('click', () => {
      S.applyOutfit(b.dataset.outfit || '');
      toast('Roupa vestida!', 'good');
      refreshHUD();
      render();
    }));
    m.body.scrollTop = st;
  };
  render();
}

// ============================================================ SAPOS DE CHOCOLATE E CARTAS

function cardBackCanvas(w: number, h: number): HTMLCanvasElement {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  ctx.fillStyle = '#6b4226';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#e8b53a';
  ctx.fillRect(0, 0, w, 3); ctx.fillRect(0, h - 3, w, 3); ctx.fillRect(0, 0, 3, h); ctx.fillRect(w - 3, 0, 3, h);
  ctx.fillStyle = '#8a5a34';
  ctx.fillRect(6, 6, w - 12, h - 12);
  ctx.fillStyle = '#a06a3d';
  for (let y = 14; y < h - 12; y += 12) for (let x = 14; x < w - 12; x += 12) ctx.fillRect(x - 2, y - 2, 4, 4);
  cText(ctx, '?', w / 2, h / 2 - h * 0.06, Math.round(h * 0.4), '#ffe08a');
  cText(ctx, 'SAPO', w / 2, h - h * 0.14, Math.max(8, Math.round(h * 0.12)), '#f4ecd8');
  return c;
}

function frogCardHtml(card: CardDef): string {
  return `<div class="frog-card rar-${card.rarity}">
    <canvas class="fcard-canvas" width="72" height="72"></canvas>
    <div class="fname">${card.name}</div>
    <div class="fmeta">${card.house} · ${card.rarity}</div>
    <div class="fdesc">${card.desc}</div>
  </div>`;
}

function fillFrogCard(root: ParentNode, card: CardDef): void {
  const cv = qs<HTMLCanvasElement>('.fcard-canvas', root);
  const ctx = cv.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = RARITY_COLOR[card.rarity];
  ctx.fillRect(0, 0, 72, 72);
  ctx.fillStyle = '#cfe0f8';
  ctx.fillRect(4, 4, 64, 64);
  drawPortrait(ctx, card.look, 0, 0, 72, false);
}

function frogShopView(): void {
  const m = openModal({ title: '🐸 Florean — Sapos de Chocolate', width: 560 });
  const render = (): void => {
    const owned = S.cardsOwnedCount();
    const count = Object.keys(S.save.cardCounts).length;
    void count;
    m.body.innerHTML = `<div class="frog-hero">
      <div class="frog-card rar-comum" style="width:120px"><canvas id="frog-back" width="96" height="122" style="width:96px;height:122px;image-rendering:pixelated;display:block;margin:0 auto"></canvas></div>
      <div class="frog-info">
        <div style="font-size:13px;font-weight:700;color:#16244a">Sapo de Chocolate — 🪙 ${S.FROG_PRICE}</div>
        <div class="desc" style="margin:3px 0 5px">Cada sapo vem com uma carta surpresa de um bruxo famoso. São <b>${CARDS.length} cartas</b> no total!</div>
        <div class="q-item" style="border:none;padding-left:0">🃏 Coleção: <b>${owned}/${CARDS.length}</b></div>
        <div class="q-item" style="border:none;padding-left:0">🔁 Carta repetida vira <b>+10 galeões</b></div>
        <div class="q-item" style="border:none;padding-left:0">🎁 Coleção completa: <b>+300 galeões</b> ${S.save.flags.setBonusClaimed ? '(bônus já recebido)' : ''}</div>
        <div style="display:flex;gap:5px;margin-top:6px;flex-wrap:wrap">
          <button class="btn gold" id="frog-open" ${S.save.galleons < S.FROG_PRICE ? 'disabled' : ''}>Abrir Sapo (🪙 ${S.FROG_PRICE})</button>
          <button class="btn" id="frog-coll">Ver Coleção</button>
        </div>
        <div class="muted" style="margin-top:4px">Seus galeões: 🪙 ${S.save.galleons}</div>
      </div>
    </div>`;
    const back = qs<HTMLCanvasElement>('#frog-back', m.body);
    back.getContext('2d')?.drawImage(cardBackCanvas(96, 122), 0, 0);
    qs<HTMLButtonElement>('#frog-open', m.body).addEventListener('click', () => {
      const res = S.openFrog();
      if (!res) {
        toast('Galeões insuficientes!', 'bad');
        audio.sfx('error');
        return;
      }
      audio.sfx(res.isNew ? 'catch' : 'flip');
      showFrogResult(res);
    });
    qs<HTMLButtonElement>('#frog-coll', m.body).addEventListener('click', () => openCards());
  };
  render();
}

function showFrogResult(res: FrogResult): void {
  const m = openModal({ title: '🐸 Sapo de Chocolate aberto!', width: 540 });
  const canOpen = S.save.galleons >= S.FROG_PRICE;
  m.body.innerHTML = `<div class="frog-hero">
      ${frogCardHtml(res.card)}
      <div class="frog-info">
        <div class="frog-msg ${res.isNew ? 'new' : 'dup'}">${res.isNew ? '✨ Carta NOVA para a coleção!' : '🔁 Carta repetida: +10 galeões!'}</div>
        ${res.setBonus ? '<div class="frog-msg bonus">🎉 COLEÇÃO COMPLETA! +300 galeões de bônus!</div>' : ''}
        <div class="muted">Raridade: <b style="color:${RARITY_COLOR[res.card.rarity]}">${res.card.rarity}</b> · Casa: ${res.card.house}</div>
        <div class="muted" style="margin:2px 0 4px">Você tem <b>${S.save.cardCounts[res.card.id] || 1}x</b> desta carta · Coleção: <b>${S.cardsOwnedCount()}/${CARDS.length}</b></div>
        <div class="muted">Galeões: 🪙 ${S.save.galleons}</div>
        <div style="display:flex;gap:5px;margin-top:7px;flex-wrap:wrap">
          <button class="btn gold" id="frog-again" ${canOpen ? '' : 'disabled'}>Abrir Outro (🪙 ${S.FROG_PRICE})</button>
          <button class="btn" id="frog-coll2">Ver Coleção</button>
          <button class="btn green" id="frog-done">Continuar</button>
        </div>
      </div>
    </div>`;
  fillFrogCard(m.body, res.card);
  qs<HTMLButtonElement>('#frog-again', m.body).addEventListener('click', () => {
    const r = S.openFrog();
    if (!r) { toast('Galeões insuficientes!', 'bad'); audio.sfx('error'); return; }
    audio.sfx(r.isNew ? 'catch' : 'flip');
    showFrogResult(r);
  });
  qs<HTMLButtonElement>('#frog-coll2', m.body).addEventListener('click', () => openCards());
  qs<HTMLButtonElement>('#frog-done', m.body).addEventListener('click', () => closeModal());
  refreshHUD();
}

export function openCards(): void {
  const m = openModal({ title: `🃏 Coleção de Cartas (${S.cardsOwnedCount()}/${CARDS.length})`, width: 580 });
  const render = (): void => {
    m.body.innerHTML = `<div class="muted" style="margin-bottom:5px">Abra sapos de chocolate no Beco Diagonal para completar a coleção. Cartas repetidas valem +10 galeões.</div>
      <div class="cards-grid">${CARDS.map((c) => {
        const n = S.save.cardCounts[c.id] || 0;
        return `<div class="card-cell ${n > 0 ? 'owned rar-' + c.rarity : ''}">
          <canvas width="32" height="32" data-card="${c.id}" ${n > 0 ? '' : 'style="display:none"'}></canvas>
          ${n > 0 ? '' : `<canvas width="32" height="32" data-back="${c.id}"></canvas>`}
          <div style="min-width:0"><div class="cname">${n > 0 ? c.name : '???'}</div><div class="cmeta">${n > 0 ? c.house + ' · ' + c.rarity : 'Carta misteriosa'}${n > 1 ? ` · x${n}` : ''}</div></div>
        </div>`;
      }).join('')}</div>
      <div class="dlg-actions" style="margin-top:6px"><button class="btn gold" id="cards-shop">🐸 Abrir Sapos</button></div>`;
    qsa<HTMLCanvasElement>('[data-card]', m.body).forEach((cv) => {
      const card = CARDS.find((c) => c.id === cv.dataset.card);
      const ctx = cv.getContext('2d');
      if (card && ctx) {
        ctx.imageSmoothingEnabled = false;
        ctx.fillStyle = RARITY_COLOR[card.rarity];
        ctx.fillRect(0, 0, 32, 32);
        drawPortrait(ctx, card.look, 0, 0, 32, false);
      }
    });
    qsa<HTMLCanvasElement>('[data-back]', m.body).forEach((cv) => cv.getContext('2d')?.drawImage(cardBackCanvas(32, 32), 0, 0));
    qs<HTMLButtonElement>('#cards-shop', m.body).addEventListener('click', () => frogShopView());
  };
  render();
}

export function openFrogs(): void {
  frogShopView();
}

// ============================================================ DIALOGO COM NPC

export function openDialogue(npcId: string): void {
  if (!H) return;
  const info = npcInfo(npcId);
  const look = npcLook(npcId);
  let idx = 0;
  const m = openModal({ title: info.name, width: 470 });
  const render = (): void => {
    const last = idx >= info.lines.length - 1;
    m.body.innerHTML = `<div class="dlg-top">
        <canvas id="dlg-portrait" class="dlg-portrait" width="58" height="58"></canvas>
        <div><div class="dlg-name">${info.name}</div><div class="dlg-role">${info.role}</div></div>
        <div style="margin-left:auto;font-size:9px;color:#7a8ab0">${idx + 1}/${info.lines.length}</div>
      </div>
      <div class="dlg-text">${info.lines[idx]}</div>
      <div class="dlg-actions">
        ${info.action && last ? `<button class="btn gold" id="dlg-action">${info.actionLabel || 'Ação'}</button>` : ''}
        ${!last ? '<button class="btn" id="dlg-next">Continuar ▸</button>' : '<button class="btn" id="dlg-bye">Adeus 👋</button>'}
      </div>`;
    const pc = qs<HTMLCanvasElement>('#dlg-portrait', m.body);
    const ctx = pc.getContext('2d');
    if (ctx) {
      ctx.imageSmoothingEnabled = false;
      drawPortrait(ctx, look, 0, 0, 58, false);
    }
    const next = m.body.querySelector('#dlg-next');
    if (next) next.addEventListener('click', () => { idx++; audio.sfx('click'); render(); });
    const bye = m.body.querySelector('#dlg-bye');
    if (bye) bye.addEventListener('click', () => closeModal());
    const act = m.body.querySelector('#dlg-action');
    if (act) act.addEventListener('click', () => {
      const action = info.action || '';
      closeModal();
      H?.action(action, npcId);
    });
  };
  render();
}

// ============================================================ AJUDA

export function openHelp(): void {
  const m = openModal({ title: '❓ Como jogar', width: 540 });
  let armed = false;
  const render = (): void => {
    m.body.innerHTML = `
      <div class="w-title">Bem-vindo ao Hogwarts Hotel!</div>
      <div class="dlg-text" style="min-height:0;font-size:10.5px">
        Um cantinho mágico de Hogwarts no estilo Habbo: ande pelas salas, converse, decore sua Sala Comunal, jogue minigames e ajude a sua casa a vencer a <b>Taça das Casas</b> (300 pontos).
      </div>
      <div class="w-title">Controles</div>
      <div class="q-item">🖱️ / 👆 <b>Clique no chão</b> para o seu bruxo andar até o tile.</div>
      <div class="q-item">💬 Clique em <b>NPCs</b> para conversar e iniciar atividades; clique em <b>objetos</b> e <b>tapetes/portas</b> para interagir ou viajar.</div>
      <div class="q-item">🪄 Nos minigames, use o mouse ou o dedo: arraste, clique ou traçe o gesto indicado.</div>
      <div class="q-item">⌨️ No duelo e nas poções, <b>Espaço/Enter</b> também confirmam o timing.</div>
      <div class="w-title" style="margin-top:5px">Atividades e lugares</div>
      <div class="q-item">🏰 <b>Salão Principal</b>: fale com Dumbledore (Duelos) e McGonagall (Taça). Floo para o Beco Diagonal.</div>
      <div class="q-item">⛲ <b>Pátio</b>: hub para Masmorras (Poções), Torre (Feitiços), Biblioteca (Quiz), Quadribol e Sala Comunal.</div>
      <div class="q-item">🛍️ <b>Beco Diagonal</b>: compre varinhas, roupas e sapos de chocolate.</div>
      <div class="q-item">🛋️ <b>Sala Comunal</b>: use o Catálogo e o Inventário para comprar e colocar móveis; use <b>Arrumar</b> para recolhê-los.</div>
      <div class="hr"></div>
      <div class="dlg-actions">
        <button class="btn red small" id="help-reset">${armed ? 'Tem certeza? Clique de novo para apagar TUDO' : 'Apagar progresso e recomeçar'}</button>
        <button class="btn green small" id="help-tut">▶️ Rever tutorial</button>
        <button class="btn gold" id="help-ok">Entendi!</button>
      </div>`;
    qs<HTMLButtonElement>('#help-ok', m.body).addEventListener('click', () => closeModal());
    qs<HTMLButtonElement>('#help-tut', m.body).addEventListener('click', () => { closeModal(); startTutorial(); });
    qs<HTMLButtonElement>('#help-reset', m.body).addEventListener('click', () => {
      if (!armed) {
        armed = true;
        render();
        return;
      }
      closeModal();
      H?.resetGame();
    });
  };
  render();
}

// ============================================================ JOGO ONLINE

export function openOnline(): void {
  if (!H) return;
  const m = openModal({ title: '🌐 Jogo Online', width: 500, onClose: () => bus.off('net', onNet) });
  const render = (): void => {
    if (!H) return;
    const inf = H.onlineInfo();
    const stTxt = inf.status === 'on'
      ? (inf.count > 0 ? `🟢 Conectado — você e mais ${inf.count} jogador(es) na sala` : '🟢 Conectado — você está sozinho nesta sala')
      : inf.status === 'connecting'
        ? '🟡 Conectando...'
        : inf.status === 'error'
          ? `🔴 ${inf.detail}`
          : '⚪ Offline (jogando sozinho)';
    m.body.innerHTML = `
      <div class="dlg-text" style="min-height:0">Entre em um servidor para ver outros bruxos na mesma sala, conversar em tempo real, acenar, dançar, rir, sentar e exibir seu mascote. Sem conexão o jogo continua funcionando offline normalmente.</div>
      <label class="lbl" for="online-url">Endereço do servidor</label>
      <input id="online-url" maxlength="120" placeholder="ws://192.168.0.10:8080" value="${escapeHtml(inf.url)}" autocomplete="off" spellcheck="false">
      <div id="online-status" style="margin:5px 0;font-size:11px;font-weight:700;color:#16244a">${escapeHtml(stTxt)}</div>
      <div class="dlg-actions" style="margin-top:4px">
        ${inf.status === 'on' || inf.status === 'connecting'
          ? '<button class="btn red" id="online-off">Desconectar</button>'
          : '<button class="btn gold" id="online-on">Conectar</button>'}
        <button class="btn" id="online-close">Fechar</button>
      </div>
      <div class="hr"></div>
      <div class="muted" style="font-size:9.5px;line-height:1.45">Como hospedar: no computador (ou celular com Termux), rode <b>node server/server.mjs</b> na pasta do jogo (porta 8080). Use o IP da máquina na rede local, ex.: <b>ws://192.168.0.10:8080</b> — todos os jogadores precisam usar o mesmo endereço. Ao viajar entre salas você aparece junto de quem está na mesma sala.</div>`;
    const input = qs<HTMLInputElement>('#online-url', m.body);
    const connectNow = (): void => {
      const url = input.value.trim();
      S.save.onlineUrl = url;
      S.saveGame();
      H?.onlineConnect(url);
      render();
    };
    input.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); connectNow(); } });
    m.body.querySelector('#online-on')?.addEventListener('click', connectNow);
    m.body.querySelector('#online-off')?.addEventListener('click', () => { H?.onlineDisconnect(); render(); });
    m.body.querySelector('#online-close')?.addEventListener('click', () => closeModal());
  };
  const onNet = (): void => { if (modalBackdrop) render(); };
  bus.on('net', onNet);
  render();
}

// ============================================================ TUTORIAL INTERATIVO

interface TutStep { title: string; text: string; auto?: 'walk' | 'chat'; btn: string }

const TUTORIAL_STEPS: TutStep[] = [
  { title: 'Ande por Hogwarts', text: 'Clique no chão para o seu bruxo caminhar até o local. Dê alguns passos para continuar!', auto: 'walk', btn: 'Continuar ▸' },
  { title: 'Converse e faça emotes', text: 'Digite no chat (ou use o botão 😀 para acenar, dançar e rir). Envie uma mensagem para continuar!', auto: 'chat', btn: 'Continuar ▸' },
  { title: 'Sua Sala Comunal', text: 'Cada casa tem a sua própria Sala Comunal, com móveis e decoração diferentes! Chegue pelo Pátio ou pelo Mapa e decore com o Catálogo e o Inventário.', btn: 'Continuar ▸' },
  { title: 'Sente-se e adote um mascote', text: 'Clique em cadeiras, poltronas e bancos para sentar. No Armário você pode adotar coruja, gato, sapo ou rato — eles seguem você por onde for.', btn: 'Continuar ▸' },
  { title: 'Duelos, Torneio e a Taça', text: 'Fale com Dumbledore no Salão Principal para duelar com novos feitiços, disputar o Torneio dos Campeões e ganhar pontos para a sua casa na Taça e na Temporada. Bom jogo!', btn: 'Começar! ✨' },
];

let tutIdx = -1;

export function startTutorial(): void {
  const frame = document.getElementById('frame');
  if (!frame) return;
  if (!document.getElementById('tutorial-box')) {
    const box = document.createElement('div');
    box.id = 'tutorial-box';
    frame.appendChild(box);
  }
  tutIdx = 0;
  renderTutorial();
}

function endTutorial(): void {
  tutIdx = -1;
  document.getElementById('tutorial-box')?.remove();
  S.save.flags.tutorialDone = 1;
  S.saveGame();
}

function renderTutorial(): void {
  const box = document.getElementById('tutorial-box');
  if (!box || tutIdx < 0) return;
  const st = TUTORIAL_STEPS[tutIdx];
  box.innerHTML = `
    <div class="tut-head"><span class="tut-step">Tutorial ${tutIdx + 1}/${TUTORIAL_STEPS.length}</span><b>${st.title}</b></div>
    <div class="tut-text">${st.text}</div>
    <div class="tut-actions">
      <button class="btn small red" id="tut-skip">Pular tutorial</button>
      <span class="tut-dots">${TUTORIAL_STEPS.map((_, i) => `<i class="${i === tutIdx ? 'on' : ''}"></i>`).join('')}</span>
      <button class="btn small gold" id="tut-next">${st.btn}</button>
    </div>`;
  box.querySelector('#tut-skip')?.addEventListener('click', () => { audio.sfx('click'); endTutorial(); });
  box.querySelector('#tut-next')?.addEventListener('click', () => { audio.sfx('click'); advanceTutorial(); });
}

function advanceTutorial(): void {
  if (tutIdx < 0) return;
  if (tutIdx >= TUTORIAL_STEPS.length - 1) {
    audio.sfx('win');
    endTutorial();
    return;
  }
  tutIdx++;
  renderTutorial();
}

export function tutorialActive(): boolean {
  return tutIdx >= 0;
}

/** Auto-avanco do tutorial ao andar (passo 1) ou enviar mensagem no chat (passo 2). */
export function tutorialAdvance(kind: 'walk' | 'chat'): void {
  if (tutIdx < 0) return;
  if (TUTORIAL_STEPS[tutIdx].auto === kind) advanceTutorial();
}

// ============================================================ CRIACAO DE PERSONAGEM

export function openCreate(onDone: () => void): void {
  const root = document.getElementById('create-screen');
  if (!root) return;
  root.classList.remove('hidden');
  let house = 0;
  let look: AvatarLook = defaultLook(0);
  let name = '';
  let preview: HTMLCanvasElement | null = null;

  const renderOptions = (): void => {
    const opts = qs<HTMLElement>('#create-opts', root);
    const st = opts.scrollTop;
    const l = look;
    opts.innerHTML = `
      <div class="opt-row"><span class="opt-label">Cabelo</span><span class="cycle"><button class="btn small" data-hair="-1">◀</button><span class="val">${HAIR_STYLES[l.hair]}</span><button class="btn small" data-hair="1">▶</button></span>
        <div class="swatches" style="margin-left:4px">${HAIR_COLORS.map((c, i) => `<button class="swatch ${l.hairColor === i ? 'sel' : ''}" style="background:${c}" data-haircolor="${i}"></button>`).join('')}</div></div>
      <div class="opt-row"><span class="opt-label">Pele</span><div class="swatches">${SKINS.map((c, i) => `<button class="swatch ${l.skin === i ? 'sel' : ''}" style="background:${c}" data-skin="${i}"></button>`).join('')}</div>
        <span class="opt-label" style="width:auto;margin-left:6px">Sapato</span><div class="swatches">${SHOE_COLORS.map((c, i) => `<button class="swatch ${l.shoes === i ? 'sel' : ''}" style="background:${c}" data-shoes="${i}"></button>`).join('')}</div></div>
      <div class="opt-row"><span class="opt-label">Parte de cima</span><div class="swatches">${TOP_STYLES.map((n, i) => `<button class="chip ${l.top === i ? 'on' : ''}" data-top="${i}">${n}</button>`).join('')}</div></div>
      <div class="opt-row"><span class="opt-label">Cor de cima</span><div class="swatches">${TOP_COLORS.map((c, i) => `<button class="swatch ${l.topColor === i ? 'sel' : ''}" style="background:${c}" data-topcolor="${i}"></button>`).join('')}</div></div>
      <div class="opt-row"><span class="opt-label">Calça</span><div class="swatches">${BOTTOM_COLORS.map((c, i) => `<button class="swatch ${l.bottomColor === i ? 'sel' : ''}" style="background:${c}" data-bottomcolor="${i}"></button>`).join('')}</div></div>
      <div class="opt-row" style="margin-bottom:0"><span class="opt-label">Acessórios</span><div class="swatches">${ACC_LIST.map(([bit, label]) => `<button class="chip ${(l.acc & bit) ? 'on' : ''}" data-acc="${bit}">${label}</button>`).join('')}</div></div>`;
    opts.scrollTop = st;
    const apply = (): void => {
      renderOptions();
      drawPreview();
    };
    qsa<HTMLButtonElement>('[data-hair]', opts).forEach((b) => b.addEventListener('click', () => {
      l.hair = (l.hair + Number(b.dataset.hair) + HAIR_STYLES.length) % HAIR_STYLES.length;
      apply();
    }));
    const bind = (attr: string, fn: (v: number) => void): void => {
      qsa<HTMLButtonElement>(`[${attr}]`, opts).forEach((b) => b.addEventListener('click', () => { fn(Number(b.getAttribute(attr))); apply(); }));
    };
    bind('data-haircolor', (v) => { l.hairColor = v; });
    bind('data-skin', (v) => { l.skin = v; });
    bind('data-shoes', (v) => { l.shoes = v; });
    bind('data-top', (v) => { l.top = v; });
    bind('data-topcolor', (v) => { l.topColor = v; });
    bind('data-bottomcolor', (v) => { l.bottomColor = v; });
    bind('data-acc', (v) => { l.acc ^= v; });
  };

  const drawPreview = (): void => {
    if (!preview) return;
    const hc = HOUSE_COLORS[house];
    drawLookPreview(preview, { ...look, house }, [lighten(hc.main, 0.66), mix(hc.main, '#e8f0ff', 0.45), hc.dark]);
    const label = root.querySelector('.create-house-name');
    if (label) label.textContent = `${hc.mascot} ${hc.name}`;
  };

  root.innerHTML = `<div class="create-card">
    <div class="create-head">HOGWARTS HOTEL<span>Monte seu bruxo e entre no seu cantinho mágico estilo Habbo</span></div>
    <div class="create-main">
      <div class="create-left">
        <canvas id="create-preview" width="150" height="228"></canvas>
        <div class="create-house-name">🦁 Grifinória</div>
        <div class="create-hint">Clique nas opções ao lado<br>para montar seu visual</div>
      </div>
      <div class="create-right">
        <label class="lbl" for="create-name">Seu nome de bruxo</label>
        <input id="create-name" maxlength="16" placeholder="Ex.: Alvo, Luna, Téo..." autocomplete="off">
        <label class="lbl">Escolha sua casa</label>
        <div class="house-row">${HOUSE_COLORS.map((h, i) => `<button class="house-pick ${i === house ? 'sel' : ''}" data-house="${i}" style="background:linear-gradient(${lighten(h.main, 0.18)}, ${h.dark})">${h.mascot} ${h.name}</button>`).join('')}</div>
        <label class="lbl" style="margin-top:2px">Aparência</label>
        <div class="create-opts" id="create-opts"></div>
        <div class="create-actions">
          <button class="btn" id="create-random">🎲 Aleatório</button>
          <button class="btn gold big" id="create-go">✨ Entrar em Hogwarts!</button>
        </div>
      </div>
    </div>
  </div>`;

  preview = qs<HTMLCanvasElement>('#create-preview', root);
  const nameInput = qs<HTMLInputElement>('#create-name', root);
  nameInput.addEventListener('input', () => { name = nameInput.value; });

  qsa<HTMLButtonElement>('.house-pick', root).forEach((b) => b.addEventListener('click', () => {
    house = Number(b.dataset.house);
    look.house = house;
    if ([0, 1, 2, 3].includes(look.topColor)) look.topColor = [0, 1, 2, 3][house];
    qsa<HTMLButtonElement>('.house-pick', root).forEach((x) => x.classList.toggle('sel', Number(x.dataset.house) === house));
    audio.sfx('click');
    renderOptions();
    drawPreview();
  }));

  qs<HTMLButtonElement>('#create-random', root).addEventListener('click', () => {
    const rnd = (n: number): number => Math.floor(Math.random() * n);
    look = {
      ...look,
      skin: rnd(SKINS.length),
      hair: rnd(HAIR_STYLES.length),
      hairColor: rnd(HAIR_COLORS.length),
      top: rnd(4),
      topColor: rnd(TOP_COLORS.length),
      bottomColor: rnd(BOTTOM_COLORS.length),
      shoes: rnd(SHOE_COLORS.length),
      acc: (Math.random() < 0.3 ? ACC.GLASSES : 0) | (Math.random() < 0.3 ? ACC.SCARF : 0) | (Math.random() < 0.15 ? ACC.HAT : 0),
    };
    audio.sfx('click');
    renderOptions();
    drawPreview();
  });

  qs<HTMLButtonElement>('#create-go', root).addEventListener('click', () => {
    S.newGame(name, house, {
      skin: look.skin, hair: look.hair, hairColor: look.hairColor, top: look.top, topColor: look.topColor,
      bottom: look.bottom, bottomColor: look.bottomColor, shoes: look.shoes, acc: look.acc, house,
    });
    root.classList.add('hidden');
    root.innerHTML = '';
    preview = null;
    audio.sfx('win');
    onDone();
  });

  renderOptions();
  drawPreview();
}

// ============================================================ INIT

export function initUI(handlers: UIHandlers): void {
  H = handlers;

  qsa<HTMLButtonElement>('#dock .dock-btn').forEach((b) => b.addEventListener('click', () => {
    const name = b.dataset.dock;
    audio.unlock();
    audio.sfx('click');
    if (name === 'map') openMap();
    else if (name === 'catalog') openCatalog();
    else if (name === 'inventory') openInventory();
    else if (name === 'wardrobe') openWardrobe();
    else if (name === 'diary') openDiary();
    else if (name === 'help') openHelp();
  }));

  const arrangeBtn = document.getElementById('btn-arrange');
  if (arrangeBtn) arrangeBtn.addEventListener('click', () => {
    audio.unlock();
    audio.sfx('click');
    H?.setArrange(!H.isArrange());
  });

  const chatForm = document.getElementById('chat-bar') as HTMLFormElement | null;
  const chatInput = document.getElementById('chat-input') as HTMLInputElement | null;
  if (chatForm && chatInput) {
    chatForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = chatInput.value.trim();
      if (!text) return;
      chatInput.value = '';
      audio.unlock();
      H?.chat(text);
      chatInput.blur();
    });
    chatInput.addEventListener('keydown', (e) => e.stopPropagation());
  }

  const emoteBtn = document.getElementById('btn-emote');
  const emoteMenu = document.getElementById('emote-menu');
  if (emoteBtn && emoteMenu) {
    emoteMenu.innerHTML = EMOTE_LIST.map((e) => `<button class="emote-opt" type="button" data-emote="${e.id}"><span>${e.icon}</span>${e.label}</button>`).join('');
    const toggleMenu = (show?: boolean): void => {
      const on = show ?? emoteMenu.classList.contains('hidden');
      emoteMenu.classList.toggle('hidden', !on);
    };
    emoteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      audio.unlock();
      audio.sfx('click');
      toggleMenu();
    });
    qsa<HTMLButtonElement>('[data-emote]', emoteMenu).forEach((b) => b.addEventListener('click', () => {
      toggleMenu(false);
      audio.sfx('click');
      H?.emote(b.dataset.emote as EmoteId);
    }));
    window.addEventListener('pointerdown', (e) => {
      if (emoteMenu.classList.contains('hidden')) return;
      const t = e.target as Node;
      if (!emoteMenu.contains(t) && t !== emoteBtn && !emoteBtn.contains(t)) toggleMenu(false);
    }, { capture: true });
  }

  document.getElementById('btn-online')?.addEventListener('click', () => { audio.unlock(); audio.sfx('click'); openOnline(); });
  document.getElementById('btn-cup')?.addEventListener('click', () => { audio.unlock(); audio.sfx('click'); openCup(); });
  document.getElementById('quest-chip')?.addEventListener('click', () => { audio.unlock(); audio.sfx('click'); openDiary(); });
  document.getElementById('btn-mute')?.addEventListener('click', () => {
    audio.unlock();
    S.save.muted = !S.save.muted;
    audio.setMuted(S.save.muted);
    S.saveGame();
    if (!S.save.muted) audio.sfx('click');
    refreshHUD();
  });
  document.getElementById('btn-full')?.addEventListener('click', () => H?.fullscreen());

  window.addEventListener('pointerdown', () => audio.unlock(), { capture: true });

  bus.on('hud', refreshHUD);
  bus.on('toast', (d: { text: string; kind?: 'good' | 'warn' | 'bad' }) => toast(d.text, d.kind || ''));
  bus.on('cupWin', (d: { house: number; player: boolean; gold?: number }) => openCupWin(d));
  refreshHUD();
}

export { RARITY_WEIGHT };
