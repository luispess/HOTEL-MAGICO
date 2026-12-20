import type { ExitDef, RoomDef, RoomId } from './types';
import * as S from './state';
import { getRoom } from './data/rooms';
import { audio } from './engine/audio';
import { bus } from './bus';
import { RoomView } from './room';
import { NetConn } from './net';
import {
  closeModal, fadeIn, fadeOut, initUI, isModalOpen, openCup, openCreate, openDialogue, openFrogs,
  openShopOutfits, openShopWands, refreshHUD, setModeBanner, setOnlineBadge, showRoomTitle,
  startTutorial, toast, tutorialAdvance, tutorialActive,
} from './ui/ui';
import { startDuel } from './game/minigames/duel';
import { startPotions } from './game/minigames/potions';
import { startSpells } from './game/minigames/spells';
import { startQuidditch } from './game/minigames/quidditch';
import { startQuiz } from './game/minigames/quiz';

const VIEW_H = 360;

const frame = document.getElementById('frame') as HTMLElement;
const canvas = document.getElementById('stage') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const arrangeBtn = document.getElementById('btn-arrange');

let viewW = 800;
let room: RoomView;

// ============================================================ ESTADO ONLINE

let net: NetConn | null = null;
let netStatus: 'off' | 'connecting' | 'on' | 'error' = 'off';
let netDetail = '';
let netCount = 0;
let lastPetSent = '';
let lastLookSent = '';

function onlineConnect(url: string): void {
  net?.disconnect(true);
  net = null;
  lastPetSent = '';
  lastLookSent = '';
  const p = room ? room.netPos() : { x: 4, y: 4, dir: 'SE' as const };
  const conn = new NetConn({
    name: S.save.name || 'Aluno',
    house: S.save.house,
    look: S.save.look,
    room: room ? room.def.id : S.save.room,
    x: p.x,
    y: p.y,
    dir: p.dir,
    pet: S.save.pet,
  }, {
    status: (st, detail, count) => {
      netStatus = st;
      netDetail = detail;
      netCount = count;
      setOnlineBadge(st, count + 1);
      bus.emit('net', { status: st, detail, count });
    },
    snapshot: (players) => room?.netSnapshot(players),
    join: (pl) => room?.netJoin(pl),
    leave: (id) => room?.netLeave(id),
    move: (id, x, y, dir) => room?.netMove(id, x, y, dir),
    chat: (id, text) => room?.netChat(id, text),
    emote: (id, e) => room?.netEmote(id, e),
    sit: (id, s) => room?.netSit(id, s),
    pet: (id, pet) => room?.netPet(id, pet),
    look: (id, look, house) => room?.netLook(id, look, house),
  });
  net = conn;
  conn.connect(url);
}

function onlineDisconnect(): void {
  net?.disconnect();
  net = null;
  room?.netSnapshot([]);
  netStatus = 'off';
  netDetail = '';
  netCount = 0;
  setOnlineBadge('off', 0);
  bus.emit('net', { status: 'off', detail: '', count: 0 });
}

// ============================================================ LAYOUT

function layout(): void {
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  const w = Math.round(Math.max(600, Math.min(900, VIEW_H * aspect)));
  if (w !== viewW || canvas.width !== w) {
    viewW = w;
    canvas.width = w;
    canvas.height = VIEW_H;
    frame.style.width = w + 'px';
    frame.style.height = VIEW_H + 'px';
    if (room) room.resize(viewW);
  }
  const scale = Math.min(window.innerWidth / viewW, window.innerHeight / VIEW_H);
  frame.style.transform = `scale(${scale})`;
  frame.style.left = Math.round((window.innerWidth - viewW * scale) / 2) + 'px';
  frame.style.top = Math.round((window.innerHeight - VIEW_H * scale) / 2) + 'px';
}

function canvasPos(e: PointerEvent): { x: number; y: number } {
  const r = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - r.left) * viewW) / Math.max(1, r.width),
    y: ((e.clientY - r.top) * VIEW_H) / Math.max(1, r.height),
  };
}

