"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/testkit.ts
var testkit_exports = {};
__export(testkit_exports, {
  AV_H: () => AV_H,
  AV_W: () => AV_W,
  CARDS: () => CARDS,
  FURNITURE: () => FURNITURE,
  GESTURE_BASE_TOLERANCE: () => GESTURE_BASE_TOLERANCE,
  GESTURE_PASS: () => GESTURE_PASS,
  GESTURE_POINTS: () => GESTURE_POINTS,
  GOAL_POINTS: () => GOAL_POINTS,
  HOUSE_COLORS: () => HOUSE_COLORS,
  NPCS: () => NPCS,
  OUTFITS: () => OUTFITS,
  QUESTS: () => QUESTS,
  QUIZ: () => QUIZ,
  RECIPES: () => RECIPES,
  RIVALS: () => RIVALS,
  ROOMS: () => ROOMS,
  ROOM_INFO: () => ROOM_INFO,
  ROOM_ORDER: () => ROOM_ORDER,
  WANDS: () => WANDS,
  bus: () => bus,
  clamp: () => clamp,
  decorSize: () => decorSize,
  defaultLook: () => defaultLook,
  evalGesture: () => evalGesture,
  findPath: () => findPath,
  findPathToAdjacent: () => findPathToAdjacent,
  floorStyleExists: () => floorStyleExists,
  furnitureById: () => furnitureById,
  getRoom: () => getRoom,
  hasPropSprite: () => hasPropSprite,
  idx: () => idx,
  items: () => items_exports,
  logic: () => logic_exports,
  net: () => net_exports,
  npcs: () => npcs_exports,
  potionQuality: () => potionQuality,
  resamplePolyline: () => resamplePolyline,
  rooms: () => rooms_exports,
  shuffle: () => shuffle,
  state: () => state_exports,
  wallDecorKindExists: () => wallDecorKindExists,
  wallStyleExists: () => wallStyleExists,
  wandById: () => wandById
});
module.exports = __toCommonJS(testkit_exports);

// src/game/logic.ts
var logic_exports = {};
__export(logic_exports, {
  GESTURE_BASE_TOLERANCE: () => GESTURE_BASE_TOLERANCE,
  GESTURE_PASS: () => GESTURE_PASS,
  GESTURE_POINTS: () => GESTURE_POINTS,
  clamp: () => clamp,
  evalGesture: () => evalGesture,
  potionQuality: () => potionQuality,
  resamplePolyline: () => resamplePolyline,
  shuffle: () => shuffle
});
function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}
function resamplePolyline(pts, n) {
  if (pts.length === 0) return [];
  if (pts.length === 1) return Array.from({ length: n }, () => ({ x: pts[0].x, y: pts[0].y }));
  const cum = [0];
  for (let i = 1; i < pts.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  }
  const total = cum[cum.length - 1];
  if (total <= 1e-4) return Array.from({ length: n }, () => ({ x: pts[0].x, y: pts[0].y }));
  const out = [];
  let seg = 1;
  for (let i = 0; i < n; i++) {
    const target = i / (n - 1) * total;
    while (seg < pts.length - 1 && cum[seg] < target) seg++;
    const t0 = cum[seg - 1];
    const t1 = cum[seg];
    const f = t1 > t0 ? (target - t0) / (t1 - t0) : 0;
    out.push({
      x: pts[seg - 1].x + (pts[seg].x - pts[seg - 1].x) * f,
      y: pts[seg - 1].y + (pts[seg].y - pts[seg - 1].y) * f
    });
  }
  return out;
}
var GESTURE_POINTS = 24;
var GESTURE_BASE_TOLERANCE = 34;
var GESTURE_PASS = 0.8;
function evalGesture(template, stroke, tolerance = GESTURE_BASE_TOLERANCE, n = GESTURE_POINTS) {
  if (stroke.length < 2 || template.length < 2) return { accuracy: 0, meanDist: Infinity, passed: false };
  const a = resamplePolyline(template, n);
  const b = resamplePolyline(stroke, n);
  let sum = 0;
  for (let i = 0; i < n; i++) sum += Math.hypot(a[i].x - b[i].x, a[i].y - b[i].y);
  const meanDist = sum / n;
  const accuracy = clamp(1 - meanDist / (tolerance * 2.3), 0, 1);
  return { accuracy, meanDist, passed: accuracy >= GESTURE_PASS };
}
function potionQuality(mistakes, heat, lo, hi) {
  const dist = heat < lo ? lo - heat : heat > hi ? heat - hi : 0;
  const heatPenalty = Math.min(0.5, dist * 2.4);
  return clamp(1 - Math.max(0, mistakes) * 0.18 - heatPenalty, 0.15, 1);
}
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = a[i];
    a[i] = a[j];
    a[j] = t;
  }
  return a;
}

// src/state.ts
var state_exports = {};
__export(state_exports, {
  FROG_PRICE: () => FROG_PRICE,
  SAVE_VERSION: () => SAVE_VERSION,
  SEASON_MS: () => SEASON_MS,
  addCupPoints: () => addCupPoints,
  addInventory: () => addInventory,
  applyOutfit: () => applyOutfit,
  buyFurniture: () => buyFurniture,
  buyOutfit: () => buyOutfit,
  buyPet: () => buyPet,
  buyWand: () => buyWand,
  canPlaceFurniture: () => canPlaceFurniture,
  cardsOwnedCount: () => cardsOwnedCount,
  checkCup: () => checkCup,
  currentLook: () => currentLook,
  equipPet: () => equipPet,
  equipWand: () => equipWand,
  formatSeasonTime: () => formatSeasonTime,
  furnitureOf: () => furnitureOf,
  hasSave: () => hasSave,
  inventoryCount: () => inventoryCount,
  loadSave: () => loadSave,
  newGame: () => newGame,
  newPlayerLook: () => newPlayerLook,
  npcInfo: () => npcInfo,
  npcLook: () => npcLook,
  openFrog: () => openFrog,
  pickupPlaced: () => pickupPlaced,
  placeItem: () => placeItem,
  playerHouse: () => playerHouse,
  questCurrent: () => questCurrent,
  questProgress: () => questProgress,
  removeInventory: () => removeInventory,
  resetCupTimer: () => resetCupTimer,
  rewardDuel: () => rewardDuel,
  rewardPotions: () => rewardPotions,
  rewardQuidditch: () => rewardQuidditch,
  rewardQuiz: () => rewardQuiz,
  rewardSpells: () => rewardSpells,
  rewardTournament: () => rewardTournament,
  save: () => save,
  saveGame: () => saveGame,
  seasonRemaining: () => seasonRemaining,
  tickCup: () => tickCup,
  tickSeason: () => tickSeason,
  tourRanking: () => tourRanking,
  track: () => track,
  wand: () => wand,
  wipeSave: () => wipeSave
});

// src/types.ts
var ACC = {
  GLASSES: 1,
  HAT: 2,
  BEARD: 4,
  LONGBEARD: 8,
  SCAR: 16,
  SCARF: 32
};

// src/engine/pixel.ts
function clamp255(v) {
  return Math.max(0, Math.min(255, Math.round(v)));
}
function hexToRgb(hex) {
  let h = hex.replace("#", "");
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  const n = parseInt(h, 16);
  return [n >> 16 & 255, n >> 8 & 255, n & 255];
}
function rgbToHex(r, g, b) {
  return "#" + [r, g, b].map((v) => clamp255(v).toString(16).padStart(2, "0")).join("");
}
function darken(hex, f) {
  const [r, g, b] = hexToRgb(hex);
  return rgbToHex(r * (1 - f), g * (1 - f), b * (1 - f));
}
function lighten(hex, f) {
  const [r, g, b] = hexToRgb(hex);
  return rgbToHex(r + (255 - r) * f, g + (255 - g) * f, b + (255 - b) * f);
}
function alpha(hex, a) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}
function pixEllipse(ctx, cx, cy, rx, ry, color) {
  ctx.fillStyle = color;
  for (let y = -ry; y <= ry; y++) {
    const k = 1 - y * y / (ry * ry + 1e-4);
    const hw = Math.floor(rx * Math.sqrt(Math.max(0, k)));
    if (hw >= 0) ctx.fillRect(Math.round(cx - hw), Math.round(cy + y), hw * 2 + 1, 1);
  }
}
function pixLine(ctx, x0, y0, x1, y1, color, thick = 1) {
  ctx.fillStyle = color;
  x0 = Math.round(x0);
  y0 = Math.round(y0);
  x1 = Math.round(x1);
  y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;
  let guard = 0;
  while (guard++ < 2e3) {
    ctx.fillRect(x0, y0, thick, thick);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      x0 += sx;
    }
    if (e2 < dx) {
      err += dx;
      y0 += sy;
    }
  }
}
function fillPolyPx(ctx, pts, color) {
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p2 of pts) {
    if (p2[1] < minY) minY = p2[1];
    if (p2[1] > maxY) maxY = p2[1];
  }
  const y0 = Math.floor(minY);
  const y1 = Math.ceil(maxY);
  ctx.fillStyle = color;
  for (let y = y0; y < y1; y++) {
    const yc = y + 0.5;
    const xs = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      if (a[1] <= yc && b[1] > yc || b[1] <= yc && a[1] > yc) {
        xs.push(a[0] + (yc - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));
      }
    }
    xs.sort((p2, q) => p2 - q);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const xa = Math.round(xs[i]);
      const xb = Math.round(xs[i + 1]);
      if (xb > xa) ctx.fillRect(xa, y, xb - xa, 1);
    }
  }
}
function hash(x, y, seed = 1337) {
  let h = x * 374761393 + y * 668265263 + seed * 2147483647 | 0;
  h = (h ^ h >>> 13) * 1274126177;
  h = h ^ h >>> 16;
  return (h >>> 0) % 1e4 / 1e4;
}
var HOUSE_COLORS = [
  { id: "grifinoria", name: "Grifin\xF3ria", main: "#b0262c", trim: "#e8b53a", dark: "#701a21", mascot: "\u{1F981}" },
  { id: "sonserina", name: "Sonserina", main: "#1f7a45", trim: "#cdd6dd", dark: "#124a2b", mascot: "\u{1F40D}" },
  { id: "corvina", name: "Corvina", main: "#2d4f9e", trim: "#b9763a", dark: "#1b3068", mascot: "\u{1F985}" },
  { id: "lufalufa", name: "Lufa-Lufa", main: "#e3b021", trim: "#2a2a2e", dark: "#99710f", mascot: "\u{1F9A1}" }
];

// src/engine/avatar.ts
var AV_W = 44;
var AV_H = 68;
function defaultLook(house = -1) {
  return {
    skin: 0,
    hair: 0,
    hairColor: 1,
    top: 0,
    topColor: house >= 0 ? [0, 1, 2, 3][house] : 2,
    bottom: 0,
    bottomColor: 0,
    shoes: 0,
    acc: 0,
    house
  };
}

