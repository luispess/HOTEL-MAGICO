import { ExitDef, PropDef, RoomDef, RoomId, WallDecorDef, WallSide } from '../types';

const d = (wall: WallSide, u: number, kind: string, extra: Partial<WallDecorDef> = {}): WallDecorDef => ({ wall, u, kind, ...extra });
const p = (kind: string, x: number, y: number, extra: Partial<PropDef> = {}): PropDef => ({ kind, x, y, ...extra });

const GOLD = '#e8b53a';
const GREEN = '#3fd06a';

const SALAO: RoomDef = {
  id: 'salao', name: 'Salão Principal', subtitle: 'O coração de Hogwarts', w: 9, h: 6,
  floor: 'stone', wallL: 'stone', wallR: 'stone', ambient: 'salao',
  decorL: [d('L', 28, 'tocha'), d('L', 96, 'placar_casas'), d('L', 164, 'tocha')],
  decorR: [
    d('R', 62, 'janela'), d('R', 120, 'estandarte', { variant: 0 }), d('R', 150, 'estandarte', { variant: 1 }),
    d('R', 180, 'estandarte', { variant: 2 }), d('R', 210, 'estandarte', { variant: 3 }), d('R', 254, 'janela'),
  ],
  props: [
    p('mesa_festa', 3, 2, { fw: 3, fh: 2 }),
    p('banco', 3, 1, { fw: 3, fh: 1 }),
    p('banco', 3, 4, { fw: 3, fh: 1 }),
    p('armadura', 0, 1), p('armadura', 8, 1),
    p('candelabro', 2, 3), p('candelabro', 6, 3),
    p('planta', 8, 3),
  ],
  exits: [
    { x: 8, y: 5, to: 'patio', label: 'Pátio', spawn: [4, 1], color: GOLD, icon: 'door' },
    { x: 0, y: 5, to: 'beco', label: 'Beco Diagonal', spawn: [1, 5], color: GREEN, icon: 'floo' },
  ],
  npcs: [
    { id: 'dumbledore', x: 2, y: 1, facing: 'SE' },
    { id: 'mcgonagall', x: 6, y: 1, facing: 'SW' },
    { id: 'aluno_salao_1', x: 7, y: 3, radius: 1.5 },
    { id: 'aluno_salao_2', x: 1, y: 3, radius: 1.5 },
  ],
};

const PATIO: RoomDef = {
  id: 'patio', name: 'Pátio', subtitle: 'Hub de Hogwarts', w: 9, h: 7,
  floor: 'cobble', wallL: 'brick', wallR: 'brick', ambient: 'patio',
  decorL: [
    d('L', 36, 'estandarte', { variant: 0 }), d('L', 68, 'estandarte', { variant: 1 }),
    d('L', 112, 'janela'), d('L', 156, 'tocha'), d('L', 190, 'estandarte', { variant: 2 }),
  ],
  decorR: [
    d('R', 56, 'janela'), d('R', 100, 'tocha'), d('R', 140, 'estandarte', { variant: 3 }),
    d('R', 184, 'janela'), d('R', 228, 'estandarte', { variant: 0 }), d('R', 266, 'tocha'),
  ],
  props: [
    p('fonte', 3, 2, { fw: 3, fh: 3 }),
    p('banco', 2, 5, { fw: 3, fh: 1 }),
    p('candelabro', 5, 1),
    p('malas', 2, 0),
    p('planta', 1, 0), p('planta', 0, 2), p('planta', 8, 4), p('planta', 0, 6),
  ],
  exits: [
    { x: 4, y: 0, to: 'salao', label: 'Salão Principal', spawn: [7, 5], color: GOLD, icon: 'door' },
    { x: 0, y: 3, to: 'masmorras', label: 'Masmorras', spawn: [6, 5], color: '#9a7fe0', icon: 'stairs' },
    { x: 8, y: 2, to: 'torre', label: 'Torre de Feitiços', spawn: [6, 5], color: '#6fb6f0', icon: 'stairs' },
    { x: 1, y: 6, to: 'biblioteca', label: 'Biblioteca', spawn: [7, 5], color: '#d9a05a', icon: 'door' },
    { x: 8, y: 6, to: 'quadribol', label: 'Campo de Quadribol', spawn: [8, 5], color: '#e85a5a', icon: 'broom' },
    { x: 7, y: 0, to: 'comunal', label: 'Sala Comunal', spawn: [6, 5], color: '#f0c95a', icon: 'arch' },
  ],
  npcs: [
    { id: 'filch', x: 2, y: 3, facing: 'SE' },
    { id: 'fred_patio', x: 6, y: 5, facing: 'NW' },
    { id: 'aluno_patio_1', x: 6, y: 4, radius: 1.2 },
    { id: 'aluno_patio_2', x: 1, y: 2, radius: 1.2 },
  ],
};

