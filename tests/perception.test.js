import test from 'node:test';
import assert from 'node:assert/strict';
import {launchScene} from './launch.js';

function start(){
  const g=launchScene();
  g.createHero('叶','storm');
  g.enterMountain(0,'迷山');
  g.enemies.length=g.walls.length=g.builds.length=g.nodes.length=0;
  Object.assign(g.P,{x:360,y:360,vx:0,vy:0});
  Object.assign(g.G,{campGrace:false,dayTime:110});
  g.rebuildSolids();
  return g;
}
function wall(g,height=156){
  g.walls.push({k:'sealwall',shape:'r',solidSeal:true,x:450,y:360-height/2,w:26,h:height});
  g.rebuildSolids();g.navUpdate(0);
}
function place(g,p){
  g.P.x=p.x;g.P.y=p.y;
  g.update(.01);
}

test('所有山图和小地图只展示踩过的格子，加载地形、透视、开图均不揭开通路',()=>{
  const g=start();
  for(const id of ['surface','sky','cave','ash','tide']){
    const sv=g.selectRealmSave(g.snapshot(),id);
    g.initRealms(sv);g.loadRealmTerrain(sv);g.G.mods.wallSight=true;
    const p={x:g.P.x+120,y:g.P.y};
    assert.ok(g.mapped(g.P)&&!g.mapped(p));
    const calls=[];
    for(const method of ['rect','clip','fillRect'])g.ctx[method]=(...args)=>calls.push([method,g.ctx.fillStyle,...args]);
    for(const map of [g.drawBigMap,g.drawMinimap]){
      calls.length=0;map();
      assert.ok(calls.some(([m,c])=>m==='fillRect'&&c==='#000'));
      assert.ok(calls.some(([m])=>m==='clip'));
      assert.ok(!g.mapped(p));
    }
    g.P.x=p.x;g.syncWorld();assert.ok(g.mapped(p)&&!g.mapped({x:p.x-60,y:p.y}));
  }
});

test('千扉宫青印只点亮两端，跨境和读档保留人物足迹',()=>{
  const store={},g=launchScene(store);
  g.createHero('山','storm');g.enterMountain(0,'云');
  const spot=g.vaultLanding('千扉宫');
  Object.assign(g.P,spot);g.syncWorld(true);
  const maze=g.genChunk(Math.floor(spot.x/720),Math.floor(spot.y/720)).chest.seal;
  const [a,b]=maze.pads;
  place(g,a);assert.ok(g.mapped(a)&&!g.mapped(b));
  g.doInteract(g.interactTarget());assert.ok(g.mapped(b));g.saveNow();
  const h=launchScene(store);h.heroPrimaryAction();
  assert.ok(h.mapped(a)&&h.mapped(b)&&h.mapped(spot)&&!h.mapped(maze.buttons[0]));
  h.toTitle();h.createHero('客','storm');h.enterMountain(0);
  assert.ok(!h.mapped(a)&&!h.mapped(b));
});

test('隔墙静止时小怪、机械怪和首领都不能锁定玩家，玩家透视不影响怪物',()=>{
  const g=start();wall(g);
  const all=['dog','boar','spitter','needle','mortar','xingtian'].map(k=>g.spawnEnemy(k,560,360));
  all.push(g.spawnBoss('giant',560,360));
  for(const e of all)Object.assign(e,{shootCd:0,cd:0,cd2:0,rushCd:0});
  g.G.mods.wallSight=true;
  assert.ok(g.canSee(560,360));
  for(let i=0;i<90;i++)g.updateEnemies(1/60);
  for(const e of all){
    assert.equal(e.seesPlayer,false);assert.equal(e.x,560);assert.equal(e.y,360);
    assert.ok(!e.clue&&!e.marks&&!e.rush&&!e.pattern);
  }
  assert.equal(g.bullets.length,0);
  g.walls.length=0;g.rebuildSolids();g.navUpdate(0);
  g.updateEnemies(.01);
  assert.ok(all.every(e=>e.seesPlayer));
  assert.ok(g.bullets.length>0);
});

test('脚步只吸引近处怪物，挥刀、重锤与爆炸能传得更远，爆炸将目标引到实际落点',()=>{
  const g=start();wall(g,600);
  const foes=[560,680,830,1000].map(x=>g.spawnEnemy('dog',x,360));
  g.input.keys.d=true;g.updatePlayer(.04);
  assert.deepEqual(foes.map(e=>!!e.clue),[true,false,false,false]);
  g.startSwing(1);
  assert.deepEqual(foes.map(e=>!!e.clue),[true,true,false,false]);
  g.META.equip.blade='hammer2';g.computeMods();g.startSwing(1);
  assert.deepEqual(foes.map(e=>!!e.clue),[true,true,true,false]);
  g.G.bombs=[{x:410,y:540,vx:0,vy:0,life:.001}];g.tickBombs(.02);
  for(const e of foes)assert.deepEqual([e.clue.x,e.clue.y],[410,540]);
});

test('怪物沿声源绕开墙壁，直到重新看见玩家才放箭',()=>{
  const g=start();wall(g);
  const e=g.spawnEnemy('spitter',560,360);e.shootCd=0;
  g.emitNoise(280);
  let detour=false;
  for(let i=0;i<300;i++){
    g.updateEnemies(1/60);
    assert.ok(!g.hitWall(e.x,e.y,e.r*.83));
    if(Math.abs(e.y-360)>78)detour=true;
    if(e.seesPlayer)break;
    assert.equal(g.bullets.length,0);
  }
  assert.ok(detour&&e.seesPlayer&&g.bullets.length>0);
});

test('失去视线后只记得旧位置，新声音可以引开怪物，静止等待后停止搜索',()=>{
  const g=start(),e=g.spawnEnemy('dog',560,360);
  g.updateEnemies(.01);
  assert.equal(e.seesPlayer,true);
  wall(g,1850);
  g.P.y=600;
  g.navUpdate(.01);g.updateEnemies(.01);
  assert.equal(e.clue.y,360);
  g.emitNoise(500,{x:660,y:315});
  g.P.y=125;g.navUpdate(.01);
  for(let i=0;i<180;i++)g.updateEnemies(1/60);
  assert.ok(!e.seesPlayer&&!e.clue);
  assert.ok(Math.hypot(e.x-660,e.y-315)<20);
  const previous=[e.x,e.y];
  g.updateEnemies(.05);assert.deepEqual([e.x,e.y],previous);
});

test('墙挡住近距离视线和冲锋预判，已锁定的炮击按原位置结算',()=>{
  const g=start();
  const e=g.spawnEnemy('mortar',560,360);
  e.cd=0;g.updateEnemies(.01);assert.equal(e.marks.length,1);
  wall(g);g.P.x=425;
  const boar=g.spawnEnemy('boar',497,360);boar.cd=0;
  for(let i=0;i<100;i++)g.updateEnemies(1/60);
  assert.equal(boar.mode,'walk');assert.equal(boar.seesPlayer,false);
  assert.equal(e.marks.length,0);
});
