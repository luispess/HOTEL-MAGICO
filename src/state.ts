import { AvatarLook, CardDef, FurnitureDef, RoomId } from './types';
import { defaultLook } from './engine/avatar';
import {
  CARDS, FURNITURE, GOAL_POINTS, OUTFITS, PETS, QUESTS, RARITY_WEIGHT, RECIPES, RIVALS, TOUR_LEGENDS, WANDS,
  furnitureById, petById, wandById, type Metric,
} from './data/items';
import { NPCS, type NpcInfo } from './data/npcs';
import { bus } from './bus';
import { audio } from './engine/audio';
import { HOUSE_COLORS } from './engine/pixel';

export interface PlacedItem {
  uid: number;
  itemId: string;
  x: number;
  y: number;
}

export interface SeasonRecord {
  season: number;
  house: number;
  points: number[];
}

export interface SaveData {
  v: number;
  name: string;
  house: number;
  look: AvatarLook;
  galleons: number;
  wand: string;
  wands: string[];
  housePoints: number[];
  inventory: Record<string, number>;
  placed: PlacedItem[];
  ownedOutfits: string[];
  cardCounts: Record<string, number>;
  questIndex: number;
  questBase: number;
  nextUid: number;
  stats: Record<Metric, number>;
  flags: Record<string, number>;
  muted: boolean;
  room: RoomId;
  pos: [number, number];
  pet: string;
  ownedPets: string[];
  onlineUrl: string;
  seasonStart: number;
  seasonNumber: number;
  seasonPoints: number[];
  seasonHistory: SeasonRecord[];
}

const STORAGE_KEY = 'hogwarts-hotel-save-v1';
export const SAVE_VERSION = 2;
export const FROG_PRICE = 30;
export const SEASON_MS = 7 * 24 * 60 * 60 * 1000;

function emptyStats(): Record<Metric, number> {
  return {
    visits: 0, chatsSent: 0, spellsDone: 0, potionsBrewed: 0, duelWins: 0, purchases: 0,
    placedTotal: 0, frogsOpened: 0, quizCorrect: 0, snitchesCaught: 0, cardsNew: 0, housePointsEarned: 0,
  };
}

function freshSave(): SaveData {
  return {
    v: SAVE_VERSION,
    name: '',
    house: 0,
    look: defaultLook(0),
    galleons: 40,
    wand: 'aprendiz',
    wands: ['aprendiz'],
    housePoints: [0, 0, 0, 0],
    inventory: {},
    placed: [],
    ownedOutfits: [],
    cardCounts: {},
    questIndex: 0,
    questBase: 0,
    nextUid: 1,
    stats: emptyStats(),
    flags: {},
    muted: false,
    room: 'salao',
    pos: [6, 4],
    pet: '',
    ownedPets: [],
    onlineUrl: '',
    seasonStart: Date.now(),
    seasonNumber: 1,
    seasonPoints: [0, 0, 0, 0],
    seasonHistory: [],
  };
}

export let save: SaveData = freshSave();

let cupTimer = 0;

export function hasSave(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== null;
  } catch {
    return false;
  }
}

export function loadSave(): boolean {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    const data = JSON.parse(raw) as Partial<SaveData>;
    if (!data || typeof data.name !== 'string' || !data.look) return false;
    const base = freshSave();
    const flags: Record<string, number> = { ...(data.flags || {}) };
    const oldSave = (data.v || 1) < SAVE_VERSION;
    // saves antigos nao precisam rever o tutorial
    if (oldSave && flags.tutorialDone === undefined) flags.tutorialDone = 1;
    const ownedPets = Array.isArray(data.ownedPets) ? data.ownedPets.filter((id) => typeof id === 'string' && PETS.some((p) => p.id === id)) : [];
    const seasonHistory: SeasonRecord[] = Array.isArray(data.seasonHistory)
      ? data.seasonHistory.filter((r) => r && typeof r.season === 'number' && r.house >= 0 && r.house < 4 && Array.isArray(r.points) && r.points.length === 4).slice(-12)
      : [];
    save = {
      ...base,
      ...data,
      v: SAVE_VERSION,
      look: { ...base.look, ...data.look },
      stats: { ...base.stats, ...(data.stats || {}) },
      flags,
      housePoints: Array.isArray(data.housePoints) && data.housePoints.length === 4 ? data.housePoints : [0, 0, 0, 0],
      wands: Array.isArray(data.wands) && data.wands.length ? data.wands : ['aprendiz'],
      ownedOutfits: Array.isArray(data.ownedOutfits) ? data.ownedOutfits : [],
      placed: Array.isArray(data.placed) ? data.placed : [],
      inventory: data.inventory || {},
      cardCounts: data.cardCounts || {},
      pet: typeof data.pet === 'string' && ownedPets.includes(data.pet) ? data.pet : '',
      ownedPets,
      onlineUrl: typeof data.onlineUrl === 'string' ? data.onlineUrl : '',
      seasonStart: typeof data.seasonStart === 'number' && data.seasonStart > 0 ? data.seasonStart : Date.now(),
      seasonNumber: typeof data.seasonNumber === 'number' && data.seasonNumber >= 1 ? Math.floor(data.seasonNumber) : 1,
      seasonPoints: Array.isArray(data.seasonPoints) && data.seasonPoints.length === 4 ? data.seasonPoints.map((n) => (typeof n === 'number' && n >= 0 ? n : 0)) : [0, 0, 0, 0],
      seasonHistory,
    };
    audio.muted = !!save.muted;
    cupTimer = 0;
    return true;
  } catch {
    return false;
  }
}