// src/data/items.ts
var items_exports = {};
__export(items_exports, {
  CARDS: () => CARDS,
  FURNITURE: () => FURNITURE,
  GOAL_POINTS: () => GOAL_POINTS,
  OUTFITS: () => OUTFITS,
  PETS: () => PETS,
  PET_IDS: () => PET_IDS,
  QUESTS: () => QUESTS,
  QUIZ: () => QUIZ,
  RARITY_COLOR: () => RARITY_COLOR,
  RARITY_WEIGHT: () => RARITY_WEIGHT,
  RECIPES: () => RECIPES,
  RIVALS: () => RIVALS,
  TOUR_LEGENDS: () => TOUR_LEGENDS,
  WANDS: () => WANDS,
  furnitureById: () => furnitureById,
  petById: () => petById,
  wandById: () => wandById
});
var WANDS = [
  {
    id: "aprendiz",
    name: "Varinha de Aprendiz",
    price: 0,
    desc: "Simples, leal e perfeita para quem est\xE1 come\xE7ando em Hogwarts.",
    hpBonus: 0,
    dmgMult: 1,
    timingBonus: 0,
    gestureBonus: 0
  },
  {
    id: "salgueiro",
    name: "Varinha de Salgueiro",
    price: 100,
    desc: "Flex\xEDvel e boa em curas. Afia o timing dos feiti\xE7os.",
    hpBonus: 10,
    dmgMult: 1.08,
    timingBonus: 0.04,
    gestureBonus: 4
  },
  {
    id: "fenix",
    name: "Varinha de F\xEAnix",
    price: 240,
    desc: "N\xFAcleo de pena de f\xEAnix: poderosa e cheia de personalidade.",
    hpBonus: 25,
    dmgMult: 1.2,
    timingBonus: 0.07,
    gestureBonus: 8
  },
  {
    id: "ancia",
    name: "Varinha de Anci\xE3",
    price: 480,
    desc: "A mais cobi\xE7ada do mundo. Dizem que ela escolhe o seu dono.",
    hpBonus: 40,
    dmgMult: 1.38,
    timingBonus: 0.11,
    gestureBonus: 13
  }
];
var OUTFITS = [
  {
    id: "quadribol",
    name: "Traje de Quadribol",
    desc: "Casaco vermelho e dourado para voar r\xE1pido.",
    price: 80,
    icon: "\u{1F9F9}",
    apply: { top: 3, topColor: 0, bottomColor: 0, shoes: 1 }
  },
  {
    id: "inverno",
    name: "Casaco de Inverno",
    desc: "Quentinho para os corredores gelados de Hogwarts.",
    price: 70,
    icon: "\u{1F9E3}",
    apply: { top: 3, topColor: 11, bottomColor: 1, shoes: 1 }
  },
  {
    id: "gala",
    name: "Traje de Gala",
    desc: "Elegante para o Baile de Inverno.",
    price: 95,
    icon: "\u{1F3A9}",
    apply: { top: 2, topColor: 6, bottomColor: 3, shoes: 0, acc: 0 }
  },
  {
    id: "trevas",
    name: "Manto das Trevas",
    desc: "Visual sombrio de quem conhece magias antigas.",
    price: 150,
    icon: "\u{1F40D}",
    apply: { top: 1, topColor: 8, bottomColor: 3, shoes: 0, acc: ACC.LONGBEARD | ACC.SCAR }
  }
];
var FURNITURE = [
  { id: "cadeira", name: "Cadeira de Madeira", desc: "Cadeira simples de carvalho.", price: 15, sprite: "cadeira", fw: 1, fh: 1, solid: true },
  { id: "poltrona", name: "Poltrona da Casa", desc: "Confort\xE1vel e com as cores da sua casa.", price: 45, sprite: "poltrona", fw: 1, fh: 1, solid: true, houseTint: true },
  { id: "mesa", name: "Mesa de Madeira", desc: "Uma mesa r\xFAstica de 2 lugares.", price: 30, sprite: "mesa", fw: 2, fh: 1, solid: true },
  { id: "banco", name: "Banco Comprido", desc: "Para acomodar os amigos no Sal\xE3o.", price: 35, sprite: "banco", fw: 3, fh: 1, solid: true },
  { id: "mesa_leitura", name: "Escrivaninha", desc: "Mesa com livro, tinteiro e vela.", price: 40, sprite: "mesa_leitura", fw: 2, fh: 1, solid: true },
  { id: "mesa_festa", name: "Mesa de Banquete", desc: "Banquete digno do Sal\xE3o Principal.", price: 130, sprite: "mesa_festa", fw: 3, fh: 2, solid: true },
  { id: "bau", name: "Ba\xFA Antigo", desc: "Guarda rel\xEDquias (ou meias).", price: 50, sprite: "bau", fw: 1, fh: 1, solid: true },
  { id: "estante", name: "Estante de Livros", desc: "Livros de feiti\xE7os e hist\xF3rias.", price: 60, sprite: "estante", fw: 1, fh: 1, solid: true },
  { id: "armario", name: "Arm\xE1rio de Carvalho", desc: "Arm\xE1rio alto com portas e puxadores dourados.", price: 55, sprite: "armario", fw: 1, fh: 1, solid: true },
  { id: "cama", name: "Cama da Casa", desc: "Cobertor nas cores da sua casa (3x2).", price: 90, sprite: "cama", fw: 3, fh: 2, solid: true, houseTint: true },
  { id: "caldeirao", name: "Caldeir\xE3o", desc: "Caldeir\xE3o borbulhante de po\xE7\xE3o verde.", price: 40, sprite: "caldeirao", fw: 1, fh: 1, solid: true },
  { id: "caldeirao_grande", name: "Caldeir\xE3o Gigante", desc: "Para po\xE7\xF5es em tamanho fam\xEDlia (3x2).", price: 150, sprite: "caldeirao_grande", fw: 3, fh: 2, solid: true },
  { id: "lareira", name: "Lareira", desc: "Aconchegante, com fogo sempre aceso (2x1).", price: 120, sprite: "lareira", fw: 2, fh: 1, solid: true },
  { id: "mandragora", name: "Mandr\xE1gora", desc: "Cuidado com o grito!", price: 25, sprite: "mandragora", fw: 1, fh: 1, solid: true },
  { id: "candelabro", name: "Candelabro Dourado", desc: "Tr\xEAs velas e luz tremulante.", price: 35, sprite: "candelabro", fw: 1, fh: 1, solid: true },
  { id: "trofeu", name: "Trof\xE9u da Casa", desc: "S\xEDmbolo de vit\xF3ria.", price: 65, sprite: "trofeu", fw: 1, fh: 1, solid: true },
  { id: "coruja", name: "Poleiro de Coruja", desc: "Uma coruja-correio sempre atenta.", price: 45, sprite: "coruja", fw: 1, fh: 1, solid: true },
  { id: "vassoura", name: "Suporte de Vassouras", desc: "Vassouras de varredura (e de voo).", price: 30, sprite: "vassoura", fw: 1, fh: 1, solid: true },
  { id: "pocao_mesa", name: "Mesa de Po\xE7\xF5es", desc: "Frascos coloridos e pergaminhos (2x1).", price: 45, sprite: "pocao_mesa", fw: 2, fh: 1, solid: true },
  { id: "fonte", name: "Fonte do P\xE1tio", desc: "Fonte de pedra com \xE1gua fresca (3x3).", price: 160, sprite: "fonte", fw: 3, fh: 3, solid: true },
  { id: "armadura", name: "Armadura Encantada", desc: "Dizem que ela anda \xE0 noite.", price: 80, sprite: "armadura", fw: 1, fh: 1, solid: true },
  { id: "planta", name: "Planta Vaso", desc: "Um toque de verde no ambiente.", price: 20, sprite: "planta", fw: 1, fh: 1, solid: true },
  { id: "tapete", name: "Tapete da Casa", desc: "Tapete 3x2 nas cores da sua casa.", price: 35, sprite: "tapete", fw: 3, fh: 2, solid: false, layer: "floor", houseTint: true },
  { id: "malas", name: "Malas de Viagem", desc: "Malas de um aluno rec\xE9m-chegado.", price: 15, sprite: "malas", fw: 1, fh: 1, solid: true }
];
function furnitureById(id) {
  return FURNITURE.find((f) => f.id === id) || FURNITURE[0];
}
function wandById(id) {
  return WANDS.find((w) => w.id === id) || WANDS[0];
}
function look(house, patch) {
  return { ...defaultLook(house), ...patch };
}
var CARDS = [
  {
    id: "harry",
    name: "Harry Potter",
    house: "Grifin\xF3ria",
    rarity: "lendaria",
    desc: "O Menino Que Sobreviveu. \xD3timo em quadribol e em confus\xF5es.",
    look: look(0, { hair: 1, hairColor: 0, acc: ACC.SCAR | ACC.GLASSES })
  },
  {
    id: "hermione",
    name: "Hermione Granger",
    house: "Grifin\xF3ria",
    rarity: "rara",
    desc: "A aluna mais brilhante de sua gera\xE7\xE3o. Livros, livros, livros!",
    look: look(0, { hair: 3, hairColor: 3, skin: 1 })
  },
  {
    id: "rony",
    name: "Rony Weasley",
    house: "Grifin\xF3ria",
    rarity: "comum",
    desc: "Melhor amigo leal e imbat\xEDvel no xadrez bruxo.",
    look: look(0, { hair: 0, hairColor: 4, top: 0, acc: ACC.SCARF })
  },
  {
    id: "dumbledore",
    name: "Alvo Dumbledore",
    house: "Hogwarts",
    rarity: "lendaria",
    desc: "Diretor de Hogwarts. Sua barba prateada \xE9 lend\xE1ria.",
    look: look(-1, { hair: 2, hairColor: 6, acc: ACC.LONGBEARD | ACC.GLASSES, top: 2, topColor: 4 })
  },
  {
    id: "snape",
    name: "Severo Snape",
    house: "Sonserina",
    rarity: "rara",
    desc: "Professor de Po\xE7\xF5es. N\xE3o sorria perto dele.",
    look: look(1, { hair: 2, hairColor: 0, top: 1, topColor: 8, bottomColor: 3 })
  },
  {
    id: "mcgonagall",
    name: "Minerva McGonagall",
    house: "Grifin\xF3ria",
    rarity: "rara",
    desc: "Professora de Transfigura\xE7\xE3o e chefe da Grifin\xF3ria.",
    look: look(0, { hair: 4, hairColor: 0, acc: ACC.GLASSES, top: 2, topColor: 1 })
  },
  {
    id: "hagrid",
    name: "R\xFAbeo Hagrid",
    house: "Hogwarts",
    rarity: "comum",
    desc: "Guarda-ca\xE7a. Adora criaturas perigosas e bolos.",
    look: look(-1, { hair: 3, hairColor: 1, skin: 2, acc: ACC.LONGBEARD, top: 3, topColor: 7 })
  },
  {
    id: "draco",
    name: "Draco Malfoy",
    house: "Sonserina",
    rarity: "comum",
    desc: "Orgulhoso herdeiro dos Malfoy. Cabelo loiro impec\xE1vel.",
    look: look(1, { hair: 7, hairColor: 5, top: 2, topColor: 1 })
  },
  {
    id: "luna",
    name: "Luna Lovegood",
    house: "Corvina",
    rarity: "rara",
    desc: "Sonhadora e exc\xEAntrica. Acredita em criaturas fant\xE1sticas.",
    look: look(2, { hair: 2, hairColor: 6, top: 0, topColor: 2 })
  },
  {
    id: "cedric",
    name: "Cedrico Diggory",
    house: "Lufa-Lufa",
    rarity: "comum",
    desc: "Campe\xE3o justo e corajoso de Lufa-Lufa.",
    look: look(3, { hair: 0, hairColor: 2, top: 2, topColor: 3 })
  },
  {
    id: "neville",
    name: "Neville Longbottom",
    house: "Grifin\xF3ria",
    rarity: "comum",
    desc: "Timido, mas com um cora\xE7\xE3o de le\xE3o.",
    look: look(0, { hair: 0, hairColor: 2, skin: 1, acc: ACC.GLASSES })
  },
  {
    id: "voldemort",
    name: "Lord Voldemort",
    house: "Sonserina",
    rarity: "lendaria",
    desc: "Aquele-Que-N\xE3o-Deve-Ser-Nomeado. Cuidado!",
    look: look(1, { hair: 5, hairColor: 0, skin: 0, top: 1, topColor: 8, bottomColor: 3 })
  }
];
var RARITY_WEIGHT = { comum: 70, rara: 24, lendaria: 6 };
var RARITY_COLOR = { comum: "#6f7a90", rara: "#2f6fd0", lendaria: "#d99a1e" };
var QUIZ = [
  { q: "Qual casa valoriza a ast\xFAcia e a ambi\xE7\xE3o?", opts: ["Grifin\xF3ria", "Sonserina", "Corvina", "Lufa-Lufa"], a: 1, why: "Sonserina j\xE1 formou grandes bruxos ambiciosos." },
  { q: "Quem \xE9 o diretor de Hogwarts?", opts: ["Severo Snape", "Alvo Dumbledore", "Filius Flitwick", "R\xFAbeo Hagrid"], a: 1, why: "Dumbledore dirige a escola h\xE1 d\xE9cadas." },
  { q: "Qual feiti\xE7o desarma o oponente?", opts: ["Expelliarmus", "Lumos", "Episkey", "Alohomora"], a: 0, why: "Expelliarmus! O feiti\xE7o de desarmamento." },
  { q: "Qual criatura guarda a c\xE2mara de po\xE7\xF5es e \xE9 um r\xE9ptil gigante?", opts: ["Basilisco", "Hipogrifo", "Acrom\xE2ntula", "Drag\xE3o H\xFAngaro"], a: 0, why: "O basilisco vive na C\xE2mara Secreta." },
  { q: "Qual \xE9 a plataforma do Expresso de Hogwarts?", opts: ["9", "9 e 3/4", "10 e 1/2", "13"], a: 1, why: "Plataforma 9\xBE, atravessando a barreira!" },
  { q: "Quem \xE9 o professor de Po\xE7\xF5es?", opts: ["Flitwick", "Snape", "Quirrell", "Slughorn"], a: 1, why: "Severo Snape leciona Po\xE7\xF5es nas masmorras." },
  { q: "Em que posi\xE7\xE3o Harry joga no quadribol?", opts: ["Batedor", "Apanhador", "Goleiro", "Artilheiro"], a: 1, why: "Ele \xE9 o Apanhador da Grifin\xF3ria." },
  { q: "O que \xE9 um Niffler?", opts: ["Uma coruja", "Um animal que atrai objetos brilhantes", "Um doce", "Um feiti\xE7o"], a: 1, why: "Nifflers adoram tudo que brilha." },
  { q: "Qual dessas \xE9 uma das Rel\xEDquias da Morte?", opts: ["A Pedra da Lua", "A Capa da Invisibilidade", "O Espelho de Ojesed", "A Chave de Salom\xE3o"], a: 1, why: "Capa, Pedra e Varinha: as Rel\xEDquias da Morte." },
  { q: "Qual \xE9 o nome do banco dos bruxos no Beco Diagonal?", opts: ["Gringotes", "Gringotts & Cia", "Banco de Gringotes", "Todos acima, ora!"], a: 3, why: "Gringotes! Guardado por duendes." },
  { q: "O que acontece ao usar um Feiti\xE7o do Patrono?", opts: ["Cria um cervo prateado", "Abre portas", "Cura feridas", "Faz chover"], a: 0, why: "O Patrono assume a forma de um animal prateado." },
  { q: "Qual casa tem o le\xE3o como mascote?", opts: ["Corvina", "Lufa-Lufa", "Grifin\xF3ria", "Sonserina"], a: 2, why: "Grifin\xF3ria, cujo le\xE3o representa a coragem." }
];
var RECIPES = [
  {
    id: "cura",
    name: "Po\xE7\xE3o de Cura",
    desc: "Restaura a sa\xFAde e levanta o \xE2nimo. Receita simples.",
    color: "#e85a5a",
    ingredients: ["Semente de Ab\xF3bora", "Beijo de Fada", "Cogumelo Seco"],
    decoys: ["Olho de Salamandra", "P\xF3 de Estrela", "Raiz de Mandr\xE1gora"],
    stirs: 2,
    heat: [0.4, 0.66],
    mult: 1
  },
  {
    id: "polissuco",
    name: "Po\xE7\xE3o Polissuco",
    desc: "Transforma quem bebe em outra pessoa. Exige cuidado.",
    color: "#b66be0",
    ingredients: ["Sanguessuga", "Casco de Crisop\xF3dio", "Cabelo de Polissuco"],
    decoys: ["Pena de Coruja", "L\xE1grima de F\xEAnix", "Cera de Abelha"],
    stirs: 3,
    heat: [0.24, 0.44],
    mult: 1.5
  },
  {
    id: "felix",
    name: "Felix Felicis",
    desc: "Sorte l\xEDquida! A po\xE7\xE3o mais dif\xEDcil da aula.",
    color: "#e8c04a",
    ingredients: ["Trevo de Ouro", "Orvalho da Manh\xE3", "Pena de F\xEAnix"],
    decoys: ["Casca de Ovo", "Sal de Cozinha", "Folha de Louro"],
    stirs: 4,
    heat: [0.56, 0.71],
    mult: 2.2
  }
];
var QUESTS = [
  { title: "Bem-vindo a Hogwarts", desc: "Visite 2 lugares diferentes de Hogwarts.", metric: "visits", count: 2, gold: 30, points: 5 },
  { title: "Primeiro Feiti\xE7o", desc: "Complete um desafio de Feiti\xE7os na Torre.", metric: "spellsDone", count: 1, gold: 25, points: 8 },
  { title: "Aula de Po\xE7\xF5es", desc: "Prepare uma po\xE7\xE3o com o Professor Snape.", metric: "potionsBrewed", count: 1, gold: 25, points: 8 },
  { title: "Duelo de Aprendiz", desc: "Ven\xE7a um duelo no Clube de Duelos.", metric: "duelWins", count: 1, gold: 35, points: 10 },
  { title: "Dicion\xE1rio do Beco", desc: "Compre qualquer item no Beco Diagonal.", metric: "purchases", count: 1, gold: 20, points: 5 },
  { title: "Dono da Casa", desc: "Coloque um m\xF3vel na sua Sala Comunal.", metric: "placedTotal", count: 1, gold: 30, points: 8 },
  { title: "Sapos de Chocolate", desc: "Abra 2 sapos de chocolate.", metric: "frogsOpened", count: 2, gold: 20, points: 6 },
  { title: "Olho de Lince", desc: "Acerte 4 perguntas no quiz da Biblioteca.", metric: "quizCorrect", count: 4, gold: 30, points: 8 },
  { title: "Apanhador de Pomos", desc: "Pegue 3 pomos de ouro no Quadribol.", metric: "snitchesCaught", count: 3, gold: 40, points: 12 },
  { title: "Lenda de Hogwarts", desc: "Ven\xE7a mais 2 duelos para provar seu valor.", metric: "duelWins", count: 2, gold: 80, points: 15 }
];
var RIVALS = [
  {
    name: "Draco Malfoy",
    title: "Rival de Primeiro Ano",
    hp: 55,
    dmg: 7,
    taunt: "Acha que consegue me vencer? Que piada!",
    look: look(1, { hair: 7, hairColor: 5, top: 2, topColor: 1 })
  },
  {
    name: "Cedrico Diggory",
    title: "Campe\xE3o de Lufa-Lufa",
    hp: 78,
    dmg: 9,
    taunt: "Boa sorte! Vou dar o meu melhor.",
    look: look(3, { hair: 0, hairColor: 2, top: 2, topColor: 3 })
  },
  {
    name: "Severo Snape",
    title: "Mestre de Po\xE7\xF5es",
    hp: 100,
    dmg: 11,
    taunt: "Trolls n\xE3o passariam nesta disciplina.",
    look: look(1, { hair: 2, hairColor: 0, top: 1, topColor: 8, bottomColor: 3 })
  },
  {
    name: "Lord Voldemort",
    title: "Aquele-Que-N\xE3o-Deve-Ser-Nomeado",
    hp: 126,
    dmg: 13,
    taunt: "Avada... quer dizer, vamos duelar!",
    look: look(1, { hair: 5, hairColor: 0, skin: 0, top: 1, topColor: 8, bottomColor: 3 })
  }
];
var PETS = [
  { id: "coruja", name: "Coruja", desc: "Coruja-correio que adora planar atr\xE1s do seu bruxo.", price: 55, icon: "\u{1F989}" },
  { id: "gato", name: "Gato", desc: "Um gato curioso que segue voc\xEA por toda Hogwarts.", price: 40, icon: "\u{1F431}" },
  { id: "sapo", name: "Sapo", desc: "Sapinho saltitante (n\xE3o \xE9 de chocolate!).", price: 30, icon: "\u{1F438}" },
  { id: "rato", name: "Rato", desc: "Ratinho esperto e ligeiro. N\xE3o \xE9 o Perebas!", price: 35, icon: "\u{1F42D}" }
];
var PET_IDS = PETS.map((p2) => p2.id);
function petById(id) {
  return PETS.find((p2) => p2.id === id) || null;
}
var TOUR_LEGENDS = [
  { name: "Alvo Dumbledore", pts: 900, look: look(-1, { hair: 2, hairColor: 6, acc: ACC.LONGBEARD | ACC.GLASSES, top: 2, topColor: 4 }) },
  { name: "Severo Snape", pts: 720, look: look(1, { hair: 2, hairColor: 0, top: 1, topColor: 8, bottomColor: 3 }) },
  { name: "Cedrico Diggory", pts: 560, look: look(3, { hair: 0, hairColor: 2, top: 2, topColor: 3 }) },
  { name: "Draco Malfoy", pts: 380, look: look(1, { hair: 7, hairColor: 5, top: 2, topColor: 1 }) }
];
var GOAL_POINTS = 300;

