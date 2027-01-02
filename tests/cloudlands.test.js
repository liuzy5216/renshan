import test from 'node:test';
import assert from 'node:assert/strict';
import {runInContext} from 'node:vm';
import {launchScene} from './launch.js';

function play(){
  const g=launchScene();
  g.createHero('小满','storm');
  g.enterMountain(0,'青崖');
  g.enemies.length=0;
  return g;
}
function land(g,realm,seed=7261){
  const sv=g.selectRealmSave({v:2,seed,ob:3,g:{}},realm);
  g.initRealms(sv);g.loadRealmTerrain(sv);
  g.navUpdate(.02);
}
test('全部化形用本体攻击，折径杖、术书、镐和主武器属性不进入化形伤害',()=>{
  const g=play();
  const ids=runInContext('codexIds',g);
  const attacks=runInContext('FORM_ATTACKS',g);
  assert.equal(Object.keys(attacks).length,ids.length);
  for(const id of ids){
    g.soulHunt(id).earned=true;
    g.META.equip.blade='fold';g.changeForm(id);
    assert.ok(g.G.mods.dmg>0,id);
    assert.equal(g.G.mods.wtype,'form',id);
    const dmg=g.G.mods.dmg;
    for(const blade of ['glacier','pick','volley']){
      g.META.equip.blade=blade;g.computeMods();
      assert.equal(g.G.mods.dmg,dmg,id);
    }
    g.META.equip.blade='glacier';g.P.mp=44;g.P.recovery=.8;g.P.aim=0;g.P.swingCd=0;
    g.P.x=360;g.P.y=360;
    const e=g.spawnEnemy('boar',405,360);
    e.hp=e.maxHp=1000;
    g.tickHand(.05,true);g.shootHand();
    assert.equal(g.P.mp,44,id);assert.equal(g.P.swing,null,id);
    assert.equal(g.P.formMotion.id,id);
    const a=attacks[id];
    if(a.reach)assert.ok(e.hp<1000&&Number.isFinite(e.hp),id);
    if(a.count){
      assert.equal(g.bullets.length,a.count,id);
      for(const b of g.bullets){
        assert.ok(!b.foe&&!b.gearShot&&b.form===id&&Number.isFinite(b.dmg),id);
        if(g.BOSSDEF[id])assert.equal(b.bossId,id);
      }
    }
    if(a.shell){assert.equal(g.G.shells.length,1);g.updateShells(.5);assert.equal(g.G.shells.length,0)}
    g.drawFormEffects();g.drawBullets();g.renderPlayer();
    g.enemies.length=g.bullets.length=g.rings.length=0;
  }
  g.switchHand(0);assert.equal(g.activeForm(),null);assert.equal(g.G.mods.wtype,'tome');
});
test('化形取消已蓄力的射击和近战残留，按 R 选择备武后恢复原来的工具',()=>{
  const g=play();
  g.soulHunt('needle').earned=true;g.startSwing(1);g.P.focus=.9;
  g.changeForm('needle');assert.equal(g.P.swing,null);assert.equal(g.P.focus,null);
  g.P.swingCd=0;g.tickHand(.03,true);g.tickHand(.03,false);
  assert.equal(g.bullets.length,3);
  g.weaponWheel(true);g.weaponWheel(false);g.switchHand(1);
  assert.equal(g.activeForm(),null);assert.equal(g.G.mods.wtype,'pick');
  assert.equal(g.P.formMotion,null);
});
test('洞室岩层占多数，洞口可落脚但洞室不全相通，开掘和重载维持洞壁编号',()=>{
  const g=play();
  for(const seed of [3,22,7261]){
    land(g,'cave',seed);
    let total=0,blocked=0;
    for(let x=-1050;x<1750;x+=33)for(let y=-1050;y<1750;y+=33){
      if(g.hitWall(x,y,1))blocked++;total++;
    }
    assert.ok(blocked/total>.51,seed+' '+blocked/total);
    for(const p of g.realmPassages){
      assert.ok(!g.hitWall(p.x,p.y,g.P.r));
    }
    assert.ok(g.nodes.some(n=>n.buried));
    for(const n of g.nodes)assert.equal(g.hitWall(n.x,n.y,8),!!n.buried);
    assert.ok(Object.values(g.chunks).some(c=>g.NAV.dist[g.navCell(c.cx*720+360,c.cy*720+360)]===g.NAV_INF));
    const w=g.walls.find(w=>w.strata&&w.cx===0&&w.cy===0&&w.r>47&&w.maxHp===6);
    assert.ok(w);
    g.META.equip.blade='hammer1';g.computeMods();
    Object.assign(g.P,{x:w.x-w.r-16,y:w.y,aim:0});
    const hit=()=>{g.startSwing(1);g.updateSwing(.2)};
    const key='0,0:'+w.idx;
    const pieces=()=>g.genChunk(0,0).walls.filter(piece=>piece.key===key);
    hit();
    assert.ok(pieces().some(p=>p.hp===4));
    assert.ok(pieces().every(p=>!p.dead));
    const state=JSON.parse(JSON.stringify(g.snapshot()));
    g.loadRealmTerrain(state);
    assert.ok(pieces().some(p=>p.hp===4));
    hit();hit();
    assert.ok(pieces().some(p=>p.dead)&&pieces().some(p=>p.hp===6));
    const dead=pieces().filter(p=>p.dead).map(p=>p.chip);
    g.loadRealmTerrain(g.snapshot());
    assert.deepEqual(pieces().filter(p=>p.dead).map(p=>p.chip),dead);
    g.P.x=360;g.P.y=360;g.navUpdate(.1);
    const pos=g.bossArrival('clocklord',225);
    assert.ok(pos&&!g.hitWall(pos.x,pos.y,g.BOSSDEF.clocklord.r));
  }
});
test('空岛以轮廓判断飞行，云海没有浮空障碍，地图重载后落点和祭坛仍在岛上',()=>{
  const g=play();
  for(const seed of [1,19,7261]){
    land(g,'sky',seed);
    assert.ok(g.overCloud(0,0));assert.ok(!g.overCloud(100,100,10));
    for(const s of [...g.realmPassages,...g.altars,...g.chests]){
      assert.ok(!g.overCloud(s.x,s.y,24));
    }
    for(const w of g.walls){
      const {x,y}=g.obCenter(w);
      assert.ok(!g.overCloud(x,y));
    }
    const p=g.realmPassages[0];
    g.P.x=p.x;g.P.y=p.y;g.resetFlight();
    g.tickFlight(.4);assert.equal(g.P.flight.energy,100);
    const saved=g.snapshot();g.loadRealmTerrain(saved);
    assert.ok(!g.overCloud(p.x,p.y,g.P.r));
    g.render();g.openMap();g.render();g.closeMap();
  }
});

