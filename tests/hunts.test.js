import test from 'node:test';
import assert from 'node:assert/strict';
import { runInContext } from 'node:vm';
import { launchScene } from './launch.js';

function start(){
  const g=launchScene();
  g.createHero('夜航','storm');
  g.enterMountain(0,'北山');
  g.enemies.length=0;
  g.G.campGrace=false;
  return g;
}
function enter(g,realm){
  const sv=g.selectRealmSave(g.snapshot(),realm);
  g.initRealms(sv);
  g.loadRealmTerrain({...sv,p:[360,360]});
  g.enemies.length=0;
}
const live=g=>g.enemies.filter(e=>!e.dead&&e.type==='boss');

test('六章主线能从行囊和祭坛走完，不能跨章、重复集印或在错误地点消耗召唤令',()=>{
  const g=start();
  function defeat(id){
    assert.equal(live(g).length,1,id);
    const boss=live(g)[0];
    assert.equal(boss.bk,id);
    g.killEnemy(boss);
  }
  function item(id){assert.ok(g.bagAdd(id,1));g.useItem(id)}
  function altar(id){
    const a=g.altars.find(a=>a.bk===id);
    assert.ok(a,id);
    g.P.x=a.x;g.P.y=a.y;
    assert.equal(g.interactTarget().kind,'altar');
    g.doInteract(g.interactTarget());
    assert.ok(a.ritT>0);
    assert.equal(live(g).length,0);
    g.updateLandmarks(2.5);
    defeat(id);
    assert.ok(a.cleared);
  }
  assert.equal(g.huntStage(),0);
  item('token_cthulhu');
  assert.equal(g.bagCount('token_cthulhu'),1);
  g.bagAdd('gu',2);g.bagAdd('shi',3);g.craft('token_wolf');g.useItem('token_wolf');
  item('token_wolf');
  assert.equal(g.bagCount('token_wolf'),1);
  defeat('wolfking');
  assert.equal(g.huntStage(),1);
  item('token_jiao');defeat('jiao');
  item('token_frost');defeat('frost');
  item('token_frost');defeat('frost');
  assert.equal(g.huntStage(),2);
  item('token_flame');
  assert.equal(g.bagCount('token_flame'),1);
  enter(g,'ash');
  g.useItem('token_flame');defeat('flame');
  assert.equal(g.huntStage(),3);
  item('token_asura');
  assert.equal(g.bagCount('token_asura'),1);
  altar('asura_king');
  assert.equal(g.bagCount('token_asura'),0);
  assert.equal(g.huntStage(),4);
  enter(g,'sky');item('token_jormungandr');defeat('jormungandr');
  assert.equal(g.huntStage(),5);
  enter(g,'tide');altar('cthulhu');
  assert.equal(g.huntStage(),-1);
  const saved=JSON.parse(JSON.stringify(g.snapshot()));
  g.loadRealmTerrain(saved);
  assert.equal(g.huntStage(),-1);
  g.loadRealmTerrain({seed:47,v:2,ob:3});
  assert.equal(g.huntStage(),0);
  assert.ok(g.huntLock('cthulhu'));
});

test('行记可查看每章、首领招式及召唤方法，关闭后恢复游戏',()=>{
  const g=start();
  const click=dataset=>g.$('bestiary').click({target:{closest:()=>({dataset})}});
  g.$('huntTracker').click();
  assert.match(g.$('codexDetail').innerHTML,/唤狼令/);
  const ids=runInContext('HUNTS.flatMap(s=>s.ids)',g);
  assert.deepEqual(Array.from(ids).sort(),Object.keys(g.BOSSDEF).sort());
  for(const id of ids){
    click({hunt:id});
    assert.ok(g.$('codexDetail').innerHTML.includes(g.routeText(id)));
    click({route:id});
    assert.ok(g.$('codexDetail').innerHTML.includes(g.BOSSDEF[id].name));
  }
  click({chapter:'5'});
  assert.match(g.$('codexDetail').innerHTML,/深渊坛/);
  assert.match(g.$('codexDetail').innerHTML,/旧日之令/);
  g.closeBestiary();
  assert.equal(g.G.state,'playing');
});

