import test from 'node:test';
import assert from 'node:assert/strict';
import { runInContext } from 'node:vm';
import { readFileSync } from 'node:fs';
import { launch } from './launch.js';

function start(store = {}) {
  const game = launch(store);
  game.createHero('归鹤', 'storm');
  game.enterMountain(0, '暮雪山');
  game.home = runInContext('YUZU_HOME', game);
  return game;
}

function visit(game) {
  game.P.x = game.home.kidX;
  game.P.y = game.home.kidY;
}

test('小屋显示归家倒计时，光球只会在跃起后被吃掉', () => {
  const game = start();
  game.Image = class {};
  const scene = new URL('../js/scene.js', import.meta.url);
  runInContext(readFileSync(scene, 'utf8'), game);
  const labels = [];
  game.ctx.fillText = text => labels.push(text);
  game.G.elapsed = 80;
  game.drawYuzuHome();
  assert.match(labels.at(-1), /10 秒后回家/);
  game.G.elapsed = 90;
  game.drawYuzuHome();
  assert.equal(labels.at(-1), '柚子的小屋');
  const orbs = [];
  game.ctx.ellipse = (x,y,r) => { if (r === 8 && y < -60) orbs.push(x) };
  visit(game);
  game.updateYuzu(.25);
  game.drawYuzu();
  assert.equal(orbs.length, 1);
  game.updateYuzu(.25);
  game.drawYuzu();
  assert.equal(orbs.length, 1);
  game.drawYuzuShield();
});

test('小屋位于地表，可绕行且不会占住洞口，出门期间不触发护罩', () => {
  const game = start();
  const {x, y, wall} = game.home;
  assert.ok(game.hitWall(x, y - 10, 1));
  assert.ok(!game.walls.includes(wall));
  const cave = game.realmPassages.find(p => p.target === 'cave' && p.wild);
  assert.ok(!game.hitWall(cave.x, cave.y, game.P.r));
  game.G.elapsed = 75;
  visit(game);
  game.updateYuzu(1);
  assert.equal(game.yuzuAway(), 15);
  assert.ok(!game.META.yuzu);
  game.G.elapsed = 90;
  assert.equal(game.yuzuAway(), 0);
  game.updateYuzu(.2);
  assert.ok(game.yuzuLeaping());
  assert.ok(!game.META.yuzu);
  game.updateYuzu(.31);
  assert.equal(game.META.yuzu.hits, 3);
  game.enterPassage(cave);
  assert.ok(!game.solids.includes(wall));
});

test('星光罩跟随人物跨山图，跨维度时正常计时，到期后需等冷却结束', () => {
  const store = {};
  const game = start(store);
  visit(game);
  game.updateYuzu(.6);
  game.toTitle();
  game.createHero('听澜', 'flame');
  game.enterMountain(0);
  assert.ok(!game.META.yuzu);
  game.toTitle();
  const again = launch(store);
  again.selectHero(0);
  again.enterMountain(1, '流云峰');
  assert.equal(again.META.yuzu.hits, 3);
  again.enterPassage(again.realmPassages.find(p => p.target === 'sky'));
  again.updateYuzu(46);
  assert.equal(again.META.yuzu.hits, 0);
  assert.equal(again.META.yuzu.cd, 14);
  again.enterPassage(again.realmPassages.find(p => p.target === 'surface'));
  again.home = game.home;
  visit(again);
  again.updateYuzu(1);
  assert.equal(again.META.yuzu.hits, 0);
  again.updateYuzu(13);
  assert.equal(again.META.yuzu.hits, 3);
});

test('已有无敌帧不消耗星光罩，三次格挡之后恢复扣血', () => {
  const game = start();
  visit(game);
  game.updateYuzu(.6);
  const hp = game.P.hp;
  game.P.invuln = 1;
  game.hurtPlayer(16);
  assert.equal(game.META.yuzu.hits, 3);
  for (let i=0; i<3; i++) {
    game.P.invuln = 0;
    game.hurtPlayer(16);
    assert.equal(game.P.hp, hp);
    assert.equal(game.META.yuzu.hits, 2-i);
    assert.ok(game.P.invuln > 0);
  }
  game.P.invuln = 0;
  game.hurtPlayer(16);
  assert.equal(game.P.hp, hp-16);
});
