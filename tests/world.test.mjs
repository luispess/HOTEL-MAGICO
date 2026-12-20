import test from 'node:test';
import assert from 'node:assert/strict';
import tk from './testkit.cjs';

const { ROOMS, ROOM_ORDER, ROOM_INFO, getRoom, FURNITURE, furnitureById, hasPropSprite, floorStyleExists, wallStyleExists, wallDecorKindExists, decorSize, NPCS, WANDS, OUTFITS, CARDS, QUIZ, RECIPES, QUESTS, RIVALS, GOAL_POINTS, findPath, findPathToAdjacent, idx } = tk;

function solidGrid(def) {
  const g = new Array(def.w * def.h).fill(false);
  for (const p of def.props) {
    const floorLayer = p.layer === 'floor' || p.kind === 'tapete';
    const solid = !floorLayer && p.solid !== false;
    if (!solid) continue;
    for (let dy = 0; dy < (p.fh ?? 1); dy++) {
      for (let dx = 0; dx < (p.fw ?? 1); dx++) {
        const x = p.x + dx;
        const y = p.y + dy;
        if (x >= 0 && y >= 0 && x < def.w && y < def.h) g[idx(def.w, x, y)] = true;
      }
    }
  }
  return g;
}

test('8 salas registradas e coerentes', () => {
  assert.equal(ROOM_ORDER.length, 8);
  assert.equal(ROOM_INFO.length, 8);
  for (const id of ROOM_ORDER) {
    const def = ROOMS[id];
    assert.ok(def, `sala ${id} ausente`);
    assert.equal(def.id, id);
    assert.ok(def.w >= 5 && def.h >= 4, `${id}: dimensoes pequenas`);
    assert.ok(def.w + def.h <= 16, `${id}: w+h=${def.w + def.h} > 16 (nao cabe na tela)`);
    assert.ok(floorStyleExists(def.floor), `${id}: piso desconhecido ${def.floor}`);
    assert.ok(wallStyleExists(def.wallL), `${id}: parede L desconhecida ${def.wallL}`);
    assert.ok(wallStyleExists(def.wallR), `${id}: parede R desconhecida ${def.wallR}`);
    assert.ok(getRoom(id) === def);
  }
  assert.equal(ROOM_ORDER.filter((id) => ROOMS[id].home).length, 1);
});

test('props dentro dos limites, sprites existentes e acoes com nome', () => {
  const validActions = new Set(['potions', 'shop_wands', 'shop_outfits', 'shop_frogs', 'duel', 'cup', 'spells', 'quiz', 'quidditch']);
  for (const id of ROOM_ORDER) {
    const def = ROOMS[id];
    for (const p of def.props) {
      const fw = p.fw ?? 1;
      const fh = p.fh ?? 1;
      assert.ok(p.x >= 0 && p.y >= 0 && p.x + fw <= def.w && p.y + fh <= def.h, `${id}: prop ${p.kind} fora dos limites (${p.x},${p.y}) ${fw}x${fh}`);
      assert.ok(hasPropSprite(p.kind), `${id}: sprite desconhecido '${p.kind}'`);
      if (p.action) {
        assert.ok(validActions.has(p.action), `${id}: acao desconhecida '${p.action}'`);
        assert.ok(p.name, `${id}: prop com acao sem nome`);
      }
    }
  }
});

test('todos os moveis do catalogo tem sprite e cabem em 8x6', () => {
  const ids = new Set();
  for (const f of FURNITURE) {
    assert.ok(!ids.has(f.id), `id duplicado ${f.id}`);
    ids.add(f.id);
    assert.ok(hasPropSprite(f.sprite), `movel ${f.id}: sprite '${f.sprite}' nao existe`);
    assert.ok(f.fw >= 1 && f.fh >= 1 && f.fw <= 4 && f.fh <= 4, `movel ${f.id}: tamanho estranho`);
    assert.equal(furnitureById(f.id), f);
    assert.ok(f.price > 0, `movel ${f.id}: preco invalido`);
    if (f.sprite === 'tapete') assert.equal(f.solid, false);
  }
  assert.ok(FURNITURE.length >= 15);
});