const MASMORRAS: RoomDef = {
  id: 'masmorras', name: 'Masmorras', subtitle: 'Aula de Poções', w: 8, h: 6,
  floor: 'stone_dark', wallL: 'stone_dark', wallR: 'stone_dark', ambient: 'masmorras',
  decorL: [d('L', 20, 'tocha'), d('L', 62, 'estante_poes'), d('L', 128, 'estante_poes'), d('L', 172, 'tocha')],
  decorR: [
    d('R', 48, 'estante_poes'), d('R', 92, 'tocha'), d('R', 130, 'estante_poes'),
    d('R', 200, 'estante_poes'), d('R', 240, 'tocha'),
  ],
  props: [
    p('caldeirao_grande', 2, 1, { fw: 3, fh: 2, action: 'potions', name: 'Caldeirão da Aula' }),
    p('pocao_mesa', 5, 1, { fw: 2, fh: 1 }),
    p('caldeirao', 0, 4), p('mandragora', 1, 4),
    p('bau', 7, 1), p('candelabro', 7, 3),
  ],
  exits: [{ x: 7, y: 5, to: 'patio', label: 'Pátio', spawn: [1, 3], color: GOLD, icon: 'stairs' }],
  npcs: [
    { id: 'snape', x: 5, y: 3, facing: 'SW' },
    { id: 'aluno_masmorras_1', x: 1, y: 2, radius: 1.2 },
  ],
};

const TORRE: RoomDef = {
  id: 'torre', name: 'Torre de Feitiços', subtitle: 'Sala do Professor Flitwick', w: 8, h: 6,
  floor: 'wood', wallL: 'tower', wallR: 'tower', ambient: 'torre',
  decorL: [d('L', 44, 'vitral'), d('L', 100, 'estandarte', { variant: 2 }), d('L', 150, 'vitral'), d('L', 178, 'tocha')],
  decorR: [
    d('R', 48, 'vitral'), d('R', 112, 'vitral'), d('R', 144, 'tocha'),
    d('R', 178, 'vitral'), d('R', 226, 'estandarte', { variant: 2 }), d('R', 246, 'tocha'),
  ],
  props: [
    p('mesa_leitura', 2, 2, { fw: 2, fh: 1 }),
    p('estante', 0, 3), p('estante', 7, 2),
    p('candelabro', 1, 0),
    p('banco', 2, 4, { fw: 3, fh: 1 }),
    p('planta', 6, 1),
  ],
  exits: [{ x: 7, y: 5, to: 'patio', label: 'Pátio', spawn: [7, 2], color: GOLD, icon: 'stairs' }],
  npcs: [
    { id: 'flitwick', x: 3, y: 1, facing: 'SE' },
    { id: 'aluno_torre_1', x: 5, y: 4, radius: 1.2 },
  ],
};

const BIBLIOTECA: RoomDef = {
  id: 'biblioteca', name: 'Biblioteca', subtitle: 'Livros e segredos', w: 9, h: 6,
  floor: 'wood_dark', wallL: 'wood', wallR: 'wood', ambient: 'biblioteca',
  decorL: [d('L', 38, 'estante_livros'), d('L', 104, 'estante_livros'), d('L', 168, 'estante_livros')],
  decorR: [
    d('R', 46, 'estante_livros'), d('R', 114, 'estante_livros'), d('R', 182, 'estante_livros'), d('R', 246, 'janela'),
  ],
  props: [
    p('mesa_leitura', 2, 2, { fw: 2, fh: 1 }), p('mesa_leitura', 5, 2, { fw: 2, fh: 1 }),
    p('mesa_leitura', 2, 4, { fw: 2, fh: 1 }), p('mesa_leitura', 5, 4, { fw: 2, fh: 1 }),
    p('cadeira', 1, 2), p('cadeira', 7, 2), p('cadeira', 1, 4), p('cadeira', 7, 4),
    p('estante', 4, 0), p('candelabro', 0, 1),
  ],
  exits: [{ x: 8, y: 5, to: 'patio', label: 'Pátio', spawn: [1, 5], color: GOLD, icon: 'door' }],
  npcs: [
    { id: 'pince', x: 4, y: 3, facing: 'SW' },
    { id: 'aluno_biblioteca_1', x: 7, y: 3, radius: 1.1 },
    { id: 'aluno_biblioteca_2', x: 0, y: 3, radius: 1.1 },
  ],
};

