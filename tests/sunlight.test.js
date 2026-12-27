import test from 'node:test';
import assert from 'node:assert/strict';
import {launchScene} from './launch.js';

function grove(){
  const g=launchScene();
  g.createHero('觅影','gale');
  g.enterMountain(0,'松间');
  g.enemies.length=g.walls.length=g.builds.length=0;
  Object.assign(g.P,{x:1100,y:366});
  Object.assign(g.G,{campGrace:false,dayTime:45});
  const tree={x:1390,y:320,r:30,shape:'c',k:'pine',seed:.33,hp:80,maxHp:80};
  g.walls.push(tree);
  g.rebuildSolids();
  g.navUpdate(.01);
  return {g,tree};
}
function advance(g,frames){
  for(let i=0;i<frames;i++){
    g.updateDayNight(1/60);
    g.updateEnemies(1/60);
  }
}

test('日影随太阳转向，正午变短，洞天和溟渊不受日照，云隙不可伏击',()=>{
  const {g,tree}=grove();
  const [a,b,c]=[9,45,81].map(t=>{
    g.G.dayTime=t;
    const s=g.shadowField().shades.find(q=>q.source===tree);
    assert.ok(g.shadeContains(s,s.tx,s.ty));
    return s;
  });
  assert.ok(a.tx<b.tx&&b.tx<c.tx);
  assert.ok(Math.abs(b.tx-tree.x)<.01);
  assert.ok(Math.hypot(a.tx-tree.x,a.ty-tree.y)>2*(b.ty-tree.y));
  assert.ok(!g.shadeContains(c,a.tx,a.ty));
  g.G.dayTime=110;
  assert.equal(g.shadowField().shades.length,0);
  g.G.dayTime=45;
  for(const id of ['cave','tide','ash','sky']){
    g.realmId=id;
    assert.equal(!!g.shadowField().sun,['sky','ash'].includes(id));
  }
  assert.equal(g.shadeContains(g.makeShade(tree,0,0,40,40,90,false,g.sunlight()),0,10),false);
});

test('小怪主动进入投影，等候时不出手、不拆墙，埋伏限时且同一阴影不叠怪',()=>{
  const {g,tree}=grove();
  const e=g.spawnEnemy('spitter',1460,366);
  const other=g.spawnEnemy('dog',1450,385);
  e.shootCd=0;
  advance(g,1);
  assert.equal(e.ambush.source,tree);
  assert.ok(!other.ambush);
  assert.ok(e.x<1460);
  // 走到影内后，留出 0.25 秒淡入隐蔽。
  advance(g,110);
  assert.equal(e.conceal,1);
  assert.ok(g.shadeContains(g.shadowField().shades.find(s=>s.source===tree),e.x,e.y));
  assert.equal(g.bullets.length,0);
  assert.equal(tree.hp,80);
  assert.equal(e.breakT,0);
  advance(g,170);
  assert.ok(!e.ambush&&e.seekCd>0&&!e.conceal);
  assert.ok(g.bullets.some(b=>b.foe));
});

test('靠近、受伤、树被砍掉、天黑均可破除隐蔽，未命中不扣血',()=>{
  for(const reason of ['near','hit','tree','night']){
    const {g,tree}=grove();
    const e=g.spawnEnemy('wolf',1390,366);
    const hp=e.hp;
    advance(g,17);
    assert.equal(e.conceal,1);
    if(reason==='near')g.P.x=e.x-95;
    if(reason==='hit')g.hitEnemy(e,2,{quiet:true});
    if(reason==='tree'){g.G.mods.wtype='axe';g.hurtObstacle(tree,200,tree.x,tree.y,true)}
    if(reason==='night')g.G.dayTime=g.DAY_DUR;
    advance(g,1);
    assert.equal(e.conceal,0,reason);
    assert.ok(!e.ambush&&e.seekCd>0);
    assert.equal(e.hp<hp,reason==='hit');
  }
});

test('首领和正在蓄力冲锋的怪不隐蔽，障碍阻断的影子不吸引小怪',()=>{
  const {g}=grove();
  const boss=g.spawnBoss('wolfking',1390,366);
  const boar=g.spawnEnemy('boar',1390,366);
  Object.assign(boar,{mode:'wind',windT:.45});
  const e=g.spawnEnemy('wolf',1390,248);
  advance(g,1);
  assert.ok(!e.ambush&&!boar.ambush&&!boss.ambush);
  assert.ok(boar.windT<.45);
});

test('同路近战分向包抄，远程边横移边预判，闪身时停止预判',()=>{
  const {g}=grove();
  g.G.dayTime=100;
  const a=g.spawnEnemy('dog',1260,366),b=g.spawnEnemy('dog',1260,366);
  const shooter=g.spawnEnemy('spitter',1330,366);
  shooter.shootCd=0;
  g.P.vy=160;
  advance(g,1);
  assert.ok((a.y-366)*(b.y-366)<0);
  assert.ok(a.x<1260&&b.x<1260);
  assert.notEqual(shooter.y,366);
  assert.ok(g.bullets[0].vy>0);
  g.P.dashT=.14;
  assert.equal(g.aimedShot(shooter,230),g.shotAngle(shooter,g.P));
});