// src/data/npcs.ts
var npcs_exports = {};
__export(npcs_exports, {
  NPCS: () => NPCS,
  STUDENT_PREFIX: () => STUDENT_PREFIX
});
function mk(house, patch) {
  return { ...defaultLook(house), ...patch };
}
var NPCS = {
  // ---------------------------------------------------------- SALAO PRINCIPAL
  dumbledore: {
    name: "Alvo Dumbledore",
    role: "Diretor de Hogwarts",
    look: mk(-1, { hair: 2, hairColor: 6, acc: ACC.LONGBEARD | ACC.GLASSES, top: 2, topColor: 4, skin: 0 }),
    lines: [
      "Bem-vindo ao Clube de Duelos de Hogwarts! Aqui os alunos resolvem diferen\xE7as com feiti\xE7os... e bom humor.",
      "Os duelos s\xE3o por turnos: escolha um feiti\xE7o, pare o marcador na zona dourada e observe o que o rival pretende fazer.",
      "Cada advers\xE1rio vencido abre caminho para um rival mais forte. Voc\xEA est\xE1 pronto?"
    ],
    ambient: ["A felicidade pode ser encontrada at\xE9 nos momentos mais sombrios...", "N\xE3o s\xE3o nossas habilidades que mostram quem realmente somos."],
    action: "duel",
    actionLabel: "Entrar em Duelo"
  },
  mcgonagall: {
    name: "Minerva McGonagall",
    role: "Chefe da Grifin\xF3ria",
    look: mk(0, { hair: 4, hairColor: 0, acc: ACC.GLASSES, top: 2, topColor: 1, skin: 0 }),
    lines: [
      "A Ta\xE7a das Casas \xE9 disputada durante todo o trimestre. Cada atividade em Hogwarts rende pontos para a sua casa!",
      "As casas rivais tamb\xE9m pontuam \u2014 fique de olho no placar na parede. A primeira casa a alcan\xE7ar 300 pontos vence o trimestre.",
      "O vencedor leva 200 gale\xF5es e um trof\xE9u para decorar a Sala Comunal."
    ],
    ambient: ["Sil\xEAncio nos corredores!", "Pontualidade \xE9 essencial em Hogwarts."],
    action: "cup",
    actionLabel: "Ver Ta\xE7a das Casas"
  },
  aluno_salao_1: {
    name: "Nina Fonseca",
    role: "Aluna da Corvina",
    look: mk(2, { hair: 3, hairColor: 3, skin: 2, top: 0, acc: ACC.SCARF }),
    lines: ["Voc\xEA viu o placar das casas? A rivalidade est\xE1 acirrada neste trimestre!", "Dizem que o Professor Dumbledore organiza duelos ali no canto do Sal\xE3o."],
    ambient: ["O jantar est\xE1 quase pronto!", "Voc\xEA j\xE1 visitou o Beco Diagonal?"]
  },
  aluno_salao_2: {
    name: "T\xE9o Valente",
    role: "Aluno da Lufa-Lufa",
    look: mk(3, { hair: 1, hairColor: 4, skin: 1, top: 2, acc: 0 }),
    lines: ["Sabe qual \xE9 o segredo do Sal\xE3o Principal? O teto \xE9 encantado e mostra o c\xE9u!", "Eu treino quadribol todo dia no campo. Um dia serei Apanhador!"],
    ambient: ["Algu\xE9m viu minha varinha?", "Vamos jogar quadribol depois!"]
  },
  // ---------------------------------------------------------- PATIO
  filch: {
    name: "Argus Filch",
    role: "Zelador de Hogwarts",
    look: mk(-1, { hair: 5, hairColor: 7, skin: 0, top: 3, topColor: 7, bottomColor: 2, acc: 0 }),
    lines: ["Nada de correr no P\xE1tio! E nada de magia fora do hor\xE1rio, ouviu bem?", "Se eu pegar algu\xE9m fazendo travessuras depois do toque de recolher..."],
    ambient: ["Quem sujou esse ch\xE3o de novo?!", "Gato, cad\xEA voc\xEA?"]
  },
  fred_patio: {
    name: "Fred Weasley",
    role: "Inventor de Travessuras",
    look: mk(0, { hair: 1, hairColor: 4, skin: 0, top: 0, topColor: 10, acc: ACC.SCARF }),
    lines: [
      "Oi! O Beco Diagonal fica pelo Floo do Sal\xE3o Principal. L\xE1 tem varinhas, roupas e sapos de chocolate!",
      "Dica: compre m\xF3veis no Cat\xE1logo e decore a sua Sala Comunal. A minha j\xE1 tem tr\xEAs caldeir\xF5es!",
      "Ah, e n\xE3o conte pro Filch, mas... os quadros da parede vivem cochichando."
    ],
    ambient: ["Isso vai ser divertido!", "Gale\xF5es voam longe!"]
  },
  aluno_patio_1: {
    name: "Rony Weasley",
    role: "Aluno da Grifin\xF3ria",
    look: mk(0, { hair: 0, hairColor: 4, skin: 0, top: 0, acc: ACC.SCARF }),
    lines: ["Sapos de chocolate! Eu s\xF3 preciso da carta do Dumbledore para completar a cole\xE7\xE3o...", "Cuidado com as escadas da Torre: elas mudam de lugar!"],
    ambient: ["Algu\xE9m tem um sapo de chocolate sobrando?", "Vai ter jogo de quadribol hoje?"]
  },
  aluno_patio_2: {
    name: "Luna Lovegood",
    role: "Aluna da Corvina",
    look: mk(2, { hair: 2, hairColor: 6, skin: 0, top: 0 }),
    lines: ["Os Narguiles est\xE3o agitados hoje... ou ser\xE1 fome?", "A fonte do P\xE1tio faz um barulho bonito quando ningu\xE9m est\xE1 olhando."],
    ambient: ["Voc\xEA acredita em Crupt\xF3podes?", "Que dia lindo para procurar criaturas raras."]
  },
  // ---------------------------------------------------------- MASMORRAS
  snape: {
    name: "Severo Snape",
    role: "Professor de Po\xE7\xF5es",
    look: mk(1, { hair: 2, hairColor: 0, skin: 0, top: 1, topColor: 8, bottomColor: 3, shoes: 0 }),
    lines: [
      "Sil\xEAncio nas masmorras! Aqui n\xE3o h\xE1 lugar para borr\xF5es nem para desculpas.",
      "Prepare a po\xE7\xE3o seguindo tr\xEAs passos: adicione os ingredientes na ordem, mexa no caldeir\xE3o e controle o fogo.",
      "Escolha a receita com sabedoria. Felix Felicis n\xE3o \xE9 para amadores."
    ],
    ambient: ["Mexa devagar...", "O caldeir\xE3o n\xE3o vai ferver sozinho."],
    action: "potions",
    actionLabel: "Preparar Po\xE7\xE3o"
  },
  aluno_masmorras_1: {
    name: "Quim Borralho",
    role: "Aluno da Sonserina",
    look: mk(1, { hair: 0, hairColor: 1, skin: 3, top: 2, acc: 0 }),
    lines: ["Snape assusta, mas as po\xE7\xF5es d\xE3o gale\xF5es e pontos que \xE9 uma beleza.", "Cuidado para n\xE3o deixar o caldeir\xE3o ferver demais!"],
    ambient: ["Minha po\xE7\xE3o est\xE1 borbulhando demais...", "Cheiro de enxofre de novo."]
  },
  // ---------------------------------------------------------- TORRE
  flitwick: {
    name: "Filius Flitwick",
    role: "Professor de Feiti\xE7os",
    look: mk(2, { hair: 0, hairColor: 6, skin: 0, top: 2, topColor: 5, acc: 0 }),
    lines: [
      "Um feiti\xE7o n\xE3o \xE9 s\xF3 palavra: \xE9 movimento preciso da varinha!",
      "Trace o caminho pontilhado com o dedo ou o mouse, sem pressa. Feiti\xE7os mais dif\xEDceis exigem mais capricho.",
      "Passe de 80% de precis\xE3o para dominar o feiti\xE7o!"
    ],
    ambient: ["Wingardium Leviosa!", "Swish and flick!"],
    action: "spells",
    actionLabel: "Praticar Feiti\xE7os"
  },
  aluno_torre_1: {
    name: "Iara Vasconcelos",
    role: "Aluna da Corvina",
    look: mk(2, { hair: 7, hairColor: 0, skin: 2, top: 0, acc: ACC.SCARF }),
    lines: ["Visualize a magia antes de tra\xE7ar. Funciona comigo!", "A vista da Torre \xE9 linda, mas o vento bagun\xE7a o cabelo."],
    ambient: ["Lumos! ...Ops, apagou.", "Preciso treinar mais Wingardium Leviosa."]
  },
  // ---------------------------------------------------------- BIBLIOTECA
  pince: {
    name: "Madame Pince",
    role: "Bibliotec\xE1ria",
    look: mk(-1, { hair: 4, hairColor: 7, skin: 0, top: 2, topColor: 1, acc: ACC.GLASSES }),
    lines: [
      "Psiu! Nada de barulho na Biblioteca. Se quiser testar seus conhecimentos, responda ao meu quiz.",
      "S\xE3o 5 perguntas sobre o mundo bruxo. Cada acerto rende gale\xF5es e pontos para a sua casa.",
      "E devolva os livros no prazo!"
    ],
    ambient: ["Sil\xEAncio, por favor!", "Livros n\xE3o s\xE3o travesseiros."],
    action: "quiz",
    actionLabel: "Responder Quiz"
  },
  aluno_biblioteca_1: {
    name: "Davi Nobre",
    role: "Aluno da Grifin\xF3ria",
    look: mk(0, { hair: 7, hairColor: 2, skin: 1, top: 0, acc: ACC.GLASSES }),
    lines: ["Estudar aqui \xE9 \xF3timo, s\xF3 n\xE3o pode espirrar.", 'J\xE1 leu "Hist\xF3ria de Hogwarts"? Tem umas partes bem malucas.'],
    ambient: ["Hmm, interessante...", "Preciso terminar este cap\xEDtulo."]
  },
  aluno_biblioteca_2: {
    name: "Sofia Lemos",
    role: "Aluna da Lufa-Lufa",
    look: mk(3, { hair: 2, hairColor: 4, skin: 3, top: 0, acc: 0 }),
    lines: ["O quiz da Madame Pince \xE9 bem mais f\xE1cil do que parece.", "Quando eu crescer, quero ser quebra-cabe\xE7as no Minist\xE9rio."],
    ambient: ["Zzz... n\xE3o estava dormindo!", "S\xF3 mais um livro..."]
  },
  // ---------------------------------------------------------- QUADRIBOL
  hooch: {
    name: "Madame Hooch",
    role: "\xC1rbitra de Quadribol",
    look: mk(-1, { hair: 0, hairColor: 6, skin: 1, top: 3, topColor: 0, bottomColor: 2, acc: 0 }),
    lines: [
      "Bem-vindo ao campo! O objetivo \xE9 simples: voe e pegue o pomo de ouro.",
      "Arraste na tela para pilotar a vassoura. Desvie dos bala\xE7os \u2014 voc\xEA tem tr\xEAs vidas \u2014 e capture o m\xE1ximo de pomos em 30 segundos.",
      "Cada pomo vale gale\xF5es e pontos para a sua casa. Nada de dormir no cabo de vassoura!"
    ],
    ambient: ["Vassouras prontas?", "Olho no pomo!"],
    action: "quidditch",
    actionLabel: "Jogar Quadribol"
  },
  aluno_quadribol_1: {
    name: "Gina Weasley",
    role: "Apanhadora Reserva",
    look: mk(0, { hair: 2, hairColor: 4, skin: 0, top: 0, topColor: 0, acc: 0 }),
    lines: ["O pomo \xE9 r\xE1pido, mas voc\xEA se acostuma. Eu peguei cinco na \xFAltima partida!", "Os bala\xE7os v\xEAm em linha reta. Desvie para o lado!"],
    ambient: ["Vai, pomo, vai!", "Boa sorte no voo!"]
  },
  // ---------------------------------------------------------- BECO DIAGONAL
  ollivander: {
    name: "Sr. Olivaras",
    role: "Fabricante de Varinhas",
    look: mk(-1, { hair: 2, hairColor: 6, skin: 0, top: 2, topColor: 7, acc: ACC.LONGBEARD | ACC.GLASSES }),
    lines: [
      "A varinha escolhe o bruxo, meu jovem. Qual delas est\xE1 chamando voc\xEA?",
      "Varinhas melhores aumentam seus pontos de vida, o dano dos feiti\xE7os, a zona de timing e a toler\xE2ncia dos gestos.",
      "Escolha com calma. E lembre-se: a varinha fica equipada assim que voc\xEA comprar."
    ],
    ambient: ["Varinhas de salgueiro, rec\xE9m-chegadas...", "Curioso... muito curioso."],
    action: "shop_wands",
    actionLabel: "Ver Varinhas"
  },
  malkin: {
    name: "Madame Malkin",
    role: "Alfaiate do Beco Diagonal",
    look: mk(-1, { hair: 4, hairColor: 2, skin: 1, top: 2, topColor: 6, acc: 0 }),
    lines: [
      "Bem-vindo \xE0 loja! Tenho trajes para todas as ocasi\xF5es: quadribol, baile, inverno e at\xE9 para quem gosta de um visual mais... sombrio.",
      "As roupas compradas ficam dispon\xEDveis no seu Arm\xE1rio para sempre. Experimente \xE0 vontade!"
    ],
    ambient: ["O caimento ficou perfeito!", "Seda de acrom\xE2ntula? Tenho sim!"],
    action: "shop_outfits",
    actionLabel: "Ver Roupas"
  },
  florean: {
    name: "Florean Fortescue",
    role: "Sorveteiro e Vendedor de Doces",
    look: mk(-1, { hair: 1, hairColor: 1, skin: 1, top: 3, topColor: 9, acc: ACC.HAT }),
    lines: [
      "Sapos de chocolate fresquinhos! Cada sapo vem com uma carta de bruxo famoso para colecionar.",
      "S\xE3o 12 cartas no total. Cartas repetidas viram 10 gale\xF5es, e quem completar a cole\xE7\xE3o leva 300 gale\xF5es de b\xF4nus!"
    ],
    ambient: ["Sapos de chocolate quentinhos!", "Experimente o sorvete de creme de ab\xF3bora!"],
    action: "shop_frogs",
    actionLabel: "Comprar Sapos de Chocolate"
  },
  aluno_beco_1: {
    name: "Hermione Granger",
    role: "Aluna da Grifin\xF3ria",
    look: mk(0, { hair: 3, hairColor: 3, skin: 1, top: 0, acc: 0 }),
    lines: ["Antes de comprar qualquer coisa, leia a descri\xE7\xE3o! Cada item ajuda de um jeito diferente.", "A cole\xE7\xE3o de cartas tem 12 bruxos. J\xE1 tenho quase todas!"],
    ambient: ['Voc\xEA j\xE1 leu "Feiti\xE7os e Defesa"?', "A v\xEDrgula muda tudo!"]
  },
  aluno_beco_2: {
    name: "Neville Longbottom",
    role: "Aluno da Grifin\xF3ria",
    look: mk(0, { hair: 0, hairColor: 2, skin: 1, top: 0, acc: ACC.GLASSES }),
    lines: ["Eu perdi minha lista de materiais... de novo. Voc\xEA sabe onde fica a loja de varinhas?", "Dizem que a varinha de salgueiro \xE9 \xF3tima para quem est\xE1 come\xE7ando."],
    ambient: ["Onde ser\xE1 que deixei meu sapo?", "Com licen\xE7a, preciso passar!"]
  },
  colega_comunal: {
    name: "Colega de Casa",
    role: "Morador da Sala Comunal",
    look: (h) => mk(h, { hair: 1, hairColor: 2, skin: 1, top: 0, acc: h === 1 ? 0 : ACC.SCARF }),
    lines: [
      "Adoro a nossa Sala Comunal! Use o Cat\xE1logo para comprar m\xF3veis e o Invent\xE1rio para coloc\xE1-los aqui.",
      'Clique em "Arrumar" para guardar um m\xF3vel que voc\xEA j\xE1 colocou. Assim d\xE1 para decorar e redecorar sempre!',
      "Cada m\xF3vel colocado aqui conta para as miss\xF5es do Di\xE1rio."
    ],
    ambient: ["A lareira est\xE1 uma beleza hoje.", "Essa poltrona \xE9 muito confort\xE1vel."]
  }
};
var STUDENT_PREFIX = "aluno_";

// src/bus.ts
var handlers = /* @__PURE__ */ new Map();
var bus = {
  on(event, fn) {
    const arr = handlers.get(event) || [];
    arr.push(fn);
    handlers.set(event, arr);
  },
  off(event, fn) {
    const arr = handlers.get(event);
    if (!arr) return;
    const i = arr.indexOf(fn);
    if (i >= 0) arr.splice(i, 1);
  },
  emit(event, data) {
    const arr = handlers.get(event);
    if (!arr) return;
    for (const fn of arr.slice()) fn(data);
  }
};

// src/engine/audio.ts
var AudioSys = class {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.muted = false;
    this.musicTimer = null;
    this.nextNote = 0;
    this.step = 0;
    this.musicOn = false;
    // ---- Musica: harpa em Lá menor, 16 compassos com variacao -----------------
    this.bass = [45, 41, 48, 43, 45, 41, 43, 40, 45, 41, 48, 43, 50, 48, 43, 40];
    this.chords = {
      45: [57, 60, 64],
      // Am
      41: [53, 57, 60],
      // F
      48: [60, 64, 67],
      // C
      43: [55, 59, 62],
      // G
      50: [62, 66, 69],
      // Dm
      40: [52, 55, 59]
      // Em
    };
  }
  /** Deve ser chamado apos um gesto do usuario (politica de autoplay). */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") void this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.16;
      this.musicGain.connect(this.master);
      this.nextNote = this.ctx.currentTime + 0.1;
      this.musicTimer = window.setInterval(() => this.schedule(), 90);
    } catch {
      this.ctx = null;
    }
  }
  setMuted(m) {
    this.muted = m;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(m ? 0 : 0.5, this.ctx.currentTime, 0.03);
    }
  }
  tone(freq, dur, type, vol, slideTo, delay = 0, dest) {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== void 0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(1e-4, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(2e-4, vol), t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(1e-4, t0 + dur);
    osc.connect(g);
    g.connect(dest || this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }
  noise(dur, vol, filterFreq = 1200, delay = 0) {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = filterFreq;
    f.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start(t0);
  }
  sfx(name) {
    if (!this.ctx || this.muted) return;
    switch (name) {
      case "click":
        this.tone(660, 0.06, "square", 0.12, 440);
        break;
      case "open":
        this.tone(392, 0.09, "triangle", 0.2);
        this.tone(587, 0.12, "triangle", 0.2, void 0, 0.07);
        break;
      case "close":
        this.tone(440, 0.09, "triangle", 0.18, 294);
        break;
      case "coin":
        this.tone(988, 0.08, "square", 0.12);
        this.tone(1319, 0.18, "square", 0.12, void 0, 0.07);
        break;
      case "error":
        this.tone(196, 0.16, "sawtooth", 0.14, 147);
        break;
      case "step":
        this.noise(0.045, 0.1, 500 + Math.random() * 300);
        break;
      case "sparkle":
        this.tone(1319, 0.1, "sine", 0.18);
        this.tone(1760, 0.12, "sine", 0.16, void 0, 0.06);
        this.tone(2637, 0.16, "sine", 0.13, void 0, 0.12);
        break;
      case "hit":
        this.noise(0.14, 0.4, 700);
        this.tone(160, 0.16, "square", 0.2, 70);
        break;
      case "heal":
        [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.16, "sine", 0.18, void 0, i * 0.07));
        break;
      case "shield":
        this.tone(330, 0.22, "triangle", 0.22, 660);
        break;
      case "win":
        [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.22, "square", 0.13, void 0, i * 0.1));
        break;
      case "lose":
        [392, 349, 311, 262].forEach((f, i) => this.tone(f, 0.24, "triangle", 0.2, void 0, i * 0.14));
        break;
      case "bubble":
        this.tone(880, 0.05, "sine", 0.12, 1320);
        break;
      case "stir":
        this.noise(0.16, 0.12, 380);
        break;
      case "catch":
        this.tone(784, 0.09, "square", 0.16);
        this.tone(1175, 0.16, "square", 0.16, void 0, 0.08);
        this.tone(1568, 0.2, "sine", 0.14, void 0, 0.16);
        break;
      case "floo":
        this.noise(0.4, 0.25, 900);
        this.tone(300, 0.4, "sine", 0.18, 1200);
        break;
      case "magic":
        this.tone(660, 0.12, "sine", 0.16, 1320);
        this.tone(990, 0.16, "triangle", 0.12, 1980, 0.06);
        break;
      case "buzz":
        this.tone(110, 0.25, "sawtooth", 0.18, 90);
        break;
      case "flip":
        this.noise(0.08, 0.2, 2400);
        this.tone(440, 0.06, "triangle", 0.12, 880);
        break;
    }
  }
  midi(n) {
    return 440 * Math.pow(2, (n - 69) / 12);
  }
  setMusic(on) {
    this.musicOn = on;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(on ? 0.16 : 0, this.ctx.currentTime, 0.2);
    }
  }
  schedule() {
    const ctx = this.ctx;
    if (!ctx || !this.musicGain || !this.musicOn) return;
    const sixteenth = 0.2;
    while (this.nextNote < ctx.currentTime + 0.35) {
      const s = this.step;
      const bar = Math.floor(s / 16) % 16;
      const pos = s % 16;
      const root = this.bass[bar];
      const chord = this.chords[root] || [57, 60, 64];
      const delay = Math.max(0, this.nextNote - ctx.currentTime);
      if (pos % 8 === 0) this.tone(this.midi(root), 1.4, "triangle", 0.32, void 0, delay, this.musicGain);
      if (pos % 8 === 4) this.tone(this.midi(root + 7), 1.1, "triangle", 0.2, void 0, delay, this.musicGain);
      const pat = [0, 1, 2, 1, 0, 2, 1, 2, 0, 1, 2, 1, 0, 1, 2, 1];
      const note = chord[pat[pos] % 3] + (pos % 8 === 6 ? 12 : 0);
      this.tone(this.midi(note), 0.5, "sine", 0.22, void 0, delay, this.musicGain);
      this.tone(this.midi(note + 12), 0.25, "sine", 0.07, void 0, delay, this.musicGain);
      const mel = [76, -1, -1, 74, -1, 72, -1, -1, -1, 71, -1, -1, 72, -1, -1, 69];
      const m = mel[pos];
      if (m > 0) this.tone(this.midi(m), 0.7, "triangle", 0.16, void 0, delay, this.musicGain);
      this.nextNote += sixteenth;
      this.step = (this.step + 1) % (16 * 16);
    }
  }
};
var audio = new AudioSys();