export function saveGame(): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // armazenamento indisponivel (modo privado): jogo segue sem persistir
  }
}

export function wipeSave(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignora
  }
}

export function newGame(name: string, houseIdx: number, look: AvatarLook): void {
  save = freshSave();
  save.name = name.trim().slice(0, 16) || 'Aluno';
  save.house = houseIdx;
  save.look = { ...look, house: houseIdx };
  saveGame();
}

export function playerHouse(): number {
  return save.house;
}

export function wand(): ReturnType<typeof wandById> {
  return wandById(save.wand);
}

export function questCurrent(): (typeof QUESTS)[number] | null {
  return save.questIndex < QUESTS.length ? QUESTS[save.questIndex] : null;
}

export function questProgress(): number {
  const q = questCurrent();
  if (!q) return 0;
  return Math.max(0, Math.min(q.count, save.stats[q.metric] - save.questBase));
}

// ============================================================ PROGRESSAO

export function track(metric: Metric, n = 1): void {
  save.stats[metric] = (save.stats[metric] || 0) + n;
  const q = questCurrent();
  if (q && q.metric === metric && save.stats[metric] - save.questBase >= q.count) {
    completeQuest();
  }
  saveGame();
  bus.emit('hud');
}

function completeQuest(): void {
  const qi = save.questIndex;
  if (qi >= QUESTS.length) return;
  const q = QUESTS[qi];
  save.galleons += q.gold;
  save.questIndex = qi + 1;
  save.questBase = save.questIndex < QUESTS.length ? save.stats[QUESTS[save.questIndex].metric] : 0;
  audio.sfx('sparkle');
  bus.emit('toast', { text: `Missão concluída: ${q.title}! +${q.gold} galeões`, kind: 'good' });
  addCupPoints(q.points);
  bus.emit('quest');
  bus.emit('hud');
  saveGame();
}

export function checkCup(): void {
  const idx = save.house;
  const pts = save.housePoints;
  const max = Math.max(...pts);
  if (max < GOAL_POINTS) return;
  const winner = pts.indexOf(max);
  if (winner === idx) {
    save.galleons += 200;
    save.flags.cupsWon = (save.flags.cupsWon || 0) + 1;
    addInventory('trofeu', 1);
    bus.emit('cupWin', { house: winner, player: true, gold: 200 });
  } else {
    save.flags.rivalWins = (save.flags.rivalWins || 0) + 1;
    bus.emit('cupWin', { house: winner, player: false });
  }
  save.housePoints = [0, 0, 0, 0];
  cupTimer = 0;
  saveGame();
  bus.emit('hud');
}

export function addCupPoints(n: number): void {
  if (n <= 0) return;
  save.housePoints[save.house] += n;
  save.seasonPoints[save.house] += n;
  save.stats.housePointsEarned += n;
  for (let i = 0; i < 4; i++) {
    if (i === save.house) continue;
    const rival = Math.round(n * (0.1 + Math.random() * 0.22));
    save.housePoints[i] += rival;
    save.seasonPoints[i] += rival;
  }
  checkCup();
  saveGame();
  bus.emit('hud');
}

