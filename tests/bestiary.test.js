import test from 'node:test';
import assert from 'node:assert/strict';
import { runInContext } from 'node:vm';
import { launch } from './launch.js';

function start() {
  const game = launch();
  game.G.state = 'playing';
  game.P.invuln = 1e6;
  game.splat = () => {};
  game.computeMods();
  const ids = Object.keys(game.ETYPES).filter(id => id !== 'boss').concat(Object.keys(game.BOSSDEF));
  const souls = runInContext('SOULS', game);
  return {game, ids, souls};
}

test('每个妖物和首领都有生境、肖像、独有掉落和魄技，AI 可连续运行', () => {
  const {game, ids, souls} = start();
  assert.deepEqual(Object.keys(souls).sort(), ids.slice().sort());
  for (const key of ['loot', 'skill']) {
    assert.equal(new Set(ids.map(id => souls[id][key])).size, ids.length);
  }
  for (const id of ids) {
    assert.ok(game.codexLocations(id), id);
    game.codexPortrait(game.$('portrait'), id, true);
    const {x, y} = game.P;
    const e = game.BOSSDEF[id] ? game.spawnBoss(id, x+260, y) : game.spawnEnemy(id, x+260, y);
    for (let i=0; i<440; i++) game.updateEnemies(1/50);
    assert.ok(Number.isFinite(e.x + e.y + e.hp + e.cd), id);
    game.enemies.length = game.bullets.length = 0;
  }
});

test('满行囊也可收集专属掉落，击杀和拾取都完成后才能得魄', () => {
  const {game, ids, souls} = start();
  game.META.bag = Array.from({length:game.bagCap()}, () => ({id:'tong', n:1}));
  for (const id of ids) {
    const entry = game.soulHunt(id);
    for (let i=0; i<souls[id].goal; i++) {
      const {x,y} = game.P;
      const e = game.BOSSDEF[id] ? game.spawnBoss(id, x+260, y) : game.spawnEnemy(id, x+260, y);
      game.killEnemy(e);
      game.killEnemy(e); // 重复结算同一实体不能重复计数
      assert.equal(entry.kills, i+1, id);
      if (!i) {
        assert.ok(game.drops.some(d => d.type === 'trace_'+id), id);
        assert.ok(!entry.earned, id);
      }
      for (let j=0; j<90; j++) game.updateDrops(1/30);
      assert.ok(entry.loot > 0, id);
      assert.equal(!!entry.earned, i+1 >= souls[id].goal, id);
      game.drops.length = game.enemies.length = 0;
    }
    assert.ok(!game.bagCount('trace_'+id));
  }
});

test('全部魄技可施放、冷却期间不可连发或更换魄绕过冷却', () => {
  const {game, ids, souls} = start();
  const book = game.codex();
  game.soulHunt('dog').earned = true;
  for (const id of ids) {
    book.equipped = id;
    game.soulHunt(id).earned = true;
    const foe = game.spawnEnemy('dog',game.P.x+40,game.P.y);
    foe.hp = foe.maxHp = 100000;
    game.castSoul();
    assert.equal(book.cd, souls[id].cd, id);
    const tally = () => game.rings.length + game.bolts.length + game.bullets.length;
    const produced = tally();
    game.castSoul();
    book.equipped = 'dog';
    game.castSoul();
    assert.equal(produced, tally(), id);
    for (let n=0; n<112; n++) game.updateBullets(1/48);
    assert.ok(Number.isFinite(game.P.hp + game.P.x + game.P.y + foe.hp + game.G.rage), id);
    game.updateSoulSkill(20);
    assert.equal(book.cd, 0);
    game.enemies.length = game.bullets.length = 0;
  }
  game.openBestiary();
  assert.equal(game.G.state, 'bestiary');
  game.closeBestiary();
  assert.equal(game.G.state, 'playing');
});

test('通过图鉴选择、装备、施放与卸下魄，未完成的任务不能装备', () => {
  const {game} = start();
  const book = game.codex();
  const click = (id, dataset={}) => {
    game.$('bestiary').click({target:{closest:()=>({id,dataset})}});
  };
  game.$('btnCodex').click();
  click('equipSoul');
  assert.ok(!book.equipped);
  game.$('codexExit').click();
  for (let i=0; i<3; i++) game.recordHunt({type:'dog',x:0,y:0});
  game.collectTrace('dog',1);
  game.$('btnCodex').click();
  click('',{filter:'已得魄'});
  click('',{beast:'dog'});
  click('equipSoul');
  assert.equal(book.equipped,'dog');
  assert.equal(game.$('btnSoul').hidden,false);
  game.$('codexExit').click();
  game.$('btnSoul').click();
  assert.equal(game.G.rage,12);
  game.$('btnCodex').click();
  click('equipSoul');
  assert.ok(!book.equipped);
  assert.equal(game.$('btnSoul').hidden,true);
});
