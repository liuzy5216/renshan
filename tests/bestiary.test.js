import test from 'node:test';
import assert from 'node:assert/strict';
import { runInContext } from 'node:vm';
import { launch } from './launch.js';

function start() {
  const game = launch();
  game.G.state = 'playing';
  game.P.invuln = 1e6;
  game.splat = () => {};
  game.document.querySelectorAll = () => [];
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

test('满行囊也可收集专属掉落，未佩戴引魄铃时击杀和拾取都不会解锁魄', () => {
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
      assert.equal(!!entry.earned, false, id);
      game.drops.length = game.enemies.length = 0;
    }
    assert.ok(!game.bagCount('trace_'+id));
    const before=entry.loot;
    const material='trace_'+id;
    assert.equal(game.codex().pending[material].n,before,id);
    assert.equal(game.claimTrophy(material),false,id);
    game.META.bag.pop();
    assert.ok(game.claimTrophy(material),id);
    assert.equal(game.bagCount(material),before,id);
    assert.equal(entry.loot,before,id);
    assert.equal(game.claimTrophy(material),false,id);
    if(game.BOSSDEF[id]) assert.equal(game.codex().pending['relicWeapon_'+id].n,1,id);
  }
});

test('每种妖材都能拾取并随身炼制，丢出重捡和消耗不改变任务进度', () => {
  const {game,ids,souls}=start();
  for(const id of ids){
    const trace='trace_'+id, item=game.ITEMS[trace];
    assert.equal(item.kind,'mat',id);
    assert.equal(item.name,souls[id].loot,id);
    const recipe=game.RECIPES.find(r=>r.cost[trace]);
    assert.equal(recipe.where,'bag',id);
    game.META.bag=[];
    game.recordHunt({type:game.BOSSDEF[id]?'boss':id,bk:id,x:game.P.x,y:game.P.y});
    for(let j=0;j<50;j++) game.updateDrops(1/30);
    assert.equal(game.bagCount(trace),1,id);
    assert.equal(game.soulHunt(id).loot,1,id);
    game.bagSel=game.bagIndex(trace);
    game.dropOne();
    game.drops[0].x=game.P.x; game.drops[0].y=game.P.y;
    game.drops[0].pickupDelay=0;
    game.updateDrops(1/30);
    assert.equal(game.bagCount(trace),1,id);
    game.renderRecipeList(game.$('bagRecipes'),'bag');
    assert.ok(game.$('bagRecipes').innerHTML.includes(recipe.id),id);
    game.craft(recipe.id);
    assert.equal(game.bagCount(trace),0,id);
    assert.equal(game.bagCount(recipe.out),recipe.n,id);
    assert.equal(game.soulHunt(id).loot,1,id);
    assert.ok(!game.$('bagRecipes').innerHTML.includes(recipe.id),id);
  }
});

test('首领每次必掉一件自己的兵器，装备后使用兵器类别与专属效果', () => {
  const {game}=start();
  const names=new Set();
  for(const id of Object.keys(game.BOSSDEF)){
    const key='relicWeapon_'+id, item=game.ITEMS[key];
    assert.equal(item.bossId,id);
    assert.equal(item.slot,'blade');
    assert.ok(!names.has(item.name));
    names.add(item.name);
    game.META.bag=[];
    game.recordHunt({type:'boss',bk:id,x:game.P.x,y:game.P.y});
    game.recordHunt({type:'boss',bk:id,x:game.P.x,y:game.P.y});
    for(let j=0;j<50;j++) game.updateDrops(1/30);
    assert.equal(game.bagCount(key),2,id);
    assert.ok(game.equipItem(key),id);
    assert.equal(game.META.equip.blade,key,id);
    assert.equal(game.G.mods.wtype,item.wtype,id);
    assert.ok(game.G.mods.dmg>12,id);
    for(const effect of ['throwB','shock','chain','burn','echo','freeze','wrath','drink','crit','lifesteal','mythRed']){
      if(item.stats[effect]) assert.equal(game.G.mods[effect],item.stats[effect],id+' '+effect);
    }
  }
});

test('随身炼制先检查空位，满包时可用最后一份妖材腾出格子', () => {
  const {game}=start();
  game.bagAdd('trace_fox',2);
  while(game.META.bag.length<game.bagCap()) game.META.bag.push({id:'tong',n:1});
  game.craft('refine_fox');
  assert.equal(game.bagCount('trace_fox'),2);
  assert.equal(game.bagCount('band'),0);
  game.bagTake('trace_fox',1);
  game.craft('refine_fox');
  assert.equal(game.bagCount('trace_fox'),0);
  assert.equal(game.bagCount('band'),2);
});