// ============================================================ SALAS

function syncSavePos(): void {
  S.save.room = room.def.id;
  const [x, y] = room.playerTile();
  S.save.pos = [x, y];
}

function enterRoom(def: RoomDef, spawn: [number, number], announce: boolean): void {
  room.enter(def, spawn, viewW);
  syncSavePos();
  if (announce) showRoomTitle(def.name, def.subtitle);
  if (net?.connected) {
    const p = room.netPos();
    net.room(def.id, p.x, p.y, p.dir);
    net.pet(S.save.pet);
  }
  refreshHUD();
}

let traveling = false;

function travel(to: RoomId, spawn?: [number, number]): void {
  if (traveling) return;
  const def = getRoom(to, S.save.house);
  if (room.isPlacing) room.cancelPlacement();
  if (room.isArranging) setArrange(false);
  traveling = true;
  closeModal();
  audio.sfx('floo');
  fadeOut();
  window.setTimeout(() => {
    const sp = spawn || [Math.floor(def.w / 2), Math.max(0, def.h - 2)];
    enterRoom(def, sp, true);
    S.track('visits', 1);
    syncSavePos();
    S.saveGame();
    fadeIn();
    traveling = false;
  }, 260);
}

// ============================================================ MODOS

function setArrange(on: boolean): void {
  if (on) {
    if (!room.isHome) {
      toast('Você só pode arrumar móveis na sua Sala Comunal.', 'warn');
      return;
    }
    if (room.isPlacing) room.cancelPlacement();
    room.setArrange(true);
    arrangeBtn?.classList.add('active');
    setModeBanner('Modo arrumação: clique em um móvel para guardar no inventário.', 'Concluir', () => setArrange(false));
  } else {
    room.setArrange(false);
    arrangeBtn?.classList.remove('active');
    setModeBanner(null);
  }
}

function startPlace(itemId: string): void {
  if (!room.isHome) {
    toast('Volte para a sua Sala Comunal para colocar móveis.', 'warn');
    return;
  }
  if (room.isArranging) {
    room.setArrange(false);
    arrangeBtn?.classList.remove('active');
  }
  room.startPlacement(itemId);
  if (room.isPlacing) {
    setModeBanner('Clique em um piso livre para colocar o móvel.', 'Cancelar', () => room.cancelPlacement());
  } else {
    toast('Você não tem esse móvel no inventário.', 'warn');
  }
}

function runAction(action: string): void {
  audio.unlock();
  switch (action) {
    case 'duel': startDuel(); break;
    case 'potions': startPotions(); break;
    case 'spells': startSpells(); break;
    case 'quiz': startQuiz(); break;
    case 'quidditch': startQuidditch(); break;
    case 'cup': openCup(); break;
    case 'shop_wands': openShopWands(); break;
    case 'shop_outfits': openShopOutfits(); break;
    case 'shop_frogs': openFrogs(); break;
    default:
      toast('Nada acontece aqui.', '');
  }
}

function fullscreen(): void {
  const el = document.documentElement;
  const anyEl = el as HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void };
  try {
    if (!document.fullscreenElement) {
      const p = (anyEl.requestFullscreen ? anyEl.requestFullscreen() : anyEl.webkitRequestFullscreen?.()) as Promise<void> | void;
      if (p && typeof (p as Promise<void>).then === 'function') {
        (p as Promise<void>).then(() => lockLandscape()).catch(() => undefined);
      } else {
        lockLandscape();
      }
    } else {
      void document.exitFullscreen?.();
    }
  } catch {
    // tela cheia indisponivel (WebView): ignora
  }
}

function lockLandscape(): void {
  try {
    const o = screen.orientation as ScreenOrientation & { lock?: (mode: string) => Promise<void> };
    if (o && typeof o.lock === 'function') void o.lock('landscape').catch(() => undefined);
  } catch {
    // bloqueio de orientacao indisponivel
  }
}

