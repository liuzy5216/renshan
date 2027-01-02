import test from 'node:test';
import assert from 'node:assert/strict';
import {runInContext} from 'node:vm';
import {launchScene} from './launch.js';

function play(id='gale',store={}){
  const g=launchScene(store);
  g.createHero('拾光',id);
  g.enterMountain(0,'云岭');
  g.enemies.length=0;
  g.P.aim=0;
  return g;
}
function wear(g,id){
  assert.ok(g.bagAdd(id,1));
  assert.ok(g.equipItem(id),id);
}
test('十位人物各自研发印记并施展强化天赋，其他人的图纸不能制作',()=>{
  const traits=Object.keys(runInContext('HERO_TRAITS',launchScene()));
  assert.equal(traits.length,10);
  for(const trait of traits){
    const g=play(trait),id='seal_'+trait;
    g.META.research=6;
    assert.equal(g.researchTech('personal'),false);
    const branch=g.techParent('personal');
    assert.ok(g.researchTech(branch));
    assert.equal(g.researchTech(branch),false);
    assert.ok(g.researchTech('personal'));
    const recipe=g.RECIPES.find(r=>r.id===id);
    for(const [k,n] of Object.entries(recipe.cost))g.bagAdd(k,n);
    assert.equal(g.RECIPES.filter(r=>g.ITEMS[r.out]?.owner&&g.recipeKnown(r)).length,1);
    g.craft(id);assert.ok(g.equipItem(id));
    const e=g.spawnEnemy('boar',g.P.x+74,g.P.y);e.hp=e.maxHp=10000;
    assert.ok(g.castPower(),trait);
    assert.ok(g.G.power.enhanced);
    assert.equal(g.castPower(),false);
    g.render();g.tickPower(10);
    assert.equal(g.G.power,null);
  }
});
test('旧出身重选，原研究等级已学的图纸保留，独门点数只退一次',()=>{
  const store={},key='renshan.heroes.v1',g=play('storm',store);
  g.META.research=10;g.saveNow();
  const sv=JSON.parse(store[key]),h=sv.heroes[0];
  h.trait='wave';delete h.meta.tech;
  h.meta.pl.pp=1;h.meta.pl.perks={path_wave0:1,path_wave1:1,chain:1};
  store[key]=JSON.stringify(sv);
  const reload=launchScene(store);
  assert.equal(reload.currentHero().trait,null);
  assert.equal(reload.META.pl.pp,3);
  assert.ok(reload.learnedTech('craft10'));
  assert.ok(!reload.learnedTech('arms18'));
  reload.createHero('归来','gearborn',reload.currentHero());
  assert.equal(launchScene(store).META.pl.pp,3);
});
test('科技树分列、逐阶扣点，所有配方都属于有效节点',()=>{
  const g=play('porcelain');
  for(const r of g.RECIPES)assert.ok(runInContext('TECH_TREE',g)[g.recipeNode(r)],r.id);
  g.renderTech();
  assert.equal((g.$('techPane').innerHTML.match(/data-node=/g)||[]).length,13);
  assert.equal(g.researchTech('craft10'),false);
  assert.ok(g.researchTech('craft4'));
  assert.ok(g.researchTech('craft10'));
  assert.equal(g.studyPoints(),3);
  assert.equal(g.researchTech('craft18'),false);
});
test('四件饰品跨武器和存档保留，弩与法术书都能追加飞刃，闪身回蓝',()=>{
  const store={},g=play('gale',store);
  const ids=['find_bolt','find_shoal','find_tide','find_plain'];
  for(const id of ids)wear(g,id);
  g.META.reserve=['woodbow','sandbook'];
  for(const i of [1,2]){
    g.switchHand(i);
    assert.equal(g.G.mods.throwB,1);
    const before=g.bullets.length;
    g.P.swingCd=0;g.shootHand();
    assert.ok(g.bullets.length>before);
    for(const id of ids)assert.ok(g.wearing(id.slice(5)));
  }
  g.P.mp=1;g.tryDash();assert.equal(g.P.mp,6);
  g.saveNow();
  const next=launchScene(store);
  for(const id of ids)assert.ok(next.wearing(id.slice(5)));
});
test('地形奖励覆盖五境全部群系，普通屋的门墙可拆，特殊守卫需要解封',()=>{
  const g=play();g.loadRealmTerrain({v:2,ob:3,seed:7261});
  runInContext('Math.random=()=>.1',g);
  assert.equal(Object.keys(runInContext('FINDS',g)).length,23);
  g.setBagTab('finds');
  assert.match(g.$('findPane').innerHTML,/41 件/);
  assert.match(g.$('findPane').innerHTML,/月牙王冠/);
  for(const [region,b] of Object.entries(g.BIOMES)){
    const loot=g.localLoot({region,rich:false});
    assert.ok(loot.some(s=>s.id==='find_'+(b.realm||region)),region);
    for(const {id} of loot)assert.ok(g.ITEMS[id],id);
  }
  let cottage;
  for(let i=3;i<300&&!cottage;i++){
    const c=g.genChunk(i,1);if(c.cottage)cottage=c;
  }
  const door=cottage.walls.find(w=>w.woodDoor);
  assert.ok(door&&!cottage.chest.seal&&!cottage.chest.lair);
  assert.ok(cottage.walls.filter(w=>w.k==='ruinwall').every(w=>!w.solidSeal));
  const pos=g.vaultLanding('携狼牙');
  Object.assign(g.P,pos);g.syncWorld(true);
  const c=g.genChunk(Math.floor(pos.x/720),Math.floor(pos.y/720));
  const s=c.chest.seal,p=s.plates[0];
  Object.assign(g.P,{x:p.x,y:p.y});
  g.activatePlate(s,p);assert.equal(g.sealStage(s),0);
  g.bagAdd('trace_wolf',1);g.activatePlate(s,p);assert.equal(g.sealStage(s),3);
  Object.assign(g.P,{x:c.lair.x,y:c.lair.y+52});
  g.updateLandmarks(.01);
  const e=g.enemies.find(e=>e.lair===c.lair);assert.ok(e);
  g.killEnemy(e);
  assert.ok(g.drops.some(d=>d.type==='find_fangSeal'));
  assert.ok(g.pendingItems(e.type).includes('find_fangSeal'));
  assert.ok(g.claimTrophy('find_fangSeal'));
  assert.ok(!g.claimTrophy('find_fangSeal'));
  assert.equal(g.bagCount('find_fangSeal'),1);
});
test('猎手救治、随行战斗、回家加工与读档领货，行商按山钱交易',()=>{
  const store={},g=play('gale',store);
  const c={x:g.P.x+76,y:g.P.y-25,visitor:'hunter',region:'plain',ruinKey:'5,6'};
  g.chests.push(c);
  const visit=()=>g.travelers().find(n=>n.key===c.ruinKey);
  g.openNpcModal(visit());g.META.bag=[];g.doNpcTrade('hire');
  assert.equal(g.G.state,'npc');
  g.bagAdd('band',2);g.doNpcTrade('hire');
  assert.ok(!visit());
  g.spawnEnemy('wolf',g.P.x+85,g.P.y);
  g.tickFollowers(.8);assert.ok(g.bullets.some(b=>b.gearShot==='bow'));
  g.builds.push({type:'lodge',x:g.P.x,y:g.P.y+50});
  g.bagAdd('mu',3);
  g.openNpcModal(g.talkers().find(n=>n.id==='escort'));g.doNpcTrade('work');
  assert.equal(g.bagCount('mu'),0);
  g.tickFollowers(26);g.saveNow();
  const next=launchScene(store);next.enterMountain(0);next.tickFollowers(.1);
  next.openNpcModal(next.talkers().find(n=>n.id==='escort'));next.doNpcTrade('collect');
  assert.equal(next.bagCount('plank'),4);
  c.visitor='peddler';c.ruinKey='6,7';g.META.coins=45;
  g.openNpcModal(visit());g.doNpcTrade('plan');
  assert.equal(g.META.coins,0);assert.equal(g.bagCount('plan'),1);
});