/** Surto periodico das casas rivais (chamado pelo loop principal). */
export function tickCup(dt: number): void {
  if (save.name === '') return;
  cupTimer += dt;
  if (cupTimer < 28) return;
  cupTimer = 0;
  const rivals = [0, 1, 2, 3].filter((i) => i !== save.house);
  const r = rivals[Math.floor(Math.random() * rivals.length)];
  const gain = 2 + Math.floor(Math.random() * 4);
  save.housePoints[r] += gain;
  save.seasonPoints[r] += gain;
  checkCup();
  saveGame();
  bus.emit('hud');
}

// ============================================================ TEMPORADA DA TACA

export function seasonRemaining(now = Date.now()): number {
  return Math.max(0, save.seasonStart + SEASON_MS - now);
}

export function formatSeasonTime(ms: number): string {
  const total = Math.ceil(Math.max(0, ms) / 1000);
  const d = Math.floor(total / 86400);
  const h = Math.floor((total % 86400) / 3600);
  const m = Math.floor((total % 3600) / 60);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}min`;
  return `${m}min`;
}

/** Encerra temporadas vencidas: arquiva o campeao semanal e zera os pontos da temporada. */
export function tickSeason(now = Date.now()): boolean {
  if (!save.name) return false;
  let rolled = false;
  let guard = 0;
  while (now >= save.seasonStart + SEASON_MS && guard < 52) {
    guard++;
    rolled = true;
    const pts = save.seasonPoints.slice();
    const max = Math.max(...pts);
    const winner = pts.indexOf(max);
    if (max > 0) {
      save.seasonHistory.push({ season: save.seasonNumber, house: winner, points: pts });
      if (save.seasonHistory.length > 12) save.seasonHistory.shift();
      if (winner === save.house) {
        save.galleons += 150;
        save.flags.seasonsWon = (save.flags.seasonsWon || 0) + 1;
        addInventory('trofeu', 1);
        bus.emit('toast', { text: `Temporada ${save.seasonNumber} encerrada: sua casa venceu! +150 galeões e um troféu`, kind: 'good' });
      } else {
        bus.emit('toast', { text: `Temporada ${save.seasonNumber} encerrada: ${HOUSE_COLORS[winner]?.name || 'outra casa'} venceu.`, kind: 'warn' });
      }
    }
    save.seasonNumber++;
    save.seasonPoints = [0, 0, 0, 0];
    save.seasonStart += SEASON_MS;
  }
  if (rolled) {
    saveGame();
    bus.emit('hud');
  }
  return rolled;
}

/** Usado apenas em testes: forca o relogio do surto. */
export function resetCupTimer(): void {
  cupTimer = 0;
}

// ============================================================ RECOMPENSAS DE ATIVIDADES

export function rewardDuel(win: boolean, rivalIdx: number): { gold: number; points: number; firstClear: boolean } {
  if (!win) {
    save.galleons += 4;
    saveGame();
    bus.emit('hud');
    return { gold: 4, points: 0, firstClear: false };
  }
  const rank = save.flags.duelRank || 0;
  const firstClear = rivalIdx >= rank;
  const gold = firstClear ? 26 + rivalIdx * 12 : 14 + rivalIdx * 4;
  const points = firstClear ? 12 + rivalIdx * 4 : 5;
  if (firstClear) save.flags.duelRank = Math.min(RIVALS.length, rivalIdx + 1);
  save.flags.duelsWon = (save.flags.duelsWon || 0) + 1;
  save.galleons += gold;
  addCupPoints(points);
  track('duelWins', 1);
  return { gold, points, firstClear };
}

/** Torneio dos Campeoes: 4 rounds (Draco, Cedrico, Snape, Dumbledore). */
export function rewardTournament(round: number, win: boolean): { gold: number; points: number; tourPts: number; champion: boolean } {
  if (!win) {
    save.galleons += 5;
    saveGame();
    bus.emit('hud');
    return { gold: 5, points: 0, tourPts: 0, champion: false };
  }
  const r = Math.max(0, Math.min(TOUR_LEGENDS.length - 1, Math.floor(round)));
  const tier = [40, 70, 110, 180][r] ?? 40;
  const champion = r >= TOUR_LEGENDS.length - 1;
  const gold = champion ? 150 : 15 + r * 10;
  const points = champion ? 40 : 6 + r * 3;
  save.flags.tourPts = (save.flags.tourPts || 0) + tier;
  if (champion) save.flags.tourChampion = (save.flags.tourChampion || 0) + 1;
  save.galleons += gold;
  addCupPoints(points);
  track('duelWins', 1);
  return { gold, points, tourPts: tier, champion };
}

export interface TourRankEntry {
  name: string;
  pts: number;
  you: boolean;
  look: AvatarLook;
}

export function tourRanking(): TourRankEntry[] {
  const list: TourRankEntry[] = TOUR_LEGENDS.map((d) => ({ name: d.name, pts: d.pts, you: false, look: d.look }));
  list.push({ name: save.name || 'Você', pts: save.flags.tourPts || 0, you: true, look: save.look });
  list.sort((a, b) => b.pts - a.pts || Number(b.you) - Number(a.you));
  return list;
}

export function rewardPotions(recipeIdx: number, quality: number): { gold: number; points: number } {
  const r = RECIPES[recipeIdx] || RECIPES[0];
  const q = Math.max(0.2, Math.min(1, quality));
  const gold = Math.round((14 + 10 * q) * r.mult);
  const points = Math.round((6 + 6 * q) * r.mult);
  save.galleons += gold;
  addCupPoints(points);
  track('potionsBrewed', 1);
  return { gold, points };
}

export function rewardSpells(passed: number, total: number, avgAcc: number): { gold: number; points: number } {
  const perfect = avgAcc >= 0.93 && passed === total;
  const gold = passed * 8 + (perfect ? 6 : 0);
  const points = passed * 4 + (perfect ? 3 : 0);
  save.galleons += gold;
  addCupPoints(points);
  track('spellsDone', 1);
  return { gold, points };
}

export function rewardQuiz(correct: number, total: number): { gold: number; points: number } {
  const all = correct === total && total > 0;
  const gold = correct * 5 + (all ? 10 : 0);
  const points = correct * 3 + (all ? 5 : 0);
  save.galleons += gold;
  addCupPoints(points);
  if (correct > 0) track('quizCorrect', correct);
  else track('quizCorrect', 0);
  return { gold, points };
}

export function rewardQuidditch(score: number, catches: number): { gold: number; points: number } {
  const gold = 6 + catches * 7 + Math.floor(score / 10);
  const points = 4 + catches * 3;
  save.galleons += gold;
  addCupPoints(points);
  track('snitchesCaught', catches);
  return { gold, points };
}

// ============================================================ LOJAS E INVENTARIO

export function addInventory(itemId: string, n = 1): void {
  save.inventory[itemId] = (save.inventory[itemId] || 0) + n;
}

export function removeInventory(itemId: string, n = 1): void {
  const cur = save.inventory[itemId] || 0;
  if (cur <= n) delete save.inventory[itemId];
  else save.inventory[itemId] = cur - n;
}

export function inventoryCount(itemId: string): number {
  return save.inventory[itemId] || 0;
}

export function buyWand(id: string): 'bought' | 'equipped' | 'poor' {
  const w = WANDS.find((x) => x.id === id);
  if (!w) return 'poor';
  if (save.wands.includes(id)) {
    save.wand = id;
    saveGame();
    bus.emit('hud');
    return 'equipped';
  }
  if (save.galleons < w.price) return 'poor';
  save.galleons -= w.price;
  save.wands.push(id);
  save.wand = id;
  audio.sfx('coin');
  track('purchases', 1);
  return 'bought';
}

export function equipWand(id: string): void {
  if (!save.wands.includes(id)) return;
  save.wand = id;
  saveGame();
  bus.emit('hud');
}

export function buyOutfit(id: string): 'bought' | 'owned' | 'poor' {
  const o = OUTFITS.find((x) => x.id === id);
  if (!o) return 'poor';
  if (save.ownedOutfits.includes(id)) {
    applyOutfit(id);
    return 'owned';
  }
  if (save.galleons < o.price) return 'poor';
  save.galleons -= o.price;
  save.ownedOutfits.push(id);
  applyOutfit(id);
  audio.sfx('coin');
  track('purchases', 1);
  return 'bought';
}

export function applyOutfit(id: string): void {
  const o = OUTFITS.find((x) => x.id === id);
  if (!o) return;
  save.look = { ...save.look, ...o.apply, house: save.house };
  saveGame();
  bus.emit('hud');
}

// ============================================================ MASCOTES

export function buyPet(id: string): 'bought' | 'equipped' | 'poor' {
  const p = petById(id);
  if (!p) return 'poor';
  if (save.ownedPets.includes(id)) {
    save.pet = id;
    saveGame();
    bus.emit('hud');
    return 'equipped';
  }
  if (save.galleons < p.price) return 'poor';
  save.galleons -= p.price;
  save.ownedPets.push(id);
  save.pet = id;
  audio.sfx('coin');
  track('purchases', 1);
  return 'bought';
}

export function equipPet(id: string): void {
  if (id && !save.ownedPets.includes(id)) return;
  save.pet = id;
  saveGame();
  bus.emit('hud');
}

export function buyFurniture(id: string): 'bought' | 'poor' {
  const f = FURNITURE.find((x) => x.id === id);
  if (!f) return 'poor';
  if (save.galleons < f.price) return 'poor';
  save.galleons -= f.price;
  addInventory(id, 1);
  audio.sfx('coin');
  track('purchases', 1);
  return 'bought';
}

export function canPlaceFurniture(itemId: string, x: number, y: number, blocked: boolean[], w: number, h: number): boolean {
  const f = furnitureById(itemId);
  if (x < 0 || y < 0 || x + f.fw > w || y + f.fh > h) return false;
  if (!f.solid) {
    // tapetes podem ficar sob moveis, mas nao fora do piso
    return true;
  }
  for (let dx = 0; dx < f.fw; dx++) {
    for (let dy = 0; dy < f.fh; dy++) {
      if (blocked[(y + dy) * w + (x + dx)]) return false;
    }
  }
  return true;
}

export function placeItem(itemId: string, x: number, y: number): PlacedItem | null {
  if (inventoryCount(itemId) <= 0) return null;
  removeInventory(itemId, 1);
  const item: PlacedItem = { uid: save.nextUid++, itemId, x, y };
  save.placed.push(item);
  track('placedTotal', 1);
  return item;
}

export function pickupPlaced(uid: number): string | null {
  const i = save.placed.findIndex((p) => p.uid === uid);
  if (i < 0) return null;
  const [item] = save.placed.splice(i, 1);
  addInventory(item.itemId, 1);
  saveGame();
  bus.emit('hud');
  return item.itemId;
}

// ============================================================ SAPOS DE CHOCOLATE

export interface FrogResult {
  card: CardDef;
  isNew: boolean;
  dupGold: number;
  setBonus: boolean;
}

export function openFrog(): FrogResult | null {
  if (save.galleons < FROG_PRICE) return null;
  save.galleons -= FROG_PRICE;
  const total = CARDS.reduce((s, c) => s + RARITY_WEIGHT[c.rarity], 0);
  let r = Math.random() * total;
  let card = CARDS[CARDS.length - 1];
  for (const c of CARDS) {
    r -= RARITY_WEIGHT[c.rarity];
    if (r <= 0) {
      card = c;
      break;
    }
  }
  const prev = save.cardCounts[card.id] || 0;
  save.cardCounts[card.id] = prev + 1;
  const isNew = prev === 0;
  let dupGold = 0;
  let setBonus = false;
  if (!isNew) {
    dupGold = 10;
    save.galleons += dupGold;
  } else {
    save.stats.cardsNew += 1;
    const complete = CARDS.every((c) => (save.cardCounts[c.id] || 0) > 0);
    if (complete && !save.flags.setBonusClaimed) {
      setBonus = true;
      save.flags.setBonusClaimed = 1;
      save.galleons += 300;
    }
  }
  addCupPoints(isNew ? 4 : 2);
  track('frogsOpened', 1);
  saveGame();
  bus.emit('hud');
  return { card, isNew, dupGold, setBonus };
}

export function cardsOwnedCount(): number {
  return CARDS.filter((c) => (save.cardCounts[c.id] || 0) > 0).length;
}

// ============================================================ HELPERS DE APARENCIA

export function currentLook(): AvatarLook {
  return save.look;
}

export function npcInfo(id: string): NpcInfo {
  return NPCS[id] || NPCS.colega_comunal;
}

export function npcLook(id: string): AvatarLook {
  const info = npcInfo(id);
  const l = typeof info.look === 'function' ? info.look(save.house) : info.look;
  return l;
}

export function newPlayerLook(houseIdx: number): AvatarLook {
  return defaultLook(houseIdx);
}

export function furnitureOf(itemId: string): FurnitureDef {
  return furnitureById(itemId);
}
