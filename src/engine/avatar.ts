import { ACC, AvatarLook, Dir } from '../types';
import {
  Ctx,
  HOUSE_COLORS,
  OUTLINE,
  darken,
  lighten,
  makeCanvas,
  mix,
  pixRound,
  withOutline,
  flipH,
} from './pixel';

export const AV_W = 44;
export const AV_H = 68;
export const AV_AX = 22;
export const AV_AY = 64;

export const SKINS = ['#f8d5b5', '#eeba90', '#c98f66', '#9b6644', '#6f4a31'];
export const HAIR_COLORS = ['#1c1512', '#3c2617', '#5c3a1e', '#8a5524', '#c07a2e', '#d8b04a', '#e8e5df', '#9a9aa8'];
export const TOP_COLORS = [
  '#b83a3a', '#2f7d46', '#3456b0', '#e0b030', '#7a3fa0', '#2a8f96',
  '#d46a9a', '#8a5a34', '#2b2b36', '#e8e2d2', '#e07a2e', '#3c3f58',
];
export const BOTTOM_COLORS = ['#2e3550', '#3a3a42', '#5a4632', '#1f2128', '#6b2f3a', '#4d6b45'];
export const SHOE_COLORS = ['#1e1a1c', '#4a2f1e', '#6b4a2e', '#e5e0d5', '#8a2f2f'];
export const HAIR_STYLES = ['Curto', 'Espetado', 'Longo', 'Cacheado', 'Coques', 'Calvo', 'Chanfrado', 'Franja'];

export function defaultLook(house = -1): AvatarLook {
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
    house,
  };
}

export function lookKey(look: AvatarLook): string {
  return [
    look.skin, look.hair, look.hairColor, look.top, look.topColor,
    look.bottom, look.bottomColor, look.shoes, look.acc, look.house,
  ].join('.');
}

type R = (x: number, y: number, w: number, h: number, c: string) => void;

