// Servidor WebSocket do Hogwarts Hotel: salas publicas, presenca, chat e emotes.
// Uso: node server/server.mjs   (PORT=8080 por padrao; HOST=0.0.0.0)
import http from 'node:http';
import { randomUUID } from 'node:crypto';
import { WebSocketServer } from 'ws';

const PET_IDS = new Set(['coruja', 'gato', 'sapo', 'rato']);
const ROOM_IDS = new Set(['salao', 'patio', 'masmorras', 'torre', 'biblioteca', 'quadribol', 'beco', 'comunal']);
const DIRS = new Set(['SE', 'SW', 'NE', 'NW']);
const EMOTES = new Set(['wave', 'dance', 'laugh']);
const MAX_PLAYERS_PER_ROOM = 40;

const clampInt = (v, lo, hi, def = lo) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, Math.floor(n))) : def;
};
const clampNum = (v, lo, hi, def = lo) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : def;
};
const cleanText = (v, max) => (
  typeof v === 'string'
    ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max)
    : ''
);

function cleanLook(l) {
  const o = l && typeof l === 'object' ? l : {};
  return {
    skin: clampInt(o.skin, 0, 7),
    hair: clampInt(o.hair, 0, 7),
    hairColor: clampInt(o.hairColor, 0, 11),
    top: clampInt(o.top, 0, 3),
    topColor: clampInt(o.topColor, 0, 15),
    bottom: clampInt(o.bottom, 0, 3),
    bottomColor: clampInt(o.bottomColor, 0, 15),
    shoes: clampInt(o.shoes, 0, 7),
    acc: clampInt(o.acc, 0, 63),
    house: clampInt(o.house, -1, 3),
  };
}

function cleanPos(v, def = 0.5) {
  return Math.round(clampNum(v, 0, 64, def) * 100) / 100;
}

function publicPlayer(c) {
  return {
    id: c.id, name: c.name, house: c.house, look: c.look,
    x: c.x, y: c.y, dir: c.dir, pet: c.pet, sit: c.sit,
  };
}

/** @type {Map<string, any>} */
const clients = new Map();

function sendRaw(ws, raw) {
  if (ws.readyState === 1) ws.send(raw);
}
function send(ws, msg) {
  sendRaw(ws, JSON.stringify(msg));
}
function roomPeers(room, exceptId) {
  const out = [];
  for (const c of clients.values()) {
    if (c.joined && c.room === room && c.id !== exceptId) out.push(c);
  }
  return out;
}
function broadcast(list, msg) {
  const raw = JSON.stringify(msg);
  for (const c of list) sendRaw(c.ws, raw);
}
function roomCount(room) {
  let n = 0;
  for (const c of clients.values()) if (c.joined && c.room === room) n++;
  return n;
}

const server = http.createServer((req, res) => {
  if (req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ name: 'Hogwarts Hotel Server', online: [...clients.values()].filter((c) => c.joined).length }));
    return;
  }
  res.writeHead(405);
  res.end();
});

const wss = new WebSocketServer({ server, maxPayload: 4096 });