// ============================================================ BOOT

function boot(): void {
  const loaded = S.loadSave();
  audio.setMuted(!!S.save.muted);

  room = new RoomView(canvas, {
    onDialogue: (npcId) => openDialogue(npcId),
    onAction: (action) => runAction(action),
    onExit: (exit: ExitDef) => travel(exit.to, exit.spawn),
    onMessage: (text, kind) => toast(text, kind || ''),
    onPlaceEnd: () => setModeBanner(null),
    onNet: (type, data) => {
      if (!net || !net.connected) return;
      if (type === 'move') net.move(data.x, data.y, data.dir);
      else if (type === 'chat') net.chat(String(data || ''));
      else if (type === 'emote') net.emote(data);
      else if (type === 'sit') net.sit(data || null);
    },
    onWalk: () => tutorialAdvance('walk'),
  });

  const savedDef = getRoom(S.save.room, S.save.house);
  enterRoom(savedDef, S.save.pos, false);

  initUI({
    travel: (to) => {
      if (to === room.def.id && !room.isPlacing && !room.isArranging) {
        return;
      }
      travel(to);
    },
    action: (action, _npcId) => runAction(action),
    startPlace: (itemId) => startPlace(itemId),
    setArrange: (on) => setArrange(on),
    isArrange: () => room.isArranging,
    inHome: () => room.isHome,
    currentRoom: () => room.def.id,
    chat: (text) => {
      room.say(text);
      audio.sfx('bubble');
      S.track('chatsSent', 1);
      S.saveGame();
      tutorialAdvance('chat');
    },
    emote: (id) => {
      room.doEmote(id);
    },
    onlineConnect: (url) => onlineConnect(url),
    onlineDisconnect: () => onlineDisconnect(),
    onlineInfo: () => ({ status: netStatus, detail: netDetail, count: netCount, url: S.save.onlineUrl }),
    fullscreen: () => fullscreen(),
    resetGame: () => {
      onlineDisconnect();
      S.wipeSave();
      window.location.reload();
    },
  });
  setOnlineBadge('off', 0);
  S.tickSeason();
  refreshHUD();

  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();
    const p = canvasPos(e);
    room.onDown(p.x, p.y);
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = canvasPos(e);
    room.onMove(p.x, p.y);
  });
  canvas.addEventListener('pointerleave', () => room.onLeave());
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (isModalOpen()) {
      closeModal();
    } else if (room.isPlacing) {
      room.cancelPlacement();
    } else if (room.isArranging) {
      setArrange(false);
    }
  });

  window.addEventListener('resize', layout);
  window.addEventListener('orientationchange', () => window.setTimeout(layout, 120));
  window.addEventListener('pagehide', () => {
    syncSavePos();
    S.saveGame();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      syncSavePos();
      S.saveGame();
    }
  });

  layout();

  if (!loaded || !S.save.name) {
    openCreate(() => {
      const def = getRoom('salao');
      enterRoom(def, [6, 4], true);
      S.saveGame();
      if (!tutorialActive()) startTutorial();
    });
  } else {
    showRoomTitle(savedDef.name, savedDef.subtitle);
    if (!S.save.flags.tutorialDone) startTutorial();
  }

  let last = performance.now();
  let saveT = 0;
  const loop = (now: number): void => {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    S.tickCup(dt);
    S.tickSeason();
    if (net?.connected) {
      const lookKey = JSON.stringify([S.save.look, S.save.house]);
      if (lookKey !== lastLookSent) {
        lastLookSent = lookKey;
        net.updateLook(S.save.look, S.save.house);
      }
      if (S.save.pet !== lastPetSent) {
        lastPetSent = S.save.pet;
        net.pet(S.save.pet);
      }
    }
    room.update(dt);
    room.render(ctx, viewW, VIEW_H, now / 1000);
    saveT += dt;
    if (saveT > 8) {
      saveT = 0;
      syncSavePos();
      S.saveGame();
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

boot();
