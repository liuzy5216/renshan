import test from 'node:test';
import assert from 'node:assert/strict';
import {runInContext} from 'node:vm';
import {launchScene} from './launch.js';

function start(store={}){
  const g=launchScene(store);
  g.createHero('岁','forge');g.enterMountain(0,'云');
  g.loadRealmTerrain({v:2,ob:3,seed:7261});
  g.enemies.length=0;g.G.campGrace=false;
  return g;
}
function win(g,bk){g.killEnemy(g.spawnBoss(bk,g.P.x+100,g.P.y))}
function find(g,name){
  for(let y=4;y<48;y++)for(let x=5;x<48;x++){
    if(g.pickBiome(x,y)!==name)continue;
    const c=g.genChunk(x,y);if(!c.ruin)return c;
  }
}
function land(g,id,parent='surface'){
  const sv=g.selectRealmSave(g.snapshot(),id,parent);g.initRealms(sv);g.loadRealmTerrain(sv);
}
function events(g){return new Set(Array.from({length:20},(_,i)=>g.conditions(70+i*100).event))}

test('开局野外只出现野兽，反复击败狼王不越级，章节开放新资源和机械兽',()=>{
  const g=start();
  for(const key of Object.keys(g.BIOMES)){
    const pool=g.wildPool(key);
    assert.ok(pool.length>0&&pool.every(id=>'dog fox wolf boar bat moth crane kite salamander ray jelly'.split(' ').includes(id)));
  }
  assert.ok(!find(g,'thicket'));
  for(let i=0;i<5;i++)win(g,'wolfking');
  assert.ok(g.wildUnlocked('ink')&&!g.wildUnlocked('brassbug')&&!g.wildUnlocked('mortar'));
  assert.ok(find(g,'thicket').nodes.some(n=>n.type==='bud'));
  win(g,'mandrill');assert.ok(g.wildUnlocked('brassbug')&&!g.wildUnlocked('mortar'));
  win(g,'kiln');win(g,'whale');assert.ok(g.wildUnlocked('mortar'));
  assert.ok(!events(g).has('机潮'));
  win(g,'clocklord');assert.ok(events(g).has('机潮'));
});

test('四类元素首领分别开启群系、怪物、资源、制作和异象，存档保留采集记录',()=>{
  const store={},g=start(store);
  const roster=[['stormbird','volta','thunderwood','volt','雷鸣'],['whale','eddy','riverbed','pearlweed','回澜'],
    ['frost','iceling','rime','icebud','霜狩'],['flame','flare','cinder','firebud','火羽雨']];
  for(const [boss,id,key,plant,event] of roster){
    assert.ok(!g.wildUnlocked(id)&&!find(g,key)&&!events(g).has(event));
    win(g,boss);
    assert.ok(events(g).has(event)&&g.wildPool(key).includes(id));
    assert.ok(g.bossChanges(boss).includes(g.BIOMES[key].name));
    const c=find(g,key),n=c.nodes.find(p=>p.type===plant);
    assert.ok(n&&g.RECIPES.some(r=>r.cost[plant]&&g.ITEMS[r.out].slot==='relic'));
    g.P.x=n.x;g.P.y=n.y;g.syncWorld(true);g.updateCam(1);
    g.spawnEnemy(id,n.x+35,n.y);g.render();g.drops.length=0;
    g.hitNode(n,0);g.hitNode(n,0);assert.ok(n.dead&&g.drops.some(d=>d.type===plant));
    g.saveNow();const h=launchScene(store);h.heroPrimaryAction();
    assert.equal(h.biomeAt(n.x,n.y),key);assert.ok(!h.nodes.some(m=>m.x===n.x&&m.y===n.y));
  }
});
test('旧地形原样保留，山地减速一成且只生成一处小矿，换地形不弹横幅',()=>{
  const g=start();let alerts=0;
  g.banner=()=>alerts++;
  for(const id of ['crag','shale']){
    const c=find(g,id),ore=c.nodes.filter(n=>n.smallVein);
    assert.equal(ore.length,1);assert.equal(g.groundSpeed(ore[0]),.9);
    g.P.x=ore[0].x;g.P.y=ore[0].y;g.syncWorld(true);g.updateBiomeTag();
    assert.equal(alerts,0);
    for(const [wt,yieldCount] of [['sword',1],['pick',2]]){
      g.G.mods.wtype=wt;g.drops.length=0;
      const n={...ore[0],key:undefined};
      for(let i=0;i<20&&!n.dead;i++)g.hitNode(n,0);
      assert.ok(n.dead);assert.equal(g.drops.reduce((total,d)=>total+d.n,0),yieldCount);
    }
    const old=g.snapshot();old.g.bd=old.g.bd.filter(k=>!k.endsWith(':region'));
    g.loadRealmTerrain(old);
    assert.equal(g.groundSpeed(g.P),1);assert.notEqual(g.biomeAt(g.P.x,g.P.y),id);
  }
});

