import test from 'node:test';
import assert from 'node:assert/strict';
import tk from './testkit.cjs';

const S = tk.state;
const { WANDS, OUTFITS, QUESTS, GOAL_POINTS, RECIPES, FURNITURE } = tk;

// localStorage em memoria para testar persistencia
const mem = new Map();
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
  clear: () => mem.clear(),
};

function fresh(name = 'Teste', house = 0) {
  S.newGame(name, house, S.newPlayerLook(house));
  S.save.galleons = 0;
  S.save.stats.visits = 0;
}

test('newGame / save / load / wipe', () => {
  mem.clear();
  S.wipeSave();
  assert.equal(S.hasSave(), false);
  S.newGame('  Hermione  ', 2, S.newPlayerLook(2));
  assert.equal(S.save.name, 'Hermione');
  assert.equal(S.save.house, 2);
  assert.equal(S.save.look.house, 2);
  assert.equal(S.hasSave(), true);
  S.save.galleons = 123;
  S.saveGame();
  assert.equal(S.loadSave(), true);
  assert.equal(S.save.galleons, 123);
  assert.equal(S.save.name, 'Hermione');
  S.wipeSave();
  assert.equal(S.hasSave(), false);
  // save corrompido e ignorado
  mem.set('hogwarts-hotel-save-v1', '{nao json');
  assert.equal(S.loadSave(), false);
  // nome vazio vira Aluno
  S.newGame('   ', 1, S.newPlayerLook(1));
  assert.equal(S.save.name, 'Aluno');
});

test('missoes em sequencia: completar paga ouro, pontos e avanca', () => {
  fresh();
  const emitted = [];
  const h = (d) => emitted.push(d);
  tk.bus.on('toast', h);
  // missao 0: visits 2
  S.track('visits');
  assert.equal(S.save.questIndex, 0);
  assert.equal(S.questProgress(), 1);
  S.track('visits');
  assert.equal(S.save.questIndex, 1);
  assert.equal(S.save.galleons, QUESTS[0].gold);
  assert.ok(S.save.housePoints[0] >= QUESTS[0].points);
  assert.equal(S.questProgress(), 0);
  // missao 1: spellsDone 1
  S.track('spellsDone');
  assert.equal(S.save.questIndex, 2);
  assert.equal(S.save.galleons, QUESTS[0].gold + QUESTS[1].gold);
  tk.bus.off('toast', h);
  assert.ok(emitted.some((d) => d.kind === 'good' && d.text.includes('Missão concluída')));
  // tracker de metrica errada nao avanca
  S.track('chatsSent');
  assert.equal(S.save.questIndex, 2);
});

test('recompensas: duelo, pocoes, feiticos, quiz, quadribol', () => {
  fresh();
  // duelo perdido: consolacao
  let r = S.rewardDuel(false, 0);
  assert.deepEqual(r, { gold: 4, points: 0, firstClear: false });
  assert.equal(S.save.galleons, 4);
  // primeiro rival vencido pela primeira vez
  r = S.rewardDuel(true, 0);
  assert.equal(r.firstClear, true);
  assert.equal(r.gold, 26);
  assert.equal(r.points, 12);
  assert.equal(S.save.flags.duelRank, 1);
  // repetir da menos ouro, mas ainda ganha
  const r2 = S.rewardDuel(true, 0);
  assert.equal(r2.firstClear, false);
  assert.ok(r2.gold < r.gold && r2.gold > 0);
  // nao pode pular rival: vencer o 3 libera rank 4
  const r3 = S.rewardDuel(true, 3);
  assert.equal(r3.firstClear, true);
  assert.equal(S.save.flags.duelRank, 4);
  assert.equal(S.rewardDuel(true, 3).firstClear, false);

  fresh();
  const before = S.save.galleons;
  const rp = S.rewardPotions(2, 1);
  assert.ok(rp.gold > S.rewardPotions(0, 0.2).gold - before);
  assert.ok(rp.points > 0);

  fresh();
  const perfect = S.rewardSpells(3, 3, 0.95);
  fresh();
  const ok = S.rewardSpells(3, 3, 0.85);
  assert.ok(perfect.gold > ok.gold);
  assert.equal(perfect.gold, 3 * 8 + 6);

  fresh();
  const all = S.rewardQuiz(5, 5);
  assert.equal(all.gold, 5 * 5 + 10);
  assert.equal(S.save.stats.quizCorrect, 5);
  const none = S.rewardQuiz(0, 5);
  assert.equal(none.gold, 0);

  fresh();
  const q = S.rewardQuidditch(100, 4);
  assert.equal(q.gold, 6 + 4 * 7 + 10);
  assert.equal(S.save.stats.snitchesCaught, 4);
});

