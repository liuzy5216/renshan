import test from 'node:test';
import assert from 'node:assert/strict';
import { launch } from './launch.js';

test('初次创建人物可选不同天赋，切换人物时不叠加能力', () => {
  const game = launch();
  assert.equal(game.currentHero(), null);
  game.createHero('归鹤', 'storm');
  assert.equal(game.G.mods.chain, 1);
  game.createHero('听澜', 'flame');
  assert.equal(game.G.mods.chain, 0);
  assert.equal(game.G.mods.burn, 1);
  assert.equal(game.G.mods.drink, 3);
  game.createHero('知秋', 'gale');
  assert.equal(game.G.mods.step, 1);
  game.createHero('怀朔', 'frost');
  assert.equal(game.G.mods.step, 0);
  assert.equal(game.G.mods.throwB, 1);
  assert.equal(game.G.mods.freeze, 1);
});

test('行囊、修行和图鉴跟随人物，建筑、昼夜和宝箱跟随山图', () => {
  const store = {};
  const game = launch(store);
  game.createHero('甲', 'storm');
  game.enterMountain(0, '暮雪山');
  game.META.pl.lv = 24;
  game.bagAdd('mu', 2);
  for (let i=0; i<3; i++) game.recordHunt({type: 'dog', x: 0, y: 0});
  game.collectTrace('dog', 1);
  game.ownSoul('dog');
  assert.ok(game.soulHunt('dog').earned);
  game.codex().equipped = 'dog';
  game.P.x = -27;
  game.G.dayCount = 3;
  game.openedKeys['1,0'] = 1;
  game.builds.push({type: 'bench', x: 120, y: 100});
  game.toTitle();

  game.enterMountain(1, '烟雨峰');
  assert.equal(game.builds.length, 0);
  assert.equal(game.bagCount('bench'), 0);
  assert.equal(game.bagCount('mu'), 2);
  assert.equal(game.META.pl.lv, 24);
  assert.equal(game.codex().equipped, 'dog');
  assert.equal(game.G.dayCount, 1);
  assert.equal(game.openedKeys['1,0'], undefined);
  game.P.x = 0;
  game.toTitle();

  game.createHero('乙', 'flame');
  game.enterMountain(0);
  assert.equal(game.bagCount('mu'), 0);
  assert.equal(game.META.pl.lv, 1);
  assert.equal(game.soulHunt('dog').kills, 0);
  assert.equal(game.builds.length, 1);
  assert.equal(game.G.dayCount, 3);
  assert.equal(game.openedKeys['1,0'], 1);
  assert.equal(game.P.x, game.START.x);
  game.P.x = 56;
  game.toTitle();

  const reload = launch(store);
  reload.heroPrimaryAction();
  assert.equal(reload.currentHero().name, '乙');
  assert.equal(reload.P.x, 56);
  reload.toTitle();
  reload.selectHero(0);
  reload.heroPrimaryAction();
  assert.equal(reload.P.x, 0);
  assert.equal(reload.bagCount('mu'), 2);
  assert.ok(reload.soulHunt('dog').earned);
  reload.toTitle();
  reload.enterMountain(0);
  assert.equal(reload.P.x, -27);
});

test('同一山图允许不同人物分别从洞天和空岛继续', () => {
  const store = {};
  const game = launch(store);
  game.createHero('甲', 'gale');
  game.enterMountain(0, '暮雪山');
  game.enterPassage(game.realmPassages.find(p => p.target === 'cave'));
  assert.equal(game.realmId, 'cave');
  game.builds.push({type: 'bench', x: 520, y: 320});
  game.P.x = 421;
  game.toTitle();
  game.createHero('乙', 'frost');
  game.enterMountain(0);
  assert.equal(game.realmId, 'surface');
  game.enterPassage(game.realmPassages.find(p => p.target === 'sky'));
  assert.equal(game.realmId, 'sky');
  assert.equal(game.builds.length, 0);
  game.toTitle();

  const reload = launch(store);
  reload.selectHero(0);
  reload.heroPrimaryAction();
  assert.equal(reload.realmId, 'cave');
  assert.equal(reload.P.x, 421);
  assert.equal(reload.builds[0].x, 520);
  reload.toTitle();
  reload.selectHero(1);
  reload.heroPrimaryAction();
  assert.equal(reload.realmId, 'sky');
  assert.equal(reload.builds.length, 0);
});

test('旧山图逐一迁移，可补选天赋，保留原始存档且重载后不重复迁移', () => {
  const legacy = JSON.stringify({cur: 2, slots: [
    {seed: 44, v: 2, p: [99,75], pl: {lv: 4}, bag: [{id: 'mu', n: 2}], g: {}},
    null,
    {seed: 27, v: 2, p: [55,66], pl: {lv: 9}, bag: [{id: 'mu', n: 7}], g: {}}
  ]});
  const store = {'renshan.slots.v1': legacy, 'renshan.meta': JSON.stringify({soul: 44, lv: {hp: 1}})};
  const game = launch(store);
  assert.equal(game.META.soul, 44);
  assert.equal(game.META.pl.lv, 9);
  assert.equal(game.bagCount('mu'), 7);
  game.createHero('故人', 'flame', game.currentHero());
  game.enterMountain(2);
  assert.equal(game.P.x, 55);
  assert.equal(game.SEED, 27);
  assert.equal(game.G.mods.maxHp, 110);
  game.toTitle();
  const reload = launch(store);
  assert.equal(reload.currentHero().name, '故人');
  assert.equal(reload.heroTrait().name, '红莲');
  reload.selectHero(0);
  assert.equal(reload.META.pl.lv, 4);
  assert.equal(reload.bagCount('mu'), 2);
  assert.equal(store['renshan.slots.v1'], legacy);
});