// src/state.ts
var STORAGE_KEY = "hogwarts-hotel-save-v1";
var SAVE_VERSION = 2;
var FROG_PRICE = 30;
var SEASON_MS = 7 * 24 * 60 * 60 * 1e3;
function emptyStats() {
  return {
    visits: 0,
    chatsSent: 0,
    spellsDone: 0,
    potionsBrewed: 0,
    duelWins: 0,
    purchases: 0,
    placedTotal: 0,
    frogsOpened: 0,
    quizCorrect: 0,
    snitchesCaught: 0,
    cardsNew: 0,
    housePointsEarned: 0
  };
}
function freshSave() {
  return {
    v: SAVE_VERSION,
    name: "",
    house: 0,
    look: defaultLook(0),
    galleons: 40,
    wand: "aprendiz",
    wands: ["aprendiz"],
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
    room: "salao",
    pos: [6, 4],
    pet: "",
    ownedPets: [],
    onlineUrl: "",
    seasonStart: Date.now(),
    seasonNumber: 1,
    seasonPoints: [0, 0, 0, 0],
    seasonHistory: []
  };
}
var save = freshSave();
var cupTimer = 0;
function hasSave() {
  try {
    return localStorage.getItem(STORAGE_KEY) !== null;
  } catch {
    return false;
  }
}
function loadSave() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    if (!data || typeof data.name !== "string" || !data.look) return false;
    const base = freshSave();
    const flags = { ...data.flags || {} };
    const oldSave = (data.v || 1) < SAVE_VERSION;
    if (oldSave && flags.tutorialDone === void 0) flags.tutorialDone = 1;
    const ownedPets = Array.isArray(data.ownedPets) ? data.ownedPets.filter((id) => typeof id === "string" && PETS.some((p2) => p2.id === id)) : [];
    const seasonHistory = Array.isArray(data.seasonHistory) ? data.seasonHistory.filter((r) => r && typeof r.season === "number" && r.house >= 0 && r.house < 4 && Array.isArray(r.points) && r.points.length === 4).slice(-12) : [];
    save = {
      ...base,
      ...data,
      v: SAVE_VERSION,
      look: { ...base.look, ...data.look },
      stats: { ...base.stats, ...data.stats || {} },
      flags,
      housePoints: Array.isArray(data.housePoints) && data.housePoints.length === 4 ? data.housePoints : [0, 0, 0, 0],
      wands: Array.isArray(data.wands) && data.wands.length ? data.wands : ["aprendiz"],
      ownedOutfits: Array.isArray(data.ownedOutfits) ? data.ownedOutfits : [],
      placed: Array.isArray(data.placed) ? data.placed : [],
      inventory: data.inventory || {},
      cardCounts: data.cardCounts || {},
      pet: typeof data.pet === "string" && ownedPets.includes(data.pet) ? data.pet : "",
      ownedPets,
      onlineUrl: typeof data.onlineUrl === "string" ? data.onlineUrl : "",
      seasonStart: typeof data.seasonStart === "number" && data.seasonStart > 0 ? data.seasonStart : Date.now(),
      seasonNumber: typeof data.seasonNumber === "number" && data.seasonNumber >= 1 ? Math.floor(data.seasonNumber) : 1,
      seasonPoints: Array.isArray(data.seasonPoints) && data.seasonPoints.length === 4 ? data.seasonPoints.map((n) => typeof n === "number" && n >= 0 ? n : 0) : [0, 0, 0, 0],
      seasonHistory
    };
    audio.muted = !!save.muted;
    cupTimer = 0;
    return true;
  } catch {
    return false;
  }
}
function saveGame() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
  }
}
function wipeSave() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
  }
}
function newGame(name, houseIdx, look2) {
  save = freshSave();
  save.name = name.trim().slice(0, 16) || "Aluno";
  save.house = houseIdx;
  save.look = { ...look2, house: houseIdx };
  saveGame();
}
function playerHouse() {
  return save.house;
}
function wand() {
  return wandById(save.wand);
}
function questCurrent() {
  return save.questIndex < QUESTS.length ? QUESTS[save.questIndex] : null;
}
function questProgress() {
  const q = questCurrent();
  if (!q) return 0;
  return Math.max(0, Math.min(q.count, save.stats[q.metric] - save.questBase));
}
function track(metric, n = 1) {
  save.stats[metric] = (save.stats[metric] || 0) + n;
  const q = questCurrent();
  if (q && q.metric === metric && save.stats[metric] - save.questBase >= q.count) {
    completeQuest();
  }
  saveGame();
  bus.emit("hud");
}
function completeQuest() {
  const qi = save.questIndex;
  if (qi >= QUESTS.length) return;
  const q = QUESTS[qi];
  save.galleons += q.gold;
  save.questIndex = qi + 1;
  save.questBase = save.questIndex < QUESTS.length ? save.stats[QUESTS[save.questIndex].metric] : 0;
  audio.sfx("sparkle");
  bus.emit("toast", { text: `Miss\xE3o conclu\xEDda: ${q.title}! +${q.gold} gale\xF5es`, kind: "good" });
  addCupPoints(q.points);
  bus.emit("quest");
  bus.emit("hud");
  saveGame();
}
function checkCup() {
  const idx2 = save.house;
  const pts = save.housePoints;
  const max = Math.max(...pts);
  if (max < GOAL_POINTS) return;
  const winner = pts.indexOf(max);
  if (winner === idx2) {
    save.galleons += 200;
    save.flags.cupsWon = (save.flags.cupsWon || 0) + 1;
    addInventory("trofeu", 1);
    bus.emit("cupWin", { house: winner, player: true, gold: 200 });
  } else {
    save.flags.rivalWins = (save.flags.rivalWins || 0) + 1;
    bus.emit("cupWin", { house: winner, player: false });
  }
  save.housePoints = [0, 0, 0, 0];
  cupTimer = 0;
  saveGame();
  bus.emit("hud");
}
function addCupPoints(n) {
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
  bus.emit("hud");
}
function tickCup(dt) {
  if (save.name === "") return;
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
  bus.emit("hud");
}
function seasonRemaining(now = Date.now()) {
  return Math.max(0, save.seasonStart + SEASON_MS - now);
}
function formatSeasonTime(ms) {
  const total = Math.ceil(Math.max(0, ms) / 1e3);
  const d2 = Math.floor(total / 86400);
  const h = Math.floor(total % 86400 / 3600);
  const m = Math.floor(total % 3600 / 60);
  if (d2 > 0) return `${d2}d ${h}h`;
  if (h > 0) return `${h}h ${m}min`;
  return `${m}min`;
}
function tickSeason(now = Date.now()) {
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
        addInventory("trofeu", 1);
        bus.emit("toast", { text: `Temporada ${save.seasonNumber} encerrada: sua casa venceu! +150 gale\xF5es e um trof\xE9u`, kind: "good" });
      } else {
        bus.emit("toast", { text: `Temporada ${save.seasonNumber} encerrada: ${HOUSE_COLORS[winner]?.name || "outra casa"} venceu.`, kind: "warn" });
      }
    }
    save.seasonNumber++;
    save.seasonPoints = [0, 0, 0, 0];
    save.seasonStart += SEASON_MS;
  }
  if (rolled) {
    saveGame();
    bus.emit("hud");
  }
  return rolled;
}
function resetCupTimer() {
  cupTimer = 0;
}
function rewardDuel(win, rivalIdx) {
  if (!win) {
    save.galleons += 4;
    saveGame();
    bus.emit("hud");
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
  track("duelWins", 1);
  return { gold, points, firstClear };
}
function rewardTournament(round, win) {
  if (!win) {
    save.galleons += 5;
    saveGame();
    bus.emit("hud");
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
  track("duelWins", 1);
  return { gold, points, tourPts: tier, champion };
}
function tourRanking() {
  const list = TOUR_LEGENDS.map((d2) => ({ name: d2.name, pts: d2.pts, you: false, look: d2.look }));
  list.push({ name: save.name || "Voc\xEA", pts: save.flags.tourPts || 0, you: true, look: save.look });
  list.sort((a, b) => b.pts - a.pts || Number(b.you) - Number(a.you));
  return list;
}
function rewardPotions(recipeIdx, quality) {
  const r = RECIPES[recipeIdx] || RECIPES[0];
  const q = Math.max(0.2, Math.min(1, quality));
  const gold = Math.round((14 + 10 * q) * r.mult);
  const points = Math.round((6 + 6 * q) * r.mult);
  save.galleons += gold;
  addCupPoints(points);
  track("potionsBrewed", 1);
  return { gold, points };
}
function rewardSpells(passed, total, avgAcc) {
  const perfect = avgAcc >= 0.93 && passed === total;
  const gold = passed * 8 + (perfect ? 6 : 0);
  const points = passed * 4 + (perfect ? 3 : 0);
  save.galleons += gold;
  addCupPoints(points);
  track("spellsDone", 1);
  return { gold, points };
}
function rewardQuiz(correct, total) {
  const all = correct === total && total > 0;
  const gold = correct * 5 + (all ? 10 : 0);
  const points = correct * 3 + (all ? 5 : 0);
  save.galleons += gold;
  addCupPoints(points);
  if (correct > 0) track("quizCorrect", correct);
  else track("quizCorrect", 0);
  return { gold, points };
}
function rewardQuidditch(score, catches) {
  const gold = 6 + catches * 7 + Math.floor(score / 10);
  const points = 4 + catches * 3;
  save.galleons += gold;
  addCupPoints(points);
  track("snitchesCaught", catches);
  return { gold, points };
}
function addInventory(itemId, n = 1) {
  save.inventory[itemId] = (save.inventory[itemId] || 0) + n;
}
function removeInventory(itemId, n = 1) {
  const cur = save.inventory[itemId] || 0;
  if (cur <= n) delete save.inventory[itemId];
  else save.inventory[itemId] = cur - n;
}
function inventoryCount(itemId) {
  return save.inventory[itemId] || 0;
}
function buyWand(id) {
  const w = WANDS.find((x) => x.id === id);
  if (!w) return "poor";
  if (save.wands.includes(id)) {
    save.wand = id;
    saveGame();
    bus.emit("hud");
    return "equipped";
  }
  if (save.galleons < w.price) return "poor";
  save.galleons -= w.price;
  save.wands.push(id);
  save.wand = id;
  audio.sfx("coin");
  track("purchases", 1);
  return "bought";
}
function equipWand(id) {
  if (!save.wands.includes(id)) return;
  save.wand = id;
  saveGame();
  bus.emit("hud");
}
function buyOutfit(id) {
  const o = OUTFITS.find((x) => x.id === id);
  if (!o) return "poor";
  if (save.ownedOutfits.includes(id)) {
    applyOutfit(id);
    return "owned";
  }
  if (save.galleons < o.price) return "poor";
  save.galleons -= o.price;
  save.ownedOutfits.push(id);
  applyOutfit(id);
  audio.sfx("coin");
  track("purchases", 1);
  return "bought";
}
function applyOutfit(id) {
  const o = OUTFITS.find((x) => x.id === id);
  if (!o) return;
  save.look = { ...save.look, ...o.apply, house: save.house };
  saveGame();
  bus.emit("hud");
}
function buyPet(id) {
  const p2 = petById(id);
  if (!p2) return "poor";
  if (save.ownedPets.includes(id)) {
    save.pet = id;
    saveGame();
    bus.emit("hud");
    return "equipped";
  }
  if (save.galleons < p2.price) return "poor";
  save.galleons -= p2.price;
  save.ownedPets.push(id);
  save.pet = id;
  audio.sfx("coin");
  track("purchases", 1);
  return "bought";
}
function equipPet(id) {
  if (id && !save.ownedPets.includes(id)) return;
  save.pet = id;
  saveGame();
  bus.emit("hud");
}
function buyFurniture(id) {
  const f = FURNITURE.find((x) => x.id === id);
  if (!f) return "poor";
  if (save.galleons < f.price) return "poor";
  save.galleons -= f.price;
  addInventory(id, 1);
  audio.sfx("coin");
  track("purchases", 1);
  return "bought";
}
function canPlaceFurniture(itemId, x, y, blocked, w, h) {
  const f = furnitureById(itemId);
  if (x < 0 || y < 0 || x + f.fw > w || y + f.fh > h) return false;
  if (!f.solid) {
    return true;
  }
  for (let dx = 0; dx < f.fw; dx++) {
    for (let dy = 0; dy < f.fh; dy++) {
      if (blocked[(y + dy) * w + (x + dx)]) return false;
    }
  }
  return true;
}
function placeItem(itemId, x, y) {
  if (inventoryCount(itemId) <= 0) return null;
  removeInventory(itemId, 1);
  const item = { uid: save.nextUid++, itemId, x, y };
  save.placed.push(item);
  track("placedTotal", 1);
  return item;
}
function pickupPlaced(uid) {
  const i = save.placed.findIndex((p2) => p2.uid === uid);
  if (i < 0) return null;
  const [item] = save.placed.splice(i, 1);
  addInventory(item.itemId, 1);
  saveGame();
  bus.emit("hud");
  return item.itemId;
}
function openFrog() {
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
  track("frogsOpened", 1);
  saveGame();
  bus.emit("hud");
  return { card, isNew, dupGold, setBonus };
}
function cardsOwnedCount() {
  return CARDS.filter((c) => (save.cardCounts[c.id] || 0) > 0).length;
}
function currentLook() {
  return save.look;
}
function npcInfo(id) {
  return NPCS[id] || NPCS.colega_comunal;
}
function npcLook(id) {
  const info = npcInfo(id);
  const l = typeof info.look === "function" ? info.look(save.house) : info.look;
  return l;
}
function newPlayerLook(houseIdx) {
  return defaultLook(houseIdx);
}
function furnitureOf(itemId) {
  return furnitureById(itemId);
}

// src/data/rooms.ts
var rooms_exports = {};
__export(rooms_exports, {
  COMUNAL_VARIANTS: () => COMUNAL_VARIANTS,
  ROOMS: () => ROOMS,
  ROOM_INFO: () => ROOM_INFO,
  ROOM_ORDER: () => ROOM_ORDER,
  getRoom: () => getRoom
});
var d = (wall, u, kind, extra = {}) => ({ wall, u, kind, ...extra });
var p = (kind, x, y, extra = {}) => ({ kind, x, y, ...extra });
var GOLD = "#e8b53a";
var GREEN = "#3fd06a";
var SALAO = {
  id: "salao",
  name: "Sal\xE3o Principal",
  subtitle: "O cora\xE7\xE3o de Hogwarts",
  w: 9,
  h: 6,
  floor: "stone",
  wallL: "stone",
  wallR: "stone",
  ambient: "salao",
  decorL: [d("L", 28, "tocha"), d("L", 96, "placar_casas"), d("L", 164, "tocha")],
  decorR: [
    d("R", 62, "janela"),
    d("R", 120, "estandarte", { variant: 0 }),
    d("R", 150, "estandarte", { variant: 1 }),
    d("R", 180, "estandarte", { variant: 2 }),
    d("R", 210, "estandarte", { variant: 3 }),
    d("R", 254, "janela")
  ],
  props: [
    p("mesa_festa", 3, 2, { fw: 3, fh: 2 }),
    p("banco", 3, 1, { fw: 3, fh: 1 }),
    p("banco", 3, 4, { fw: 3, fh: 1 }),
    p("armadura", 0, 1),
    p("armadura", 8, 1),
    p("candelabro", 2, 3),
    p("candelabro", 6, 3),
    p("planta", 8, 3)
  ],
  exits: [
    { x: 8, y: 5, to: "patio", label: "P\xE1tio", spawn: [4, 1], color: GOLD, icon: "door" },
    { x: 0, y: 5, to: "beco", label: "Beco Diagonal", spawn: [1, 5], color: GREEN, icon: "floo" }
  ],
  npcs: [
    { id: "dumbledore", x: 2, y: 1, facing: "SE" },
    { id: "mcgonagall", x: 6, y: 1, facing: "SW" },
    { id: "aluno_salao_1", x: 7, y: 3, radius: 1.5 },
    { id: "aluno_salao_2", x: 1, y: 3, radius: 1.5 }
  ]
};
var PATIO = {
  id: "patio",
  name: "P\xE1tio",
  subtitle: "Hub de Hogwarts",
  w: 9,
  h: 7,
  floor: "cobble",
  wallL: "brick",
  wallR: "brick",
  ambient: "patio",
  decorL: [
    d("L", 36, "estandarte", { variant: 0 }),
    d("L", 68, "estandarte", { variant: 1 }),
    d("L", 112, "janela"),
    d("L", 156, "tocha"),
    d("L", 190, "estandarte", { variant: 2 })
  ],
  decorR: [
    d("R", 56, "janela"),
    d("R", 100, "tocha"),
    d("R", 140, "estandarte", { variant: 3 }),
    d("R", 184, "janela"),
    d("R", 228, "estandarte", { variant: 0 }),
    d("R", 266, "tocha")
  ],
  props: [
    p("fonte", 3, 2, { fw: 3, fh: 3 }),
    p("banco", 2, 5, { fw: 3, fh: 1 }),
    p("candelabro", 5, 1),
    p("malas", 2, 0),
    p("planta", 1, 0),
    p("planta", 0, 2),
    p("planta", 8, 4),
    p("planta", 0, 6)
  ],
  exits: [
    { x: 4, y: 0, to: "salao", label: "Sal\xE3o Principal", spawn: [7, 5], color: GOLD, icon: "door" },
    { x: 0, y: 3, to: "masmorras", label: "Masmorras", spawn: [6, 5], color: "#9a7fe0", icon: "stairs" },
    { x: 8, y: 2, to: "torre", label: "Torre de Feiti\xE7os", spawn: [6, 5], color: "#6fb6f0", icon: "stairs" },
    { x: 1, y: 6, to: "biblioteca", label: "Biblioteca", spawn: [7, 5], color: "#d9a05a", icon: "door" },
    { x: 8, y: 6, to: "quadribol", label: "Campo de Quadribol", spawn: [8, 5], color: "#e85a5a", icon: "broom" },
    { x: 7, y: 0, to: "comunal", label: "Sala Comunal", spawn: [6, 5], color: "#f0c95a", icon: "arch" }
  ],
  npcs: [
    { id: "filch", x: 2, y: 3, facing: "SE" },
    { id: "fred_patio", x: 6, y: 5, facing: "NW" },
    { id: "aluno_patio_1", x: 6, y: 4, radius: 1.2 },
    { id: "aluno_patio_2", x: 1, y: 2, radius: 1.2 }
  ]
};
var MASMORRAS = {
  id: "masmorras",
  name: "Masmorras",
  subtitle: "Aula de Po\xE7\xF5es",
  w: 8,
  h: 6,
  floor: "stone_dark",
  wallL: "stone_dark",
  wallR: "stone_dark",
  ambient: "masmorras",
  decorL: [d("L", 20, "tocha"), d("L", 62, "estante_poes"), d("L", 128, "estante_poes"), d("L", 172, "tocha")],
  decorR: [
    d("R", 48, "estante_poes"),
    d("R", 92, "tocha"),
    d("R", 130, "estante_poes"),
    d("R", 200, "estante_poes"),
    d("R", 240, "tocha")
  ],
  props: [
    p("caldeirao_grande", 2, 1, { fw: 3, fh: 2, action: "potions", name: "Caldeir\xE3o da Aula" }),
    p("pocao_mesa", 5, 1, { fw: 2, fh: 1 }),
    p("caldeirao", 0, 4),
    p("mandragora", 1, 4),
    p("bau", 7, 1),
    p("candelabro", 7, 3)
  ],
  exits: [{ x: 7, y: 5, to: "patio", label: "P\xE1tio", spawn: [1, 3], color: GOLD, icon: "stairs" }],
  npcs: [
    { id: "snape", x: 5, y: 3, facing: "SW" },
    { id: "aluno_masmorras_1", x: 1, y: 2, radius: 1.2 }
  ]
};
var TORRE = {
  id: "torre",
  name: "Torre de Feiti\xE7os",
  subtitle: "Sala do Professor Flitwick",
  w: 8,
  h: 6,
  floor: "wood",
  wallL: "tower",
  wallR: "tower",
  ambient: "torre",
  decorL: [d("L", 44, "vitral"), d("L", 100, "estandarte", { variant: 2 }), d("L", 150, "vitral"), d("L", 178, "tocha")],
  decorR: [
    d("R", 48, "vitral"),
    d("R", 112, "vitral"),
    d("R", 144, "tocha"),
    d("R", 178, "vitral"),
    d("R", 226, "estandarte", { variant: 2 }),
    d("R", 246, "tocha")
  ],
  props: [
    p("mesa_leitura", 2, 2, { fw: 2, fh: 1 }),
    p("estante", 0, 3),
    p("estante", 7, 2),
    p("candelabro", 1, 0),
    p("banco", 2, 4, { fw: 3, fh: 1 }),
    p("planta", 6, 1)
  ],
  exits: [{ x: 7, y: 5, to: "patio", label: "P\xE1tio", spawn: [7, 2], color: GOLD, icon: "stairs" }],
  npcs: [
    { id: "flitwick", x: 3, y: 1, facing: "SE" },
    { id: "aluno_torre_1", x: 5, y: 4, radius: 1.2 }
  ]
};
var BIBLIOTECA = {
  id: "biblioteca",
  name: "Biblioteca",
  subtitle: "Livros e segredos",
  w: 9,
  h: 6,
  floor: "wood_dark",
  wallL: "wood",
  wallR: "wood",
  ambient: "biblioteca",
  decorL: [d("L", 38, "estante_livros"), d("L", 104, "estante_livros"), d("L", 168, "estante_livros")],
  decorR: [
    d("R", 46, "estante_livros"),
    d("R", 114, "estante_livros"),
    d("R", 182, "estante_livros"),
    d("R", 246, "janela")
  ],
  props: [
    p("mesa_leitura", 2, 2, { fw: 2, fh: 1 }),
    p("mesa_leitura", 5, 2, { fw: 2, fh: 1 }),
    p("mesa_leitura", 2, 4, { fw: 2, fh: 1 }),
    p("mesa_leitura", 5, 4, { fw: 2, fh: 1 }),
    p("cadeira", 1, 2),
    p("cadeira", 7, 2),
    p("cadeira", 1, 4),
    p("cadeira", 7, 4),
    p("estante", 4, 0),
    p("candelabro", 0, 1)
  ],
  exits: [{ x: 8, y: 5, to: "patio", label: "P\xE1tio", spawn: [1, 5], color: GOLD, icon: "door" }],
  npcs: [
    { id: "pince", x: 4, y: 3, facing: "SW" },
    { id: "aluno_biblioteca_1", x: 7, y: 3, radius: 1.1 },
    { id: "aluno_biblioteca_2", x: 0, y: 3, radius: 1.1 }
  ]
};
var QUADRIBOL = {
  id: "quadribol",
  name: "Campo de Quadribol",
  subtitle: "Voe e pegue o pomo de ouro",
  w: 10,
  h: 6,
  floor: "grass",
  wallL: "stadium",
  wallR: "stadium",
  ambient: "quadribol",
  decorL: [
    d("L", 36, "estandarte", { variant: 0 }),
    d("L", 68, "estandarte", { variant: 2 }),
    d("L", 108, "tocha"),
    d("L", 144, "estandarte", { variant: 1 }),
    d("L", 178, "tocha")
  ],
  decorR: [
    d("R", 44, "estandarte", { variant: 0 }),
    d("R", 78, "estandarte", { variant: 1 }),
    d("R", 112, "estandarte", { variant: 2 }),
    d("R", 146, "estandarte", { variant: 3 }),
    d("R", 190, "tocha"),
    d("R", 218, "tocha"),
    d("R", 278, "placa", { text: "Quadribol" })
  ],
  props: [
    p("hoops", 4, 0, { fw: 3, fh: 1 }),
    p("bau_quadribol", 1, 1),
    p("bau_quadribol", 8, 1),
    p("banco", 0, 3, { fw: 3, fh: 1 }),
    p("vassoura", 1, 4),
    p("planta", 9, 3)
  ],
  exits: [{ x: 9, y: 5, to: "patio", label: "P\xE1tio", spawn: [7, 5], color: GOLD, icon: "broom" }],
  npcs: [
    { id: "hooch", x: 5, y: 4, facing: "SE" },
    { id: "aluno_quadribol_1", x: 3, y: 5, radius: 1.2 }
  ]
};
var BECO = {
  id: "beco",
  name: "Beco Diagonal",
  subtitle: "Lojas e magia",
  w: 8,
  h: 7,
  floor: "cobble",
  wallL: "brick",
  wallR: "brick",
  ambient: "beco",
  decorL: [
    d("L", 36, "estandarte", { variant: 0 }),
    d("L", 68, "estandarte", { variant: 1 }),
    d("L", 112, "janela"),
    d("L", 152, "tocha"),
    d("L", 192, "estandarte", { variant: 2 })
  ],
  decorR: [
    d("R", 44, "fachada", { variant: 0 }),
    d("R", 104, "fachada", { variant: 1 }),
    d("R", 164, "fachada", { variant: 2 }),
    d("R", 224, "fachada", { variant: 3 })
  ],
  props: [
    p("balcao", 1, 1, { fw: 2, fh: 1, variant: 0, action: "shop_wands", name: "Balc\xE3o do Sr. Olivaras" }),
    p("balcao", 4, 1, { fw: 2, fh: 1, variant: 1, action: "shop_outfits", name: "Balc\xE3o da Madame Malkin" }),
    p("balcao", 6, 3, { fw: 2, fh: 1, variant: 2, action: "shop_frogs", name: "Balc\xE3o do Florean" }),
    p("candelabro", 3, 0),
    p("malas", 3, 4),
    p("caldeirao", 5, 4),
    p("planta", 0, 4)
  ],
  exits: [{ x: 0, y: 6, to: "salao", label: "Floo: Sal\xE3o Principal", spawn: [1, 5], color: GREEN, icon: "floo" }],
  npcs: [
    { id: "ollivander", x: 1, y: 0, facing: "SE" },
    { id: "malkin", x: 4, y: 0, facing: "SE" },
    { id: "florean", x: 6, y: 2, facing: "SE" },
    { id: "aluno_beco_1", x: 3, y: 3, radius: 1.3 },
    { id: "aluno_beco_2", x: 4, y: 5, radius: 1.2 }
  ]
};
var COMUNAL_GRIFFIN = {
  id: "comunal",
  name: "Sala Comunal",
  subtitle: "Torre da Grifin\xF3ria",
  w: 8,
  h: 6,
  home: true,
  floor: "wood",
  wallL: "comunal",
  wallR: "comunal",
  ambient: "comunal",
  decorL: [d("L", 48, "janela"), d("L", 110, "estandarte", { variant: -1 }), d("L", 160, "tocha")],
  decorR: [
    d("R", 48, "janela"),
    d("R", 100, "quadro"),
    d("R", 150, "estandarte", { variant: -1 }),
    d("R", 206, "janela"),
    d("R", 240, "tocha")
  ],
  props: [
    p("cama", 0, 0, { fw: 3, fh: 2, houseTint: true }),
    p("lareira", 3, 0, { fw: 2, fh: 1 }),
    p("estante", 6, 0),
    p("poltrona", 3, 2, { houseTint: true }),
    p("poltrona", 6, 2, { houseTint: true }),
    p("tapete", 3, 3, { fw: 3, fh: 2, layer: "floor", houseTint: true }),
    p("mesa", 4, 3, { fw: 2, fh: 1 }),
    p("cadeira", 3, 3),
    p("cadeira", 6, 3),
    p("bau", 0, 4),
    p("planta", 0, 5)
  ],
  exits: [{ x: 7, y: 5, to: "patio", label: "P\xE1tio", spawn: [6, 1], color: GOLD, icon: "door" }],
  npcs: [{ id: "colega_comunal", x: 5, y: 4, facing: "NW", radius: 1.5 }]
};
var COMUNAL_SLYTHERIN = {
  id: "comunal",
  name: "Sala Comunal",
  subtitle: "Masmorras da Sonserina",
  w: 8,
  h: 6,
  home: true,
  floor: "stone_dark",
  wallL: "stone_dark",
  wallR: "stone_dark",
  ambient: "comunal",
  decorL: [d("L", 30, "tocha"), d("L", 80, "estandarte", { variant: -1 }), d("L", 140, "tocha"), d("L", 190, "estandarte", { variant: -1 })],
  decorR: [
    d("R", 40, "estandarte", { variant: -1 }),
    d("R", 90, "estandarte", { variant: -1 }),
    d("R", 150, "tocha"),
    d("R", 206, "estandarte", { variant: -1 }),
    d("R", 248, "tocha")
  ],
  props: [
    p("estante", 0, 0),
    p("estante", 7, 0),
    p("lareira", 3, 0, { fw: 2, fh: 1 }),
    p("tapete", 2, 2, { fw: 4, fh: 2, layer: "floor", houseTint: true }),
    p("mesa", 3, 2, { fw: 2, fh: 1 }),
    p("poltrona", 2, 2, { houseTint: true }),
    p("poltrona", 5, 2, { houseTint: true }),
    p("bau", 0, 3),
    p("caldeirao", 6, 3),
    p("banco", 1, 5, { fw: 3, fh: 1 }),
    p("planta", 0, 1)
  ],
  exits: [{ x: 7, y: 5, to: "patio", label: "P\xE1tio", spawn: [6, 1], color: GOLD, icon: "door" }],
  npcs: [{ id: "colega_comunal", x: 5, y: 4, facing: "NW", radius: 1.5 }]
};
var COMUNAL_RAVENCLAW = {
  id: "comunal",
  name: "Sala Comunal",
  subtitle: "Torre da Corvina",
  w: 8,
  h: 6,
  home: true,
  floor: "wood_dark",
  wallL: "wood",
  wallR: "wood",
  ambient: "comunal",
  decorL: [d("L", 40, "estante_livros"), d("L", 100, "estante_livros"), d("L", 160, "janela"), d("L", 210, "estante_livros")],
  decorR: [
    d("R", 44, "estante_livros"),
    d("R", 104, "janela"),
    d("R", 164, "estante_livros"),
    d("R", 230, "estante_livros")
  ],
  props: [
    p("estante", 0, 0),
    p("estante", 0, 1),
    p("estante", 7, 0),
    p("estante", 7, 1),
    p("lareira", 3, 0, { fw: 2, fh: 1 }),
    p("mesa_leitura", 2, 2, { fw: 2, fh: 1 }),
    p("cadeira", 1, 2),
    p("cadeira", 4, 4),
    p("mesa_leitura", 4, 3, { fw: 2, fh: 1 }),
    p("cadeira", 3, 3),
    p("cadeira", 6, 3),
    p("tapete", 2, 4, { fw: 3, fh: 2, layer: "floor", houseTint: true }),
    p("poltrona", 5, 1, { houseTint: true }),
    p("coruja", 6, 4),
    p("planta", 0, 5)
  ],
  exits: [{ x: 7, y: 5, to: "patio", label: "P\xE1tio", spawn: [6, 1], color: GOLD, icon: "door" }],
  npcs: [{ id: "colega_comunal", x: 5, y: 4, facing: "NW", radius: 1.5 }]
};
var COMUNAL_HUFFLEPUFF = {
  id: "comunal",
  name: "Sala Comunal",
  subtitle: "Covil da Lufa-Lufa",
  w: 8,
  h: 6,
  home: true,
  floor: "carpet",
  wallL: "comunal",
  wallR: "comunal",
  ambient: "comunal",
  decorL: [d("L", 40, "janela"), d("L", 96, "estandarte", { variant: -1 }), d("L", 150, "janela"), d("L", 196, "tocha")],
  decorR: [
    d("R", 44, "estandarte", { variant: -1 }),
    d("R", 100, "janela"),
    d("R", 152, "quadro"),
    d("R", 210, "janela"),
    d("R", 252, "tocha")
  ],
  props: [
    p("planta", 2, 0),
    p("planta", 7, 0),
    p("planta", 0, 3),
    p("planta", 7, 3),
    p("lareira", 3, 0, { fw: 2, fh: 1 }),
    p("banco", 1, 1, { fw: 3, fh: 1 }),
    p("bau", 6, 1),
    p("tapete", 2, 2, { fw: 4, fh: 2, layer: "floor", houseTint: true }),
    p("mesa", 3, 3, { fw: 2, fh: 1 }),
    p("poltrona", 2, 3, { houseTint: true }),
    p("poltrona", 5, 3, { houseTint: true }),
    p("banco", 1, 5, { fw: 3, fh: 1 }),
    p("mandragora", 7, 1)
  ],
  exits: [{ x: 7, y: 5, to: "patio", label: "P\xE1tio", spawn: [6, 1], color: GOLD, icon: "door" }],
  npcs: [{ id: "colega_comunal", x: 5, y: 4, facing: "NW", radius: 1.5 }]
};
var COMUNAL_VARIANTS = [COMUNAL_GRIFFIN, COMUNAL_SLYTHERIN, COMUNAL_RAVENCLAW, COMUNAL_HUFFLEPUFF];
var ROOMS = {
  salao: SALAO,
  patio: PATIO,
  masmorras: MASMORRAS,
  torre: TORRE,
  biblioteca: BIBLIOTECA,
  quadribol: QUADRIBOL,
  beco: BECO,
  comunal: COMUNAL_GRIFFIN
};
var ROOM_ORDER = ["salao", "patio", "masmorras", "torre", "biblioteca", "quadribol", "beco", "comunal"];
var ROOM_INFO = [
  { id: "salao", name: "Sal\xE3o Principal", desc: "Dumbledore, McGonagall, placar das casas e Floo para o Beco.", icon: "\u{1F3F0}" },
  { id: "patio", name: "P\xE1tio", desc: "Hub central: fonte e passagem para quase todos os lugares.", icon: "\u26F2" },
  { id: "masmorras", name: "Masmorras", desc: "Aula de Po\xE7\xF5es com o Professor Snape.", icon: "\u{1F9EA}" },
  { id: "torre", name: "Torre de Feiti\xE7os", desc: "Treine gestos de varinha com o Professor Flitwick.", icon: "\u{1FA84}" },
  { id: "biblioteca", name: "Biblioteca", desc: "Responda ao quiz da Madame Pince.", icon: "\u{1F4DA}" },
  { id: "quadribol", name: "Campo de Quadribol", desc: "Voe com Madame Hooch e capture pomos de ouro.", icon: "\u{1F9F9}" },
  { id: "beco", name: "Beco Diagonal", desc: "Olivaras, Madame Malkin e os sapos do Florean.", icon: "\u{1F6CD}\uFE0F" },
  { id: "comunal", name: "Sala Comunal", desc: "Sua casa: cada casa tem um cantinho pr\xF3prio para decorar.", icon: "\u{1F6CB}\uFE0F" }
];
function getRoom(id, house = 0) {
  if (id === "comunal") return COMUNAL_VARIANTS[Math.max(0, Math.min(COMUNAL_VARIANTS.length - 1, Math.floor(house) || 0))];
  return ROOMS[id] || SALAO;
}

// src/net.ts
var net_exports = {};
__export(net_exports, {
  NetConn: () => NetConn,
  normalizeWsUrl: () => normalizeWsUrl
});
function normalizeWsUrl(raw) {
  let s = String(raw || "").trim();
  if (!s) return null;
  if (/^https:\/\//i.test(s)) s = "wss://" + s.slice(8);
  else if (/^http:\/\//i.test(s)) s = "ws://" + s.slice(7);
  else if (/^wss?:\/\//i.test(s)) {
  } else if (/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) return null;
  else s = "ws://" + s;
  try {
    const u = new URL(s);
    if (u.protocol !== "ws:" && u.protocol !== "wss:") return null;
    if (!u.hostname) return null;
    return u.toString().replace(/\/$/, "");
  } catch {
    return null;
  }
}
function validPlayer(p2) {
  if (!p2 || typeof p2 !== "object" || typeof p2.id !== "string" || typeof p2.name !== "string") return null;
  return p2;
}
var NetConn = class {
  constructor(hello, cb) {
    this.status = "off";
    this.detail = "";
    this.ws = null;
    this.players = /* @__PURE__ */ new Map();
    this.hello = { ...hello };
    this.cb = cb;
  }
  get connected() {
    return !!this.ws && this.ws.readyState === 1;
  }
  get playerCount() {
    return this.players.size;
  }
  setStatus(s, detail) {
    this.status = s;
    this.detail = detail;
    this.cb.status(s, detail, this.players.size);
  }
  connect(url) {
    this.disconnect(true);
    const u = normalizeWsUrl(url);
    if (!u) {
      this.setStatus("error", "Endere\xE7o inv\xE1lido. Exemplo: ws://192.168.0.10:8080");
      return false;
    }
    this.setStatus("connecting", "Conectando...");
    let ws;
    try {
      ws = new WebSocket(u);
    } catch {
      this.setStatus("error", "N\xE3o foi poss\xEDvel abrir a conex\xE3o.");
      return false;
    }
    this.ws = ws;
    let opened = false;
    const timeout = window.setTimeout(() => {
      if (!opened && this.ws === ws) this.fail(ws, "Tempo esgotado. O servidor est\xE1 rodando?");
    }, 6e3);
    ws.onopen = () => {
      opened = true;
      window.clearTimeout(timeout);
      if (this.ws !== ws) return;
      ws.send(JSON.stringify({ t: "hello", ...this.hello }));
      this.setStatus("on", "Conectado");
    };
    ws.onmessage = (ev) => {
      if (this.ws !== ws) return;
      this.onMessage(String(ev.data));
    };
    ws.onerror = () => {
      if (this.ws !== ws) return;
      window.clearTimeout(timeout);
      this.fail(ws, "N\xE3o foi poss\xEDvel conectar ao servidor.");
    };
    ws.onclose = () => {
      window.clearTimeout(timeout);
      if (this.ws !== ws) return;
      this.ws = null;
      this.players.clear();
      this.setStatus("off", "Desconectado");
    };
    return true;
  }
  fail(ws, detail) {
    if (this.ws === ws) this.ws = null;
    try {
      ws.close();
    } catch {
    }
    this.players.clear();
    this.setStatus("error", detail);
  }
  disconnect(silent = false) {
    const ws = this.ws;
    this.ws = null;
    this.players.clear();
    if (ws) {
      try {
        ws.close();
      } catch {
      }
    }
    if (!silent) this.setStatus("off", "Desconectado");
  }
  send(msg) {
    if (!this.ws || this.ws.readyState !== 1) return false;
    try {
      this.ws.send(JSON.stringify(msg));
      return true;
    } catch {
      return false;
    }
  }
  move(x, y, dir) {
    this.send({ t: "move", x, y, dir });
  }
  chat(text) {
    this.send({ t: "chat", text });
  }
  emote(id) {
    this.send({ t: "emote", id });
  }
  sit(sit) {
    this.send({ t: "sit", sit });
  }
  pet(pet) {
    this.send({ t: "pet", pet });
  }
  updateLook(look2, house) {
    this.hello.look = look2;
    this.hello.house = house;
    this.send({ t: "look", look: look2, house });
  }
  room(room, x, y, dir) {
    this.hello.room = room;
    this.hello.x = x;
    this.hello.y = y;
    this.hello.dir = dir;
    this.players.clear();
    if (this.connected) this.send({ t: "room", room, x, y, dir });
  }
  setPlayers(list) {
    this.players.clear();
    for (const p2 of list) {
      const v = validPlayer(p2);
      if (v) this.players.set(v.id, v);
    }
    this.cb.snapshot([...this.players.values()]);
  }
  onMessage(raw) {
    let m;
    try {
      m = JSON.parse(raw);
    } catch {
      return;
    }
    if (!m || typeof m !== "object" || typeof m.t !== "string") return;
    switch (m.t) {
      case "welcome":
      case "snapshot":
        if (Array.isArray(m.players)) this.setPlayers(m.players);
        this.setStatus("on", "Conectado");
        break;
      case "join": {
        const p2 = validPlayer(m.p);
        if (!p2 || this.players.has(p2.id)) return;
        this.players.set(p2.id, p2);
        this.cb.join(p2);
        this.setStatus("on", "Conectado");
        break;
      }
      case "leave":
        if (typeof m.id === "string" && this.players.delete(m.id)) {
          this.cb.leave(m.id);
          this.setStatus("on", "Conectado");
        }
        break;
      case "move": {
        const p2 = this.players.get(m.id);
        if (!p2 || typeof m.x !== "number" || typeof m.y !== "number") return;
        if (!["SE", "SW", "NE", "NW"].includes(m.dir)) return;
        p2.x = m.x;
        p2.y = m.y;
        p2.dir = m.dir;
        p2.sit = null;
        this.cb.move(m.id, m.x, m.y, m.dir);
        break;
      }
      case "chat": {
        if (typeof m.id !== "string" || typeof m.text !== "string") return;
        const p2 = this.players.get(m.id);
        if (p2) this.cb.chat(m.id, m.text);
        break;
      }
      case "emote":
        if (typeof m.id === "string" && typeof m.emote === "string") this.cb.emote(m.id, m.emote);
        break;
      case "sit": {
        const p2 = this.players.get(m.id);
        if (!p2) return;
        const sit = m.sit && typeof m.sit.x === "number" && typeof m.sit.y === "number" ? { x: m.sit.x, y: m.sit.y } : null;
        p2.sit = sit;
        if (sit) {
          p2.x = sit.x;
          p2.y = sit.y;
        }
        this.cb.sit(m.id, sit);
        break;
      }
      case "pet": {
        const p2 = this.players.get(m.id);
        if (!p2 || typeof m.pet !== "string") return;
        p2.pet = m.pet;
        this.cb.pet(m.id, m.pet);
        break;
      }
      case "look": {
        const p2 = this.players.get(m.id);
        if (!p2 || !m.look || typeof m.look !== "object") return;
        p2.look = m.look;
        if (typeof m.house === "number") p2.house = m.house;
        this.cb.look(m.id, p2.look, p2.house);
        break;
      }
    }
  }
};

// src/engine/pathfinding.ts
var DIRS8 = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1]
];
function idx(w, x, y) {
  return y * w + x;
}
function inBounds(w, h, x, y) {
  return x >= 0 && y >= 0 && x < w && y < h;
}
function findPath(w, h, blocked, from, to) {
  if (!inBounds(w, h, to.x, to.y)) return null;
  if (blocked[idx(w, to.x, to.y)]) return null;
  if (from.x === to.x && from.y === to.y) return [];
  const prev = new Int32Array(w * h).fill(-1);
  const seen = new Uint8Array(w * h);
  const q = [];
  const start = idx(w, from.x, from.y);
  const goal = idx(w, to.x, to.y);
  seen[start] = 1;
  q.push(start);
  let head = 0;
  let found = false;
  while (head < q.length) {
    const cur2 = q[head++];
    if (cur2 === goal) {
      found = true;
      break;
    }
    const cx = cur2 % w;
    const cy = cur2 / w | 0;
    for (const [dx, dy] of DIRS8) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (!inBounds(w, h, nx, ny)) continue;
      const ni = idx(w, nx, ny);
      if (seen[ni] || blocked[ni]) continue;
      if (dx !== 0 && dy !== 0) {
        if (blocked[idx(w, cx + dx, cy)] || blocked[idx(w, cx, cy + dy)]) continue;
      }
      seen[ni] = 1;
      prev[ni] = cur2;
      q.push(ni);
    }
  }
  if (!found) return null;
  const path = [];
  let cur = goal;
  while (cur !== start) {
    path.push({ x: cur % w, y: cur / w | 0 });
    cur = prev[cur];
    if (cur < 0) return null;
  }
  path.reverse();
  return path;
}
function findPathToAdjacent(w, h, blocked, from, targets) {
  const isAdj = (t) => {
    for (const g of targets) {
      if (Math.abs(t.x - g.x) <= 1 && Math.abs(t.y - g.y) <= 1 && !(t.x === g.x && t.y === g.y)) return true;
    }
    return false;
  };
  const targetSet = new Set(targets.map((t) => idx(w, t.x, t.y)));
  const blockedSet = (x, y) => blocked[idx(w, x, y)] || targetSet.has(idx(w, x, y));
  if (isAdj(from)) return { path: [], stand: from };
  const prev = new Int32Array(w * h).fill(-1);
  const seen = new Uint8Array(w * h);
  const q = [];
  const start = idx(w, from.x, from.y);
  seen[start] = 1;
  q.push(start);
  let head = 0;
  let goal = -1;
  while (head < q.length) {
    const cur2 = q[head++];
    const cx = cur2 % w;
    const cy = cur2 / w | 0;
    if (isAdj({ x: cx, y: cy }) && !blocked[cur2]) {
      goal = cur2;
      break;
    }
    for (const [dx, dy] of DIRS8) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (!inBounds(w, h, nx, ny)) continue;
      const ni = idx(w, nx, ny);
      if (seen[ni] || blockedSet(nx, ny)) continue;
      if (dx !== 0 && dy !== 0) {
        if (blockedSet(cx + dx, cy) || blockedSet(cx, cy + dy)) continue;
      }
      seen[ni] = 1;
      prev[ni] = cur2;
      q.push(ni);
    }
  }
  if (goal < 0) return null;
  const path = [];
  let cur = goal;
  while (cur !== start) {
    path.push({ x: cur % w, y: cur / w | 0 });
    cur = prev[cur];
    if (cur < 0) return null;
  }
  path.reverse();
  return { path, stand: { x: goal % w, y: goal / w | 0 } };
}