test('decoracao de parede: tipos existem, variantes validas e dentro da parede', () => {
  for (const id of ROOM_ORDER) {
    const def = ROOMS[id];
    for (const side of ['L', 'R']) {
      const decor = (side === 'L' ? def.decorL : def.decorR) || [];
      const len = (side === 'L' ? def.h : def.w) * 32;
      for (const d of decor) {
        assert.equal(d.wall, side, `${id}: decor com parede errada`);
        assert.ok(wallDecorKindExists(d.kind), `${id}: decor '${d.kind}' desconhecido`);
        const sz = decorSize(d.kind, d.text);
        const w = d.w ?? sz.w;
        assert.ok(d.u - w / 2 >= 0 && d.u + w / 2 <= len, `${id}: decor ${d.kind} u=${d.u} w=${w} nao cabe na parede ${side} (${len}px)`);
        if (d.variant !== undefined) {
          const variantOk = d.variant === -1 ? def.home === true : d.variant >= 0 && d.variant < 4;
          assert.ok(variantOk, `${id}: decor ${d.kind} variante invalida ${d.variant}`);
        }
      }
    }
  }
});

test('saidas: destino existe, spawn livre e caminhavel, tile nao bloqueado', () => {
  for (const id of ROOM_ORDER) {
    const def = ROOMS[id];
    assert.ok(def.exits.length >= 1, `${id}: sem saidas`);
    const grid = solidGrid(def);
    for (const e of def.exits) {
      assert.ok(e.x >= 0 && e.y >= 0 && e.x < def.w && e.y < def.h, `${id}: saida fora dos limites`);
      assert.ok(ROOMS[e.to], `${id}: saida para sala inexistente ${e.to}`);
      assert.ok(e.label && e.color, `${id}: saida sem rotulo/cor`);
      assert.equal(grid[idx(def.w, e.x, e.y)], false, `${id}: saida (${e.x},${e.y}) coincide com prop solido`);
      const target = ROOMS[e.to];
      const [sx, sy] = e.spawn;
      assert.ok(sx >= 0 && sy >= 0 && sx < target.w && sy < target.h, `${id}->${e.to}: spawn fora dos limites [${sx},${sy}]`);
      const tg = solidGrid(target);
      assert.equal(tg[idx(target.w, sx, sy)], false, `${id}->${e.to}: spawn [${sx},${sy}] bloqueado por prop`);
    }
  }
});

test('todos os pisos livres sao alcancaveis (sem regioes isoladas)', () => {
  for (const id of ROOM_ORDER) {
    const def = ROOMS[id];
    const grid = solidGrid(def);
    const free = [];
    for (let y = 0; y < def.h; y++) for (let x = 0; x < def.w; x++) if (!grid[idx(def.w, x, y)]) free.push({ x, y });
    assert.ok(free.length > 0);
    const start = free[0];
    let unreachable = [];
    for (const t of free) {
      const p = findPath(def.w, def.h, grid, start, t);
      if (!p) unreachable.push(t);
    }
    assert.deepEqual(unreachable.slice(0, 8), [], `${id}: ${unreachable.length} tiles isolados`);
  }
});

test('spawns das saidas alcancam o tile da saida de volta e os NPCs', () => {
  for (const id of ROOM_ORDER) {
    const def = ROOMS[id];
    const grid = solidGrid(def);
    for (const e of def.exits) {
      const target = ROOMS[e.to];
      const back = target.exits.find((x) => x.to === id);
      assert.ok(back, `${e.to} nao tem saida de volta para ${id}`);
      const [sx, sy] = e.spawn;
      const p = findPath(target.w, target.h, solidGrid(target), { x: sx, y: sy }, { x: back.x, y: back.y });
      assert.ok(p !== null, `${id}->${e.to}: do spawn [${sx},${sy}] nao da para chegar na saida de volta`);
    }
  }
});

test('NPCs: dentro dos limites, info valida, posicao livre e alcancavel', () => {
  for (const id of ROOM_ORDER) {
    const def = ROOMS[id];
    const grid = solidGrid(def);
    for (const n of def.npcs) {
      assert.ok(n.x >= 0 && n.y >= 0 && n.x < def.w && n.y < def.h, `${id}: npc ${n.id} fora dos limites`);
      const info = NPCS[n.id];
      assert.ok(info, `${id}: npc ${n.id} sem ficha em NPCS`);
      assert.ok(info.name && info.role, `npc ${n.id}: sem nome/cargo`);
      assert.ok(Array.isArray(info.lines) && info.lines.length > 0, `npc ${n.id}: sem falas`);
      assert.ok(Array.isArray(info.ambient), `npc ${n.id}: ambient ausente`);
      assert.equal(grid[idx(def.w, n.x, n.y)], false, `${id}: npc ${n.id} em cima de prop solido`);
      // algum vizinho livre para o jogador interagir
      let adj = false;
      for (let dy = -1; dy <= 1 && !adj; dy++) for (let dx = -1; dx <= 1; dx++) {
        const x = n.x + dx;
        const y = n.y + dy;
        if (dx === 0 && dy === 0) continue;
        if (x < 0 || y < 0 || x >= def.w || y >= def.h) continue;
        if (!grid[idx(def.w, x, y)]) adj = true;
      }
      assert.ok(adj || n.radius > 0, `${id}: npc ${n.id} sem tile adjacente livre`);
    }
  }
});

