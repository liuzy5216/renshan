import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

function mountain(seed=7261) {
  const noop=()=>{};
  const game=createContext({
    document:{getElementById:()=>({getContext:()=>({})})},
    window:{matchMedia:()=>({matches:false})},
    input:{}, SFX:{wave:noop}
  });
  for(const name of ['config','items','world','entities','ui','realms','yuzu']){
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

function travel(game,target,wild=false) {
  const gate=game.realmPassages.find(p=>p.target===target && p.wild===wild);
  assert.ok(gate,'附近应有通往 '+target+' 的入口');
  game.P.x=gate.x;
  game.P.y=gate.y;
  game.syncWorld(true);
  assert.ok(!game.hitWall(game.P.x,game.P.y,game.P.r));
  const near=game.interactTarget();
  assert.equal(near.kind,'passage');
  game.doInteract(near);
  assert.equal(game.realmId,target);
  assert.equal(game.saved.realm,target);
  assert.equal(game.P.hp,39);
  assert.ok(!game.hitWall(game.P.x,game.P.y,game.P.r));
  assert.equal(game.interactTarget().kind,'passage');
}

test('五境均可生成八类群系，各群系有怪物和巢主',()=>{
  const game=mountain();
  assert.equal(Object.keys(game.REALMS).length,5);
  for(const id of Object.keys(game.REALMS)){
    game.initRealms({realm:id});
    const biomes=new Set();
    for(let x=-16;x<=16;x++) for(let y=-16;y<=16;y++) biomes.add(game.pickBiome(x,y));
    assert.equal(biomes.size,8);
    for(const key of biomes){
      const biome=game.BIOMES[key];
      assert.equal(biome.realm||'surface',id);
      assert.ok(game.BOSSDEF[game.BIOME_BOSS[key]]);
      assert.ok(biome.foes.length && biome.foes.every(type=>game.ETYPES[type]));
    }
  }
});

test('营地往返各境，独立保存木箱、遗迹和巢主进度，层间不互相嵌套',()=>{
  const game=mountain();
  for(const id of ['cave','sky','ash','tide']){
    travel(game,id);
    assert.ok(game.lairs.length>=2);
    const seed=game.SEED;
    game.builds.push({type:'chest',x:200,y:210,items:[{id:'mu',n:33}]});
    game.bossDone['1,0:l']=1;
    game.openedKeys['3,2']=1;
    travel(game,'surface');
    assert.equal(game.SEED,7261);
    assert.equal(game.builds.length,0);
    assert.equal(game.bossDone['1,0:l'],undefined);
    assert.equal(game.openedKeys['3,2'],undefined);
    game.initRealms(game.saved);
    game.loadRealmTerrain(game.saved);
    travel(game,id);
    assert.equal(game.SEED,seed);
    assert.equal(game.builds[0].items[0].n,33);
    assert.equal(game.lairs.find(l=>l.key==='1,0:l').state,'done');
    assert.equal(game.openedKeys['3,2'],1);
    travel(game,'surface');
  }
  assert.equal(Object.keys(game.saved.layers).length,4);
  for(const layer of Object.values(game.saved.layers)) assert.ok(!layer.layers);
});

test('野外洞口和藤蔓可原路返回，山壁和云海挡路，中央保留通道',()=>{
  const game=mountain(888);
  for(const id of ['cave','sky']){
    travel(game,id,true);
    const {x,y}=game.P;
    game.navUpdate(.05);
    assert.ok(game.hitWall(0,0,game.P.r));
    assert.ok(!game.hitWall(360,0,game.P.r));
    assert.notEqual(game.NAV.dist[game.navCell(360,360)],game.NAV_INF);
    travel(game,'surface',true);
    assert.equal(game.P.x,x);
    assert.equal(game.P.y,y);
  }
});
