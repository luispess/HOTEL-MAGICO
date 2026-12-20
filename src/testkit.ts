// Superficie de teste em Node: logica pura, estado, dados e validadores de arte.
export * as logic from './game/logic';
export * as state from './state';
export * as items from './data/items';
export * as rooms from './data/rooms';
export * as npcs from './data/npcs';
export * as net from './net';
export { WANDS, OUTFITS, FURNITURE, CARDS, QUIZ, RECIPES, QUESTS, RIVALS, GOAL_POINTS, furnitureById, wandById } from './data/items';
export { ROOMS, ROOM_ORDER, ROOM_INFO, getRoom } from './data/rooms';
export { NPCS } from './data/npcs';
export { findPath, findPathToAdjacent, idx } from './engine/pathfinding';
export { evalGesture, potionQuality, shuffle, resamplePolyline, clamp, GESTURE_POINTS, GESTURE_BASE_TOLERANCE, GESTURE_PASS } from './game/logic';
export { hasPropSprite } from './engine/art_props';
export { floorStyleExists, wallStyleExists, wallDecorKindExists, decorSize } from './engine/art_floor';
export { HOUSE_COLORS } from './engine/pixel';
export { defaultLook, AV_W, AV_H } from './engine/avatar';
export { bus } from './bus';