function paintBody(ctx: Ctx, look: AvatarLook, back: boolean, phase: number): void {
  const OX = 2;
  const OY = 6;
  const r: R = (x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(x + OX, y + OY, w, h);
  };
  const skin = SKINS[look.skin] ?? SKINS[0];
  const skinShade = darken(skin, 0.17);
  const skinLight = lighten(skin, 0.3);
  const skinDeep = darken(skin, 0.32);
  const hc = HAIR_COLORS[look.hairColor] ?? HAIR_COLORS[0];
  const hcDark = darken(hc, 0.28);
  const hcLight = lighten(hc, 0.24);
  const topC = TOP_COLORS[look.topColor] ?? TOP_COLORS[0];
  const topShade = darken(topC, 0.22);
  const topLight = lighten(topC, 0.18);
  const topDeep = darken(topC, 0.38);
  const bot = BOTTOM_COLORS[look.bottomColor] ?? BOTTOM_COLORS[0];
  const botShade = darken(bot, 0.24);
  const shoe = SHOE_COLORS[look.shoes] ?? SHOE_COLORS[0];
  const shoeShade = darken(shoe, 0.28);
  const shoeLight = lighten(shoe, 0.2);
  const house = look.house >= 0 && look.house < 4 ? HOUSE_COLORS[look.house] : null;
  const trim = house ? house.trim : topLight;
  const houseMain = house ? house.main : topC;
  const top = look.top;
  const isRobe = top === 1 || top === 2;
  const isCoat = top === 3;
  const hatC = '#3d2b5e';
  const hatShade = '#2a1d44';
  const hatLight = '#5b4388';
  const gold = '#e8b53a';

  const liftedL = phase === 1;
  const liftedR = phase === 3;
  const bob = liftedL || liftedR ? 1 : 0;
  const swingL = liftedL ? 1 : liftedR ? -1 : 0;
  const swingR = -swingL;
  // na vista de costas, o passo avanca para o lado oposto da tela
  const fwd = back ? -1 : 1;
  const b = bob;

  // ---------- PERNAS E SAPATOS (atras do restante) ----------
  const drawLeg = (lx: number, lifted: boolean): void => {
    const dy = lifted ? -2 : 0;
    const dx = lifted ? fwd : 0;
    const legTop = 38 + b;
    r(lx + dx, legTop + dy, 5, 51 - legTop - dy, bot);
    r(lx + 4 + dx, legTop + dy, 1, 51 - legTop - dy, botShade);
    // sapato
    const sy = 51 + dy;
    r(lx - 1 + dx, sy, 7, 4, shoe);
    r(lx + dx, sy - 1, 5, 1, shoe);
    r(lx + dx, sy + 4, 5, 1, shoeShade);
    r(lx + dx, sy, 4, 1, shoeLight);
    r(lx + 4 + dx, sy + 1, 2, 3, shoeShade);
  };
  drawLeg(13, liftedL);
  drawLeg(22, liftedR);

  // ---------- BRACOS ----------
  const sleeveW = isRobe ? 5 : 4;
  const armH = isRobe ? 16 : 14;
  const drawArm = (ax: number, dyExtra: number, side: 'L' | 'R'): void => {
    const ay = 25 + b + dyExtra;
    r(ax, ay, sleeveW, armH, topC);
    // sombreamento
    if (side === 'R') r(ax + sleeveW - 1, ay + 1, 1, armH - 2, topShade);
    else r(ax, ay + 1, 1, armH - 2, topShade);
    // punho
    if (isRobe) r(ax, ay + armH - 1, sleeveW, 1, house ? houseMain : topShade);
    // mao
    const hx = ax + (sleeveW - 3) / 2 + (isRobe ? 0.5 : 0);
    r(Math.round(hx), ay + armH, 3, 3, skin);
    if (!isRobe) r(Math.round(hx) + 2, ay + armH + 1, 1, 2, skinShade);
  };
  drawArm(14 - sleeveW, swingL, 'L');
  drawArm(26, swingR, 'R');

  // ---------- SAIA DA ROBE / CASACO ----------
  if (isRobe) {
    r(13, 39 + b, 14, 3, topC);
    r(12, 42 + b, 16, 5, topC);
    r(11, 47 + b, 18, 4, topC);
    // sombras laterais
    r(26, 39 + b, 1, 3, topShade);
    r(27, 42 + b, 1, 5, topShade);
    r(27, 47 + b, 2, 4, topShade);
    r(12, 49 + b, 16, 2, topShade);
    if (top === 1) {
      // faixa central da robe
      r(19, 39 + b, 2, 12, trim);
      r(19, 39 + b, 1, 12, lighten(trim, 0.2));
      r(19, 47 + b, 2, 4, topShade);
    } else {
      // robe aberta: painel interno
      r(17, 39 + b, 6, 12, bot);
      r(22, 39 + b, 1, 12, botShade);
    }
  }

  // ---------- TORSO ----------
  if (isRobe) {
    pixRound(ctx, 14 + OX, 24 + b + OY, 12, 16, topC, 1);
    r(25, 26 + b, 1, 12, topShade);
    r(15, 39 + b, 10, 1, topShade);
    r(15, 25 + b, 3, 1, topLight);
    if (top === 1) {
      r(19, 25 + b, 2, 15, trim);
      r(19, 25 + b, 1, 15, lighten(trim, 0.22));
      r(16, 24 + b, 8, 1, topShade);
      if (!back) {
        r(21, 29 + b, 3, 3, trim);
        r(22, 30 + b, 1, 1, houseMain);
      }
    } else {
      // camisa interna + gravata
      r(17, 25 + b, 6, 15, '#ece5d5');
      r(22, 25 + b, 1, 15, '#cfc6b2');
      if (!back) {
        // gravata listrada
        for (let i = 0; i < 5; i++) {
          r(19, 26 + b + i * 2, 2, 2, i % 2 === 0 ? houseMain : trim);
        }
        r(18, 25 + b, 4, 1, '#f4eee0');
        r(19, 25 + b, 2, 2, houseMain);
      }
      // lapelas
      r(16, 25 + b, 1, 13, topShade);
      r(23, 25 + b, 1, 13, topShade);
    }
  } else {
    const torsoH = isCoat ? 22 : 16;
    pixRound(ctx, 14 + OX, 24 + b + OY, 12, torsoH, topC, 1);
    r(25, 26 + b, 1, torsoH - 3, topShade);
    r(15, 24 + torsoH + b - 1, 10, 1, topShade);
    r(15, 25 + b, 3, 1, topLight);
    // gola
    r(17, 24 + b, 6, 1, topShade);
    if (isCoat) {
      r(19, 24 + b, 1, 21, topShade);
      for (let i = 0; i < 3; i++) {
        r(20, 29 + b + i * 5, 2, 2, gold);
        r(20, 29 + b + i * 5, 1, 1, lighten(gold, 0.3));
      }
      r(16, 44 + b, 8, 1, topShade);
    } else if (!back) {
      // brasao da casa no peito
      r(21, 29 + b, 3, 3, trim);
      r(22, 30 + b, 1, 1, houseMain);
    }
    if (look.acc & ACC.SCARF) {
      // handled below after head
    }
  }

  // ---------- PESCOCO ----------
  r(17, 21 + b, 6, 3, skinShade);

  // ---------- CABECA ----------
  // orelhas
  r(9, 14 + b, 2, 4, skinShade);
  r(29, 14 + b, 2, 4, skinShade);
  pixRound(ctx, 11 + OX, 6 + b + OY, 18, 17, skin, 2);
  // sombra do queixo e lateral
  r(13, 22 + b, 14, 1, skinShade);
  r(12, 21 + b, 2, 1, skinShade);
  r(26, 21 + b, 2, 1, skinShade);
  r(28, 9 + b, 1, 11, skinShade);
  r(11, 8 + b, 1, 2, skinLight);

  if (!back) {
    // olhos (deslocados 1px para a direita = olhando para SE)
    const eye = '#2a1a15';
    const eyes = [17, 23];
    for (const ex of eyes) {
      r(ex, 13 + b, 2, 3, eye);
      r(ex, 13 + b, 1, 1, '#f7f2ea');
      // sobrancelha
      r(ex - 1, 11 + b, 4, 1, hcDark);
    }
    // nariz
    r(21, 16 + b, 1, 2, skinShade);
    // boca
    if (!(look.acc & (ACC.BEARD | ACC.LONGBEARD))) {
      r(20, 19 + b, 3, 1, '#8a4a3f');
      r(19, 18 + b, 1, 1, mix(skin, '#d87a6a', 0.35));
      r(23, 18 + b, 1, 1, mix(skin, '#d87a6a', 0.35));
    }
  }

  // ---------- CABELO ----------
  const style = look.hair;
  if (!back) {
    switch (style) {
      case 0: // curto
        r(11, 3 + b, 18, 2, hc);
        r(10, 5 + b, 20, 5, hc);
        r(10, 10 + b, 3, 5, hc);
        r(27, 10 + b, 3, 5, hc);
        r(13, 10 + b, 5, 2, hc);
        r(19, 10 + b, 3, 1, hc);
        r(23, 10 + b, 4, 2, hc);
        r(12, 4 + b, 12, 1, hcLight);
        break;
      case 1: // espetado
        r(10, 5 + b, 20, 6, hc);
        r(10, 10 + b, 3, 4, hc);
        r(27, 10 + b, 3, 4, hc);
        r(11, 2 + b, 3, 3, hc);
        r(15, 1 + b, 3, 4, hc);
        r(19, 2 + b, 3, 3, hc);
        r(23, 1 + b, 3, 4, hc);
        r(27, 3 + b, 2, 2, hc);
        r(12, 10 + b, 4, 3, hc);
        r(17, 10 + b, 2, 1, hc);
        r(20, 10 + b, 3, 2, hc);
        r(24, 10 + b, 4, 3, hc);
        r(16, 2 + b, 1, 2, hcLight);
        r(24, 2 + b, 1, 2, hcLight);
        r(12, 5 + b, 7, 1, hcLight);
        break;
      case 2: // longo
        r(10, 2 + b, 6, 2, hc);
        r(17, 3 + b, 6, 1, hc);
        r(24, 2 + b, 6, 2, hc);
        r(9, 4 + b, 22, 4, hc);
        r(8, 7 + b, 24, 4, hc);
        r(7, 9 + b, 5, 18, hc);
        r(6, 14 + b, 2, 11, hc);
        r(8, 25 + b, 4, 3, hc);
        r(29, 9 + b, 5, 18, hc);
        r(33, 14 + b, 2, 11, hc);
        r(29, 25 + b, 4, 3, hc);
        r(12, 9 + b, 4, 3, hc);
        r(25, 9 + b, 4, 3, hc);
        r(18, 8 + b, 4, 1, hc);
        r(11, 4 + b, 10, 1, hcLight);
        r(7, 10 + b, 1, 14, hcDark);
        r(33, 14 + b, 2, 10, hcDark);
        break;
      case 3: // cacheado
        r(9, 2 + b, 5, 3, hc);
        r(15, 1 + b, 5, 3, hc);
        r(21, 2 + b, 5, 3, hc);
        r(26, 3 + b, 4, 2, hc);
        r(8, 5 + b, 25, 6, hc);
        r(7, 8 + b, 5, 6, hc);
        r(6, 12 + b, 3, 6, hc);
        r(8, 17 + b, 3, 3, hc);
        r(30, 8 + b, 5, 6, hc);
        r(33, 12 + b, 3, 6, hc);
        r(30, 17 + b, 3, 3, hc);
        r(11, 10 + b, 4, 3, hc);
        r(16, 10 + b, 4, 2, hc);
        r(21, 10 + b, 4, 3, hc);
        r(26, 10 + b, 3, 2, hc);
        r(10, 3 + b, 3, 1, hcLight);
        r(16, 2 + b, 4, 1, hcLight);
        r(9, 6 + b, 8, 1, hcLight);
        r(33, 13 + b, 2, 6, hcDark);
        break;
      case 4: // coques
        r(8, 0 + b, 5, 2, hc);
        r(7, 2 + b, 7, 4, hc);
        r(8, 6 + b, 5, 1, hc);
        r(28, 0 + b, 5, 2, hc);
        r(28, 2 + b, 7, 4, hc);
        r(29, 6 + b, 5, 1, hc);
        r(11, 4 + b, 18, 2, hc);
        r(10, 6 + b, 20, 4, hc);
        r(10, 10 + b, 3, 4, hc);
        r(27, 10 + b, 3, 4, hc);
        r(13, 10 + b, 5, 2, hc);
        r(19, 10 + b, 4, 1, hc);
        r(23, 10 + b, 4, 2, hc);
        r(12, 6 + b, 8, 1, hcLight);
        r(8, 2 + b, 3, 1, hcLight);
        r(29, 2 + b, 3, 1, hcLight);
        break;
      case 5: // calvo
        r(14, 7 + b, 5, 1, skinLight);
        r(18, 8 + b, 2, 1, skinLight);
        break;
      case 6: // chanfrado
        r(12, 2 + b, 15, 2, hc);
        r(10, 4 + b, 20, 4, hc);
        r(10, 8 + b, 3, 7, hc);
        r(27, 8 + b, 3, 6, hc);
        r(18, 8 + b, 9, 3, hc);
        r(12, 8 + b, 4, 2, hc);
        r(13, 3 + b, 10, 1, hcLight);
        r(27, 8 + b, 3, 1, hcLight);
        break;
      case 7: // franja
        r(11, 4 + b, 18, 2, hc);
        r(10, 6 + b, 20, 3, hc);
        r(9, 8 + b, 4, 12, hc);
        r(27, 8 + b, 4, 12, hc);
        r(12, 9 + b, 17, 3, hc);
        r(14, 12 + b, 2, 1, hc);
        r(19, 12 + b, 2, 1, hc);
        r(24, 12 + b, 2, 1, hc);
        r(12, 5 + b, 12, 1, hcLight);
        r(9, 9 + b, 1, 10, hcDark);
        r(30, 9 + b, 1, 10, hcDark);
        break;
    }
  } else {
    // -------- COSTAS DA CABECA --------
    switch (style) {
      case 0:
        r(11, 3 + b, 18, 2, hc);
        r(10, 5 + b, 20, 9, hc);
        r(10, 14 + b, 4, 4, hc);
        r(27, 14 + b, 3, 4, hc);
        r(14, 14 + b, 5, 3, hc);
        r(22, 14 + b, 5, 2, hc);
        r(12, 4 + b, 12, 1, hcLight);
        break;
      case 1:
        r(10, 5 + b, 20, 8, hc);
        r(11, 2 + b, 3, 3, hc);
        r(15, 1 + b, 3, 4, hc);
        r(19, 2 + b, 3, 3, hc);
        r(23, 1 + b, 3, 4, hc);
        r(27, 3 + b, 2, 2, hc);
        r(11, 13 + b, 5, 4, hc);
        r(17, 13 + b, 4, 3, hc);
        r(22, 13 + b, 6, 4, hc);
        r(16, 2 + b, 1, 2, hcLight);
        r(12, 5 + b, 7, 1, hcLight);
        break;
      case 2:
        r(9, 4 + b, 22, 4, hc);
        r(8, 7 + b, 24, 8, hc);
        r(7, 10 + b, 30, 14, hc);
        r(6, 15 + b, 2, 12, hc);
        r(33, 15 + b, 2, 12, hc);
        r(8, 24 + b, 6, 4, hc);
        r(14, 23 + b, 5, 3, hc);
        r(20, 24 + b, 4, 2, hc);
        r(25, 23 + b, 5, 3, hc);
        r(30, 24 + b, 5, 4, hc);
        r(11, 4 + b, 12, 1, hcLight);
        r(8, 8 + b, 2, 10, hcLight);
        r(9, 13 + b, 1, 14, hcDark);
        r(15, 18 + b, 1, 8, hcDark);
        r(24, 18 + b, 1, 7, hcDark);
        r(31, 13 + b, 1, 14, hcDark);
        break;
      case 3:
        r(9, 2 + b, 5, 3, hc);
        r(15, 1 + b, 5, 3, hc);
        r(21, 2 + b, 5, 3, hc);
        r(26, 3 + b, 4, 2, hc);
        r(8, 5 + b, 25, 7, hc);
        r(7, 9 + b, 5, 8, hc);
        r(6, 13 + b, 3, 6, hc);
        r(9, 17 + b, 4, 4, hc);
        r(30, 9 + b, 5, 8, hc);
        r(33, 13 + b, 3, 6, hc);
        r(30, 17 + b, 4, 4, hc);
        r(14, 19 + b, 4, 3, hc);
        r(20, 19 + b, 5, 4, hc);
        r(10, 3 + b, 3, 1, hcLight);
        r(16, 2 + b, 4, 1, hcLight);
        r(9, 6 + b, 8, 1, hcLight);
        r(33, 14 + b, 2, 5, hcDark);
        break;
      case 4:
        r(8, 0 + b, 5, 2, hc);
        r(7, 2 + b, 7, 4, hc);
        r(28, 0 + b, 5, 2, hc);
        r(28, 2 + b, 7, 4, hc);
        r(10, 5 + b, 20, 8, hc);
        r(10, 13 + b, 4, 5, hc);
        r(27, 13 + b, 3, 5, hc);
        r(14, 13 + b, 5, 3, hc);
        r(22, 13 + b, 5, 2, hc);
        r(12, 6 + b, 8, 1, hcLight);
        r(8, 2 + b, 3, 1, hcLight);
        r(29, 2 + b, 3, 1, hcLight);
        break;
      case 5:
        r(15, 7 + b, 6, 1, skinLight);
        break;
      case 6:
        r(12, 2 + b, 15, 2, hc);
        r(10, 4 + b, 20, 9, hc);
        r(10, 13 + b, 4, 5, hc);
        r(27, 13 + b, 3, 5, hc);
        r(14, 13 + b, 5, 3, hc);
        r(22, 13 + b, 5, 2, hc);
        r(13, 3 + b, 10, 1, hcLight);
        r(28, 7 + b, 2, 4, hcDark);
        break;
      case 7:
        r(11, 4 + b, 18, 2, hc);
        r(10, 6 + b, 20, 4, hc);
        r(9, 8 + b, 22, 14, hc);
        r(12, 21 + b, 16, 1, hcDark);
        r(12, 5 + b, 12, 1, hcLight);
        r(9, 10 + b, 1, 10, hcDark);
        r(30, 10 + b, 1, 10, hcDark);
        break;
    }
  }

  // ---------- BARBA ----------
  const beardFront = !back;
  if (look.acc & ACC.LONGBEARD) {
    if (beardFront) {
      r(17, 19 + b, 6, 2, hc);
      r(14, 20 + b, 12, 3, hc);
      r(13, 23 + b, 14, 6, hc);
      r(14, 29 + b, 12, 7, hc);
      r(16, 36 + b, 8, 4, hc);
      r(17, 40 + b, 6, 2, hc);
      r(15, 24 + b, 3, 8, hcLight);
      r(21, 30 + b, 1, 8, hcDark);
      r(17, 36 + b, 1, 4, hcDark);
      r(24, 24 + b, 2, 6, hcDark);
    } else {
      // pontas visiveis dos lados
      r(13, 21 + b, 2, 6, hc);
      r(26, 21 + b, 2, 6, hc);
    }
  } else if (look.acc & ACC.BEARD) {
    if (beardFront) {
      r(17, 19 + b, 6, 1, hc);
      r(14, 19 + b, 4, 2, hc);
      r(23, 19 + b, 4, 2, hc);
      r(14, 21 + b, 12, 3, hc);
      r(15, 24 + b, 10, 3, hc);
      r(17, 27 + b, 6, 1, hc);
      r(16, 22 + b, 2, 3, hcLight);
    }
  }

  // ---------- CACHECOL ----------
  if (look.acc & ACC.SCARF) {
    for (let i = 0; i < 5; i++) {
      const c = i % 2 === 0 ? houseMain : trim;
      r(15 + i * 2, 23 + b, 2, 4, c);
    }
    r(15, 26 + b, 10, 1, darken(houseMain, 0.3));
    if (beardFront) {
      // ponta do cachecol
      for (let i = 0; i < 4; i++) {
        r(21, 27 + b + i * 3, 3, 3, i % 2 === 0 ? houseMain : trim);
      }
      r(21, 38 + b, 1, 2, trim);
      r(23, 38 + b, 1, 2, trim);
    }
  }

  // ---------- CICATRIZ ----------
  if (!back && look.acc & ACC.SCAR) {
    r(15, 9 + b, 3, 1, '#b45a5a');
    r(16, 10 + b, 2, 1, '#c96a6a');
    r(15, 11 + b, 3, 1, '#b45a5a');
  }

  // ---------- OCULOS ----------
  if (!back && look.acc & ACC.GLASSES) {
    const fr = '#2c1f1a';
    // lentes
    for (const lx of [15, 21]) {
      r(lx, 12 + b, 5, 1, fr);
      r(lx, 17 + b, 5, 1, fr);
      r(lx, 12 + b, 1, 6, fr);
      r(lx + 4, 12 + b, 1, 6, fr);
      ctx.fillStyle = 'rgba(190,225,255,0.22)';
      ctx.fillRect(lx + 1 + OX, 13 + b + OY, 3, 4);
    }
    r(20, 14 + b, 1, 1, fr);
    r(25, 14 + b, 4, 1, fr);
    r(11, 13 + b, 4, 1, fr);
  }

  // ---------- CHAPEU ----------
  if (look.acc & ACC.HAT) {
    // aba
    r(8, 8 + b, 26, 2, hatC);
    r(6, 10 + b, 30, 2, hatC);
    r(6, 10 + b, 30, 1, hatShade);
    r(8, 8 + b, 9, 1, hatLight);
    // copa
    r(12, 7 + b, 16, 2, hatC);
    r(13, 6 + b, 13, 1, hatC);
    r(15, 5 + b, 10, 1, hatC);
    r(16, 4 + b, 8, 1, hatC);
    r(17, 3 + b, 5, 1, hatC);
    r(18, 2 + b, 3, 1, hatC);
    r(19, 1 + b, 2, 1, hatC);
    r(20, 0 + b, 2, 1, hatC);
    r(14, 6 + b, 3, 1, hatLight);
    r(17, 4 + b, 2, 1, hatLight);
    // faixa dourada
    r(12, 8 + b, 16, 1, gold);
    r(21, 9 + b, 1, 1, gold);
    // estrelas
    r(15, 9 + b, 1, 1, gold);
    r(26, 6 + b, 1, 1, gold);
  }
  void skinDeep;
  void topDeep;
  void hcDark;
}