test('各境洞层挖掘和建筑独立，云根洞口的绳索只回地表',()=>{
  const store={};
  let g=launchScene(store);
  g.createHero('栖','storm');g.enterMountain(0,'晚山');
  const move=id=>{
    const door=g.realmPassages.find(p=>p.target===id);
    assert.ok(door,g.realmId+' 到 '+id);
    g.enterPassage(door);assert.equal(g.realmId,id);
  };
  for(const id of ['ash','tide','sky']){
    g.builds.push({type:id==='sky'?'skyvine':'portal_'+id,x:252,y:400});g.rebuildSolids();
    if(id==='sky'){
      const wind=g.routeAt(0,0,'sky');g.realmPassages.unshift(wind);
    }
    move(id);move('cave');
    assert.equal(g.caveFrom,id);
    assert.equal(g.builds.length,0);
    assert.ok(!g.hitWall(g.P.x,g.P.y,g.P.r));
    g.builds.push({type:'bench',x:396,y:390});
    g.toTitle();g=launchScene(store);g.heroPrimaryAction();
    assert.equal(g.caveFrom,id);assert.equal(g.builds.length,1);
    if(id!=='sky')move(id);else assert.ok(!g.realmPassages.some(p=>p.target==='sky'));
    move('surface');
    if(id!=='sky')assert.equal(g.P.x,252);
  }
  move('cave');assert.equal(g.caveFrom,'surface');assert.equal(g.builds.length,0);
});
function visit(g,lock,hidden=false){
  let spot;
  for(let i=0;i<36;i++){
    const door=g.vaultLanding(lock);
    assert.ok(door);
    const c=g.genChunk(Math.floor(door.x/g.CHUNK),Math.floor(door.y/g.CHUNK));
    if(!hidden||c.chest.seal.hiddenKing){spot=c;break}
    g.openedKeys[c.chest.ruinKey]=1;
  }
  const seal=spot.chest.seal;
  Object.assign(g.P,seal.entry);g.syncWorld(true);g.navUpdate(0);
  assert.ok(seal.inline&&!g.hitWall(g.P.x,g.P.y,g.P.r));
  assert.equal(g.realmId,'surface');
  return seal;
}
function press(g,p){
  g.P.x=p.x;g.P.y=p.y;
  const t=g.interactTarget();assert.equal(t.o,p);
  g.interactLabel(t);g.doInteract(t);
}
test('千扉宫所有机关及十二箱连通，墙不可破，嵌套首领殿打赢后可原路退出',()=>{
  const g=play();g.G.killedBosses={wolfking:1};
  g.loadRealmTerrain({v:2,ob:3,seed:7261,g:{kb:{wolfking:1}}});
  const seal=visit(g,'千扉宫',true),a=seal.arena;
  const c=g.chunks[seal.key.split(':')[0]];
  assert.equal(c.extraChests.length,12);
  for(const w of c.walls.filter(w=>!w.dead)){g.hurtObstacle(w,1e7,w.x,w.y,true);assert.ok(!w.dead&&w.solidSeal)}
  g.render();g.openMap();g.render();g.closeMap();
  const chest=c.extraChests[0];
  press(g,chest);assert.ok(chest.items.length);g.closeChest();
  for(const b of seal.buttons)press(g,b);
  assert.equal(g.sealStage(seal),3);
  press(g,a.summon);assert.equal(g.G.arena,a);
  assert.equal(g.enemies.filter(e=>e.guardKey).length,9);
  assert.ok(g.walls.includes(a.gate));
  g.update(.02);g.render();assert.equal(g.G.arena,a);
  g.killEnemy(g.enemies.find(e=>e.sealedKing));assert.ok(!g.G.arena);
  assert.ok(!g.walls.includes(a.gate)&&a.won);
  assert.ok(g.chests.includes(chest));
  const coins=g.META.coins;press(g,chest);assert.equal(g.META.coins,coins);
});
test('召唤前能离殿，战斗中禁止传送和读档逃脱，死亡清除首领且不记胜利',()=>{
  const store={};
  let g=launchScene(store);
  g.createHero('星','storm');g.enterMountain(0,'赤山');
  g.loadRealmTerrain({v:2,ob:3,seed:7261});
  const seal=visit(g,'封王殿'),a=seal.arena;
  assert.ok(a.gate.dead&&!g.G.arena);
  press(g,a.summon);
  assert.ok(g.hasBoss());g.teleportTo({x:360,y:360});assert.equal(g.P.x,a.summon.x);
  g.toTitle();g=launchScene(store);g.heroPrimaryAction();
  assert.ok(g.G.arena&&g.hasBoss()&&g.walls.includes(g.G.arena.gate));
  assert.equal(g.P.x,a.summon.x);
  g.die();assert.ok(!g.hasBoss());assert.equal(g.G.bossKills,0);g.respawn();
  assert.ok(!g.G.arena);assert.ok(!g.hitWall(g.P.x,g.P.y,g.P.r));
});
test('两条准线与弩、法术书的初始弹道一致，三箭也随蓄力收窄',()=>{
  const g=play();g.input.hasMouse=true;
  for(const id of ['volley','woodbow','glacier','thunderbook']){
    g.META.equip.blade=id;g.computeMods();
    let last=1;
    for(const focus of [0,.6,1.05]){
      Object.assign(g.P,{aim:1.7,focus,mp:100,swingCd:0});g.drawAimLines();g.shootHand();
      const span=g.shotSpread(focus);assert.ok(span<last);last=span;
      assert.equal(g.bullets.length,id==='volley'?3:1);
      for(const b of g.bullets)assert.ok(Math.abs(Math.atan2(b.vy,b.vx)-g.P.aim)<=span+1e-7);
      g.bullets.length=0;
    }
  }
});
test('首领冲撞先锁方向，冲过原位置，提示不跟随人物',()=>{
  const g=play();g.walls.length=g.solids.length=0;g.rebuildSolids();
  const e=g.spawnBoss('giant',390,360);
  g.P.x=610;g.P.y=360;e.rushCd=0;
  g.bossAI(e,.01,220,1,0,1,0,e.speed);assert.ok(e.rush);g.danger(e);
  g.P.y=530;
  for(let i=0;i<65&&e.rush;i++)g.bossAI(e,.02,300,1,0,1,0,e.speed);
  assert.ok(e.x>610&&e.y===360);
  g.toast('测试');g.drawNotices();
  assert.ok(!g.texts.some(t=>t.txt==='测试'));
});