const QUADRIBOL: RoomDef = {
  id: 'quadribol', name: 'Campo de Quadribol', subtitle: 'Voe e pegue o pomo de ouro', w: 10, h: 6,
  floor: 'grass', wallL: 'stadium', wallR: 'stadium', ambient: 'quadribol',
  decorL: [
    d('L', 36, 'estandarte', { variant: 0 }), d('L', 68, 'estandarte', { variant: 2 }),
    d('L', 108, 'tocha'), d('L', 144, 'estandarte', { variant: 1 }), d('L', 178, 'tocha'),
  ],
  decorR: [
    d('R', 44, 'estandarte', { variant: 0 }), d('R', 78, 'estandarte', { variant: 1 }),
    d('R', 112, 'estandarte', { variant: 2 }), d('R', 146, 'estandarte', { variant: 3 }),
    d('R', 190, 'tocha'), d('R', 218, 'tocha'), d('R', 278, 'placa', { text: 'Quadribol' }),
  ],
  props: [
    p('hoops', 4, 0, { fw: 3, fh: 1 }),
    p('bau_quadribol', 1, 1), p('bau_quadribol', 8, 1),
    p('banco', 0, 3, { fw: 3, fh: 1 }),
    p('vassoura', 1, 4), p('planta', 9, 3),
  ],
  exits: [{ x: 9, y: 5, to: 'patio', label: 'Pátio', spawn: [7, 5], color: GOLD, icon: 'broom' }],
  npcs: [
    { id: 'hooch', x: 5, y: 4, facing: 'SE' },
    { id: 'aluno_quadribol_1', x: 3, y: 5, radius: 1.2 },
  ],
};

const BECO: RoomDef = {
  id: 'beco', name: 'Beco Diagonal', subtitle: 'Lojas e magia', w: 8, h: 7,
  floor: 'cobble', wallL: 'brick', wallR: 'brick', ambient: 'beco',
  decorL: [
    d('L', 36, 'estandarte', { variant: 0 }), d('L', 68, 'estandarte', { variant: 1 }),
    d('L', 112, 'janela'), d('L', 152, 'tocha'), d('L', 192, 'estandarte', { variant: 2 }),
  ],
  decorR: [
    d('R', 44, 'fachada', { variant: 0 }), d('R', 104, 'fachada', { variant: 1 }),
    d('R', 164, 'fachada', { variant: 2 }), d('R', 224, 'fachada', { variant: 3 }),
  ],
  props: [
    p('balcao', 1, 1, { fw: 2, fh: 1, variant: 0, action: 'shop_wands', name: 'Balcão do Sr. Olivaras' }),
    p('balcao', 4, 1, { fw: 2, fh: 1, variant: 1, action: 'shop_outfits', name: 'Balcão da Madame Malkin' }),
    p('balcao', 6, 3, { fw: 2, fh: 1, variant: 2, action: 'shop_frogs', name: 'Balcão do Florean' }),
    p('candelabro', 3, 0), p('malas', 3, 4), p('caldeirao', 5, 4), p('planta', 0, 4),
  ],
  exits: [{ x: 0, y: 6, to: 'salao', label: 'Floo: Salão Principal', spawn: [1, 5], color: GREEN, icon: 'floo' }],
  npcs: [
    { id: 'ollivander', x: 1, y: 0, facing: 'SE' },
    { id: 'malkin', x: 4, y: 0, facing: 'SE' },
    { id: 'florean', x: 6, y: 2, facing: 'SE' },
    { id: 'aluno_beco_1', x: 3, y: 3, radius: 1.3 },
    { id: 'aluno_beco_2', x: 4, y: 5, radius: 1.2 },
  ],
};