test('任务指引随取材、制作、跨境和到达祭坛而改变',()=>{
  const g=start();
  g.nodes.push({x:g.P.x+1,y:g.P.y,type:'shi',dead:true},{x:g.P.x+2,y:g.P.y,type:'gu'});
  assert.match(g.huntDirection('wolfking'),/收集兽骨.*兽骸在东方 2 步/);
  g.bagAdd('gu',2);g.bagAdd('shi',3);
  assert.match(g.huntDirection('wolfking'),/材料已齐/);
  g.craft('token_wolf');
  assert.match(g.huntDirection('wolfking'),/空地.*使用唤狼令/);
  assert.match(g.huntDirection('cthulhu'),/智慧 10.*听潮门/);
  enter(g,'sky');
  assert.match(g.huntRecipe('jormungandr'),/工作台.*诸神黄昏令/);
  assert.match(g.huntDirection('jormungandr'),/收集|加工玉髓/);
  g.bagAdd('token_jormungandr',1);
  assert.match(g.huntDirection('jormungandr'),/使用诸神黄昏令/);
  enter(g,'ash');
  const a=g.altars.find(a=>a.bk==='asura_king');
  Object.assign(g.P,{x:a.x,y:a.y});
  assert.match(g.huntRecipe('asura_king'),/工作台.*修罗战令/);
  assert.match(g.huntDirection('asura_king'),/收集|加工玉髓/);
  g.bagAdd('token_asura',1);
  assert.match(g.huntDirection('asura_king'),/修罗坛.*献祭/);
});

test('野外石阵没有自动首领，遗迹守卫只解锁箱子，祭坛仪式取消不损失祭品',()=>{
  const g=start();
  enter(g,'cave');
  const a=g.altars[0];
  g.P.x=a.x;g.P.y=a.y;
  g.updateLandmarks(.05);
  assert.equal(live(g).length,0);
  g.bagAdd('shi',6);g.bagAdd('yu',3);
  g.useAltar(a);
  g.P.x+=500;g.updateLandmarks(3);
  assert.equal(g.bagCount('shi'),6);
  assert.equal(live(g).length,0);
  g.P.x=a.x;g.useAltar(a);g.updateLandmarks(3);
  assert.equal(g.bagCount('shi'),0);
  assert.equal(live(g)[0].bk,'stonebell');
  g.enemies.length=0;
  const L={state:'sleep',guard:'boar',ruin:true,key:'test',x:g.P.x,y:g.P.y};
  g.lairs.push(L);
  g.updateLandmarks(.01);
  const guardian=g.enemies.find(e=>e.lair===L);
  assert.equal(guardian.type,'boar');
  g.killEnemy(guardian);
  assert.equal(L.state,'done');
  assert.equal(g.G.bossKills,0);
  assert.equal(g.huntStage(),0);
});

test('奇遇遵守维度、昼夜、主线和冷却，切换维度不能重掷',()=>{
  const g=start();
  runInContext('Math.random=()=>0.05',g);
  enter(g,'sky');
  g.G.elapsed=20;g.G.dayTime=100;
  g.updateRareHunt();
  assert.equal(live(g).length,0);
  g.G.dayTime=10;g.G.elapsed=40;g.updateRareHunt();
  assert.equal(live(g)[0].bk,'stormbird');
  g.killEnemy(live(g)[0]);
  enter(g,'cave');
  g.G.dayTime=100;
  g.updateRareHunt();
  assert.equal(live(g).length,0);
  g.G.elapsed+=150;g.updateRareHunt();
  assert.equal(live(g)[0].bk,'bloodbat');
});