test('从图鉴提前收下战利品，存入木箱再取出，不重复结算', () => {
  const {game}=start();
  game.recordHunt({type:'boss',bk:'stormbird',x:game.P.x,y:game.P.y});
  for(const key of ['trace_stormbird','relicWeapon_stormbird']) assert.ok(game.claimTrophy(key));
  assert.equal(game.drops.length,0);
  const chest={type:'chest',items:[]};
  game.openChest(chest);
  assert.ok(game.moveChestStack(true,game.bagIndex('trace_stormbird')));
  assert.ok(game.moveChestStack(true,game.bagIndex('relicWeapon_stormbird')));
  assert.equal(chest.items.length,2);
  game.chestTakeAll();
  assert.equal(chest.items.length,0);
  assert.equal(game.bagCount('trace_stormbird'),1);
  assert.equal(game.bagCount('relicWeapon_stormbird'),1);
  assert.equal(game.soulHunt('stormbird').loot,1);
  assert.ok(!game.soulHunt('stormbird').earned);
});

test('未拾取的首领掉落可重载后从图鉴领取，旧档藏品可取一次', () => {
  const store={}, game=launch(store);
  game.createHero('寻星','storm');
  game.enterMountain(0,'旧月');
  game.recordHunt({type:'boss',bk:'giant',x:game.P.x,y:game.P.y});
  game.toTitle();
  const reload=launch(store);
  reload.heroPrimaryAction();
  reload.openBestiary();
  const click=dataset=>reload.$('bestiary').click({target:{closest:()=>({dataset})}});
  click({filter:'待领'});
  assert.ok(reload.$('codexDetail').innerHTML.includes('撼岳锤'));
  click({claim:'relicWeapon_giant'});
  click({claim:'trace_giant'});
  assert.equal(reload.bagCount('relicWeapon_giant'),1);
  assert.equal(reload.bagCount('trace_giant'),1);
  assert.ok(!reload.soulHunt('giant').earned);
  assert.equal(Object.keys(reload.codex().pending).length,0);
  reload.META.codex={hunts:{dog:{kills:3,loot:2,earned:true}}};
  assert.ok(reload.claimTrophy('trace_dog'));
  assert.equal(reload.soulHunt('dog').loot,2);
  assert.equal(reload.bagCount('trace_dog'),2);
  assert.equal(reload.claimTrophy('trace_dog'),false);
});

test('全部怪物绝技可作为怒斩绝学施放，无需独立冷却也不会与原魄技冲突', () => {
  const {game, ids} = start();
  const book = game.codex();
  game.SFX.ult = () => {};
  game.soulHunt('dog').earned = true;
  for (const id of ids) {
    book.equipped = id;
    game.soulHunt(id).earned = true;
    const foe = game.spawnEnemy('dog',game.P.x+40,game.P.y);
    foe.hp = foe.maxHp = 100000;
    game.G.rage = 100;
    game.tryUltimate();
    assert.ok(game.G.rage < 100, id);
    const tally = () => game.rings.length + game.bolts.length + game.bullets.length;
    assert.ok(tally() > 0 || id === 'fox' || id === 'berserker', id);
    // 怒气未满不能重复施放
    const before = tally();
    game.tryUltimate();
    assert.equal(tally(), before, id);
    for (let n=0; n<112; n++) game.updateBullets(1/48);
    assert.ok(Number.isFinite(game.P.hp + game.P.x + game.P.y + foe.hp + game.G.rage), id);
    game.enemies.length = game.bullets.length = game.rings.length = game.bolts.length = 0;
  }
  game.openBestiary();
  assert.equal(game.G.state, 'bestiary');
  game.closeBestiary();
  assert.equal(game.G.state, 'playing');
});

