import test from 'node:test';
import assert from 'node:assert/strict';
import {runInContext} from 'node:vm';
import {launchScene} from './launch.js';

function play(store={}){
  const g=launchScene(store);
  g.createHero('时雨','gale');
  g.enterMountain(0,'空谷');
  g.loadRealmTerrain({v:2,ob:3,seed:7261});
  g.enemies.length=0;g.META.bag=[];g.P.aim=0;
  return g;
}
function grant(g,id){
  assert.ok(g.bagAdd(id,1));assert.ok(g.equipItem(id),id);
}
function learn(g){
  g.META.research=10;
  assert.ok(g.researchTech('spirit4'));
  assert.ok(g.researchTech('spirit10'));
}
function travel(g,realm,seed){
  const sv=g.selectRealmSave({v:2,ob:3,g:{},seed},realm);
  g.initRealms(sv);g.loadRealmTerrain(sv);g.navUpdate(.1);
}
test('八件合成饰品均消耗正确部件，保留数值和触发技，不能再带回部件',()=>{
  const g=play();learn(g);
  const recipes=g.RECIPES.filter(r=>g.ITEMS[r.out]?.parts);
  assert.equal(recipes.length,8);
  for(const r of recipes){
    const it=g.ITEMS[r.out];
    assert.equal(r.where,it.parts.length===2?'bench':'anvil');
    const [first,...rest]=it.parts;
    g.bagAdd(first,1);g.craft(r.id);
    assert.equal(g.bagCount(first),1);assert.equal(g.bagCount(r.out),0);
    for(const part of rest)g.bagAdd(part,1);
    g.craft(r.id);assert.equal(g.bagCount(r.out),1);
    assert.ok(g.equipItem(r.out));assert.ok(g.wearing(it.find));
    for(const part of it.parts){
      assert.equal(g.bagCount(part),0);
      if(g.ITEMS[part].find)assert.ok(g.wearing(g.ITEMS[part].find));
      for(const [k,n] of Object.entries(g.ITEMS[part].stats))assert.ok(it.stats[k]>=n);
      g.bagAdd(part,1);
      assert.equal(g.equipItem(part),false);
      assert.equal(g.bagCount(part),1);g.bagTake(part,1);
    }
    assert.ok(g.unequip('relic'));
  }
});
test('合成技跨备武和存档生效，第四次攻击附加三箭和震波',()=>{
  const store={},g=play(store);grant(g,'find_arrow');
  g.META.reserve[0]='woodbow';g.switchHand(1);
  g.P.swings=3;g.P.swingCd=0;g.shootHand();
  assert.equal(g.bullets.filter(b=>b.soulEffect==='slow').length,3);
  assert.equal(g.G.mods.throwB,1);assert.ok(g.rings.length);
  g.saveNow();
  const h=launchScene(store);h.enterMountain(0);
  assert.ok(h.wearing('bolt'));assert.ok(h.wearing('arrow'));
  assert.equal(h.G.mods.shock,1);
});
test('受伤、采矿、施法和闪身保留基础饰品效果并触发合成能力',()=>{
  const g=play();
  for(const id of ['dawn','winter','dig','shadow'])grant(g,'find_'+id);
  g.P.hp=10;g.P.invuln=0;g.hurtPlayer(5);
  assert.equal(g.P.hp,6);assert.equal(g.bullets.filter(b=>b.soulEffect==='burn').length,8);
  g.P.invuln=0;g.castPower();assert.equal(g.P.hp,12);assert.ok(g.P.invuln>=.8);
  const n=g.makeChunkNode('tie',g.P.x+40,g.P.y);
  g.P.mp=0;n.hp=.01;g.hitNode(n,0);assert.equal(g.P.mp,12);assert.equal(g.P.hp,17);
  g.P.invuln=0;g.tryDash();assert.ok(g.P.invuln>=.42);
});
test('建筑模式按世界格对齐，优先成品，材料不足、同格、玩家脚下均不扣料，读档保留墙',()=>{
  const store={},g=play(store);
  g.startBuild();assert.equal(g.G.state,'playing');assert.ok(g.buildMode);
  g.walls.length=g.nodes.length=g.realmPassages.length=0;g.rebuildSolids();
  assert.equal(g.snapBuild({x:-1,y:0}).x,-32);
  g.bagAdd('fence',1);g.bagAdd('mu',4);
  assert.equal(g.placeOnGrid(g.P),false);assert.equal(g.bagCount('fence'),1);
  assert.ok(g.placeOnGrid({x:466,y:351}));assert.equal(g.bagCount('mu'),4);
  assert.equal(g.builds[0].x,480);assert.equal(g.builds[0].y,352);
  assert.equal(g.placeOnGrid({x:477,y:353}),false);assert.equal(g.bagCount('mu'),4);
  assert.ok(g.placeOnGrid({x:467,y:415}));assert.equal(g.bagCount('mu'),0);
  assert.equal(g.builds[1].y-g.builds[0].y,64);
  assert.equal(g.placeOnGrid({x:467,y:289}),false);
  g.turnBlueprint(1);assert.equal(g.buildItem,'wallstone');g.render();
  g.turnBlueprint(-2);assert.equal(g.buildItem,'skyvine');g.endBuild();
  assert.equal(g.G.state,'playing');
  const h=launchScene(store);h.enterMountain(0);
  assert.equal(h.builds.length,2);assert.ok(h.hitWall(480,416,3));
});
test('轮盘的四十三类建筑有完整来源，科技、维度及秘境限制有效',()=>{
  const g=play();
  const plans=runInContext('BUILD_PAGES.flat()',g);
  assert.equal(new Set(plans).size,43);
  for(const id of plans){
    g.startBuild(id);assert.equal(g.buildItem,id);
    assert.ok(g.buildPlan(id).label);
  }
  const r=g.RECIPES.find(r=>r.id==='portal_tide');
  for(const [k,n] of Object.entries(r.cost))g.bagAdd(k,n);
  assert.ok(!g.buildPlan(r.id).available);
  g.META.research=10;g.researchTech('craft4');g.researchTech('craft10');
  assert.ok(g.buildPlan(r.id).available);
  g.endBuild();g.G.arena={};g.startBuild();assert.ok(!g.buildMode);
});
test('地表仅岩山石岭有矿点，空岛无矿点，返程藤有落点，地下小洞室的矿物须先开掘',()=>{
  const g=play(),ores=runInContext('[...DEEP_ORES,"shi","shui"]',g);
  assert.equal(runInContext('REALMS.cave.name',g),'洞口');
  for(const n of g.nodes.filter(n=>ores.includes(n.type))){
    assert.ok(n.smallVein&&['crag','shale'].includes(g.biomeAt(n.x,n.y)));
  }
  for(const seed of [22,7261,57]){
    travel(g,'sky',seed);
    assert.ok(!g.nodes.some(n=>ores.includes(n.type)));
    const count=Object.values(g.chunks).flatMap(c=>c.isles).filter(s=>s.kind==='garden').length;
    assert.ok(count<15);
    for(const p of g.realmPassages)assert.ok(!g.overCloud(p.x,p.y,g.P.r));
    travel(g,'cave',seed);
    const minerals=g.nodes.filter(n=>ores.includes(n.type));
    assert.ok(minerals.length>=50);
    assert.ok(minerals.every(n=>g.oreCovered(n)));
    const first=minerals[0];g.hitNode(first,0);assert.equal(first.hp,first.maxHp);
    for(const altar of g.altars){
      Object.assign(g.P,{x:altar.x,y:altar.y});
      assert.ok(g.bossArrival(altar.bk,205),altar.key);
    }
    g.P.x=g.P.y=360;
  }
});
test('六件新武器均可研发，满蓄穿芦弩、回春录与机械首领正常运行',()=>{
  const g=play();g.META.research=20;
  for(const branch of ['spirit','craft','arms'])for(const cost of [4,10,18])assert.ok(g.researchTech(branch+cost));
  assert.ok(g.researchTech('bow6'));
  for(const id of ['reedbow','springbook','hookaxe','tidespear','cindermaul','duskblade']){
    const r=g.RECIPES.find(r=>r.id===id);
    assert.ok(g.recipeKnown(r));for(const [k,n] of Object.entries(r.cost))g.bagAdd(k,n);
    g.craft(id);assert.equal(g.bagCount(id),1);assert.ok(g.equipItem(id));
    g.P.swingCd=g.P.dashT=0;
    if(id==='reedbow'){
      g.P.focus=1.05;g.shootHand();assert.equal(g.bullets[0].soulEffect,'bleed');assert.equal(g.bullets[0].pierce,6);
    }else if(id==='springbook'){
      const enemy=g.spawnEnemy('wolf',g.P.x+65,g.P.y);g.P.hp=30;g.shootHand();g.tickFields(.25);
      assert.ok(enemy.slowT>0);assert.equal(g.P.hp,35);
    }else{
      g.startSwing(1);g.updateSwing(.2);
    }
  }
  const b=g.spawnBoss('clocklord',g.P.x+120,g.P.y);g.render();b.enraged=true;g.render();
});