test('lojas: varinhas, roupas e moveis com saldo', () => {
  fresh();
  S.save.galleons = 100;
  // pobre
  assert.equal(S.buyWand('fenix'), 'poor');
  assert.equal(S.buyOutfit('trevas'), 'poor');
  assert.equal(S.buyFurniture('mesa_festa'), 'poor');
  // varinha
  assert.equal(S.buyWand('salgueiro'), 'bought');
  assert.equal(S.save.wand, 'salgueiro');
  assert.equal(S.save.galleons, 100 - WANDS[1].price);
  assert.equal(S.buyWand('salgueiro'), 'equipped');
  assert.equal(S.buyWand('inexistente'), 'poor');
  S.save.galleons = 300;
  assert.equal(S.buyWand('fenix'), 'bought');
  assert.equal(S.wand().id, 'fenix');
  S.equipWand('salgueiro');
  assert.equal(S.save.wand, 'salgueiro');
  S.equipWand('ancia'); // nao possui
  assert.equal(S.save.wand, 'salgueiro');

  // roupas
  S.applyOutfit('gala');
  assert.equal(S.save.look.top, OUTFITS.find((o) => o.id === 'gala').apply.top);
  assert.equal(S.save.look.house, 0);
  S.save.galleons = 80;
  assert.equal(S.buyOutfit('quadribol'), 'bought');
  assert.equal(S.save.galleons, 0);
  assert.equal(S.buyOutfit('quadribol'), 'owned');

  // moveis
  S.save.galleons = 10;
  assert.equal(S.buyFurniture('cadeira'), 'poor');
  S.save.galleons = 100;
  assert.equal(S.buyFurniture('cadeira'), 'bought');
  assert.equal(S.inventoryCount('cadeira'), 1);
  assert.equal(S.save.galleons, 100 - FURNITURE.find((f) => f.id === 'cadeira').price);
});

test('colocar e guardar moveis: validacao de espaco e inventario', () => {
  fresh();
  S.save.galleons = 1000;
  S.buyFurniture('mesa'); // 2x1
  S.buyFurniture('tapete'); // 3x2, nao solido
  const w = 8, h = 6;
  const blocked = new Array(w * h).fill(false);
  // colocar em (1,1) ocupa (1,1) e (2,1)
  assert.equal(S.canPlaceFurniture('mesa', 1, 1, blocked, w, h), true);
  const placed = S.placeItem('mesa', 1, 1);
  assert.ok(placed && placed.uid >= 1);
  assert.equal(S.inventoryCount('mesa'), 0);
  assert.equal(S.placeItem('mesa', 3, 3), null); // sem estoque
  // fora dos limites
  assert.equal(S.canPlaceFurniture('tapete', 6, 1, blocked, w, h), false);
  assert.equal(S.canPlaceFurniture('tapete', 5, 1, blocked, w, h), true);
  // tapete pode sobrepor movel
  blocked[1 * w + 1] = true;
  assert.equal(S.canPlaceFurniture('mesa', 1, 1, blocked, w, h), false);
  assert.equal(S.canPlaceFurniture('tapete', 0, 0, blocked, w, h), true);
  // guardar devolve ao inventario
  const got = S.pickupPlaced(placed.uid);
  assert.equal(got, 'mesa');
  assert.equal(S.inventoryCount('mesa'), 1);
  assert.equal(S.save.placed.length, 0);
  assert.equal(S.pickupPlaced(9999), null);
  assert.equal(S.save.stats.placedTotal, 1);
});

