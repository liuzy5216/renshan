import test from 'node:test';
import assert from 'node:assert/strict';
import { launch } from './launch.js';

function start(store={}){
  const g=launch(store);
  g.createHero('归月','gale');
  g.enterMountain(0,'千松岭');
  g.document.querySelectorAll=()=>[];
  g.SFX.swing=g.SFX.dash=g.SFX.ult=()=>{};
  g.moveVector=()=>({x:0,y:0});
  return g;
}

test('减少自然刷怪，夜间回魂和首领增援也受数量限制',()=>{
  const g=start();
  assert.ok(g.countAlive()<=2);
  g.P.x+=600;
  function fill(dayTime,elapsed){
    g.G.dayTime=dayTime;
    g.G.elapsed=elapsed;
    for(let i=0;i<40;i++){
      g.G.spawnTimer=0;
      g.updateSpawner(.02);
    }
    return g.countAlive();
  }
  assert.equal(fill(30,0),2);
  assert.ok(g.G.spawnTimer>=8);
  assert.equal(fill(100,0),5);
  assert.equal(fill(100,900),16);
  assert.ok(g.G.spawnTimer>=1.23);
  g.reviveQ.push({type:'wolf',t:0,hp:33});
  g.updateRevives(.1);
  assert.equal(g.countAlive(),16);
  g.enemies.length=14;
  const wolf=g.spawnBoss('wolfking',g.P.x+300,g.P.y);
  wolf.cd2=0;
  wolf.hp=wolf.maxHp*.3;
  g.SFX.thunder=()=>{};
  g.bossAI(wolf,.01,300,-1,0,-1,0,0);
  assert.equal(g.countAlive(),16);
});

test('普通怪与首领有基础加成，时间成长在十二分凶封顶',()=>{
  const g=start();
  for(const threat of [1,12,20]){
    const pressure=Math.min(12,threat);
    g.G.threat=threat;
    g.G.bossKills=2;
    const e=g.spawnEnemy('dog',500,300);
    assert.ok(Math.abs(e.hp-g.ETYPES.dog.hp*(1+pressure*.11)*1.28*1.68)<1e-6);
    assert.ok(Math.abs(e.dmg-g.ETYPES.dog.dmg*(1+pressure*.04)*1.14*1.36)<1e-6);
    for(const [id,d] of Object.entries(g.BOSSDEF)){
      const boss=g.spawnBoss(id,600,300);
      assert.equal(boss.hp,Math.round(d.hp*2.16*1.46*(1+pressure*.028)));
      assert.equal(boss.hp,boss.maxHp);
    }
  }
});

test('旧铭和法宝能混搭四件，满格选替换，重载、卸下和重复佩戴不丢物品',()=>{
  const store={},g=start(store);
  g.META.equip={charm:'charm2',relic:'relic_wind'};
  g.saveNow();
  const h=launch(store);
  h.document.querySelectorAll=()=>[];
  h.heroPrimaryAction();
  for(const id of ['charm1','relic_storm_bone','relic_feather'])h.bagAdd(id,1);
  assert.ok(h.equipItem('charm1'));
  assert.ok(h.equipItem('relic_storm_bone'));
  assert.equal(h.G.mods.drink,2);
  assert.equal(h.G.mods.thunder_dmg,1);
  assert.equal(h.G.mods.ult,1.22);
  assert.ok(h.G.mods.speed>208*1.2);
  assert.equal(h.equipItem('relic_feather'),false);
  assert.equal(h.bagCount('relic_feather'),1);
  assert.equal(h.equipItem('relic_feather','armor'),false);
  assert.ok(h.equipItem('relic_feather','charm'));
  assert.equal(h.bagCount('charm2'),1);
  assert.equal(h.G.mods.drink,0);
  h.bagAdd('relic_feather',1);
  assert.equal(h.equipItem('relic_feather','relic'),false);
  assert.equal(h.bagCount('relic_feather'),1);
  h.saveNow();
  const reload=launch(store);
  reload.document.querySelectorAll=()=>[];
  reload.heroPrimaryAction();
  assert.equal(reload.G.mods.throwB,1);
  assert.equal(reload.G.mods.sword_qi,1);
  assert.equal(reload.G.mods.thunder_dmg,1);
  assert.equal(reload.META.equip.relic,'relic_wind');
  assert.ok(reload.unequip('charm'));
  assert.equal(reload.G.mods.throwB,0);
  assert.equal(reload.bagCount('relic_feather'),2);
  assert.equal(reload.unequip('charm'),false);
});

test('六件技能饰品都有可用配方，挥斩、闪身、反击和怒斩可组合触发',()=>{
  const g=start();
  g.META.research=18;
  for(const id of ['spirit4','spirit10','spirit18'])assert.ok(g.researchTech(id));
  const recipes=g.RECIPES.filter(r=>r.grp==='技能饰品');
  assert.equal(recipes.length,6);
  for(const r of recipes){
    for(const [id,n] of Object.entries(r.cost))assert.ok(g.bagAdd(id,n));
    g.craft(r.id);
    assert.equal(g.bagCount(r.out),1);
  }
  for(const id of ['relic_feather','relic_bell','relic_snowstep','relic_firefan'])assert.ok(g.equipItem(id));
  g.P.swings=4;
  g.startSwing(1);
  assert.equal(g.rings.length,1);
  assert.equal(g.bullets.filter(b=>b.soulEffect==='burn').length,5);
  assert.equal(g.bullets[0].pierce,3);
  g.tryDash();
  assert.equal(g.bullets.filter(b=>b.soulEffect==='slow').length,6);
  g.equipItem('relic_thorn','relic');
  g.equipItem('relic_rain','charm');
  g.enemies.length=0;
  const e=g.spawnEnemy('dog',g.P.x+90,g.P.y);
  e.hp=e.maxHp=500;
  g.P.invuln=0;
  g.hurtPlayer(5,e.x,e.y);
  assert.ok(e.hp<500&&e.kx>800);
  g.G.rage=100;
  g.tryUltimate();
  assert.equal(g.bolts.length,3);
  assert.equal(g.G.rage,0);
});