// src/engine/consts.ts
var WALL_H = 84;
var WALL_TRIM = 8;
var WALL_FULL = WALL_H + WALL_TRIM;

// src/engine/art_props.ts
function miniBox(ctx, cx, cy, hw, hh, d2, cT, cL, cR) {
  const top = [
    [cx, cy - hh],
    [cx + hw, cy],
    [cx, cy + hh],
    [cx - hw, cy]
  ];
  fillPolyPx(ctx, [[cx - hw, cy], [cx, cy + hh], [cx, cy + hh + d2], [cx - hw, cy + d2]], cL);
  fillPolyPx(ctx, [[cx + hw, cy], [cx, cy + hh], [cx, cy + hh + d2], [cx + hw, cy + d2]], cR);
  fillPolyPx(ctx, top, cT);
  pixLine(ctx, cx - hw, cy, cx, cy - hh, lighten(cT, 0.28));
  pixLine(ctx, cx, cy - hh, cx + hw, cy, lighten(cT, 0.16));
  pixLine(ctx, cx - hw, cy, cx, cy + hh, alpha("#000000", 0.14));
}
function prism(ctx, cx, cy, fw, fh, d2, cT, cL, cR) {
  const A = [cx - (fw - fh) * 16, cy - (fw + fh) * 8];
  const B = [A[0] + fw * 32, A[1] + fw * 16];
  const C = [A[0] + fw * 32 - fh * 32, A[1] + fw * 16 + fh * 16];
  const D = [A[0] - fh * 32, A[1] + fh * 16];
  fillPolyPx(ctx, [D, C, [C[0], C[1] + d2], [D[0], D[1] + d2]], cL);
  fillPolyPx(ctx, [B, C, [C[0], C[1] + d2], [B[0], B[1] + d2]], cR);
  fillPolyPx(ctx, [A, B, C, D], cT);
  pixLine(ctx, D[0], D[1], A[0], A[1], lighten(cT, 0.3));
  pixLine(ctx, A[0], A[1], B[0], B[1], lighten(cT, 0.16));
  pixLine(ctx, D[0], D[1], C[0], C[1], alpha("#000000", 0.16));
  return { A, B, C, D };
}
function ring(ctx, cx, cy, ro, ri, color) {
  ctx.fillStyle = color;
  for (let y = -ro; y <= ro; y++) {
    const ho = Math.floor(Math.sqrt(Math.max(0, ro * ro - y * y)));
    if (Math.abs(y) < ri) {
      const hi = Math.floor(Math.sqrt(Math.max(0, ri * ri - y * y - 0.5)));
      const lw = ho - hi;
      if (lw > 0) {
        ctx.fillRect(cx - ho, cy + y, lw, 1);
        ctx.fillRect(cx + hi + 1, cy + y, lw, 1);
      }
    } else {
      ctx.fillRect(cx - ho, cy + y, ho * 2 + 1, 1);
    }
  }
}
function booksRow(ctx, R, x0, x1, baseY, rowH, seed) {
  const cols = ["#b83a3a", "#2f7d46", "#3456b0", "#e0a030", "#7a3fa0", "#2a8f96", "#d46a9a", "#e8e2d2", "#8a5a34"];
  let x = x0;
  let k = seed;
  while (x < x1 - 3) {
    const bw = 3 + k % 2;
    const bh = Math.min(rowH - 3, rowH - 4 - k % 3);
    const col = cols[(k * 7 + seed) % cols.length];
    if (x + bw > x1) break;
    R(x, baseY - bh, bw, bh, col);
    R(x, baseY - bh, bw, 1, lighten(col, 0.3));
    R(x + bw - 1, baseY - bh + 1, 1, bh - 1, darken(col, 0.25));
    if (k % 4 === 0) R(x, baseY - bh + 3, bw, 1, "#e8c25a");
    x += bw + (k % 5 === 0 ? 2 : 0);
    k++;
  }
}
var BALCAO_COLS = ["#6d4a9c", "#b0567a", "#3f7a52", "#3f6699"];
var BUILDERS = {
  cadeira: () => ({
    w: 34,
    h: 46,
    ax: 16,
    ay: 40,
    draw(ctx, R) {
      R(13, 15, 3, 14, "#6e4524");
      R(6, 4, 17, 15, "#9a6234");
      R(6, 4, 17, 2, "#bb824c");
      R(6, 9, 17, 1, "#7c4d27");
      R(6, 13, 17, 1, "#7c4d27");
      R(6, 4, 2, 15, "#7c4d27");
      R(21, 4, 2, 15, "#7c4d27");
      miniBox(ctx, 16, 21, 12, 6, 3, "#b0763f", "#8f5f33", "#7a4e28");
      R(4, 26, 3, 13, "#6e4524");
      R(4, 26, 1, 13, "#8a5a2f");
      R(25, 26, 3, 13, "#5c3a1e");
      R(14, 32, 3, 10, "#5c3a1e");
      R(14, 32, 1, 10, "#7a4d2a");
    }
  }),
  poltrona: (o) => ({
    w: 42,
    h: 44,
    ax: 20,
    ay: 38,
    draw(ctx, R) {
      const neutral = ["#8a4a3a", "#3f6b8a", "#4d7a45", "#7a4a8a", "#a05a2c"];
      const main = o.house !== void 0 && o.house >= 0 ? HOUSE_COLORS[o.house].main : neutral[(o.variant ?? 0) % neutral.length];
      const trim = o.house !== void 0 && o.house >= 0 ? HOUSE_COLORS[o.house].trim : lighten(main, 0.4);
      R(6, 3, 28, 19, main);
      R(6, 3, 28, 2, lighten(main, 0.3));
      R(6, 3, 2, 19, darken(main, 0.22));
      R(32, 3, 2, 19, darken(main, 0.3));
      R(9, 7, 10, 9, lighten(main, 0.1));
      R(21, 7, 10, 9, lighten(main, 0.1));
      R(13, 11, 2, 2, darken(main, 0.35));
      R(25, 11, 2, 2, darken(main, 0.35));
      R(19, 14, 2, 2, darken(main, 0.35));
      R(8, 4, 24, 1, trim);
      miniBox(ctx, 20, 22, 14, 7, 5, lighten(main, 0.14), darken(main, 0.16), darken(main, 0.3));
      R(8, 29, 24, 3, main);
      R(8, 29, 24, 1, lighten(main, 0.22));
      R(2, 15, 6, 17, main);
      R(2, 15, 6, 2, lighten(main, 0.32));
      R(2, 17, 1, 15, darken(main, 0.2));
      R(3, 26, 4, 6, darken(main, 0.12));
      R(32, 15, 6, 17, main);
      R(32, 15, 6, 2, lighten(main, 0.32));
      R(37, 17, 1, 15, darken(main, 0.3));
      R(33, 26, 4, 6, darken(main, 0.2));
      R(3, 38, 4, 3, "#3a2618");
      R(33, 38, 4, 3, "#3a2618");
    }
  }),
  mesa: () => ({
    w: 74,
    h: 48,
    ax: 37,
    ay: 36,
    draw(ctx, R) {
      miniBox(ctx, 37, 20, 30, 15, 4, "#b0763f", "#93602f", "#7c4f27");
      pixLine(ctx, 20, 9, 54, 26, alpha("#000000", 0.14));
      pixLine(ctx, 32, 6, 64, 22, alpha("#000000", 0.12));
      R(7, 24, 4, 18, "#7c4f27");
      R(7, 24, 1, 18, "#9a6a3a");
      R(60, 24, 4, 18, "#6b4422");
      R(35, 38, 4, 8, "#6b4422");
      R(30, 7, 8, 1, "#d09a5c");
    }
  }),
  mesa_grande: () => ({
    w: 106,
    h: 72,
    ax: 52,
    ay: 42,
    draw(ctx, R) {
      const { D, B, C } = prism(ctx, 52, 24, 2, 1, 5, "#b0763f", "#93602f", "#7c4f27");
      pixLine(ctx, 44, 12, 84, 32, alpha("#000000", 0.12));
      pixLine(ctx, 56, 10, 96, 30, alpha("#000000", 0.12));
      R(D[0] + 2, D[1] + 5, 4, 14, "#7c4f27");
      R(D[0] + 2, D[1] + 5, 1, 14, "#9a6a3a");
      R(B[0] - 7, B[1] + 5, 4, 14, "#6b4422");
      R(C[0] - 3, C[1] + 5, 4, 12, "#6b4422");
      R(C[0] - 3, C[1] + 5, 1, 12, "#8a5a2f");
    }
  }),
  mesa_festa: () => ({
    w: 108,
    h: 80,
    ax: 52,
    ay: 42,
    draw(ctx, R) {
      const { A, D, B, C } = prism(ctx, 52, 24, 2, 1, 10, "#ece4d0", "#cfc5ae", "#b9ae95");
      fillPolyPx(ctx, [[D[0], D[1] + 5], [C[0], C[1] + 5], [C[0], C[1] + 7], [D[0], D[1] + 7]], "#c9a03a");
      fillPolyPx(ctx, [[B[0], B[1] + 5], [C[0], C[1] + 5], [C[0], C[1] + 7], [B[0], B[1] + 7]], "#a8852c");
      const pt = (s, t) => [
        A[0] + s * (B[0] - A[0]) + t * (D[0] - A[0]),
        A[1] + s * (B[1] - A[1]) + t * (D[1] - A[1])
      ];
      const plates = [[0.3, 0.3], [0.7, 0.3], [0.3, 0.72], [0.72, 0.72]];
      for (const [s, t] of plates) {
        const [px, py] = pt(s, t);
        pixEllipse(ctx, px, py, 5, 2, "#f8f4ea");
        pixEllipse(ctx, px, py, 3, 1, "#d9d0bc");
      }
      for (const [s, t] of [[0.52, 0.18], [0.5, 0.86], [0.14, 0.52], [0.88, 0.5]]) {
        const [px, py] = pt(s, t);
        R(px - 1, py - 5, 3, 4, "#e8b53a");
        R(px - 2, py - 6, 5, 1, "#f8dc7e");
        R(px, py - 1, 1, 2, "#b8872f");
      }
      const [cx, cy] = pt(0.5, 0.5);
      R(cx - 4, cy - 2, 8, 2, "#d9a933");
      R(cx - 1, cy - 12, 3, 10, "#f6f1e2");
      R(cx - 1, cy - 12, 1, 10, "#ffffff");
      R(cx - 1, cy - 4, 2, 2, "#e0d6bd");
      R(cx - 1, cy - 16, 2, 4, "#ffd75e");
      R(cx - 1, cy - 14, 1, 2, "#ff9a35");
    }
  }),
  mesa_leitura: () => ({
    w: 66,
    h: 56,
    ax: 33,
    ay: 42,
    draw(ctx, R) {
      miniBox(ctx, 33, 24, 27, 13, 4, "#b0763f", "#93602f", "#7c4f27");
      pixLine(ctx, 18, 17, 48, 32, alpha("#000000", 0.12));
      R(8, 29, 4, 18, "#7c4f27");
      R(8, 29, 1, 18, "#9a6a3a");
      R(53, 29, 4, 18, "#6b4422");
      R(31, 41, 4, 9, "#6b4422");
      R(24, 18, 12, 8, "#f4ecd8");
      R(30, 18, 1, 8, "#c9bfa8");
      R(25, 20, 4, 1, "#8a8a94");
      R(25, 22, 4, 1, "#8a8a94");
      R(32, 20, 3, 1, "#8a8a94");
      R(32, 22, 3, 1, "#8a8a94");
      R(45, 17, 4, 5, "#2a2438");
      R(47, 11, 1, 6, "#f0ead8");
      R(48, 10, 2, 2, "#f0ead8");
      R(14, 12, 3, 8, "#f4efe0");
      R(14, 10, 3, 2, "#ffd75e");
      R(15, 9, 1, 1, "#ff9a35");
    }
  }),
  banco: () => ({
    w: 106,
    h: 70,
    ax: 52,
    ay: 40,
    draw(ctx, R) {
      const { D, B, C } = prism(ctx, 52, 26, 2, 1, 4, "#a3683a", "#85522c", "#6f4424");
      pixLine(ctx, 44, 14, 84, 34, alpha("#000000", 0.12));
      R(D[0] + 2, D[1] + 4, 4, 12, "#6f4424");
      R(D[0] + 2, D[1] + 4, 1, 12, "#8a5a2f");
      R(B[0] - 7, B[1] + 4, 4, 12, "#5c3a1e");
      R(C[0] - 3, C[1] + 4, 4, 12, "#5c3a1e");
      R(C[0] - 3, C[1] + 4, 1, 12, "#7a4d2a");
    }
  }),
  bau: () => ({
    w: 50,
    h: 46,
    ax: 25,
    ay: 36,
    draw(ctx, R) {
      miniBox(ctx, 25, 22, 19, 10, 10, "#9a6234", "#7c4d27", "#683f20");
      R(6, 12, 38, 2, "#bb824c");
      fillPolyPx(ctx, [[8, 22], [12, 24], [12, 34], [8, 32]], "#d9a933");
      fillPolyPx(ctx, [[22, 34], [26, 32], [26, 42], [22, 44]], "#b8872f");
      fillPolyPx(ctx, [[40, 22], [44, 20], [44, 30], [40, 32]], "#b8872f");
      R(22, 25, 5, 5, "#e8b53a");
      R(23, 27, 2, 2, "#3a2618");
      R(23, 25, 1, 5, "#f8dc7e");
    }
  }),
  estante: (o) => ({
    w: 58,
    h: 88,
    ax: 28,
    ay: 80,
    draw(ctx, R) {
      const wood = ["#6b4426", "#7b4d2a", "#5f5a70"][(o.variant ?? 0) % 3];
      const woodL = lighten(wood, 0.22);
      const woodD = darken(wood, 0.25);
      R(4, 4, 48, 76, wood);
      R(52, 6, 4, 74, woodD);
      R(6, 8, 44, 68, "#33211a");
      R(2, 0, 54, 7, woodL);
      R(2, 0, 54, 2, lighten(wood, 0.4));
      R(2, 78, 54, 8, woodD);
      R(4, 53, 2, 27, woodL);
      for (let i = 0; i < 4; i++) {
        const baseY = 25 + i * 17;
        R(6, baseY, 46, 3, woodL);
        R(6, baseY + 2, 46, 1, woodD);
        booksRow(ctx, R, 8, 47, baseY, 17, i * 3 + (o.variant ?? 0) % 3);
        R(48, baseY - 15, 2, 15, woodD);
      }
    }
  }),
  armario: () => ({
    w: 58,
    h: 92,
    ax: 28,
    ay: 84,
    draw(ctx, R) {
      R(4, 6, 48, 78, "#7b4d2a");
      R(51, 8, 3, 76, "#55351d");
      R(2, 1, 54, 7, "#9a6234");
      R(2, 1, 54, 2, "#bd854e");
      R(2, 82, 54, 8, "#5b3a22");
      R(6, 10, 20, 68, "#8f5c34");
      R(29, 10, 20, 68, "#84542f");
      R(9, 14, 14, 26, "#a06a3d");
      R(9, 45, 14, 27, "#a06a3d");
      R(32, 14, 14, 26, "#95603a");
      R(32, 45, 14, 27, "#95603a");
      R(10, 16, 12, 1, "#b97d48");
      R(33, 16, 12, 1, "#a87041");
      R(24, 40, 2, 8, "#e8b53a");
      R(29, 40, 2, 8, "#e8b53a");
      R(24, 40, 1, 8, "#f8dc7e");
    }
  }),
  cama: (o) => ({
    w: 106,
    h: 84,
    ax: 52,
    ay: 56,
    draw(ctx, R) {
      const hc = o.house !== void 0 && o.house >= 0 ? HOUSE_COLORS[o.house] : { main: "#8a3a3a", trim: "#e8b53a" };
      const main = hc.main;
      const trim = hc.trim;
      const { A, D, C, B } = prism(ctx, 52, 42, 1, 2, 12, "#ece4d2", "#cfc5ae", "#b9ae95");
      const mixPt = (p2, q, t) => [p2[0] + (q[0] - p2[0]) * t, p2[1] + (q[1] - p2[1]) * t];
      const t0 = 0.36;
      const a0 = mixPt(A, D, t0);
      const b0 = mixPt(B, C, t0);
      fillPolyPx(ctx, [a0, b0, C, D], main);
      fillPolyPx(ctx, [mixPt(a0, b0, 0), mixPt(a0, b0, 1), mixPt(b0, C, 0.08), mixPt(a0, D, 0.08)], trim);
      fillPolyPx(ctx, [mixPt(a0, D, 0), D, [D[0], D[1] + 12], [a0[0], a0[1] + 12]], main);
      fillPolyPx(ctx, [a0, mixPt(a0, D, 0.1), [mixPt(a0, D, 0.1)[0], mixPt(a0, D, 0.1)[1] + 12], [a0[0], a0[1] + 12]], trim);
      fillPolyPx(ctx, [[b0[0], b0[1]], C, [C[0], C[1] + 12], [b0[0], b0[1] + 12]], darken(main, 0.2));
      const pc = mixPt(mixPt(A, B, 0.5), mixPt(D, C, 0.5), 0.17);
      pixEllipse(ctx, pc[0], pc[1] + 1, 13, 7, "#d9d0bc");
      pixEllipse(ctx, pc[0], pc[1] - 1, 13, 6, "#f8f4ea");
      R(pc[0] - 9, pc[1] - 5, 8, 1, "#ffffff");
      const head = [
        [A[0] + 2, A[1] - 20],
        [D[0] + 2, D[1] - 20],
        [D[0] + 2, D[1] + 10],
        [A[0] + 2, A[1] + 10]
      ];
      fillPolyPx(ctx, head, "#7b4d2a");
      fillPolyPx(ctx, [[A[0] - 2, A[1] - 21], [D[0] + 4, D[1] - 21], [D[0] + 4, D[1] - 17], [A[0] - 2, A[1] - 17]], "#a3683a");
      fillPolyPx(ctx, [[A[0] + 6, A[1] - 15], [D[0] + 6, D[1] - 15], [D[0] + 6, D[1] - 2], [A[0] + 6, A[1] - 2]], "#9a6234");
      R(A[0] - 3, A[1] - 25, 5, 5, "#e8b53a");
      R(A[0] - 3, A[1] - 25, 2, 2, "#fff0b0");
    }
  }),
  caldeirao: () => ({
    w: 46,
    h: 48,
    ax: 22,
    ay: 38,
    draw(ctx, R) {
      R(10, 38, 6, 5, "#1f1c27");
      R(28, 38, 6, 5, "#1f1c27");
      pixEllipse(ctx, 22, 28, 16, 12, "#2f2b38");
      R(4, 22, 3, 5, "#47425a");
      R(37, 22, 3, 5, "#47425a");
      R(9, 23, 3, 10, "#4a4560");
      R(12, 20, 8, 2, "#47425a");
      R(5, 15, 34, 4, "#47425a");
      R(7, 15, 30, 1, "#6f6988");
      pixEllipse(ctx, 22, 16, 13, 4, "#3fd06a");
      pixEllipse(ctx, 19, 15, 7, 2, "#7de89a");
      R(13, 13, 4, 1, "#c4ffd4");
      R(29, 12, 3, 2, "#b6ffc9");
      R(24, 11, 2, 2, "#b6ffc9");
      R(8, 28, 12, 2, "#221f2b");
    }
  }),
  caldeirao_grande: () => ({
    w: 134,
    h: 104,
    ax: 66,
    ay: 66,
    draw(ctx, R) {
      miniBox(ctx, 66, 78, 36, 18, 5, "#5a5468", "#454052", "#383444");
      pixEllipse(ctx, 66, 84, 22, 6, "#ff8c2e");
      pixEllipse(ctx, 66, 84, 14, 4, "#ffd75e");
      pixEllipse(ctx, 66, 56, 42, 27, "#2f2b38");
      R(26, 34, 80, 8, "#4a4560");
      R(30, 34, 72, 2, "#6f6988");
      R(20, 46, 7, 12, "#454052");
      R(105, 46, 7, 12, "#454052");
      R(34, 48, 5, 16, "#4a4560");
      R(40, 44, 10, 3, "#47425a");
      pixEllipse(ctx, 66, 38, 35, 8, "#3fd06a");
      pixEllipse(ctx, 58, 36, 20, 3, "#7de89a");
      pixEllipse(ctx, 82, 40, 10, 2, "#2aa856");
      R(44, 34, 8, 2, "#c4ffd4");
      R(74, 33, 6, 2, "#c4ffd4");
      pixLine(ctx, 86, 14, 98, 40, "#9a6234", 3);
      pixEllipse(ctx, 98, 42, 6, 3, "#7b4d2a");
    }
  }),
  lareira: () => ({
    w: 68,
    h: 86,
    ax: 32,
    ay: 64,
    draw(ctx, R) {
      R(4, 10, 56, 58, "#8a8296");
      for (let y = 18; y < 66; y += 8) R(6, y, 52, 1, "#6f6880");
      R(4, 10, 6, 58, "#a29ab0");
      R(54, 10, 6, 58, "#6f6880");
      R(0, 4, 64, 8, "#b5adc0");
      R(0, 4, 64, 2, "#d8d2e2");
      R(0, 11, 64, 1, "#7d7590");
      archOpening(ctx, 16, 30, 34, 36, "#241a20");
      R(22, 56, 24, 4, "#5b3a22");
      R(25, 53, 18, 4, "#6b4426");
      pixEllipse(ctx, 33, 52, 11, 9, "#f26a1e");
      pixEllipse(ctx, 33, 53, 8, 7, "#ff8c2e");
      pixEllipse(ctx, 33, 55, 5, 4, "#ffd75e");
      R(6, 66, 52, 6, "#6b6478");
      R(6, 66, 52, 1, "#8a829e");
      R(14, 14, 10, 8, "#d9a933");
      R(16, 16, 6, 4, "#e85a5a");
      R(44, 14, 8, 6, "#3f8a58");
      R(46, 16, 4, 2, "#e8f5e0");
    }
  }),
  mandragora: () => ({
    w: 42,
    h: 54,
    ax: 20,
    ay: 44,
    draw(ctx, R) {
      pixEllipse(ctx, 20, 8, 10, 7, "#3f8a45");
      pixEllipse(ctx, 14, 13, 6, 5, "#57a545");
      pixEllipse(ctx, 27, 13, 6, 5, "#4f9a3f");
      R(11, 5, 4, 2, "#7de06a");
      R(18, 15, 2, 6, "#4f8a3a");
      R(25, 4, 2, 2, "#8fdc7e");
      pixEllipse(ctx, 20, 28, 8, 6, "#7a5a3a");
      R(18, 25, 2, 2, "#2a1a15");
      R(22, 25, 2, 2, "#2a1a15");
      R(19, 30, 3, 1, "#3a2618");
      fillPolyPx(ctx, [[8, 34], [32, 34], [28, 46], [12, 46]], "#b56a45");
      R(6, 31, 28, 4, "#c97a52");
      R(8, 31, 24, 1, "#e09a72");
      R(13, 38, 2, 6, "#96543a");
      R(26, 36, 2, 8, "#96543a");
      R(10, 33, 20, 2, "#4a3223");
    }
  }),
  candelabro: () => ({
    w: 38,
    h: 86,
    ax: 18,
    ay: 76,
    draw(ctx, R) {
      miniBox(ctx, 18, 68, 11, 5, 4, "#d9a933", "#a67c1f", "#8a6518");
      R(17, 26, 3, 43, "#d9a933");
      R(17, 26, 1, 43, "#f6d76a");
      R(6, 32, 24, 3, "#d9a933");
      R(6, 32, 24, 1, "#f6d76a");
      R(6, 32, 2, 7, "#d9a933");
      R(28, 32, 2, 7, "#b8872f");
      R(4, 29, 6, 3, "#c9a03a");
      R(14, 28, 8, 3, "#c9a03a");
      R(26, 29, 6, 3, "#c9a03a");
      R(5, 19, 4, 11, "#f4efe0");
      R(16, 15, 4, 13, "#f4efe0");
      R(27, 19, 4, 11, "#f4efe0");
      R(6, 19, 1, 10, "#ffffff");
      R(17, 15, 1, 12, "#ffffff");
      R(28, 19, 1, 10, "#ffffff");
      for (const [fx, fy] of [[6, 15], [17, 11], [28, 15]]) {
        R(fx, fy, 2, 4, "#ffd75e");
        R(fx, fy + 3, 2, 1, "#ff9a35");
        R(fx, fy - 1, 2, 1, "#fff3b0");
      }
    }
  }),
  trofeu: () => ({
    w: 42,
    h: 66,
    ax: 20,
    ay: 56,
    draw(ctx, R) {
      miniBox(ctx, 20, 46, 12, 6, 8, "#d8d2df", "#b3acc0", "#9992a8");
      R(16, 43, 8, 4, "#e8b53a");
      R(17, 44, 6, 1, "#3a2618");
      R(18, 31, 4, 7, "#d9a933");
      R(19, 31, 1, 7, "#f6d76a");
      R(11, 18, 18, 10, "#e8b53a");
      R(10, 16, 20, 3, "#f6d76a");
      R(14, 28, 12, 3, "#b8872f");
      R(13, 19, 2, 6, "#fff0b0");
      R(7, 19, 4, 2, "#d9a933");
      R(6, 21, 2, 6, "#d9a933");
      R(29, 19, 4, 2, "#d9a933");
      R(32, 21, 2, 6, "#b8872f");
      R(20, 20, 2, 2, "#fff6c8");
    }
  }),
  coruja: () => ({
    w: 50,
    h: 64,
    ax: 24,
    ay: 54,
    draw(ctx, R) {
      miniBox(ctx, 24, 48, 12, 6, 4, "#8a5a34", "#6b4426", "#5b3a22");
      R(22, 26, 4, 22, "#7b4d2a");
      R(22, 26, 1, 22, "#9a6a3a");
      R(9, 27, 30, 3, "#8a5a34");
      R(9, 27, 30, 1, "#b07c4c");
      R(15, 2, 4, 5, "#cfc4b0");
      R(29, 2, 4, 5, "#cfc4b0");
      pixEllipse(ctx, 24, 14, 10, 11, "#e8e0d0");
      pixEllipse(ctx, 24, 17, 6, 7, "#cfc4b0");
      R(13, 12, 3, 10, "#cfc4b0");
      R(32, 12, 3, 10, "#bfb4a0");
      pixEllipse(ctx, 19, 11, 3, 3, "#f2c94c");
      pixEllipse(ctx, 29, 11, 3, 3, "#f2c94c");
      R(19, 11, 2, 2, "#2a1a15");
      R(29, 11, 2, 2, "#2a1a15");
      R(23, 14, 3, 3, "#e08a2e");
      R(20, 25, 3, 2, "#e08a2e");
      R(26, 25, 3, 2, "#e08a2e");
      R(24, 6, 1, 3, "#cfc4b0");
    }
  }),
  vassoura: () => ({
    w: 58,
    h: 46,
    ax: 28,
    ay: 38,
    draw(ctx, R) {
      R(8, 16, 3, 20, "#6b4426");
      R(46, 16, 3, 20, "#6b4426");
      R(4, 34, 48, 4, "#8a5a34");
      R(4, 34, 48, 1, "#b07c4c");
      fillPolyPx(ctx, [[12, 11], [2, 9], [2, 23], [12, 21]], "#d9b05a");
      R(3, 11, 2, 10, "#b88f3e");
      R(6, 10, 2, 12, "#b88f3e");
      R(11, 11, 3, 10, "#c9372e");
      R(14, 13, 30, 3, "#b0763f");
      R(14, 13, 30, 1, "#d09a5c");
      R(43, 12, 5, 5, "#e8b53a");
    }
  }),
  pocao_mesa: () => ({
    w: 56,
    h: 58,
    ax: 26,
    ay: 46,
    draw(ctx, R) {
      miniBox(ctx, 26, 34, 20, 10, 4, "#8a5a34", "#6b4426", "#5b3a22");
      R(7, 38, 3, 10, "#6b4426");
      R(42, 38, 3, 10, "#5b3a22");
      R(24, 43, 3, 7, "#5b3a22");
      R(11, 25, 6, 8, "#8fe07a");
      R(11, 25, 2, 8, "#c4ffd4");
      R(12, 22, 4, 3, "#8fe07a");
      R(13, 20, 2, 2, "#c9a06a");
      pixEllipse(ctx, 26, 25, 5, 5, "#b66be0");
      R(25, 19, 2, 3, "#b66be0");
      R(25, 17, 2, 2, "#c9a06a");
      R(22, 23, 2, 2, "#e0b0ff");
      R(36, 21, 5, 9, "#e85a5a");
      R(36, 21, 1, 9, "#ff9a9a");
      R(37, 18, 3, 3, "#e85a5a");
      R(38, 16, 2, 2, "#c9a06a");
      R(30, 31, 9, 2, "#f0e6cf");
      R(31, 30, 1, 1, "#f0e6cf");
    }
  }),
  fonte: () => ({
    w: 134,
    h: 112,
    ax: 66,
    ay: 74,
    draw(ctx, R) {
      const { A, B, C, D } = prism(ctx, 66, 58, 2, 2, 16, "#c9c2d4", "#a49bb2", "#8a829e");
      const mixPt = (p2, q, t) => [p2[0] + (q[0] - p2[0]) * t, p2[1] + (q[1] - p2[1]) * t];
      fillPolyPx(ctx, [mixPt(A, B, 0.12), mixPt(B, C, 0.12), mixPt(C, D, 0.12), mixPt(D, A, 0.12)], "#4aa8e8");
      fillPolyPx(ctx, [mixPt(A, B, 0.2), mixPt(B, C, 0.2), mixPt(C, D, 0.2), mixPt(D, A, 0.2)], "#6cc0f0");
      for (const [s, t] of [[0.3, 0.4], [0.65, 0.3], [0.5, 0.7], [0.25, 0.7]]) {
        const p2 = mixPt(mixPt(A, B, s), mixPt(D, C, s), t);
        R(p2[0], p2[1], 5, 1, "#a8e0fa");
      }
      R(62, 26, 8, 26, "#b3acc0");
      R(62, 26, 2, 26, "#d8d2df");
      R(68, 26, 2, 26, "#8a829e");
      miniBox(ctx, 66, 34, 14, 7, 4, "#d8d2df", "#b3acc0", "#9992a8");
      R(65, 16, 2, 12, "#8fd4f8");
      R(63, 28, 2, 2, "#c4ecff");
      R(67, 28, 2, 2, "#c4ecff");
      R(64, 12, 4, 2, "#c4ecff");
      fillPolyPx(ctx, [[D[0], D[1] + 11], [C[0], C[1] + 11], [C[0], C[1] + 13], [D[0], D[1] + 13]], "#b8aed0");
      fillPolyPx(ctx, [[B[0], B[1] + 11], [C[0], C[1] + 11], [C[0], C[1] + 13], [B[0], B[1] + 13]], "#8f86a8");
    }
  }),
  malas: () => ({
    w: 52,
    h: 44,
    ax: 25,
    ay: 34,
    draw(ctx, R) {
      R(13, 5, 8, 4, "#4a2f1b");
      R(2, 9, 30, 6, "#9a6234");
      R(2, 9, 30, 1, "#bb824c");
      R(4, 14, 26, 18, "#7b4d2a");
      R(8, 9, 3, 23, "#d9a933");
      R(23, 9, 3, 23, "#b8872f");
      R(4, 22, 26, 1, "#5b3a22");
      R(28, 24, 18, 14, "#a33a3a");
      R(28, 24, 18, 5, "#bf4a4a");
      R(35, 28, 4, 4, "#e8b53a");
      R(36, 29, 2, 2, "#5b3a22");
    }
  }),
  armadura: () => ({
    w: 46,
    h: 86,
    ax: 22,
    ay: 76,
    draw(ctx, R) {
      miniBox(ctx, 22, 68, 12, 6, 5, "#8a829e", "#6b6478", "#575066");
      R(20, 5, 4, 4, "#b83a3a");
      R(18, 4, 8, 3, "#d04a4a");
      R(15, 52, 5, 13, "#a8b0c0");
      R(24, 52, 5, 13, "#98a0b2");
      R(13, 64, 9, 4, "#b8c0d0");
      R(23, 64, 9, 4, "#98a0b2");
      R(13, 47, 18, 7, "#b8c0d0");
      R(11, 30, 22, 18, "#b8c0d0");
      R(13, 32, 3, 12, "#e0e6f0");
      R(29, 32, 3, 14, "#8a92a4");
      R(11, 44, 22, 3, "#6b5a44");
      R(20, 44, 4, 3, "#e8b53a");
      pixEllipse(ctx, 9, 32, 6, 5, "#c9d0de");
      pixEllipse(ctx, 35, 32, 6, 5, "#a8b0c0");
      R(4, 36, 5, 16, "#a8b0c0");
      R(4, 36, 1, 16, "#c9d0de");
      R(35, 36, 5, 16, "#98a0b2");
      R(4, 50, 5, 5, "#c9d0de");
      R(35, 50, 5, 5, "#b8c0d0");
      pixEllipse(ctx, 22, 21, 9, 10, "#c9d0de");
      R(13, 21, 18, 4, "#2a2438");
      R(16, 22, 2, 2, "#8a92a4");
      R(21, 22, 2, 2, "#8a92a4");
      R(26, 22, 2, 2, "#8a92a4");
      R(17, 13, 8, 2, "#e0e6f0");
      R(19, 25, 6, 1, "#8a92a4");
    }
  }),
  hoops: () => ({
    w: 192,
    h: 132,
    ax: 95,
    ay: 92,
    draw(ctx, R) {
      const gold = "#d9a933";
      const goldL = "#f6d76a";
      const goldD = "#a67c1f";
      R(48, 38, 5, 48, gold);
      R(48, 38, 1, 48, goldL);
      R(46, 84, 9, 4, goldD);
      ring(ctx, 50, 30, 14, 9, gold);
      ring(ctx, 50, 30, 14, 13, goldL);
      R(93, 34, 6, 58, gold);
      R(93, 34, 2, 58, goldL);
      R(90, 88, 12, 4, goldD);
      ring(ctx, 96, 24, 16, 11, gold);
      ring(ctx, 96, 24, 16, 15, goldL);
      R(139, 48, 5, 50, gold);
      R(139, 48, 1, 50, goldL);
      R(137, 94, 9, 4, goldD);
      ring(ctx, 141, 41, 14, 9, gold);
      ring(ctx, 141, 41, 14, 13, goldL);
    }
  }),
  bau_quadribol: () => ({
    w: 58,
    h: 48,
    ax: 28,
    ay: 38,
    draw(ctx, R) {
      R(4, 6, 44, 11, "#9a6234");
      R(6, 9, 40, 7, "#5b3a22");
      R(6, 20, 40, 17, "#7b4d2a");
      R(12, 18, 3, 19, "#d9a933");
      R(37, 18, 3, 19, "#b8872f");
      R(4, 6, 44, 2, "#bb824c");
      pixEllipse(ctx, 27, 15, 9, 8, "#c9372e");
      R(22, 9, 5, 2, "#e86a5a");
      R(24, 15, 6, 1, "#8a2420");
      pixEllipse(ctx, 45, 19, 5, 5, "#3a3342");
      R(43, 16, 2, 2, "#5c5468");
    }
  }),
  planta: () => ({
    w: 38,
    h: 50,
    ax: 18,
    ay: 40,
    draw(ctx, R) {
      pixEllipse(ctx, 18, 18, 10, 9, "#3f8a45");
      pixEllipse(ctx, 15, 14, 6, 6, "#57a545");
      pixEllipse(ctx, 23, 21, 6, 5, "#4f9a3f");
      R(11, 12, 3, 2, "#8fdc7e");
      R(22, 17, 2, 2, "#7de06a");
      fillPolyPx(ctx, [[10, 28], [26, 28], [23, 40], [13, 40]], "#b56a45");
      R(8, 25, 20, 4, "#c97a52");
      R(10, 25, 16, 1, "#e09a72");
      R(14, 32, 2, 7, "#96543a");
      R(22, 30, 2, 9, "#96543a");
    }
  }),
  balcao: (o) => ({
    w: 108,
    h: 82,
    ax: 52,
    ay: 42,
    draw(ctx, R) {
      const v = (o.variant ?? 0) % 4;
      const col = BALCAO_COLS[v];
      const colD = darken(col, 0.28);
      const colL = lighten(col, 0.16);
      const { A, B, C, D } = prism(ctx, 52, 24, 2, 1, 24, "#b0763f", col, colD);
      pixLine(ctx, 44, 12, 84, 32, alpha("#000000", 0.12));
      fillPolyPx(ctx, [[D[0] + 4, D[1] + 5], [C[0] - 3, C[1] - 2], [C[0] - 3, C[1] + 22], [D[0] + 4, D[1] + 29]], colL);
      fillPolyPx(ctx, [[D[0] + 7, D[1] + 9], [C[0] - 6, C[1] + 2], [C[0] - 6, C[1] + 18], [D[0] + 7, D[1] + 25]], col);
      R(C[0] - 3, C[1] + 21, 2, 4, "#d9a933");
      const pt = (s, t) => [
        A[0] + s * (B[0] - A[0]) + t * (D[0] - A[0]),
        A[1] + s * (B[1] - A[1]) + t * (D[1] - A[1])
      ];
      if (v === 0) {
        for (const [s, t] of [[0.25, 0.4], [0.55, 0.3], [0.7, 0.62], [0.35, 0.72]]) {
          const [px2, py2] = pt(s, t);
          R(px2 - 8, py2 - 3, 16, 4, "#7a3fa0");
          R(px2 - 8, py2 - 3, 16, 1, "#a66fd0");
          R(px2 - 5, py2 - 5, 10, 2, "#5a2c7a");
          R(px2 - 7, py2 - 7, 14, 2, "#f0e6d0");
        }
        const [px, py] = pt(0.5, 0.5);
        pixLine(ctx, px - 10, py + 2, px + 8, py - 5, "#6b4226", 2);
        R(px + 8, py - 7, 3, 2, "#ffffff");
      } else if (v === 1) {
        const [p1x, p1y] = pt(0.3, 0.45);
        R(p1x - 9, p1y - 2, 18, 5, "#2a9d8f");
        R(p1x - 9, p1y - 2, 18, 1, "#5ccfc2");
        R(p1x - 8, p1y - 6, 16, 4, "#d46a9a");
        R(p1x - 8, p1y - 6, 16, 1, "#f09cc0");
        R(p1x - 8, p1y - 5, 3, 3, "#b84f7e");
        const [p2x, p2y] = pt(0.68, 0.55);
        R(p2x - 10, p2y, 20, 4, "#7a3fa0");
        R(p2x - 6, p2y - 6, 12, 6, "#7a3fa0");
        R(p2x - 4, p2y - 10, 8, 4, "#7a3fa0");
        R(p2x - 1, p2y - 13, 3, 3, "#7a3fa0");
        R(p2x - 6, p2y - 2, 12, 2, "#e8b53a");
      } else if (v === 2) {
        for (const [s, t] of [[0.28, 0.5], [0.62, 0.32]]) {
          const [px2, py2] = pt(s, t);
          R(px2 - 9, py2 - 2, 18, 7, "#3f8a45");
          R(px2 - 9, py2 - 2, 18, 2, "#7dc46f");
          R(px2 - 9, py2 + 3, 18, 2, "#2a5e30");
          R(px2 - 7, py2, 14, 2, "#e8b53a");
        }
        const [px, py] = pt(0.35, 0.62);
        R(px - 6, py - 5, 12, 7, "#5aae45");
        R(px - 5, py - 8, 4, 4, "#e8f5e0");
        R(px + 1, py - 8, 4, 4, "#e8f5e0");
        R(px - 4, py - 7, 2, 2, "#2a1a15");
        R(px + 2, py - 7, 2, 2, "#2a1a15");
        R(px - 3, py - 1, 6, 1, "#2f6b28");
      } else {
        const [px, py] = pt(0.5, 0.5);
        R(px - 11, py + 4, 22, 3, "#b8872f");
        R(px - 11, py - 16, 22, 2, "#d9a933");
        for (const bx of [-11, -4, 4, 9]) R(px + bx, py - 14, 2, 18, "#d9a933");
        R(px - 9, py - 9, 18, 13, "#e8e0d0");
        R(px - 6, py - 13, 4, 4, "#e8e0d0");
        R(px + 2, py - 13, 4, 4, "#e8e0d0");
        pixEllipse(ctx, px - 4, py - 5, 2, 2, "#f2c94c");
        pixEllipse(ctx, px + 4, py - 5, 2, 2, "#f2c94c");
        R(px - 4, py - 5, 1, 1, "#2a1a15");
        R(px + 4, py - 5, 1, 1, "#2a1a15");
        R(px - 1, py - 2, 2, 2, "#e08a2e");
        R(px - 10, py - 18, 20, 2, "#e8b53a");
      }
    }
  })
};
function archOpening(ctx, x, y, w, h, color) {
  const r = Math.floor(w / 2);
  ctx.fillStyle = color;
  for (let yy = 0; yy < h; yy++) {
    let inset = 0;
    if (yy < r) {
      const k = r - yy;
      inset = Math.round(r - Math.sqrt(Math.max(0, r * r - k * k)));
    }
    ctx.fillRect(x + inset, y + yy, w - inset * 2, 1);
  }
}
function crateBuilder() {
  return {
    w: 44,
    h: 40,
    ax: 22,
    ay: 30,
    draw(ctx, R) {
      miniBox(ctx, 22, 20, 16, 8, 10, "#a3763f", "#855c30", "#6f4c27");
      R(9, 22, 26, 2, "#6f4c27");
      pixLine(ctx, 9, 21, 35, 30, "#855c30");
    }
  };
}
BUILDERS.crate = crateBuilder;
function hasPropSprite(kind) {
  return kind === "tapete" || Object.prototype.hasOwnProperty.call(BUILDERS, kind);
}