test('空岛沿云隙正反飞越，在空中保存后继续，射弹双向通过，云隙不能造墙',()=>{
  const g=start();
  enter(g,'sky');
  Object.assign(g.P,{x:-106,y:100,vx:0,vy:0});
  g.moveVector=()=>({x:1,y:0});
  assert.ok(!g.buildOkAt('fence',0,100));
  for(let i=0;i<34;i++)g.updatePlayer(1/60);
  assert.ok(g.cloudLift(g.P.x,g.P.y)>8);
  g.render();
  const saved=g.snapshot();
  g.loadRealmTerrain(saved);
  g.resolveWalls(g.P,g.P.r);
  assert.ok(Math.abs(g.P.x)<10);
  for(let i=0;i<34;i++)g.updatePlayer(1/60);
  assert.ok(g.P.x>85);
  assert.equal(g.cloudLift(g.P.x,100),0);
  const e=g.spawnEnemy('wolf',-102,100);
  const hp=e.hp;
  g.P.invuln=0;
  g.spawnBlade(Math.PI,5);
  g.bossShoot(e,0,245,5);
  for(let i=0;i<70;i++)g.updateBullets(1/60);
  assert.ok(e.hp<hp&&g.P.hp<g.P.maxHp);
  g.moveVector=()=>({x:-1,y:0});
  for(let i=0;i<85;i++)g.updatePlayer(1/60);
  assert.ok(g.P.x< -80);
});

test('巨灵地震先预警再伤害，首领回怒不重复结算回血，神话血量依次递增',()=>{
  const g=start(),{P}=g;
  const e=g.spawnBoss('giant',P.x-85,P.y);
  P.invuln=0;e.cd=0;
  g.bossAI(e,.016,85,1,0,1,0,0);
  assert.equal(e.marks.length,3);
  assert.equal(P.hp,P.maxHp);
  g.resolveStrikes(e,.7);
  assert.ok(P.hp<P.maxHp);
  g.depleteHp(e,e.maxHp*.5);
  assert.equal(g.G.rage,70);
  e.hp+=40;g.depleteHp(e,40);
  assert.equal(g.G.rage,70);
  g.depleteHp(e,e.maxHp*.25);assert.equal(g.G.rage,100);
  const def=g.BOSSDEF;
  assert.ok(def.asura_king.hp>def.whale.hp&&def.jormungandr.hp>def.asura_king.hp&&def.cthulhu.hp>def.jormungandr.hp);
});

test('巨蟒的毒息、毒环、飞刃、闪身和蛇矛共用一层蛇毒，重复施毒只刷新时间',()=>{
  const g=start(),{P,G}=g;
  g.META.equip={blade:'relicWeapon_jormungandr'};
  g.computeMods();
  const e=g.spawnBoss('giant',P.x+75,P.y);
  g.bossAI=()=>{};
  g.hitEnemy(e,1,{ranged:true});
  assert.ok(!e.venomT);
  g.hitEnemy(e,1,{angle:0,melee:true});
  assert.equal(e.venomT,3);
  const hp=e.hp;
  for(let i=0;i<30;i++)g.updateEnemies(1/60);
  assert.ok(e.venomT<3);
  g.applySoulEffect(e,'venom');
  assert.equal(e.venomT,3);
  for(let i=0;i<190;i++)g.updateEnemies(1/60);
  assert.ok(Math.abs(hp-e.hp-3.5*G.mods.dmg*.48)<1e-6);
  g.META.equip={};
  g.codex().equipped='jormungandr';
  g.soulHunt('jormungandr').earned=true;
  g.computeMods();
  g.spawnBlade(0,5);
  assert.equal(g.bullets.pop().soulEffect,'venom');
  P.aim=0;
  g.moveVector=()=>({x:1,y:0});
  g.tryDash();
  for(let i=0;i<8;i++)g.updatePlayer(1/60);
  assert.equal(e.venomT,3);
  G.rage=100;g.tryUltimate();
  assert.equal(g.bullets.filter(b=>b.soulEffect==='venom').length,9);
  assert.ok(g.rings.some(r=>r.soulEffect==='venom'));
});