wss.on('connection', (ws) => {
  const c = {
    ws, id: randomUUID().slice(0, 12), joined: false, name: '', house: 0, look: cleanLook(null),
    room: '', x: 0.5, y: 0.5, dir: 'SE', pet: '', sit: null,
    bucket: 30, bucketAt: Date.now(), chatAt: 0, alive: true,
  };
  clients.set(c.id, c);
  ws.on('pong', () => { c.alive = true; });
  ws.on('error', () => { /* conexao quebrada: close cuida da limpeza */ });

  ws.on('message', (data) => {
    // limite de mensagens por segundo (rajadas sao descartadas)
    const now = Date.now();
    if (now - c.bucketAt > 1000) {
      c.bucket = 30;
      c.bucketAt = now;
    }
    if (--c.bucket < 0) return;
    let m;
    try { m = JSON.parse(String(data)); } catch { return; }
    if (!m || typeof m !== 'object' || typeof m.t !== 'string') return;

    if (m.t === 'hello') {
      const room = typeof m.room === 'string' && ROOM_IDS.has(m.room) ? m.room : 'salao';
      if (!c.joined && roomCount(room) >= MAX_PLAYERS_PER_ROOM) {
        send(ws, { t: 'error', msg: 'Sala cheia.' });
        ws.close();
        return;
      }
      if (c.joined) broadcast(roomPeers(c.room, c.id), { t: 'leave', id: c.id });
      c.name = cleanText(m.name, 16) || 'Aluno';
      c.house = clampInt(m.house, 0, 3);
      c.look = cleanLook(m.look);
      c.room = room;
      c.x = cleanPos(m.x);
      c.y = cleanPos(m.y);
      c.dir = DIRS.has(m.dir) ? m.dir : 'SE';
      c.pet = PET_IDS.has(m.pet) ? m.pet : '';
      c.sit = null;
      c.joined = true;
      send(ws, { t: 'welcome', id: c.id, players: roomPeers(c.room, c.id).map(publicPlayer) });
      broadcast(roomPeers(c.room, c.id), { t: 'join', p: publicPlayer(c) });
      return;
    }
    if (!c.joined) return;

    switch (m.t) {
      case 'room': {
        const room = typeof m.room === 'string' && ROOM_IDS.has(m.room) ? m.room : '';
        if (!room) return;
        if (room !== c.room && roomCount(room) >= MAX_PLAYERS_PER_ROOM) {
          send(ws, { t: 'error', msg: 'Sala cheia.' });
          return;
        }
        const oldPeers = roomPeers(c.room, c.id);
        broadcast(oldPeers, { t: 'leave', id: c.id });
        c.room = room;
        c.x = cleanPos(m.x);
        c.y = cleanPos(m.y);
        c.dir = DIRS.has(m.dir) ? m.dir : 'SE';
        c.sit = null;
        send(ws, { t: 'snapshot', players: roomPeers(c.room, c.id).map(publicPlayer) });
        broadcast(roomPeers(c.room, c.id), { t: 'join', p: publicPlayer(c) });
        break;
      }
      case 'move': {
        c.x = cleanPos(m.x);
        c.y = cleanPos(m.y);
        c.sit = null;
        if (DIRS.has(m.dir)) c.dir = m.dir;
        broadcast(roomPeers(c.room, c.id), { t: 'move', id: c.id, x: c.x, y: c.y, dir: c.dir });
        break;
      }
      case 'chat': {
        const text = cleanText(m.text, 90);
        if (!text || now - c.chatAt < 300) return;
        c.chatAt = now;
        broadcast(roomPeers(c.room, c.id), { t: 'chat', id: c.id, text });
        break;
      }
      case 'emote':
        if (!EMOTES.has(m.id)) return;
        broadcast(roomPeers(c.room, c.id), { t: 'emote', id: c.id, emote: m.id });
        break;
      case 'sit':
        if (!m.sit || typeof m.sit !== 'object') {
          c.sit = null;
          broadcast(roomPeers(c.room, c.id), { t: 'sit', id: c.id, sit: null });
        } else {
          const sit = { x: clampInt(m.sit.x, 0, 63), y: clampInt(m.sit.y, 0, 63) };
          c.sit = sit;
          c.x = sit.x;
          c.y = sit.y;
          broadcast(roomPeers(c.room, c.id), { t: 'sit', id: c.id, sit });
        }
        break;
      case 'pet':
        c.pet = PET_IDS.has(m.pet) ? m.pet : '';
        broadcast(roomPeers(c.room, c.id), { t: 'pet', id: c.id, pet: c.pet });
        break;
      case 'look':
        c.look = cleanLook(m.look);
        c.house = clampInt(m.house, 0, 3);
        broadcast(roomPeers(c.room, c.id), { t: 'look', id: c.id, look: c.look, house: c.house });
        break;
      default:
        break;
    }
  });

  ws.on('close', () => {
    clients.delete(c.id);
    if (c.joined) broadcast(roomPeers(c.room, c.id), { t: 'leave', id: c.id });
  });
});

const heartbeat = setInterval(() => {
  for (const c of clients.values()) {
    if (!c.alive) {
      c.ws.terminate();
      continue;
    }
    c.alive = false;
    try { c.ws.ping(); } catch { /* ignora */ }
  }
}, 30000);
heartbeat.unref();

const PORT = Number(process.env.PORT ?? 8080);
const HOST = process.env.HOST || '0.0.0.0';
server.listen(PORT, HOST, () => {
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : PORT;
  console.log(`Hogwarts Hotel server ouvindo na porta ${port}`);
});

function shutdown() {
  clearInterval(heartbeat);
  for (const c of clients.values()) {
    try { c.ws.close(); } catch { /* ignora */ }
  }
  wss.close();
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 500).unref();
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