test('矿物硬度、武器特性和首领重复经验分别结算',()=>{
  const g=play();land(g,'cave');
  g.META.equip.blade='hammer1';g.computeMods();
  const ore=g.makeChunkNode('han',300,300);
  g.nodes.push(ore);
  for(let i=0;i<4;i++)g.hitNode(ore,0);
  assert.ok(!ore.dead);g.hitNode(ore,0);g.hitNode(ore,0);assert.ok(ore.dead);
  const e=g.spawnEnemy('dog',g.P.x+45,g.P.y);e.hp=e.maxHp=500;
  for(const blade of ['axe2','sword_han','sword_yin']){
    g.META.equip.blade=blade;g.computeMods();g.P.mp=0;g.P.aim=0;
    g.startSwing(1);g.updateSwing(.2);
  }
  assert.ok(e.bleedT>0&&e.slowT>0&&g.P.mp===5);
  const gains=[];g.gainXp=n=>gains.push(n);
  for(let i=0;i<2;i++)g.killEnemy(g.spawnBoss('giant',320,400));
  assert.equal(gains.length,2);assert.ok(gains[1]<gains[0]);
});

test('千扉宫保留机关和剩余物品，门闩只能从厅内开，青印可双向传送',()=>{
  const g=play(),s=visit(g,'千扉宫'),chunk=g.chunks[s.key.split(':')[0]];
  assert.ok(s.latches.length>=2);
  for(const d of s.latches){
    const inside={x:d.x+d.nx*23,y:d.y+d.ny*23},outside={x:d.x-d.nx*23,y:d.y-d.ny*23};
    Object.assign(g.P,outside);
    const target=g.interactTarget();
    assert.equal(target.o.latch,d);
    g.doInteract(target);assert.ok(g.walls.includes(target.o.wall)&&!g.canSee(inside.x,inside.y));
    Object.assign(g.P,inside);g.doInteract(g.interactTarget());
    assert.ok(!g.walls.includes(target.o.wall)&&g.canSee(outside.x,outside.y));
  }
  const [a,b]=s.pads;press(g,a);assert.equal(g.interactTarget().o,b);
  press(g,b);assert.equal(g.P.y,b.y);
  g.G.t+=.7;press(g,b);assert.equal(g.interactTarget().o,a);
  press(g,s.buttons[0]);assert.equal(g.litButtons(s),1);
  const chest=chunk.extraChests[0];press(g,chest);assert.ok(g.moveChestStack(false,0,1));
  const rest=JSON.stringify(chest.items),coins=g.META.coins;
  g.closeChest();g.loadRealmTerrain(g.snapshot());
  const reloaded=g.chests.find(c=>c.ruinKey===chest.ruinKey);
  assert.equal(g.litButtons(g.chests.find(c=>c.seal?.key===s.key).seal),1);
  assert.equal(reloaded.x,chest.x);press(g,reloaded);assert.equal(JSON.stringify(reloaded.items),rest);
  assert.equal(g.META.coins,coins);
});