// src/engine/art_floor.ts
var WALL_CANVAS_H = WALL_TRIM + WALL_H;
function rgbaOf(hex) {
  return hexToRgb(hex);
}
var FLOORS = {
  stone(x, y, v) {
    const base = rgbaOf(v % 2 === 0 ? "#9892a2" : "#8f8999");
    const n = (hash(x, y, 11 + v) - 0.5) * 14;
    const moss = hash(x >> 1, y >> 1, 7 + v) > 0.965 ? -18 : 0;
    return [base[0] + n + moss * 0.4, base[1] + n + Math.abs(moss) * 0.7, base[2] + n + moss * 0.4];
  },
  stone_dark(x, y, v) {
    const base = rgbaOf(v % 2 === 0 ? "#514b60" : "#4a4458");
    const n = (hash(x, y, 23 + v) - 0.5) * 12;
    const moss = hash(x >> 2, y >> 1, 5 + v) > 0.94 ? 1 : 0;
    if (moss) return [base[0] - 6 + n, base[1] + 14 + n, base[2] - 4 + n];
    return [base[0] + n, base[1] + n, base[2] + n + 2];
  },
  checker(x, y, v) {
    const base = rgbaOf(v % 2 === 0 ? "#dccba6" : "#7d5a43");
    const n = (hash(x, y, 31 + v) - 0.5) * 10;
    return [base[0] + n, base[1] + n, base[2] + n];
  },
  wood(x, y, v) {
    const band = 2 * y - x + 1024 >> 4 & 1;
    const base = rgbaOf(band ? "#8c5b33" : "#7f522d");
    const joint = (x + 2 * y + 64 * (v % 2)) % 64 < 2 ? -16 : 0;
    const n = (hash(x, y, 41 + v) - 0.5) * 8 + joint;
    return [base[0] + n, base[1] + n * 0.8, base[2] + n * 0.6];
  },
  wood_dark(x, y, v) {
    const band = 2 * y - x + 1024 >> 4 & 1;
    const base = rgbaOf(band ? "#6f4224" : "#643a1f");
    const joint = (x + 2 * y + 64 * (v % 2)) % 64 < 2 ? -14 : 0;
    const n = (hash(x, y, 43 + v) - 0.5) * 7 + joint;
    return [base[0] + n, base[1] + n * 0.8, base[2] + n * 0.6];
  },
  grass(x, y, v) {
    const base = rgbaOf(v % 2 === 0 ? "#4f9c3f" : "#438c36");
    const n = (hash(x, y, 53 + v) - 0.5) * 16;
    const blade = hash(x >> 1, y, 59 + v) > 0.93 ? 16 : 0;
    return [base[0] + n + blade * 0.5, base[1] + n + blade, base[2] + n * 0.5];
  },
  cobble(x, y, v) {
    const base = rgbaOf(v % 2 === 0 ? "#b5a289" : "#a8947b");
    const n = (hash(x >> 1, y >> 1, 61 + v) - 0.5) * 18;
    return [base[0] + n, base[1] + n * 0.9, base[2] + n * 0.8];
  },
  carpet(x, y, v) {
    const base = rgbaOf(v % 2 === 0 ? "#8f2c33" : "#84272e");
    const n = (hash(x, y, 67 + v) - 0.5) * 8;
    return [base[0] + n, base[1] + n * 0.6, base[2] + n * 0.6];
  }
};
function decorSize(kind, text) {
  switch (kind) {
    case "janela":
      return { w: 30, h: 48, above: 46 };
    case "vitral":
      return { w: 32, h: 52, above: 48 };
    case "estandarte":
      return { w: 22, h: 44, above: 46 };
    case "tocha":
      return { w: 14, h: 24, above: 40 };
    case "quadro":
      return { w: 26, h: 32, above: 42 };
    case "placa": {
      const w = Math.max(30, (text || "").length * 5.8 + 16);
      return { w, h: 17, above: 52 };
    }
    case "estante_poes":
      return { w: 46, h: 42, above: 44 };
    case "estante_livros":
      return { w: 44, h: 58, above: 28 };
    case "fachada":
      return { w: 58, h: 62, above: 31 };
    case "placar_casas":
      return { w: 88, h: 46, above: 48 };
    default:
      return { w: 20, h: 20, above: 40 };
  }
}
function floorStyleExists(style) {
  return Object.prototype.hasOwnProperty.call(FLOORS, style);
}
function wallStyleExists(style) {
  return ["stone", "stone_dark", "tower", "brick", "wood", "stadium", "comunal"].includes(style);
}
function wallDecorKindExists(kind) {
  return [
    "janela",
    "vitral",
    "estandarte",
    "tocha",
    "quadro",
    "placa",
    "estante_poes",
    "estante_livros",
    "fachada",
    "placar_casas"
  ].includes(kind);
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  AV_H,
  AV_W,
  CARDS,
  FURNITURE,
  GESTURE_BASE_TOLERANCE,
  GESTURE_PASS,
  GESTURE_POINTS,
  GOAL_POINTS,
  HOUSE_COLORS,
  NPCS,
  OUTFITS,
  QUESTS,
  QUIZ,
  RECIPES,
  RIVALS,
  ROOMS,
  ROOM_INFO,
  ROOM_ORDER,
  WANDS,
  bus,
  clamp,
  decorSize,
  defaultLook,
  evalGesture,
  findPath,
  findPathToAdjacent,
  floorStyleExists,
  furnitureById,
  getRoom,
  hasPropSprite,
  idx,
  items,
  logic,
  net,
  npcs,
  potionQuality,
  resamplePolyline,
  rooms,
  shuffle,
  state,
  wallDecorKindExists,
  wallStyleExists,
  wandById
});