test('NPCs de atividade existem nas salas certas', () => {
  const where = {};
  for (const id of ROOM_ORDER) for (const n of ROOMS[id].npcs) {
    const info = NPCS[n.id];
    if (info && info.action) where[info.action] = (where[info.action] || []).concat(id);
  }
  for (const act of ['duel', 'cup', 'potions', 'spells', 'quiz', 'quidditch', 'shop_wands', 'shop_outfits', 'shop_frogs']) {
    assert.ok(where[act] && where[act].length > 0, `acao ${act} sem NPC em nenhuma sala`);
  }
});

test('dados de jogo: varinhas, roupas, cartas, quiz, receitas, missoes, rivais', () => {
  assert.equal(WANDS[0].id, 'aprendiz');
  assert.equal(WANDS[0].price, 0);
  assert.equal(new Set(WANDS.map((w) => w.id)).size, WANDS.length);
  for (const o of OUTFITS) assert.ok(o.apply && o.name && o.price > 0);
  assert.equal(CARDS.length, 12);
  assert.equal(new Set(CARDS.map((c) => c.id)).size, 12);
  for (const c of CARDS) assert.ok(['comum', 'rara', 'lendaria'].includes(c.rarity));
  assert.ok(QUIZ.length >= 10);
  for (const q of QUIZ) {
    assert.equal(q.opts.length, 4, `quiz com opcoes erradas: ${q.q}`);
    assert.ok(q.a >= 0 && q.a < q.opts.length);
    assert.ok(q.why);
    assert.equal(new Set(q.opts).size, 4, `quiz com opcoes repetidas: ${q.q}`);
  }
  assert.equal(RECIPES.length, 3);
  for (const r of RECIPES) {
    assert.equal(r.ingredients.length, 3);
    assert.equal(r.decoys.length, 3);
    assert.equal(new Set([...r.ingredients, ...r.decoys]).size, 6);
    assert.ok(r.stirs >= 2 && r.stirs <= 5);
    assert.ok(r.heat[0] > 0 && r.heat[0] < r.heat[1] && r.heat[1] < 1);
    assert.ok(r.mult >= 1);
  }
  assert.ok(QUESTS.length >= 8);
  for (const q of QUESTS) assert.ok(q.count > 0 && q.gold > 0 && q.points > 0 && q.title && q.desc);
  assert.equal(RIVALS.length, 4);
  for (const r of RIVALS) assert.ok(r.hp > 0 && r.dmg > 0 && r.taunt && r.look);
  assert.equal(GOAL_POINTS, 300);
});

test('pathfinding: desvia de obstaculos e nao cruza cantos', () => {
  const w = 5, h = 5;
  const b = new Array(w * h).fill(false);
  // parede vertical em x=2 com abertura em y=4
  for (let y = 0; y < 4; y++) b[idx(w, 2, y)] = true;
  const p = findPath(w, h, b, { x: 0, y: 0 }, { x: 4, y: 0 });
  assert.ok(p && p.length > 0);
  assert.deepEqual(p[p.length - 1], { x: 4, y: 0 });
  for (const t of p) assert.equal(b[idx(w, t.x, t.y)], false);
  assert.equal(findPath(w, h, b, { x: 0, y: 0 }, { x: 2, y: 0 }), null);

  const adj = findPathToAdjacent(w, h, b, { x: 0, y: 0 }, [{ x: 2, y: 0 }]);
  assert.ok(adj);
  assert.ok(Math.abs(adj.stand.x - 2) <= 1 && Math.abs(adj.stand.y - 0) <= 1);
  assert.notDeepEqual(adj.stand, { x: 2, y: 0 });
});

