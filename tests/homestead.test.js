import test from 'node:test';
import assert from 'node:assert/strict';
import {runInContext} from 'node:vm';
import {launchScene} from './launch.js';

function game(store={}){
  const g=launchScene(store);
  g.createHero('雨','gale');g.enterMountain(0,'溪山');
  g.loadRealmTerrain({v:2,seed:7261,ob:3});
  for(const a of [g.enemies,g.walls,g.nodes,g.altars,g.chests,g.realmPassages])a.length=0;
  g.groundZ=()=>0;g.rebuildSolids();g.META.bag=[];
  return g;
}
test('连续拖动补齐格子，每格只扣一次，右键退回实际用料，建造中照常受伤',()=>{
  const g=game();
  g.bagAdd('mu',30);g.startBuild('floor');
  g.cv.getBoundingClientRect=()=>({left:0,top:0,width:g.W,height:g.H});
  g.terrainPoint=(x,y)=>({x,y});
  const event=(x,button=0)=>({pointerType:'mouse',pointerId:9,button,clientX:x,clientY:352,preventDefault(){}});
  g.cv.pointerdown(event(224));g.cv.pointermove(event(480));g.cv.pointermove(event(224));g.endPointer(event(224));
  assert.equal(g.builds.length,5);assert.equal(g.bagCount('mu'),25);
  g.cv.pointerdown(event(224,2));g.cv.pointermove(event(480,2));g.endPointer(event(480,2));
  assert.equal(g.builds.length,0);assert.equal(g.bagCount('mu'),30);assert.equal(g.bullets.length,0);
  const t=g.G.elapsed;g.frame(33);assert.ok(g.G.elapsed>t);
  g.P.invuln=0;const hp=g.P.hp;g.hurtPlayer(12);assert.ok(g.P.hp<hp);
  g.die();assert.ok(!g.buildMode);
});
test('房屋需要封闭墙体、门和桌椅，门可开关，入住跟随山图，拆桌后搬出',()=>{
  const store={},g=game(store);
  g.NPCS.find(n=>n.id==='guide').y=115;
  g.bagAdd('mu',120);g.bagAdd('teng',4);
  const put=(type,x,y)=>{g.startBuild(type);assert.ok(g.placeOnGrid({x,y}),type+' '+x+','+y)};
  for(const x of [288,352,416])for(const y of [288,352,416])put('floor',x,y);
  put('chair',288,352);put('table',416,352);
  for(const x of [224,288,352,416,480]){
    put(x===352?'window':'woodwall',x,224);
    if(x!==352)put('woodwall',x,480);
  }
  for(const y of [288,352,416])for(const x of [224,480])put('woodwall',x,y);
  assert.equal(g.houses().length,0);put('door',352,480);
  const chair=g.houses()[0],door=g.builds.at(-1);
  assert.ok(g.assignHouse(chair,'guide'));assert.equal(g.NPCS.find(n=>n.id==='guide').x,288);
  g.P.y=416;g.endBuild();g.doInteract(g.interactTarget());assert.ok(door.open);
  assert.ok(!g.hitWall(352,480,4));g.saveNow();
  const h=launchScene(store);h.enterMountain(0);
  assert.equal(h.houses()[0].resident,'guide');assert.equal(h.NPCS.find(n=>n.id==='guide').x,288);
  h.render();h.startBuild();assert.ok(h.removeOnGrid({x:416,y:352}));
  assert.equal(h.houses().length,0);assert.equal(h.buildingAt({x:416,y:352}).type,'floor');
  assert.equal(h.NPCS.find(n=>n.id==='guide').home,undefined);
  assert.equal(h.bagCount('mu'),120-9-2-15*3-4);
});
test('满包或者箱内仍有物品时拆除无损失，老弩台只迁移一次',()=>{
  const g=game();
  g.loadRealmTerrain({v:2,seed:7261,ob:3,builds:[['ballista',480,352]]});
  const b=g.builds[0];assert.equal(b.type,'chest');assert.equal(b.items.length,3);
  g.startBuild();assert.ok(!g.removeOnGrid(b));assert.equal(g.builds.length,1);
  b.items=[];g.loadRealmTerrain(g.snapshot());assert.equal(g.builds[0].items,null);
  for(const key of Object.keys(g.ITEMS).filter(x=>x!=='chest').slice(0,g.bagCap()))g.bagAdd(key,1);
  assert.ok(!g.removeOnGrid(b));assert.equal(g.builds.length,1);
});
test('空岛小花园边沿连续过渡，跨云隙存档后仍能走上岸',()=>{
  const g=launchScene();
  g.createHero('羽','storm');g.enterMountain(0,'云隙');
  const sv=g.selectRealmSave(g.snapshot(),'sky');
  g.initRealms(sv);g.loadRealmTerrain({...sv,seed:415930702,p:[-106,100]});
  g.moveVector=()=>({x:1,y:0});
  for(let i=0;i<34;i++)g.updatePlayer(1/60);
  g.loadRealmTerrain(g.snapshot());g.resolveWalls(g.P,g.P.r);
  for(let i=0;i<34;i++)g.updatePlayer(1/60);
  assert.ok(g.P.x>85);assert.equal(g.cloudLift(g.P.x,g.P.y),0);
});