// Cada casa tem a sua propria Sala Comunal: piso, paredes, decoracao e moveis diferentes.
const COMUNAL_GRIFFIN: RoomDef = {
  id: 'comunal', name: 'Sala Comunal', subtitle: 'Torre da Grifinória', w: 8, h: 6, home: true,
  floor: 'wood', wallL: 'comunal', wallR: 'comunal', ambient: 'comunal',
  decorL: [d('L', 48, 'janela'), d('L', 110, 'estandarte', { variant: -1 }), d('L', 160, 'tocha')],
  decorR: [
    d('R', 48, 'janela'), d('R', 100, 'quadro'), d('R', 150, 'estandarte', { variant: -1 }),
    d('R', 206, 'janela'), d('R', 240, 'tocha'),
  ],
  props: [
    p('cama', 0, 0, { fw: 3, fh: 2, houseTint: true }),
    p('lareira', 3, 0, { fw: 2, fh: 1 }),
    p('estante', 6, 0),
    p('poltrona', 3, 2, { houseTint: true }), p('poltrona', 6, 2, { houseTint: true }),
    p('tapete', 3, 3, { fw: 3, fh: 2, layer: 'floor', houseTint: true }),
    p('mesa', 4, 3, { fw: 2, fh: 1 }),
    p('cadeira', 3, 3), p('cadeira', 6, 3),
    p('bau', 0, 4), p('planta', 0, 5),
  ],
  exits: [{ x: 7, y: 5, to: 'patio', label: 'Pátio', spawn: [6, 1], color: GOLD, icon: 'door' }],
  npcs: [{ id: 'colega_comunal', x: 5, y: 4, facing: 'NW', radius: 1.5 }],
};

const COMUNAL_SLYTHERIN: RoomDef = {
  id: 'comunal', name: 'Sala Comunal', subtitle: 'Masmorras da Sonserina', w: 8, h: 6, home: true,
  floor: 'stone_dark', wallL: 'stone_dark', wallR: 'stone_dark', ambient: 'comunal',
  decorL: [d('L', 30, 'tocha'), d('L', 80, 'estandarte', { variant: -1 }), d('L', 140, 'tocha'), d('L', 190, 'estandarte', { variant: -1 })],
  decorR: [
    d('R', 40, 'estandarte', { variant: -1 }), d('R', 90, 'estandarte', { variant: -1 }), d('R', 150, 'tocha'),
    d('R', 206, 'estandarte', { variant: -1 }), d('R', 248, 'tocha'),
  ],
  props: [
    p('estante', 0, 0), p('estante', 7, 0),
    p('lareira', 3, 0, { fw: 2, fh: 1 }),
    p('tapete', 2, 2, { fw: 4, fh: 2, layer: 'floor', houseTint: true }),
    p('mesa', 3, 2, { fw: 2, fh: 1 }),
    p('poltrona', 2, 2, { houseTint: true }), p('poltrona', 5, 2, { houseTint: true }),
    p('bau', 0, 3), p('caldeirao', 6, 3),
    p('banco', 1, 5, { fw: 3, fh: 1 }),
    p('planta', 0, 1),
  ],
  exits: [{ x: 7, y: 5, to: 'patio', label: 'Pátio', spawn: [6, 1], color: GOLD, icon: 'door' }],
  npcs: [{ id: 'colega_comunal', x: 5, y: 4, facing: 'NW', radius: 1.5 }],
};

const COMUNAL_RAVENCLAW: RoomDef = {
  id: 'comunal', name: 'Sala Comunal', subtitle: 'Torre da Corvina', w: 8, h: 6, home: true,
  floor: 'wood_dark', wallL: 'wood', wallR: 'wood', ambient: 'comunal',
  decorL: [d('L', 40, 'estante_livros'), d('L', 100, 'estante_livros'), d('L', 160, 'janela'), d('L', 210, 'estante_livros')],
  decorR: [
    d('R', 44, 'estante_livros'), d('R', 104, 'janela'), d('R', 164, 'estante_livros'), d('R', 230, 'estante_livros'),
  ],
  props: [
    p('estante', 0, 0), p('estante', 0, 1), p('estante', 7, 0), p('estante', 7, 1),
    p('lareira', 3, 0, { fw: 2, fh: 1 }),
    p('mesa_leitura', 2, 2, { fw: 2, fh: 1 }), p('cadeira', 1, 2), p('cadeira', 4, 4),
    p('mesa_leitura', 4, 3, { fw: 2, fh: 1 }), p('cadeira', 3, 3), p('cadeira', 6, 3),
    p('tapete', 2, 4, { fw: 3, fh: 2, layer: 'floor', houseTint: true }),
    p('poltrona', 5, 1, { houseTint: true }), p('coruja', 6, 4), p('planta', 0, 5),
  ],
  exits: [{ x: 7, y: 5, to: 'patio', label: 'Pátio', spawn: [6, 1], color: GOLD, icon: 'door' }],
  npcs: [{ id: 'colega_comunal', x: 5, y: 4, facing: 'NW', radius: 1.5 }],
};

