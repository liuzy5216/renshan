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

test('天降流星伤敌和首领一次，不从玩家的装备借属性，隔墙不伤',()=>{
  const g=start(),x=g.P.x+88,y=g.P.y;
  const a=g.spawnEnemy('boar',x,y),b=g.spawnBoss('wolfking',x,y+8),c=g.spawnEnemy('dog',x+15,y);
  const hp=b.hp;
  g.G.mods.crit=1;g.G.mods.burn=2;g.G.mods.lifesteal=1;g.P.hp=36;
  g.G.meteors=[{x,y,age:0,flight:.3,drift:110}];g.clearSight=(x,y,u,v)=>u!==c.x;
  g.tickMeteors(.31);g.tickMeteors(.05);
  assert.equal(b.hp,hp-64);assert.equal(a.hp,a.maxHp-48);assert.equal(c.hp,c.maxHp);
  assert.ok(!b.burnT);assert.equal(g.P.hp,36);
  b.hp=1;g.landMeteor({x:b.x,y:b.y});assert.ok(b.dead);assert.ok(g.bossKilledCount('wolfking'));
});

test('陨铁坑可跨地图续挖，采尽存档后不重生，连续流星不叠矿',()=>{
  const store={},g=start(store);
  g.G.elapsed=72;g.meteorShower();
  const rich=g.G.meteors.filter(m=>m.metal);
  assert.equal(rich.length,1);
  g.tickMeteors(1);const n=g.G.craters[0];
  assert.ok(n&&g.nodes.includes(n));g.leaveCrater(n);assert.equal(g.G.craters.length,1);
  g.render();g.G.mods.wtype='hammer';g.hitNode(n,0);
  assert.ok(n.hp>0&&n.hp<n.maxHp);g.saveNow();
  const h=launchScene(store);h.heroPrimaryAction();
  land(h,'cave');assert.equal(h.G.craters.length,0);
  land(h,'surface');h.syncWorld(true);
  const ore=h.G.craters[0];
  assert.equal(ore.hp,n.hp);assert.equal(h.nodes.filter(p=>p===ore).length,1);
  h.G.mods.wtype='pick';h.hitNode(ore,0);h.hitNode(ore,0);
  assert.ok(ore.dead&&!h.nodes.includes(ore));
  assert.equal(h.drops.filter(d=>d.type==='meteorite').reduce((t,d)=>t+d.n,0),2);
  h.P.x=ore.x;h.P.y=ore.y;h.updateDrops(.05);assert.equal(h.bagCount('meteorite'),2);
  h.loadRealmTerrain(h.snapshot());assert.equal(h.G.craters.length,0);
});

test('陨铁装备在铁砧锻造，武器引星和暴击星火不会伤己或造矿',()=>{
  const g=start(),x=g.P.x,y=g.P.y;
  for(const id of ['starmaul','starbow','starheart','starguard']){
    const r=g.RECIPES.find(r=>r.out===id);
    assert.equal(r.where,'anvil');assert.ok(r.cost.meteorite);
    g.META.tech[g.recipeNode(r)]=true;
    g.benchOpen=true;g.benchType='anvil';g.nearBench=()=>({type:'anvil'});
    for(const [mat,n] of Object.entries(r.cost))g.bagAdd(mat,n);
    g.craft(id);assert.equal(g.bagCount(id),1);assert.equal(g.bagCount('meteorite'),0);
  }
  g.META.equip.relic='starguard';g.P.mp=0;
  const hp=g.P.hp;g.landMeteor({x,y});assert.equal(g.P.hp,hp);assert.equal(g.P.mp,12);
  g.META.equip.relic='starheart';g.META.equip.blade='starmaul';g.computeMods();g.P.aim=0;
  g.holdStrike(1.2);g.releaseStrike();assert.equal(g.G.meteors.length,3);
  const e=g.spawnBoss('wolfking',x+30,y);
  for(let i=0;i<2;i++)g.hitEnemy(e,1,{melee:true,forceCrit:true});
  assert.equal(g.G.meteors.length,4);
  g.tickMeteors(1);assert.equal(g.P.hp,hp);assert.equal(g.G.craters.length,0);
  g.P.swing=null;g.P.swingCd=0;g.META.equip.blade='starbow';g.computeMods();
  g.P.focus=1.05;g.shootHand();g.updateBullets(.02);
  assert.equal(g.G.meteors.length,1);
});

test('每条元素分支新增两种独立敌人，首胜前后刷新、图鉴和化形同步',()=>{
  const g=start();
  for(const [boss,key,ids] of [['stormbird','thunderwood',['sparkhare','bellbud']],['jiao','riverbed',['surgeotter','pearlclam']],
     ['frost','rime',['rimewolf','snowbell']],['kiln','cinder',['blazeboar','sunbud']]]){
    assert.ok(ids.every(id=>!g.wildUnlocked(id)));
    win(g,boss);
    for(const id of ids){
      assert.ok(g.wildPool(key).includes(id));assert.ok(g.codexLocations(id).includes('已解锁'));
      assert.ok(runInContext('!!FORM_ATTACKS.'+id,g));
      const foe=g.spawnEnemy(id,g.P.x+70,g.P.y);g.drawCreature(foe);g.killEnemy(foe);
    }
  }
});
