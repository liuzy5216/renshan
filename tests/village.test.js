import test from 'node:test';
import assert from 'node:assert/strict';
import {launchScene} from './launch.js';

function play(store={}){
  const g=launchScene(store);
  g.createHero('云','gearborn');g.enterMountain(0,'山');
  g.loadRealmTerrain({v:2,ob:3,seed:7261});
  g.enemies.length=0;g.META.bag=[];
  return g;
}
function furnish(g){
  const home={type:'lodge',x:600,y:600},box={type:'chest',x:600,y:728,items:[]};
  g.builds.push(home,box);g.startBuild();assert.ok(g.assignHouse(home,'guide'));g.endBuild();
  return {home,box};
}
function pass(g,home,n=1){
  g.G.elapsed+=g.homeInfo(home).interval*n;
  g.tickHouseholds(true);
}
test('住户伐木、挖矿、耕种只存本房木箱，跨境和存档继续结算',()=>{
  const store={},g=play(store),{home,box}=furnish(g);
  const far={type:'chest',x:128,y:128,items:[]};g.builds.unshift(far);
  for(const job of ['wood','mine','farm']){
    assert.ok(g.orderChore(home,job));pass(g,home,4);
  }
  assert.equal(far.items.length,0);assert.equal(g.META.bag.length,0);
  assert.deepEqual(Object.fromEntries(box.items.map(s=>[s.id,s.n])),{mu:9,song:1,tie:2,tong:2,rice:9,cao:3});
  const delay=g.homeInfo(home).interval;
  g.enterPassage(g.realmPassages.find(p=>p.target==='cave'));
  assert.equal(g.realmId,'cave');g.G.elapsed+=delay;g.saveNow();
  const h=launchScene(store);h.heroPrimaryAction();
  h.enterPassage(h.realmPassages.find(p=>p.target==='surface'));
  const chair=h.houses()[0];
  assert.equal(chair.job,'farm');assert.equal(chair.turn,5);
  assert.equal(h.homeInfo(chair).boxes[0].items.find(s=>s.id==='rice').n,12);
  h.tickHouseholds(true);assert.equal(chair.turn,5);
});
test('缺箱不生产，箱满仅保留一轮，可叠放或转存第二箱，搬离后停工',()=>{
  const g=play(),{home,box}=furnish(g);
  g.orderChore(home,'mine');g.builds.pop();pass(g,home,5);assert.equal(home.turn,0);
  box.items=['song','mu','shi','rice','cao','tong','cog','gem'].map(id=>({id,n:1}));
  g.builds.push(box);pass(g,home,5);assert.equal(home.turn,0);assert.ok(home.full);
  const next={type:'chest',x:664,y:728};g.builds.push(next);g.tickHouseholds(true);
  assert.equal(next.items[0].id,'tie');assert.equal(home.turn,1);
  pass(g,home);assert.equal(box.items[5].n,2);
  g.startBuild();g.assignHouse(home,'');assert.ok(!home.job);
  g.G.elapsed+=100;g.tickHouseholds(true);assert.equal(home.turn,2);
});
test('手建房区分室内和室外，同款装饰只加一次，满意度解锁交易和双倍产出',()=>{
  const g=play();
  function add(type,i,j){g.builds.push({type,x:800+64*i,y:800+64*j})}
  for(let i=0;i<6;i++)for(let j=0;j<6;j++){
    add(i*j===0||i===5||j===5?i===2&&j===5?'door':'woodwall':'floor',i,j);
  }
  add('table',1,1);add('chair',1,2);add('chest',1,3);add('scroll',6,3);
  const home=g.houses()[0];g.startBuild();assert.ok(g.assignHouse(home,'guide'));g.endBuild();
  const npc=g.NPCS.find(n=>n.id==='guide');
  g.orderChore(home,'wood');const before=g.homeInfo(home);
  assert.equal(before.score,35);assert.equal(g.residentOffers(npc).length,0);
  add('bed',2,1);add('bed',2,2);add('scroll',2,3);g.checkResidents();
  assert.equal(g.homeInfo(home).score,60);
  g.META.coins=36;g.openNpcModal(npc);assert.match(g.$('npcWork').innerHTML,/满意度 60/);
  g.doNpcTrade('home_plan');assert.equal(g.bagCount('plan'),1);assert.equal(g.META.coins,0);g.closeNpcModal();
  add('vase',3,1);add('rug',3,2);add('sawmill',3,3);g.checkResidents();
  const info=g.homeInfo(home);assert.equal(info.score,80);assert.ok(info.interval<before.interval);
  pass(g,home);assert.equal(info.boxes[0].items[0].n,6);
  g.builds.splice(g.builds.findIndex(b=>b.type==='door'),1);g.checkResidents();
  assert.ok(!home.resident&&!home.job);
});
test('四类作坊需在相应设施前使用，装饰成品可以通过轮盘放置',()=>{
  const g=play(),station={x:380,y:360};g.builds.push(station);
  for(const [type,id] of [['sawmill','sawmill_plank'],['loom','scroll'],['kiln','vase'],['stove','porridge']]){
    station.type=type;
    const r=g.RECIPES.find(r=>r.id===id);
    for(const [k,n] of Object.entries(r.cost))g.bagAdd(k,n);
    assert.equal(g.craft(id),false);assert.equal(g.bagCount(r.out),0);
    g.openBench();g.craft(id);g.closeBench();assert.equal(g.bagCount(r.out),r.n||1);
  }
  assert.equal(g.buildPlan('vase').cost.vase,1);
  assert.ok(!g.buildPlan('sofa').available);
  g.render();
});
test('铜芯人炮台上限两座，拒绝时不扣法力，到期可补放，切境清空',()=>{
  const g=play();g.P.mp=100;
  assert.ok(g.castPower());assert.equal(g.G.powerReady,15);
  // 模拟击杀与暴击减冷却之后重复施放。
  g.tickPower(3);g.G.t+=3;g.G.powerReady=0;assert.ok(g.castPower());
  g.spawnEnemy('dog',g.P.x+80,g.P.y);g.tickPower(3);g.G.t+=3;g.G.powerReady=0;
  assert.equal(g.G.towers.length,2);assert.ok(g.bullets.length>=2);
  const mp=g.P.mp;assert.equal(g.castPower(),false);assert.equal(g.P.mp,mp);
  g.render();g.tickPower(3);g.G.t+=3;g.G.powerReady=0;assert.equal(g.G.towers.length,1);
  assert.ok(g.castPower());g.enterPassage(g.realmPassages.find(p=>p.target==='cave'));
  assert.equal(g.G.towers.length,0);
});
