import test from 'node:test';
import assert from 'node:assert/strict';
import { launch } from './launch.js';

function mountain(realm='surface',store={}){
  const g=launch(store);
  g.createHero('行舟','flame');
  g.enterMountain(0,'石门山');
  g.document.querySelectorAll=()=>[];
  g.SFX.swing=()=>{};
  g.META.bag=[];
  const sv={...g.snapshot(),realm,seed:7261,wind:null};
  g.initRealms(sv);
  g.loadRealmTerrain(sv);
  return g;
}

test('洞天岩壁分段，保留山道、负坐标交点和原有障碍下标',()=>{
  const g=mountain('cave');
  for(const [cx,cy] of [[0,0],[-1,-1],[1,0]]){
    const c=g.genChunk(cx,cy), x=cx*g.CHUNK, y=cy*g.CHUNK;
    const arms=c.walls.filter(w=>w.k==='cavewall');
    assert.equal(arms.length,9);
    assert.ok(arms.every(w=>c.walls[w.idx]===w));
    assert.ok(g.hitWall(x,y,10));
    for(const d of [-1,1]){
      assert.ok(g.hitWall(x+d*270,y,10));
      assert.ok(g.hitWall(x,y+d*270,10));
      assert.ok(!g.hitWall(x+d*g.CHUNK/2,y,g.P.r));
      assert.ok(!g.hitWall(x,y+d*g.CHUNK/2,g.P.r));
    }
  }
  const old=g.snapshot();
  old.dead['0,0']=[0];
  g.loadRealmTerrain(old);
  const walls=g.genChunk(0,0).walls;
  assert.notEqual(walls[0].k,'cavewall');
  assert.equal(walls[0].dead,true);
  assert.ok(walls.slice(-9).every(w=>w.k==='cavewall' && !w.dead));
});

test('初始角色能挥镐凿穿一段岩壁，清除碰撞和寻路遮挡，重载保留缺口',()=>{
  const store={}, g=mountain('cave',store);
  g.switchHand(1);
  g.P.x=305; g.P.y=0; g.P.aim=Math.PI;
  const wall=g.walls.find(w=>g.obHit(w,224,0,1));
  assert.equal(wall.k,'cavewall');
  g.navUpdate(.1);
  assert.equal(g.NAV.dist[g.navCell(224,0)],g.NAV_INF);
  for(let i=0;i<4;i++){ g.startSwing(1); g.updateSwing(.2); }
  assert.ok(wall.dead);
  assert.ok(!g.hitWall(224,0,g.P.r));
  assert.ok(g.hitWall(100,0,g.P.r));
  assert.ok(g.drops.some(d=>d.type==='shi' && d.n===2));
  assert.ok(g.NAV.dirty);
  g.navUpdate(.1);
  assert.notEqual(g.NAV.dist[g.navCell(224,0)],g.NAV_INF);
  g.saveNow();
  const reload=launch(store);
  reload.heroPrimaryAction();
  assert.equal(reload.realmId,'cave');
  assert.ok(!reload.hitWall(224,0,reload.P.r));
  assert.ok(reload.hitWall(100,0,reload.P.r));
});

test('遗迹断墙和天然断崖可拆，妖物伤害不变，倒塌只掉一次材料',()=>{
  const g=mountain();
  g.switchHand(1);
  for(const kind of ['ruinwall','cliff']){
    const w=g.walls.find(w=>w.k===kind);
    const p=g.obCenter(w);
    g.hurtObstacle(w,1,p.x,p.y,false);
    assert.equal(w.hp,w.maxHp-1);
    g.hurtObstacle(w,12,p.x,p.y,true);
    assert.ok(w.hp<w.maxHp-13);
    for(let i=0;i<8;i++) g.hurtObstacle(w,12,p.x,p.y,true);
    assert.ok(w.dead);
    assert.ok(!g.walls.includes(w));
    assert.ok(!g.solids.includes(w));
    assert.equal(g.chg[w.cx+','+w.cy].filter(i=>i===w.idx).length,1);
  }
  assert.equal(g.drops.filter(d=>d.type==='shi').length,2);
  g.loadRealmTerrain(g.snapshot());
  assert.equal(g.walls.filter(w=>w.dead).length,0);
});

test('按 E 收回木栅栏和石垒，满包保留，重复操作不复制建筑',()=>{
  const store={}, g=mountain('surface',store);
  for(const type of ['fence','wallstone']){
    g.META.bag=[];
    g.bagAdd(type,1);
    assert.ok(g.placeBuild(type,425,360));
    const target=g.interactTarget();
    assert.equal(target.kind,'reclaim');
    assert.match(g.interactLabel(target),/收回/);
    for(const id of Object.keys(g.ITEMS).filter(id=>id!==type).slice(0,g.bagCap())) g.bagAdd(id,1);
    g.doInteract(target);
    assert.ok(g.hitWall(425,360,3));
    assert.equal(g.builds.length,1);
    g.META.bag.pop();
    g.doInteract(target);
    g.doInteract(target);
    assert.equal(g.bagCount(type),1);
    assert.equal(g.builds.length,0);
    assert.ok(!g.hitWall(425,360,3));
    const reload=launch(store);
    reload.heroPrimaryAction();
    assert.equal(reload.builds.length,0);
    assert.equal(reload.bagCount(type),1);
  }
});
