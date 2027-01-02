import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { launch } from './launch.js';

function mountain(seed=7261) {
  const noop=()=>{};
  const game=createContext({
    document:{getElementById:()=>({getContext:()=>({})})},
    window:{matchMedia:()=>({matches:false})},
    input:{}, SFX:{wave:noop}
  });
  for(const name of ['config','hunts','terrain','items','world','flight','ruins','trade','entities','ui','realms','frontier','armory','arts','vision','perception','conditions','journey','epochs','starfall','paint','bossArt','illustrations','discovery','construction','settlement','controls','yuzu']){
    const file=new URL('../js/'+name+'.js', import.meta.url);
    runInContext(readFileSync(file,'utf8'),game,{filename:file.pathname});
  }
  game.syncHUD=game.updateBenchTip=game.banner=noop;
  game.saveNow=()=>{ game.saved=JSON.parse(JSON.stringify(game.snapshot())); };
  game.G.state='playing';
  game.P.hp=39;
  game.loadRealmTerrain({v:2,ob:3,seed});
  game.syncNpcPositions();
  return game;
}

function nearby(game,target){
  const range=gate=>Math.hypot(game.P.x-gate.x,game.P.y-gate.y);
  const gate=game.realmPassages.filter(p=>p.target===target).sort((a,b)=>range(a)-range(b))[0];
  assert.ok(gate,'附近应有通往 '+target+' 的入口');
  return gate;
}

function travel(game,target){
  const gate=nearby(game,target);
  game.P.x=gate.x;
  game.P.y=gate.y;
  game.syncWorld(true);
  assert.ok(!game.hitWall(game.P.x,game.P.y,game.P.r));
  const near=game.interactTarget();
  assert.equal(near.kind,'passage');
  game.doInteract(near);
  assert.equal(game.G.state,'traversing');
  game.tickPassage(.6);
  assert.ok(target==='sky'?game.passageLift()>30:game.passageLift()!==0);
  assert.notEqual(game.realmId,target);
  game.tickPassage(.6);
  assert.equal(game.G.state,'playing');
  assert.equal(game.passageLift(),0);
  assert.equal(game.realmId,target);
  assert.equal(game.saved.realm,target);
  assert.equal(game.P.hp,39);
  assert.ok(!game.hitWall(game.P.x,game.P.y,game.P.r));
  if(target!=='surface') assert.equal(game.interactTarget().kind,'passage');
  return gate;
}

test('地表初期十类群系，异境各八类，各群系有怪物和有效祭坛目标',()=>{
  const game=mountain();
  assert.equal(Object.keys(game.REALMS).length,5);
  for(const id of Object.keys(game.REALMS)){
    game.initRealms({realm:id});
    const biomes=new Set();
    for(let x=-16;x<=16;x++) for(let y=-16;y<=16;y++) biomes.add(game.pickBiome(x,y));
    assert.equal(biomes.size,id==='surface'?10:8);
    for(const key of biomes){
      const biome=game.BIOMES[key];
      assert.equal(biome.realm||'surface',id);
      const boss=game.BIOME_BOSS[key];
      assert.ok(game.BOSSDEF[boss]);
      assert.match(game.routeText(boss),/坛献上/);
      assert.ok(game.routeText(boss).startsWith(game.REALMS[id].name));
      assert.ok(biome.foes.length && biome.foes.every(type=>game.ETYPES[type]));
    }
  }
});

test('野外往返各境，独立保存木箱、遗迹和祭坛进度，层间不互相嵌套',()=>{
  const game=mountain();
  game.builds.push({type:'portal_ash',x:429,y:360},{type:'portal_tide',x:295,y:360});
  game.rebuildSolids();
  for(const id of ['cave','sky','ash','tide']){
    travel(game,id);
    assert.ok(game.altars.length>=2);
    const seed=game.SEED;
    game.builds.push({type:'chest',x:200,y:210,items:[{id:'mu',n:33}]});
    game.bossDone['1,0:l']=1;
    game.openedKeys['3,2']=1;
    travel(game,'surface');
    assert.equal(game.SEED,7261);
    assert.deepEqual([...game.builds].map(b=>b.type),['portal_ash','portal_tide']);
    assert.equal(game.bossDone['1,0:l'],undefined);
    assert.equal(game.openedKeys['3,2'],undefined);
    game.initRealms(game.saved);
    game.loadRealmTerrain(game.saved);
    travel(game,id);
    assert.equal(game.SEED,seed);
    assert.equal(game.builds[0].items[0].n,33);
    assert.equal(game.altars.find(a=>a.key==='1,0:l').cleared,true);
    assert.equal(game.openedKeys['3,2'],1);
    travel(game,'surface');
  }
  assert.equal(Object.keys(game.saved.layers).length,4);
  for(const layer of Object.values(game.saved.layers)) assert.ok(!layer.layers);
});

