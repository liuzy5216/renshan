import test from 'node:test';
import assert from 'node:assert/strict';
import {runInContext} from 'node:vm';
import {launchScene} from './launch.js';

function play(){
  const g=launchScene();
  g.createHero('白露','forge');g.enterMountain(0,'暮云');
  g.loadRealmTerrain({v:2,ob:3,seed:7261});
  g.G.campGrace=false;
  g.enemies.length=0;
  return g;
}
function change(g,id){
  const sv=g.selectRealmSave(g.snapshot(),id);
  g.initRealms(sv);g.loadRealmTerrain(sv);
}
test('地下矿层、洞口往返及五境地面高度',()=>{
  const g=play();
  const ores=runInContext('DEEP_ORES',g);
  const cave=g.realmPassages.find(p=>p.target==='cave');
  assert.match(cave.name,/洞口/);
  Object.assign(g.P,{x:cave.x,y:cave.y});g.enterPassage(cave);
  assert.equal(g.realmId,'cave');
  const rocks=g.walls.filter(w=>w.k==='cavewall');
  assert.ok(rocks.length&&rocks.every(w=>w.shape==='c'));
  change(g,'surface');change(g,'cave');
  assert.ok(g.walls.filter(w=>w.k==='cavewall').every(w=>w.shape==='c'));
  for(const id of ['tie','tong'])assert.ok(g.nodes.some(n=>n.type===id));
  for(const realm of ['surface','sky','ash','tide','cave']){
    change(g,realm);
    if(!['cave','surface'].includes(realm))assert.ok(!g.nodes.some(n=>ores.includes(n.type)));
    for(const c of Object.values(g.chunks)){
      if(c.vault)continue;
      for(let i=0;i<12;i++)assert.equal(g.groundZ(c.cx*720+53*i,c.cy*720+50*i),0);
    }
  }
});
test('三才地宫北台从侧面石阶登高，陡面不能直上，可以下行',()=>{
  const g=play(),point=g.vaultLanding('入地宫');
  Object.assign(g.P,point);g.syncWorld(true);
  const c=g.genChunk(Math.floor(point.x/720),Math.floor(point.y/720));
  assert.equal(c.terraces.length,3);
  for(const a of c.terraces){
    const x=(a.left+a.right)/2;
    const o={x,y:a.toe+1};
    while(o.y>a.lip-1){
      const y=o.y;g.walkSlope(o,0,-4,9);assert.ok(o.y<y);
    }
    assert.equal(g.groundZ(o.x,o.y),a.z);
    o.x=a.x+a.w-(x-a.x);o.y=a.lip+2;
    g.walkSlope(o,0,-5,9);assert.equal(o.y,a.lip+2);
    o.y=a.lip-2;g.walkSlope(o,0,5,9);assert.equal(o.y,a.lip+3);
  }
});
test('十种出身的独门修行各有五式，前置生效且不同角色不能互学',()=>{
  const g=play(),ids=new Set();
  for(const trait of runInContext('Object.keys(HERO_TRAITS)',g)){
    g.currentHero().trait=trait;
    assert.equal(g.personalSkills().length,5);
    for(const skill of g.personalSkills()){
      ids.add(skill.id);assert.ok(skill.desc());
    }
  }
  assert.equal(ids.size,50);
  g.currentHero().trait='forge';
  const p=g.plState();p.lv=8;p.pp=3;
  const hp=g.computeMods().maxHp;
  g.addPerk('path_forge1');assert.equal(p.pp,3);
  g.addPerk('path_forge0');assert.equal(g.G.mods.maxHp,hp+25);
  g.addPerk('path_forge1');assert.equal(g.G.mods.guard,1);
  g.addPerk('path_wave0');assert.equal(p.pp,1);
  assert.match(g.lineagePanel(),/锻骨/);
});
test('三类封门条件、地刺预警和免伤、验证后开门，玉髓不扣除',()=>{
  const g=play();
  for(const lock of ['斩野猪','破狼王','携玉髓']){
    const land=g.vaultLanding(lock);assert.ok(land,lock);
    Object.assign(g.P,land);g.syncWorld(true);
    const c=g.genChunk(Math.floor(land.x/720),Math.floor(land.y/720));
    const s=c.chest.seal,p=s.plates[0],t=s.traps[0];
    assert.equal(s.lock,lock);
    Object.assign(g.P,{x:p.x,y:p.y});g.activatePlate(s,p);assert.equal(g.sealStage(s),0);
    Object.assign(g.P,{x:t.x,y:t.y,invuln:0,hp:100});
    g.G.elapsed=6.1-t.offset;g.updateTraps();assert.equal(g.P.hp,100);
    g.G.elapsed=6.8-t.offset;g.G.mods.trapWard=true;g.updateTraps();assert.equal(g.P.hp,88);
    if(lock==='斩野猪')g.soulHunt('boar').kills++;
    if(lock==='破狼王')g.G.killedBosses.wolfking=1;
    if(lock==='携玉髓')g.bagAdd('gem',1);
    Object.assign(g.P,{x:p.x,y:p.y});g.activatePlate(s,p);assert.ok(s.door.dead);
    if(lock==='携玉髓')assert.equal(g.bagCount('gem'),1);
  }
});
test('营地来客按山图进度入驻、跨境保留，气候和异象随时间变化',()=>{
  const g=play(),residents=()=>g.NPCS.filter(g.residentHere).length;
  assert.equal(residents(),1);g.G.kills=5;assert.equal(residents(),3);
  g.G.bossKills=1;assert.equal(residents(),5);
  g.G.foundVault=true;change(g,'sky');assert.equal(residents(),0);
  change(g,'surface');assert.equal(residents(),6);
  assert.equal(new Set([0,40,80,120,160,200].map(t=>g.conditions(t).weather)).size,6);
  const times=[72,176,272];assert.equal(new Set(times.map(t=>g.conditions(t).event)).size,3);
  g.G.elapsed=times.find(t=>g.conditions(t).event==='星落');
  let stars=0;
  for(let i=0;i<80;i++){
    g.G.elapsed+=.05;g.updateConditions(.05);
    stars+=g.G.meteors.filter(m=>m.age<=0&&m.age>-.05).length;
    assert.ok(!g.G.skyStrike);assert.equal(g.omenText(g.conditions()),'');
  }
  assert.ok(stars>=4);
});
test('怪物受伤后满30秒开始快疗，受击重置，机械护甲可用重锤克制',()=>{
  const g=play(),e=g.spawnEnemy('needle',490,370);
  g.G.mods.crit=0;g.G.mods.wtype='blade';g.hitEnemy(e,10,{quiet:true});
  assert.equal(e.maxHp-e.hp,8);
  e.unhurt=29.94;g.updateEnemies(.04);assert.equal(e.recovering,false);
  const hp=e.hp;g.updateEnemies(.04);assert.ok(e.hp>hp);
  const after=e.hp;
  g.G.mods.wtype='hammer';g.hitEnemy(e,10,{quiet:true});
  assert.equal(after-e.hp,10);assert.equal(e.unhurt,0);assert.ok(!e.recovering);
});
test('新首领的召唤、专武与图鉴一致，配方有材料来源',()=>{
  const g=play();
  for(const [id,realm] of [['lotus','tide'],['clocklord','cave']]){
    assert.ok(g.huntLock(id));g.G.killedBosses={wolfking:1,jiao:1};
    change(g,realm);
    const item=runInContext('ENCOUNTERS.'+id+'.token',g);
    assert.equal(g.ITEMS[item].summon,id);
    assert.equal(g.ITEMS['relicWeapon_'+id].bossId,id);
    assert.equal(g.ITEMS['trace_'+id].source,id);
    assert.ok(!g.huntLock(id));g.G.killedBosses={};
  }
  for(const r of g.RECIPES)for(const k of Object.keys(r.cost||{}))assert.ok(g.ITEMS[k],k);
  for(const [k,n] of Object.entries({tong:3,tie:2}))g.bagAdd(k,n);
  assert.equal(g.craft('cog'),false);
  assert.equal(g.bagCount('tong'),3);
  g.META.research=4;
  assert.ok(g.researchTech('craft4'));
  g.craft('cog');assert.equal(g.bagCount('cog'),1);
});
test('新召唤物跨境不误耗，实战打出专属弹道、掉落和任务战绩',()=>{
  for(const [id,token,realm] of [['lotus','token_lotus','tide'],['clocklord','token_clock','cave']]){
    const g=play();
    g.G.killedBosses={wolfking:1,jiao:1};
    const recipe=g.RECIPES.find(r=>r.out===token);
    for(const [mat,n] of Object.entries(recipe.cost))g.bagAdd(mat,n);
    g.craft(recipe.id);
    g.useItem(token);
    assert.equal(g.bagCount(token),1);
    change(g,realm);g.useItem(token);
    assert.equal(g.bagCount(token),0);
    const boss=g.enemies.find(e=>e.bk===id);
    boss.cd=0;g.updateEnemies(.02);
    assert.ok(g.bullets.some(b=>b.bossId===id));g.render();
    g.killEnemy(boss);
    assert.ok(g.drops.some(d=>d.type==='relicWeapon_'+id));
    assert.ok(g.drops.some(d=>d.type==='trace_'+id));
    assert.equal(g.bossKilledCount(id),1);
  }
});
test('救出遗迹里的白芷，回营交易，宝箱与机械兽给出各自的饰品',()=>{
  const g=play(),land=g.vaultLanding('携玉髓');
  Object.assign(g.P,land);g.syncWorld(true);
  const chest=g.genChunk(Math.floor(land.x/720),Math.floor(land.y/720)).chest;
  const s=chest.seal;
  g.bagAdd('gem',1);
  Object.assign(g.P,{x:s.plates[0].x,y:s.plates[0].y});
  g.activatePlate(s,s.plates[0]);
  const guest=g.vaultGuest();
  Object.assign(g.P,{x:guest.x,y:guest.y});
  g.doInteract(g.interactTarget());assert.ok(g.G.foundVault);
  g.closeNpcModal();assert.equal(g.vaultGuest(),null);
  if(chest.lair)chest.lair.state='done';
  g.openRuinChest(chest);
  assert.ok(chest.items.some(o=>['dawn','warden','compass'].includes(o.id)));
  g.closeChest();
  g.P.x=g.START.x;g.P.y=g.START.y;g.syncWorld(true);
  const n=g.NPCS.find(n=>n.id==='herbalist');
  assert.ok(g.residentHere(n));g.openNpcModal(n);
  g.bagAdd('teng',5);g.bagAdd('cao',3);g.doNpcTrade('h_thread');
  assert.equal(g.bagCount('silk'),1);
  g.closeNpcModal();
  runInContext('Math.random=()=>.04',g);
  g.frontierDrop(g.spawnEnemy('mender',390,430));
  assert.ok(g.drops.some(o=>o.type==='heart'));
});
