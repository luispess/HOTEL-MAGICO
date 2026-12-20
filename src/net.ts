import { AvatarLook, Dir, EmoteId, RemotePlayerState } from './types';

export interface NetHello {
  name: string;
  house: number;
  look: AvatarLook;
  room: string;
  x: number;
  y: number;
  dir: Dir;
  pet: string;
}

export type NetPlayerData = RemotePlayerState & { sit?: { x: number; y: number } | null };

export interface NetCallbacks {
  status(s: 'off' | 'connecting' | 'on' | 'error', detail: string, count: number): void;
  snapshot(players: NetPlayerData[]): void;
  join(p: NetPlayerData): void;
  leave(id: string): void;
  move(id: string, x: number, y: number, dir: Dir): void;
  chat(id: string, text: string): void;
  emote(id: string, emote: EmoteId): void;
  sit(id: string, sit: { x: number; y: number } | null): void;
  pet(id: string, pet: string): void;
  look(id: string, look: AvatarLook, house: number): void;
}

/** Aceita ws://host:porta, http(s)://... e host:porta; devolve URL ws(s) valida ou null. */
export function normalizeWsUrl(raw: string): string | null {
  let s = String(raw || '').trim();
  if (!s) return null;
  if (/^https:\/\//i.test(s)) s = 'wss://' + s.slice(8);
  else if (/^http:\/\//i.test(s)) s = 'ws://' + s.slice(7);
  else if (/^wss?:\/\//i.test(s)) { /* ja tem esquema */ }
  else if (/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) return null;
  else s = 'ws://' + s;
  try {
    const u = new URL(s);
    if (u.protocol !== 'ws:' && u.protocol !== 'wss:') return null;
    if (!u.hostname) return null;
    return u.toString().replace(/\/$/, '');
  } catch {
    return null;
  }
}

function validPlayer(p: any): NetPlayerData | null {
  if (!p || typeof p !== 'object' || typeof p.id !== 'string' || typeof p.name !== 'string') return null;
  return p as NetPlayerData;
}

export class NetConn {
  status: 'off' | 'connecting' | 'on' | 'error' = 'off';
  detail = '';
  private ws: WebSocket | null = null;
  private players = new Map<string, NetPlayerData>();
  private hello: NetHello;
  private cb: NetCallbacks;

  constructor(hello: NetHello, cb: NetCallbacks) {
    this.hello = { ...hello };
    this.cb = cb;
  }

  get connected(): boolean {
    return !!this.ws && this.ws.readyState === 1;
  }

  get playerCount(): number {
    return this.players.size;
  }

  private setStatus(s: 'off' | 'connecting' | 'on' | 'error', detail: string): void {
    this.status = s;
    this.detail = detail;
    this.cb.status(s, detail, this.players.size);
  }

  connect(url: string): boolean {
    this.disconnect(true);
    const u = normalizeWsUrl(url);
    if (!u) {
      this.setStatus('error', 'Endereço inválido. Exemplo: ws://192.168.0.10:8080');
      return false;
    }
    this.setStatus('connecting', 'Conectando...');
    let ws: WebSocket;
    try {
      ws = new WebSocket(u);
    } catch {
      this.setStatus('error', 'Não foi possível abrir a conexão.');
      return false;
    }
    this.ws = ws;
    let opened = false;
    const timeout = window.setTimeout(() => {
      if (!opened && this.ws === ws) this.fail(ws, 'Tempo esgotado. O servidor está rodando?');
    }, 6000);
    ws.onopen = () => {
      opened = true;
      window.clearTimeout(timeout);
      if (this.ws !== ws) return;
      ws.send(JSON.stringify({ t: 'hello', ...this.hello }));
      this.setStatus('on', 'Conectado');
    };
    ws.onmessage = (ev) => {
      if (this.ws !== ws) return;
      this.onMessage(String(ev.data));
    };
    ws.onerror = () => {
      if (this.ws !== ws) return;
      window.clearTimeout(timeout);
      this.fail(ws, 'Não foi possível conectar ao servidor.');
    };
    ws.onclose = () => {
      window.clearTimeout(timeout);
      if (this.ws !== ws) return;
      this.ws = null;
      this.players.clear();
      this.setStatus('off', 'Desconectado');
    };
    return true;
  }

  private fail(ws: WebSocket, detail: string): void {
    if (this.ws === ws) this.ws = null;
    try { ws.close(); } catch { /* ja fechado */ }
    this.players.clear();
    this.setStatus('error', detail);
  }

  disconnect(silent = false): void {
    const ws = this.ws;
    this.ws = null;
    this.players.clear();
    if (ws) {
      try { ws.close(); } catch { /* ignora */ }
    }
    if (!silent) this.setStatus('off', 'Desconectado');
  }

  private send(msg: Record<string, unknown>): boolean {
    if (!this.ws || this.ws.readyState !== 1) return false;
    try {
      this.ws.send(JSON.stringify(msg));
      return true;
    } catch {
      return false;
    }
  }

  move(x: number, y: number, dir: Dir): void {
    this.send({ t: 'move', x, y, dir });
  }

  chat(text: string): void {
    this.send({ t: 'chat', text });
  }

  emote(id: EmoteId): void {
    this.send({ t: 'emote', id });
  }

  sit(sit: { x: number; y: number } | null): void {
    this.send({ t: 'sit', sit });
  }

  pet(pet: string): void {
    this.send({ t: 'pet', pet });
  }

  updateLook(look: AvatarLook, house: number): void {
    this.hello.look = look;
    this.hello.house = house;
    this.send({ t: 'look', look, house });
  }

  room(room: string, x: number, y: number, dir: Dir): void {
    this.hello.room = room;
    this.hello.x = x;
    this.hello.y = y;
    this.hello.dir = dir;
    this.players.clear();
    if (this.connected) this.send({ t: 'room', room, x, y, dir });
  }

  private setPlayers(list: NetPlayerData[]): void {
    this.players.clear();
    for (const p of list) {
      const v = validPlayer(p);
      if (v) this.players.set(v.id, v);
    }
    this.cb.snapshot([...this.players.values()]);
  }

  private onMessage(raw: string): void {
    let m: any;
    try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object' || typeof m.t !== 'string') return;
    switch (m.t) {
      case 'welcome':
      case 'snapshot':
        if (Array.isArray(m.players)) this.setPlayers(m.players);
        this.setStatus('on', 'Conectado');
        break;
      case 'join': {
        const p = validPlayer(m.p);
        if (!p || this.players.has(p.id)) return;
        this.players.set(p.id, p);
        this.cb.join(p);
        this.setStatus('on', 'Conectado');
        break;
      }
      case 'leave':
        if (typeof m.id === 'string' && this.players.delete(m.id)) {
          this.cb.leave(m.id);
          this.setStatus('on', 'Conectado');
        }
        break;
      case 'move': {
        const p = this.players.get(m.id);
        if (!p || typeof m.x !== 'number' || typeof m.y !== 'number') return;
        if (!['SE', 'SW', 'NE', 'NW'].includes(m.dir)) return;
        p.x = m.x; p.y = m.y; p.dir = m.dir; p.sit = null;
        this.cb.move(m.id, m.x, m.y, m.dir);
        break;
      }
      case 'chat': {
        if (typeof m.id !== 'string' || typeof m.text !== 'string') return;
        const p = this.players.get(m.id);
        if (p) this.cb.chat(m.id, m.text);
        break;
      }
      case 'emote':
        if (typeof m.id === 'string' && typeof m.emote === 'string') this.cb.emote(m.id, m.emote as EmoteId);
        break;
      case 'sit': {
        const p = this.players.get(m.id);
        if (!p) return;
        const sit = m.sit && typeof m.sit.x === 'number' && typeof m.sit.y === 'number' ? { x: m.sit.x, y: m.sit.y } : null;
        p.sit = sit;
        if (sit) { p.x = sit.x; p.y = sit.y; }
        this.cb.sit(m.id, sit);
        break;
      }
      case 'pet': {
        const p = this.players.get(m.id);
        if (!p || typeof m.pet !== 'string') return;
        p.pet = m.pet;
        this.cb.pet(m.id, m.pet);
        break;
      }
      case 'look': {
        const p = this.players.get(m.id);
        if (!p || !m.look || typeof m.look !== 'object') return;
        p.look = m.look;
        if (typeof m.house === 'number') p.house = m.house;
        this.cb.look(m.id, p.look, p.house);
        break;
      }
    }
  }
}