test('落星同时成群，地形边缘也不跨界，飞行不追人，切到任意地下立即清空',()=>{
  const g=start();
  for(const [x,y] of [[360,360],[711,719],[-10,-3]]){
    g.P.x=x;g.P.y=y;g.syncWorld(true);g.G.meteors=[];
    g.meteorShower();const stars=g.G.meteors,zone=g.biomeAt(x,y);
    assert.ok(stars.length>=5&&stars.length<=8);
    const coords=stars.map(m=>[m.x,m.y]);
    for(const m of stars){
      assert.equal(g.biomeAt(m.x,m.y),zone);assert.ok(Math.hypot(m.x-x,m.y-y)<=410);
      for(let i=1;i<20;i++)assert.equal(g.biomeAt(x+(m.x-x)*i/20,y+(m.y-y)*i/20),zone);
      assert.ok(stars.every(q=>q===m||Math.hypot(q.x-m.x,q.y-m.y)>=85));
    }
    g.P.x+=230;g.P.y-=140;g.tickMeteors(.25);g.drawStrike();
    assert.ok(stars.every(m=>m.age>0&&!m.hit));
    assert.deepEqual(stars.map(m=>[m.x,m.y]),coords);
  }
  for(const origin of ['surface','sky','ash','tide']){
    land(g,'cave',origin);g.meteorShower();
    assert.ok(!events(g).has('星落'));assert.equal(g.G.meteors.length,0);
  }
});
test('召唤挑战不能自然出现，受首领和地点限制，读档续打，只有金环目标计分',()=>{
  const store={},g=start(store);
  for(const id of ['gearcall','beastcall'])g.bagAdd(id,2);
  assert.equal(g.useItem('gearcall'),false);assert.equal(g.bagCount('gearcall'),2);
  win(g,'clocklord');
  for(const key of ['百兽围猎','千机试炼'])assert.ok(!events(g).has(key));
  land(g,'cave');assert.equal(g.useItem('beastcall'),false);assert.equal(g.bagCount('beastcall'),2);
  land(g,'surface');assert.ok(g.useItem('beastcall'));assert.equal(g.useItem('beastcall'),false);
  assert.equal(g.bagCount('beastcall'),1);
  g.killEnemy(g.spawnEnemy('dog',420,414));assert.equal(g.G.raid.kills,0);
  g.tickRaid(g.G.raid,.1);const first=g.enemies.find(e=>e.raid);g.killEnemy(first);
  assert.equal(g.G.raid.kills,1);g.saveNow();
  const h=launchScene(store);h.heroPrimaryAction();
  assert.equal(h.G.raid.kills,1);assert.equal(h.G.raid.left,g.G.raid.left);
  for(let i=1;i<6;i++){
    h.tickRaid(h.G.raid,3);const e=h.enemies.find(e=>e.raid&&!e.dead);assert.ok(e);
    const coins=h.META.coins;h.killEnemy(e);
    if(i===5)assert.equal(h.META.coins,coins+h.enemyCoins(e)+55);
  }
  assert.ok(!h.G.raid);assert.ok(h.useItem('gearcall'));
  h.tickRaid(h.G.raid,.1);h.render();
  assert.ok(runInContext('MACHINES.includes(enemies.find(e=>e.raid===G.raid).type)',h));
  h.tickRaid(h.G.raid,101);assert.ok(!h.G.raid);
});