test('salas comunais: 4 variantes distintas, validas e alcancaveis', () => {
  const variants = tk.rooms.COMUNAL_VARIANTS;
  assert.equal(variants.length, 4);
  const sigs = new Set();
  for (let h = 0; h < 4; h++) {
    const def = getRoom('comunal', h);
    assert.equal(def.id, 'comunal');
    assert.equal(def.home, true);
    assert.ok(floorStyleExists(def.floor), `variante ${h}: piso ${def.floor}`);
    assert.ok(wallStyleExists(def.wallL) && wallStyleExists(def.wallR), `variante ${h}: parede`);
    assert.ok(def.subtitle.length > 0);
    for (const p of def.props) {
      const fw = p.fw ?? 1;
      const fh = p.fh ?? 1;
      assert.ok(p.x >= 0 && p.y >= 0 && p.x + fw <= def.w && p.y + fh <= def.h, `variante ${h}: prop ${p.kind} fora dos limites`);
      assert.ok(hasPropSprite(p.kind), `variante ${h}: sprite ${p.kind}`);
    }
    for (const n of def.npcs) assert.ok(NPCS[n.id], `variante ${h}: npc ${n.id}`);
    const grid = solidGrid(def);
    // todas as saidas e npcs em tiles livres
    for (const e of def.exits) assert.equal(grid[idx(def.w, e.x, e.y)], false, `variante ${h}: saida bloqueada ${e.x},${e.y}`);
    for (const n of def.npcs) assert.equal(grid[idx(def.w, n.x, n.y)], false, `variante ${h}: npc bloqueado`);
    // todo tile livre alcancavel entre si
    const free = [];
    for (let y = 0; y < def.h; y++) for (let x = 0; x < def.w; x++) if (!grid[idx(def.w, x, y)]) free.push({ x, y });
    const startTile = free[0];
    for (const t of free) assert.ok(findPath(def.w, def.h, grid, startTile, t), `variante ${h}: tile isolado ${t.x},${t.y}`);
    // spawn vindo do Patio ([6,5]) e livre e chega na saida e no NPC
    assert.equal(grid[idx(def.w, 6, 5)], false, `variante ${h}: spawn [6,5] bloqueado`);
    for (const e of def.exits) {
      assert.ok(findPath(def.w, def.h, grid, { x: 6, y: 5 }, { x: e.x, y: e.y }), `variante ${h}: spawn nao chega na saida`);
    }
    for (const n of def.npcs) {
      assert.ok(findPathToAdjacent(def.w, def.h, grid, { x: 6, y: 5 }, [{ x: n.x, y: n.y }]), `variante ${h}: spawn nao chega ao npc`);
    }
    sigs.add(JSON.stringify([def.floor, def.wallL, def.wallR, def.props.map((p) => [p.kind, p.x, p.y, p.fw ?? 1, p.fh ?? 1]), def.decorL.length, def.decorR.length]));
  }
  assert.equal(sigs.size, 4, 'as 4 salas comunais devem ter layouts diferentes');
  assert.equal(new Set(variants.map((v) => v.subtitle)).size, 4);
  assert.equal(getRoom('comunal', 0), getRoom('comunal'));
  assert.equal(getRoom('comunal', 99), getRoom('comunal', 3));
  assert.equal(getRoom('comunal', -5), getRoom('comunal', 0));
  assert.equal(getRoom('comunal', 1.9), getRoom('comunal', 1));
});

test('dados novos: mascotes e lendas do torneio', () => {
  const { PETS, TOUR_LEGENDS } = tk.items;
  assert.equal(PETS.length, 4);
  assert.equal(new Set(PETS.map((p) => p.id)).size, 4);
  for (const p of PETS) assert.ok(p.price > 0 && p.name && p.desc && p.icon);
  assert.equal(TOUR_LEGENDS.length, 4);
  assert.equal(new Set(TOUR_LEGENDS.map((d) => d.name)).size, 4);
  for (const d of TOUR_LEGENDS) assert.ok(d.pts > 0 && d.look);
});

test('normalizeWsUrl: aceita ws/wss/http/host e rejeita vazio/invalido', () => {
  const n = tk.net.normalizeWsUrl;
  assert.equal(n('ws://192.168.0.10:8080'), 'ws://192.168.0.10:8080');
  assert.equal(n('ws://192.168.0.10:8080/'), 'ws://192.168.0.10:8080');
  assert.equal(n('  http://meuservidor.com:8080  '), 'ws://meuservidor.com:8080');
  assert.equal(n('https://jogo.exemplo.com'), 'wss://jogo.exemplo.com');
  assert.equal(n('192.168.1.5:9000'), 'ws://192.168.1.5:9000');
  assert.equal(n('wss://seguro.exemplo.com/ws'), 'wss://seguro.exemplo.com/ws');
  assert.equal(n(''), null);
  assert.equal(n('   '), null);
  assert.equal(n('ftp://algumacoisa'), null);
  assert.equal(n('ws://'), null);
  assert.equal(n('http://'), null);
});