test('通过图鉴选择、设为主动怒斩与恢复基础怒斩，未获得的魄不能替换怒斩', () => {
  const {game} = start();
  const book = game.codex();
  game.SFX.ult = () => {};
  const click = (id, dataset={}) => {
    game.$('bestiary').click({target:{closest:()=>({id,dataset})}});
  };
  game.$('btnCodex').click();
  click('equipSoul');
  assert.ok(!book.equipped);
  game.$('codexExit').click();
  for (let i=0; i<3; i++) game.recordHunt({type:'dog',x:0,y:0});
  game.collectTrace('dog',1);
  game.ownSoul('dog');
  game.$('btnCodex').click();
  click('',{filter:'已解锁'});
  click('',{beast:'dog'});
  click('equipSoul');
  assert.equal(book.equipped,'dog');
  assert.equal(game.$('ultName').textContent,'群吠');
  game.$('codexExit').click();
  // 怒气攒满直接打出野狗的怒斩「群吠」（震退周围并获得 12 点怒气）
  game.G.rage = 100;
  game.tryUltimate();
  assert.equal(game.G.rage,12);
  game.$('btnCodex').click();
  click('equipSoul');
  assert.ok(!book.equipped);
  assert.equal(game.$('ultName').textContent,'怒斩');
});

test('妖材可在工作台与锻器台秘炼为高阶装备并可正常装备生效', () => {
  const {game} = start();
  game.META.bag = [];
  game.createHero('山客','storm');
  game.META.research=18;
  for(const id of ['spirit4','spirit10','spirit18'])assert.ok(game.researchTech(id));
  game.bagAdd('trace_wolf', 2);
  game.bagAdd('trace_dog', 2);
  game.bagAdd('yin', 2);
  game.craft('craft_wolf_fang');
  assert.equal(game.bagCount('charm_wolf_fang'), 1);
  assert.ok(game.equipItem('charm_wolf_fang'));
  assert.equal(game.META.equip.charm, 'charm_wolf_fang');
  assert.ok(game.G.mods.crit >= 0.14);

  game.bagAdd('trace_nine_fox', 2);
  game.bagAdd('gem', 1);
  game.bagAdd('yu', 4);
  game.craft('craft_nine_fox');
  assert.equal(game.bagCount('relic_nine_fox'), 1);
  assert.ok(game.equipItem('relic_nine_fox'));
  assert.equal(game.META.equip.relic, 'relic_nine_fox');
  assert.ok(game.G.mods.lifesteal >= 0.06);
});

test('装备不同妖魄可深度强化怒斩、闪身与飞刃剑气机制', () => {
  const {game} = start();
  game.SFX.ult = game.SFX.dash = () => {};
  const book = game.codex();

  // 1. 火焰系（赤炎兽怒斩）：怒斩替换火轮+灼烧震波 + 闪身延无敌 + 飞刃分裂灼烧
  game.bullets.length = 0;
  book.equipped = 'flame';
  game.soulHunt('flame').earned = true;
  game.G.rage = 100;
  game.tryUltimate();
  assert.equal(game.P.ultSoulKind, 'burn_nova');
  assert.equal(game.rings[game.rings.length - 1].soulEffect, 'burn');
  assert.ok(game.bullets.filter(b => b.soulEffect === 'burn').length >= 16);
  game.P.ultT = 0;

  game.bullets.length = 0;
  game.spawnBlade(0, 20);
  const fireShots = game.bullets.filter(b => b.soulEffect === 'burn');
  assert.equal(fireShots.length, 2);

  // 2. 寒霜系（雪魄之魄）：闪身冰霜脱身震波减速 + 飞刃贯穿减速
  game.bullets.length = 0;
  game.rings.length = 0;
  book.equipped = 'frost';
  game.soulHunt('frost').earned = true;
  game.P.dashCd = 0; game.P.dashT = 0;
  game.moveVector = () => ({x:1, y:0});
  game.tryDash();
  assert.equal(game.P.dashSoulKind, 'frost_escape');
  assert.ok(game.P.invuln >= 0.45);
  assert.ok(game.rings.some(r => r.soulEffect === 'slow'));

  game.spawnBlade(0, 20);
  const frostShot = game.bullets.find(b => b.soulEffect === 'slow');
  assert.ok(frostShot && frostShot.pierce >= 4);

  // 3. 雷电系（雷鹏之魄）：闪身距离提升并引落天雷 + 飞刃命中触发连锁雷击
  game.bullets.length = 0;
  game.bolts.length = 0;
  book.equipped = 'stormbird';
  game.soulHunt('stormbird').earned = true;
  const foe1 = game.spawnEnemy('dog', game.P.x + 80, game.P.y);
  const foe2 = game.spawnEnemy('dog', game.P.x + 140, game.P.y);
  foe1.hp = foe1.maxHp = 500;
  foe2.hp = foe2.maxHp = 500;
  game.spawnBlade(0, 20);
  assert.ok(game.bullets[0].chainShot);
  for (let i = 0; i < 20; i++) game.updateBullets(1/60);
  assert.ok(game.bolts.length > 0);
});