const COMUNAL_HUFFLEPUFF: RoomDef = {
  id: 'comunal', name: 'Sala Comunal', subtitle: 'Covil da Lufa-Lufa', w: 8, h: 6, home: true,
  floor: 'carpet', wallL: 'comunal', wallR: 'comunal', ambient: 'comunal',
  decorL: [d('L', 40, 'janela'), d('L', 96, 'estandarte', { variant: -1 }), d('L', 150, 'janela'), d('L', 196, 'tocha')],
  decorR: [
    d('R', 44, 'estandarte', { variant: -1 }), d('R', 100, 'janela'), d('R', 152, 'quadro'),
    d('R', 210, 'janela'), d('R', 252, 'tocha'),
  ],
  props: [
    p('planta', 2, 0), p('planta', 7, 0), p('planta', 0, 3), p('planta', 7, 3),
    p('lareira', 3, 0, { fw: 2, fh: 1 }),
    p('banco', 1, 1, { fw: 3, fh: 1 }), p('bau', 6, 1),
    p('tapete', 2, 2, { fw: 4, fh: 2, layer: 'floor', houseTint: true }),
    p('mesa', 3, 3, { fw: 2, fh: 1 }),
    p('poltrona', 2, 3, { houseTint: true }), p('poltrona', 5, 3, { houseTint: true }),
    p('banco', 1, 5, { fw: 3, fh: 1 }),
    p('mandragora', 7, 1),
  ],
  exits: [{ x: 7, y: 5, to: 'patio', label: 'Pátio', spawn: [6, 1], color: GOLD, icon: 'door' }],
  npcs: [{ id: 'colega_comunal', x: 5, y: 4, facing: 'NW', radius: 1.5 }],
};

export const COMUNAL_VARIANTS: RoomDef[] = [COMUNAL_GRIFFIN, COMUNAL_SLYTHERIN, COMUNAL_RAVENCLAW, COMUNAL_HUFFLEPUFF];

export const ROOMS: Record<RoomId, RoomDef> = {
  salao: SALAO, patio: PATIO, masmorras: MASMORRAS, torre: TORRE,
  biblioteca: BIBLIOTECA, quadribol: QUADRIBOL, beco: BECO, comunal: COMUNAL_GRIFFIN,
};

export const ROOM_ORDER: RoomId[] = ['salao', 'patio', 'masmorras', 'torre', 'biblioteca', 'quadribol', 'beco', 'comunal'];

export interface RoomInfo { id: RoomId; name: string; desc: string; icon: string; }
export const ROOM_INFO: RoomInfo[] = [
  { id: 'salao', name: 'Salão Principal', desc: 'Dumbledore, McGonagall, placar das casas e Floo para o Beco.', icon: '🏰' },
  { id: 'patio', name: 'Pátio', desc: 'Hub central: fonte e passagem para quase todos os lugares.', icon: '⛲' },
  { id: 'masmorras', name: 'Masmorras', desc: 'Aula de Poções com o Professor Snape.', icon: '🧪' },
  { id: 'torre', name: 'Torre de Feitiços', desc: 'Treine gestos de varinha com o Professor Flitwick.', icon: '🪄' },
  { id: 'biblioteca', name: 'Biblioteca', desc: 'Responda ao quiz da Madame Pince.', icon: '📚' },
  { id: 'quadribol', name: 'Campo de Quadribol', desc: 'Voe com Madame Hooch e capture pomos de ouro.', icon: '🧹' },
  { id: 'beco', name: 'Beco Diagonal', desc: 'Olivaras, Madame Malkin e os sapos do Florean.', icon: '🛍️' },
  { id: 'comunal', name: 'Sala Comunal', desc: 'Sua casa: cada casa tem um cantinho próprio para decorar.', icon: '🛋️' },
];

/** Para 'comunal', devolve a variante da casa do jogador (0..3). */
export function getRoom(id: RoomId, house = 0): RoomDef {
  if (id === 'comunal') return COMUNAL_VARIANTS[Math.max(0, Math.min(COMUNAL_VARIANTS.length - 1, Math.floor(house) || 0))];
  return ROOMS[id] || SALAO;
}

export type { ExitDef };
