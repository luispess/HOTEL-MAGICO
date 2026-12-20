export type HouseId = 'grifinoria' | 'sonserina' | 'corvina' | 'lufalufa';
export type Dir = 'SE' | 'SW' | 'NE' | 'NW';
export type RoomId =
  | 'salao'
  | 'patio'
  | 'masmorras'
  | 'torre'
  | 'biblioteca'
  | 'quadribol'
  | 'beco'
  | 'comunal';

export const ACC = {
  GLASSES: 1,
  HAT: 2,
  BEARD: 4,
  LONGBEARD: 8,
  SCAR: 16,
  SCARF: 32,
} as const;

export interface AvatarLook {
  skin: number;
  hair: number; // 0 curto, 1 espetado, 2 longo, 3 cacheado, 4 coques, 5 calvo, 6 chanfrado, 7 franja
  hairColor: number;
  top: number; // 0 sueter, 1 robe fechada, 2 robe aberta, 3 casaco longo
  topColor: number;
  bottom: number;
  bottomColor: number;
  shoes: number;
  acc: number; // bitmask ACC
  house: number; // -1 neutro, 0..3
}

export interface WandDef {
  id: string;
  name: string;
  desc: string;
  price: number;
  hpBonus: number;
  dmgMult: number;
  timingBonus: number; // largura extra da zona de timing (0..0.12)
  gestureBonus: number; // raio extra de tolerancia em px
}

export interface OutfitDef {
  id: string;
  name: string;
  desc: string;
  price: number;
  icon: string; // emoji-like glyph rendered by UI? usamos mini canvas
  apply: Partial<AvatarLook>;
  toggleAcc?: number;
}

export interface FurnitureDef {
  id: string;
  name: string;
  desc: string;
  price: number;
  sprite: string; // kind no renderer
  fw: number;
  fh: number;
  solid: boolean;
  layer?: 'floor' | 'object';
  houseTint?: boolean;
}

export interface PetDef {
  id: string;
  name: string;
  desc: string;
  price: number;
  icon: string;
}

export type EmoteId = 'wave' | 'dance' | 'laugh' | 'sit';

export interface RemotePlayerState {
  id: string;
  name: string;
  house: number;
  look: AvatarLook;
  x: number;
  y: number;
  dir: Dir;
  pet: string;
}

export interface CardDef {
  id: string;
  name: string;
  house: string;
  rarity: 'comum' | 'rara' | 'lendaria';
  desc: string;
  look: AvatarLook;
}

export interface ExitDef {
  x: number;
  y: number;
  to: RoomId;
  label: string;
  spawn: [number, number];
  color: string;
  icon?: 'floo' | 'door' | 'stairs' | 'broom' | 'arch';
}

export interface PropDef {
  kind: string;
  x: number;
  y: number;
  fw?: number;
  fh?: number;
  solid?: boolean;
  layer?: 'floor' | 'object';
  variant?: number;
  houseTint?: boolean;
  action?: string;
  name?: string;
  text?: string;
  color?: string;
  animal?: string;
}

export type WallSide = 'L' | 'R';

export interface WallDecorDef {
  wall: WallSide;
  u: number; // posicao horizontal projetada (px) ao longo da parede, centro do item
  kind: string;
  above?: number; // altura do centro acima do piso (px)
  variant?: number;
  color?: string;
  text?: string;
  w?: number;
  h?: number;
}

export interface NpcDef {
  id: string;
  x: number;
  y: number;
  radius?: number;
  facing?: Dir;
}

export interface CandleDef {
  x: number; // coordenadas de grade fracionarias
  y: number;
  h?: number; // altura acima do piso em px
}

export interface RoomDef {
  id: RoomId;
  name: string;
  subtitle?: string;
  w: number;
  h: number;
  floor: string;
  wallL: string;
  wallR: string;
  decorL?: WallDecorDef[];
  decorR?: WallDecorDef[];
  props: PropDef[];
  exits: ExitDef[];
  npcs: NpcDef[];
  candles?: CandleDef[];
  ambient?: string; // 'salao' | 'patio' | 'masmorras' | ...
  music?: string;
  home?: boolean;
}