const rawCache = new Map<string, HTMLCanvasElement>();
const dirCache = new Map<string, HTMLCanvasElement>();

function buildRaw(look: AvatarLook, back: boolean, phase: number): HTMLCanvasElement {
  const inner = makeCanvas(AV_W, AV_H);
  const ictx = inner.getContext('2d')!;
  paintBody(ictx, look, back, phase);
  const outlined = withOutline(inner, OUTLINE, 1, 30);
  const fin = makeCanvas(AV_W, AV_H);
  const fctx = fin.getContext('2d')!;
  fctx.drawImage(outlined, -1, -1);
  return fin;
}

/** Retorna frame 44x68 com ancora nos pes (AV_AX, AV_AY). phase: 0 parado, 1..4 caminhada. */
export function getAvatarFrame(look: AvatarLook, dir: Dir, phase: number): HTMLCanvasElement {
  const key = lookKey(look) + '|' + dir + '|' + phase;
  const cached = dirCache.get(key);
  if (cached) return cached;
  const back = dir === 'NE' || dir === 'NW';
  const mirror = dir === 'SW' || dir === 'NW';
  const base = getRaw(look, back, phase);
  const out = mirror ? flipH(base) : base;
  dirCache.set(key, out);
  return out;
}

function getRaw(look: AvatarLook, back: boolean, phase: number): HTMLCanvasElement {
  const key = lookKey(look) + '|' + (back ? 'b' : 'f') + '|' + phase;
  const cached = rawCache.get(key);
  if (cached) return cached;
  const c = buildRaw(look, back, phase);
  rawCache.set(key, c);
  return c;
}

const portraitCache = new Map<string, HTMLCanvasElement>();

/** Retrato 36x36 (cabeca e ombros) para dialogos, cartas e UI. */
export function getPortrait(look: AvatarLook, back = false): HTMLCanvasElement {
  const key = lookKey(look) + (back ? 'b' : 'f');
  const cached = portraitCache.get(key);
  if (cached) return cached;
  const frame = getAvatarFrame(look, back ? 'NE' : 'SE', 0);
  const c = makeCanvas(36, 36);
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(frame, 3, 2, 36, 36, 0, 0, 36, 36);
  portraitCache.set(key, c);
  return c;
}

/** Desenha um retrato ampliado (nearest) em um canvas/contexto. */
export function drawPortrait(
  ctx: Ctx,
  look: AvatarLook,
  x: number,
  y: number,
  size: number,
  back = false,
): void {
  const p = getPortrait(look, back);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(p, Math.round(x), Math.round(y), size, size);
}

export function portraitDataUrl(look: AvatarLook, back = false): string {
  return getPortrait(look, back).toDataURL();
}