test('野外洞口和气流可原路返回，空岛云隙和栈桥均可通行',()=>{
  const game=mountain(888);
  for(const id of ['cave','sky']){
    const {x,y}=travel(game,id);
    game.navUpdate(.05);
    if(id==='sky') {
      assert.ok(game.overCloud(0,0));
      assert.ok(!game.overCloud(360,0));
      assert.ok(!game.hitWall(0,0,game.P.r));
      assert.equal(game.NAV.block[game.navCell(0,0)],0);
      assert.ok(!game.hitWall(360,0,game.P.r));
      assert.notEqual(game.NAV.dist[game.navCell(360,360)],game.NAV_INF);
    }else{
      const rope=nearby(game,'surface');
      assert.ok(!game.hitWall(rope.x,rope.y,game.P.r));
      assert.notEqual(game.NAV.dist[game.navCell(rope.x,rope.y)],game.NAV_INF);
    }
    travel(game,'surface');
    assert.equal(game.P.x,x);
    assert.equal(game.P.y,y);
  }
});

test('天然通路随山图变化，营地无固定入口，地面只出现临时上升气流',()=>{
  const layout=new Set(), shapes=new Set();
  for(const seed of [1,2,3,5,8,13,21,34]){
    const game=mountain(seed);
    assert.equal(game.chunkPassages(0,0).length,0);
    const cave=nearby(game,'cave');
    shapes.add(cave.name);
    layout.add([cave.x,cave.y].join(','));
    assert.ok(game.realmPassages.every(p=>['cave','sky'].includes(p.target)));
    for(const gate of game.realmPassages){
      assert.ok(!game.hitWall(gate.x,gate.y,game.P.r));
      assert.ok(Math.hypot(gate.x-game.P.x,gate.y-game.P.y)>180);
      if(gate.target==='sky') assert.ok(gate.end);
    }
  }
  assert.equal(shapes.size,2);
  assert.ok(layout.size>=4);
});

test('气流随机起落，读档不重刷，停风时无法沿旧风柱上岛',()=>{
  const game=mountain();
  const first=nearby(game,'sky');
  game.doInteract({kind:'passage',o:first});
  assert.equal(game.G.state,'playing');
  game.G.elapsed=first.end-1;
  const save=JSON.parse(JSON.stringify(game.snapshot()));
  game.initRealms(save);
  game.loadRealmTerrain(save);
  assert.deepEqual(JSON.parse(JSON.stringify(nearby(game,'sky'))),save.wind);
  game.G.elapsed=first.end+.01;
  game.updateRealmPools(.01);
  assert.ok(!game.realmPassages.some(p=>p.target==='sky'));
  game.P.x=first.x;game.P.y=first.y;
  game.doInteract({kind:'passage',o:first});
  assert.equal(game.G.state,'playing');
  game.G.elapsed=first.next+.01;
  game.updateRealmPools(.01);
  const next=nearby(game,'sky');
  assert.ok(Math.hypot(first.x-next.x,first.y-next.y)>=170);
  assert.ok(!game.hitWall(next.x,next.y,game.P.r));
});

test('空岛存档可沿云藤回到起飞点，哪怕旧气流已散',()=>{
  const game=mountain();
  const first=travel(game,'sky');
  game.G.elapsed=first.end+1;
  const save=JSON.parse(JSON.stringify(game.snapshot()));
  game.initRealms(save);
  game.loadRealmTerrain(save);
  assert.equal(game.interactTarget().o.name,'垂云藤');
  travel(game,'surface');
  assert.equal(game.P.x,first.x);
  assert.equal(game.P.y,first.y);
  assert.ok(!game.realmPassages.some(p=>p.target==='sky'));
});

test('同一座山上的两位人物分别记住各自的起飞点',()=>{
  const store={}, g=launch(store);
  g.createHero('青云','gale');
  g.enterMountain(0,'落霞');
  const first=nearby(g,'sky');
  g.enterPassage(first);
  g.G.elapsed=first.next+.5;
  g.toTitle();
  g.createHero('霜星','frost');
  g.enterMountain(0);
  const second=nearby(g,'sky');
  assert.ok(Math.hypot(first.x-second.x,first.y-second.y)>=170);
  g.enterPassage(second);
  g.toTitle();
  const reload=launch(store);
  for(const [i,point] of [first,second].entries()){
    reload.selectHero(i);
    reload.enterMountain(0);
    assert.equal(reload.realmId,'sky');
    reload.enterPassage(reload.interactTarget().o);
    assert.deepEqual([reload.P.x,reload.P.y],[point.x,point.y]);
    reload.toTitle();
  }
});
