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

test('大地图与小地图只展示踩过的格子，透视、开图、传送都不能提前揭开通路',()=>{
  const g=start(),seal={key:'0,0:sigil',lock:'千扉宫',biome:'plain',door:{}};
  g.enterAnnex(seal,{seed:42});
  const maze=g.G.annex,[a,b]=maze.pads;
  assert.equal(maze.explored.size,1);
  assert.ok(g.onMazeMap(maze,maze.exit));
  g.G.mods.wallSight=true;
  for(const p of [...maze.buttons,...maze.pads,...g.chests])assert.ok(!g.onMazeMap(maze,p));
  const calls=[];
  for(const method of ['rect','clip','fillText','fillRect']){
    g.ctx[method]=(...args)=>calls.push([method,g.ctx.fillStyle,...args]);
  }
  for(const big of [true,false]){
    calls.length=0;
    g.annexMap(big);
    assert.ok(calls.some(([m,c])=>m==='fillRect'&&c==='#000'));
    assert.equal(calls.filter(([m])=>m==='rect').length,1);
    assert.equal(calls.filter(([m])=>m==='clip').length,1);
    assert.ok(!calls.some(([m,c,t])=>c==='#ffe19c'||m==='fillText'&&['A','B'].includes(t)));
  }
  place(g,a);
  assert.equal(maze.explored.size,2);
  assert.ok(g.onMazeMap(maze,a)&&!g.onMazeMap(maze,b));
  g.doInteract(g.interactTarget());
  assert.ok(g.onMazeMap(maze,b));assert.equal(maze.explored.size,3);
  place(g,g.chests[0]);assert.ok(g.onMazeMap(maze,g.chests[0]));
  assert.equal(maze.explored.size,4);
  place(g,maze.exit);g.doInteract(g.interactTarget());g.enterAnnex(seal,{seed:1325});
  assert.equal(g.G.annex.explored.size,1);
});

test('隐藏首领殿战斗存档保留同一座迷宫的探索记录',()=>{
  const g=start(),seal={key:'0,0:sigil',lock:'千扉宫',biome:'plain',hiddenKing:true,door:{}};
  g.enterAnnex(seal);
  const room=g.G.annex;
  place(g,room.pads[0]);g.doInteract(g.interactTarget());
  place(g,room.gate);g.doInteract(g.interactTarget());
  g.sealArena(g.G.annex);
  const record=JSON.parse(JSON.stringify(g.arenaRecord()));
  const h=start();h.enterAnnex(seal,record);
  assert.deepEqual(Array.from(h.G.annex.parent.explored),Array.from(room.explored));
  assert.equal(h.G.annex.parent.seed,room.seed);
  h.winArena();place(h,h.G.annex.exit);h.doInteract(h.interactTarget());
  assert.ok(h.onMazeMap(h.G.annex,h.G.annex.gate));
  assert.equal(h.G.annex.explored.size,4);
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