test('各境及地下还魂回刃山出生点，异境建筑和地表种子分别保存',()=>{
  const g=game();
  const seed=g.SEED;g.builds.push({type:'chair',x:416,y:416});
  for(const id of ['sky','ash','tide','cave']){
    const save=g.selectRealmSave(g.snapshot(),id);
    g.initRealms(save);g.loadRealmTerrain(save);
    g.builds.push({type:'bench',x:128,y:384});
    g.die();g.respawn();
    assert.equal(g.realmId,'surface');assert.equal(g.SEED,seed);
    assert.equal(g.P.x,g.START.x);assert.equal(g.P.y,g.START.y);
    assert.equal(g.builds[0].type,'chair');assert.equal(g.realmLayers[id].builds[0][0],'bench');
  }
});
test('纯观赏宠不攻击，赤尾雀发射三枚火羽，拾宝鹊只捡可装下的物品',()=>{
  const g=game(),e=g.spawnEnemy('wolf',430,360);
  for(const id of ['mothcall','kitcall']){
    g.META.equip.pet=id;g.tickCompanion(1);g.render();assert.equal(g.bullets.length,0);
  }
  g.META.equip.pet='sparkcall';g.tickCompanion(1);assert.equal(g.bullets.length,3);
  g.META.equip.pet='lynxcall';g.tickCompanion(1);assert.ok(e.frozen>0);
  g.META.equip.pet='magpiecall';
  g.spawnDrop(630,360,'mu',2,60,{exact:true});g.tickCompanion(.4);
  assert.equal(g.bagCount('mu'),2);
  for(const key of Object.keys(g.ITEMS).filter(x=>x!=='shi').slice(0,g.bagCap()))g.bagAdd(key,1);
  g.spawnDrop(630,360,'shi',2,60,{exact:true});g.tickCompanion(.4);
  assert.equal(g.drops.length,1);
});
test('背篓六格独立存取，收回和重载都不丢物',()=>{
  const store={},g=game(store);
  g.META.equip.pet='packcall';
  for(const key of ['mu','tong','tie','gu','shi','cao','yu']){
    g.spawnDrop(615,360,key,3,60,{exact:true});g.tickCompanion(.4);
  }
  assert.equal(g.META.pack.length,6);assert.equal(g.drops.length,1);
  g.unequip('pet');g.saveNow();
  const h=launchScene(store);h.enterMountain(0);h.renderPets();
  assert.equal(h.META.pack.length,6);h.unpackPet(0);
  assert.equal(h.bagCount('mu'),3);assert.equal(h.META.pack.length,5);
});
test('分支需要前置研发，旧档图纸迁移不重复收费',()=>{
  const g=game();g.META.research=12;
  assert.ok(!g.researchTech('bow6'));assert.ok(g.researchTech('craft4'));
  assert.ok(!g.researchTech('bow10'));assert.ok(g.researchTech('bow6'));assert.ok(g.researchTech('bow10'));
  assert.ok(!g.learnedTech('craft10'));
  const m={tech:{craft4:true,craft10:true}};
  g.migrateResearch({meta:m});assert.equal(m.tech.bow10,'legacy');
  assert.ok(!m.tech.spell6);
});
test('按键冲突互换，换键与横竖屏操作位置跨会话保留',()=>{
  const store={},g=game(store);
  assert.ok(g.assignKey('g','e'));assert.equal(g.gameKey({key:'G'}),'e');
  assert.ok(g.assignKey('w','z'));assert.equal(g.gameKey({key:'w'}),'');
  assert.ok(!g.assignKey('r','escape'));
  runInContext('controls.landscape.l={x:.77,y:.43};writeControls()',g);
  const h=launchScene(store);
  assert.equal(h.gameKey({key:'e'}),'g');
  assert.equal(h.gameKey({key:'z'}),'w');
  assert.equal(h.touchUI.l.x,h.W*.77);
  h.W=390;h.H=844;h.layoutTouch();assert.ok(h.touchUI.l.x<100);
});