test('sapos de chocolate: preco, carta nova, duplicada e bonus do album', () => {
  fresh();
  S.save.galleons = 10;
  assert.equal(S.openFrog(), null);
  S.save.galleons = 10000;
  // forcar primeira carta sempre comum? Math.random fixo em 0 => primeira carta
  const orig = Math.random;
  Math.random = () => 0;
  const first = S.openFrog();
  assert.ok(first && first.isNew);
  assert.equal(S.save.galleons, 10000 - S.FROG_PRICE);
  const second = S.openFrog();
  assert.equal(second.isNew, false);
  assert.equal(second.dupGold, 10);
  assert.equal(second.card.id, first.card.id);
  assert.equal(S.cardsOwnedCount(), 1);
  // completar o album: abrir todas as cartas manualmente e depois a ultima faltante
  S.save.cardCounts = {};
  for (const c of tk.CARDS.slice(0, -1)) S.save.cardCounts[c.id] = 1;
  S.save.galleons = 1000;
  Math.random = () => 0.999999; // ultima carta (lendaria)
  const last = S.openFrog();
  assert.equal(last.isNew, true);
  assert.equal(last.setBonus, true);
  assert.equal(S.cardsOwnedCount(), tk.CARDS.length);
  Math.random = orig;
});

test('taca das casas: pontos, vitoria do jogador, vitoria rival e surto', () => {
  fresh();
  const events = [];
  const h = (d) => events.push(d);
  tk.bus.on('cupWin', h);
  S.addCupPoints(50);
  assert.equal(S.save.housePoints[0], 50);
  assert.ok(S.save.housePoints.slice(1).some((p) => p > 0), 'rivais devem ganhar pontos');
  // jogador vence
  S.save.housePoints = [GOAL_POINTS - 1, 10, 10, 10];
  const goldBefore = S.save.galleons;
  S.addCupPoints(5);
  const ev = events.pop();
  assert.equal(ev.player, true);
  assert.equal(ev.house, 0);
  assert.equal(S.save.galleons, goldBefore + 200);
  assert.equal(S.save.flags.cupsWon, 1);
  assert.equal(S.inventoryCount('trofeu'), 1);
  assert.deepEqual(S.save.housePoints, [0, 0, 0, 0]);
  // rival vence
  S.save.housePoints = [5, GOAL_POINTS, 10, 10];
  S.addCupPoints(1);
  const ev2 = events.pop();
  assert.equal(ev2.player, false);
  assert.equal(ev2.house, 1);
  assert.equal(S.save.flags.rivalWins, 1);
  assert.deepEqual(S.save.housePoints, [0, 0, 0, 0]);
  // surto rival depois de 28s (se o jogador nao vencer)
  S.resetCupTimer();
  const sumBefore = S.save.housePoints.reduce((a, b) => a + b, 0);
  S.tickCup(10);
  assert.equal(S.save.housePoints.reduce((a, b) => a + b, 0), sumBefore);
  S.tickCup(20);
  assert.ok(S.save.housePoints.reduce((a, b) => a + b, 0) > sumBefore);
  tk.bus.off('cupWin', h);
});

test('mascotes: adotar, equipar, guardar, invalido e persistir', () => {
  fresh();
  S.save.galleons = 0;
  assert.equal(S.buyPet('gato'), 'poor');
  assert.equal(S.buyPet('dragao'), 'poor');
  assert.equal(S.save.pet, '');
  S.save.galleons = 100;
  assert.equal(S.buyPet('gato'), 'bought');
  assert.equal(S.save.galleons, 60);
  assert.equal(S.save.pet, 'gato');
  assert.deepEqual(S.save.ownedPets, ['gato']);
  assert.equal(S.buyPet('gato'), 'equipped');
  assert.equal(S.buyPet('sapo'), 'bought');
  assert.equal(S.save.pet, 'sapo');
  assert.equal(S.save.galleons, 30);
  S.equipPet('gato');
  assert.equal(S.save.pet, 'gato');
  S.equipPet('coruja'); // nao possui
  assert.equal(S.save.pet, 'gato');
  S.equipPet('');
  assert.equal(S.save.pet, '');
  S.saveGame();
  assert.equal(S.loadSave(), true);
  assert.deepEqual(S.save.ownedPets, ['gato', 'sapo']);
  assert.equal(S.save.pet, '');
  S.equipPet('sapo');
  S.saveGame();
  S.loadSave();
  assert.equal(S.save.pet, 'sapo');
});