test('不同山图的千扉宫均可从南门步行到所有目标，无需开闩或传送',()=>{
  const g=play(),layouts=new Set();
  for(const seed of [1,420,825,1317,1912,2256,2731,3203,3852]){
    g.loadRealmTerrain({v:2,ob:3,seed});
    const r=visit(g,'千扉宫'),c=g.chunks[r.key.split(':')[0]];
    layouts.add(c.walls.map(w=>[w.x-c.ruinRect.x,w.y-c.ruinRect.y]).join());
    assert.ok(g.canSee(r.pads[0].x,r.pads[0].y));
    const points=[r.entry,...r.pads,c.chest,...c.extraChests,...r.buttons,...r.traps];
    if(r.arena)points.push(r.arena.summon);
    assert.equal(new Set(points.map(p=>p.x+','+p.y)).size,points.length);
    const seen=new Set(),queue=[r.entry];
    while(queue.length){
      const {x,y}=queue.pop(),key=x+','+y;
      if(seen.has(key))continue;
      seen.add(key);
      for(const [dx,dy] of [[64,0],[-64,0],[0,64],[0,-64]]){
        if(!g.ptInRect(x+dx,y+dy,c.ruinRect,0)||g.hitWall(x+dx/2,y+dy/2,g.P.r))continue;
        queue.push({x:x+dx,y:y+dy});
      }
    }
    for(const p of points)assert.ok(seen.has(p.x+','+p.y)&&!g.hitWall(p.x,p.y,g.P.r));
  }
  assert.equal(layouts.size,9);
});

test('被移出封王殿时立即撤掉首领和门闩，战绩与宝箱不解锁，可再次开战',()=>{
  const g=play();
  g.loadRealmTerrain({v:2,ob:3,seed:7261});
  const a=visit(g,'封王殿').arena;
  press(g,a.summon);
  assert.ok(g.G.arena&&g.hasBoss());
  g.P.x=a.rect.x+a.rect.w+21;g.update(.01);
  assert.ok(!g.hasBoss()&&!g.G.arena&&!a.won&&!g.bossDone[a.key+':won']);
  assert.ok(a.gate.dead&&!g.walls.includes(a.gate));
  assert.equal(g.G.bossKills,0);assert.equal(g.arenaRecord(),undefined);
  press(g,a.summon);assert.ok(g.hasBoss()&&g.G.arena===a);
});