test('torneio dos campeoes: recompensas, campeao e ranking', () => {
  fresh();
  const { TOUR_LEGENDS } = tk.items;
  assert.equal(TOUR_LEGENDS.length, 4);
  const lose = S.rewardTournament(0, false);
  assert.equal(lose.gold, 5);
  assert.equal(lose.points, 0);
  assert.equal(S.save.galleons, 5);
  assert.equal(S.save.flags.tourPts || 0, 0);
  const r0 = S.rewardTournament(0, true);
  assert.equal(r0.gold, 15);
  assert.equal(r0.points, 6);
  assert.equal(r0.tourPts, 40);
  assert.equal(r0.champion, false);
  assert.equal(S.save.flags.tourPts, 40);
  assert.equal(S.save.stats.duelWins, 1);
  assert.ok(S.save.housePoints[0] >= 6);
  assert.ok(S.save.seasonPoints[0] >= 6);
  const champ = S.rewardTournament(3, true);
  assert.equal(champ.gold, 150);
  assert.equal(champ.points, 40);
  assert.equal(champ.tourPts, 180);
  assert.equal(champ.champion, true);
  assert.equal(S.save.flags.tourChampion, 1);
  assert.equal(S.save.flags.tourPts, 220);
  const ranking = S.tourRanking();
  assert.equal(ranking.length, 5);
  assert.equal(ranking.filter((e) => e.you).length, 1);
  const you = ranking.find((e) => e.you);
  assert.equal(you.pts, 220);
  for (let i = 1; i < ranking.length; i++) assert.ok(ranking[i - 1].pts >= ranking[i].pts);
  // mais pontos que o lider lendario assume o topo
  S.save.flags.tourPts = 5000;
  assert.equal(S.tourRanking()[0].you, true);
  assert.equal(S.tourRanking()[0].pts, 5000);
});

test('temporada da taca: roleta semanal, arquivo de campeoes e premio', () => {
  fresh();
  const start = 1_000_000;
  const week = S.SEASON_MS;
  assert.equal(week, 7 * 24 * 60 * 60 * 1000);
  S.save.seasonStart = start;
  S.save.seasonNumber = 1;
  S.save.seasonPoints = [10, 50, 5, 3];
  assert.equal(S.seasonRemaining(start + 1000), week - 1000);
  assert.equal(S.tickSeason(start + 1000), false);
  assert.equal(S.save.seasonHistory.length, 0);
  // vence rival (casa 1): arquiva, zera e nao paga premio ao jogador
  const goldBefore = S.save.galleons;
  assert.equal(S.tickSeason(start + week), true);
  assert.equal(S.save.seasonHistory.length, 1);
  assert.equal(S.save.seasonHistory[0].season, 1);
  assert.equal(S.save.seasonHistory[0].house, 1);
  assert.deepEqual(S.save.seasonHistory[0].points, [10, 50, 5, 3]);
  assert.equal(S.save.seasonNumber, 2);
  assert.equal(S.save.seasonStart, start + week);
  assert.deepEqual(S.save.seasonPoints, [0, 0, 0, 0]);
  assert.equal(S.save.galleons, goldBefore);
  assert.equal(S.inventoryCount('trofeu'), 0);
  // vence a casa do jogador: +150 galeoes, trofeu e contador
  S.save.seasonPoints = [80, 10, 2, 1];
  assert.equal(S.tickSeason(start + 2 * week), true);
  assert.equal(S.save.seasonHistory.length, 2);
  assert.equal(S.save.seasonHistory[1].season, 2);
  assert.equal(S.save.seasonHistory[1].house, 0);
  assert.equal(S.save.seasonNumber, 3);
  assert.equal(S.save.galleons, goldBefore + 150);
  assert.equal(S.save.flags.seasonsWon, 1);
  assert.equal(S.inventoryCount('trofeu'), 1);
  // varias semanas sem jogar: rola mais de uma temporada sem arquivar vazias
  S.save.seasonPoints = [0, 0, 0, 0];
  S.tickSeason(start + 6 * week);
  assert.equal(S.save.seasonNumber, 7);
  assert.equal(S.save.seasonStart, start + 6 * week);
  assert.equal(S.save.seasonHistory.length, 2);
  // pontos de taca alimentam a temporada atual
  S.save.seasonPoints = [0, 0, 0, 0];
  S.addCupPoints(20);
  assert.equal(S.save.seasonPoints[0], 20);
  assert.ok(S.seasonRemaining(S.save.seasonStart + 1000) > 0);
  assert.ok(typeof S.formatSeasonTime(week + 3 * 3600 * 1000) === 'string');
  assert.match(S.formatSeasonTime(2 * 86400 * 1000 + 5 * 3600 * 1000), /^2d 5h$/);
});
