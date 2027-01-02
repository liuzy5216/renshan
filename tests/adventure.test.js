import test from 'node:test';
import assert from 'node:assert/strict';
import { launchScene } from './launch.js';

function play(store={}){
  const g=launchScene(store);
  g.createHero('青岚','gale');
  g.enterMountain(0,'松台');
  g.loadRealmTerrain({v:2,ob:3,seed:7261});
  g.G.campGrace=false;
  g.enemies.length=0;
  return g;
}
function reload(store){
  const g=launchScene(store);
  g.heroPrimaryAction();
  return g;
}
function full(g){
  g.META.bag=[];
  for(const id of Object.keys(g.ITEMS).filter(id=>id!=='gem'&&id!=='trace_dog'&&id!=='armor_cloud').slice(0,g.bagCap()))g.bagAdd(id,1);
  assert.equal(g.META.bag.length,g.bagCap());
}
function arena(){
  const g=play();
  g.G.dayTime=110;
  g.P.invuln=99;
  g.walls.length=0;
  g.rebuildSolids();g.navUpdate(.01);
  return g;
}
test('体力只在云隙消耗，半空存档不补满，耗尽坠地、损失四分之一生命，伤害可致死',()=>{
  const store={},g=play(store);
  assert.equal(g.$('flightMeter').hidden,true);
  g.enterPassage(g.realmPassages.find(p=>p.target==='sky'));
  assert.equal(g.$('flightMeter').hidden,false);
  Object.assign(g.P,{x:100,y:100});g.resetFlight();
  g.P.x=0;g.tickFlight(2);g.saveNow();
  const h=reload(store);
  assert.equal(h.realmId,'sky');assert.equal(h.P.flight.energy,52);
  const hp=h.P.hp;
  h.tickFlight(2.3);assert.equal(h.G.state,'traversing');
  h.tickPassage(.7);
  assert.equal(h.realmId,'surface');assert.equal(h.P.hp,hp-Math.ceil(h.P.maxHp/4));
  assert.ok(Math.hypot(h.P.x,h.P.y-100)<180&&!h.hitWall(h.P.x,h.P.y,h.P.r));
  assert.equal(reload(store).realmId,'surface');
  const sv=h.selectRealmSave(h.snapshot(),'sky');
  h.initRealms(sv);h.loadRealmTerrain(sv);
  h.META.equip.armor='armor_cloud';h.computeMods();
  h.P.x=0;h.P.y=100;h.resetFlight();h.tickFlight(1);assert.equal(h.P.flight.energy,84);
  h.P.hp=2;h.tickFlight(6);h.tickPassage(.7);assert.equal(h.G.state,'dead');
  h.respawn();assert.equal(h.realmId,'surface');assert.equal(h.P.x,h.START.x);
});
test('双印前只能乘气流，之后首粒藤种必掉，持久种植后每次随机登岛并原路返回',()=>{
  const store={},g=play(store);
  assert.ok(!g.realmPassages.some(p=>p.vine));
  assert.equal(g.buildOkAt('skyvine',412,360),false);
  g.enterPassage(g.realmPassages.find(p=>p.target==='sky'));
  g.skySeedReward({type:'boss',x:g.P.x,y:g.P.y});
  assert.equal(g.drops.length,0);
  g.G.killedBosses={wolfking:1,jiao:1,frost:1,flame:1};
  g.killEnemy(g.spawnEnemy('kite',g.P.x,g.P.y));
  g.updateDrops(.016);
  assert.equal(g.bagCount('skyvine'),1);
  assert.equal(g.placeBuild('skyvine',g.P.x+90,g.P.y),false);
  g.enterPassage(g.interactTarget().o);
  const spot=[52,76,120,-52,-76,-120].find(d=>g.buildOkAt('skyvine',g.P.x+d,g.P.y));
  assert.ok(spot);
  assert.ok(g.placeBuild('skyvine',g.P.x+spot,g.P.y));
  const h=reload(store);
  assert.equal(h.bagCount('skyvine'),0);
  let last;
  for(let i=0;i<5;i++){
    const vine=h.realmPassages.find(v=>v.vine);
    assert.ok(vine);
    h.P.x=vine.x;h.P.y=vine.y;
    h.doInteract(h.interactTarget());h.tickPassage(1.2);
    assert.equal(h.realmId,'sky');
    assert.ok(!h.overCloud(h.P.x,h.P.y,h.P.r));
    const here=[h.P.x,h.P.y];
    assert.notDeepEqual(here,last);last=here;
    h.enterPassage(h.interactTarget().o);
    assert.equal(h.realmId,'surface');
    assert.deepEqual([h.P.x,h.P.y],[vine.x,vine.y]);
  }
});
test('行囊满时散落物停在原处，同类仍可捡，腾出格子要走回去捡',()=>{
  const g=play();full(g);
  const {id,n}=g.META.bag[1],{x,y}=g.P;
  g.spawnDrop(x+120,y,'gem',2,15,{home:true,exact:true});
  g.spawnDrop(x,y,id,1,10,{exact:true});
  for(let i=0;i<60;i++)g.updateDrops(.02);
  assert.equal(g.bagCount(id),n+1);
  assert.equal(g.drops.length,1);assert.ok(g.drops[0].parked);
  g.META.bag.pop();g.updateDrops(.2);
  assert.deepEqual([g.drops[0].x,g.drops[0].y],[x+120,y]);
  g.P.x+=90;g.updateDrops(.06);g.updateDrops(.05);
  assert.equal(g.bagCount('gem'),2);
});
test('满包时专属掉落在原处且图鉴可领，事后拾取不会重复记数',()=>{
  const g=play();full(g);
  g.dropTrophy(g.P,'trace_dog');g.updateDrops(.3);g.updateDrops(.3);
  assert.equal(g.soulHunt('dog').loot,1);assert.equal(g.drops.length,1);
  g.META.bag.pop();g.updateDrops(.05);
  assert.equal(g.soulHunt('dog').loot,1);assert.equal(g.bagCount('trace_dog'),1);
  assert.equal(g.claimTrophy('trace_dog'),false);
});
test('机关遗迹南门可达、封石抗拆，踏错重置，读档保留顺序、开门状态和唯一奖励',()=>{
  const store={},g=play(store);
  g.bagAdd('secret_scroll',1);g.useItem('secret_scroll');
  const c=g.genChunk(Math.floor(g.P.x/g.CHUNK),Math.floor(g.P.y/g.CHUNK));
  assert.ok(c.vault&&c.ruinRect.w>=450&&c.ruinRect.h>=360);
  assert.ok(!g.hitWall(g.P.x,g.P.y,g.P.r));
  const chest=c.chest,s=chest.seal;
  for(const w of c.walls.filter(w=>w.solidSeal)){
    g.hurtObstacle(w,1e6,w.x,w.y,true);
    assert.ok(!w.dead);
  }
  g.openRuinChest(chest);assert.equal(g.G.state,'playing');
  function press(game,seal,ch){
    const p=seal.plates.find(p=>p.ch===ch);
    game.P.x=p.x;game.P.y=p.y;
    assert.equal(game.interactTarget().kind,'plate');
    game.doInteract(game.interactTarget());
  }
  press(g,s,s.order[0]);press(g,s,s.order[2]);assert.equal(g.sealStage(s),0);
  press(g,s,s.order[0]);
  const h=reload(store),other=h.genChunk(c.cx,c.cy).chest;
  assert.equal(h.sealStage(other.seal),1);
  assert.equal(other.seal.order,s.order);
  for(const ch of s.order.slice(1))press(h,other.seal,ch);
  assert.ok(!h.walls.includes(other.seal.door));
  if(other.lair){
    h.openRuinChest(other);assert.equal(h.G.state,'playing');
    other.lair.state='done';h.bossDone[other.lair.key]=1;
  }
  h.P.x=other.x;h.P.y=other.y;h.openRuinChest(other);
  assert.equal(h.META.coins,48);
  assert.ok(other.items.some(o=>h.ITEMS[o.id].kind==='gear'));
  h.closeChest();h.saveNow();
  const r=reload(store),opened=r.genChunk(c.cx,c.cy).chest;
  assert.ok(opened.seal.door.dead);
  r.openRuinChest(opened);assert.equal(r.META.coins,48);
});
test('已探过的旧山块保留原遗迹尺寸与可拆墙',()=>{
  const g=play(),door=g.vaultLanding();
  const cx=Math.floor(door.x/g.CHUNK),cy=Math.floor(door.y/g.CHUNK);
  g.loadRealmTerrain({seed:7261,ob:3,v:2,vis:[cx+','+cy],p:[door.x,door.y]});
  const c=g.genChunk(cx,cy);
  assert.ok(c.ruinRect.w<400&&!c.vault&&!c.chest.seal);
  assert.ok(!c.walls.some(w=>w.solidSeal));
});
test('山钱跟随人物，击杀只结算一次，可买卖行囊物品，满包不扣钱',()=>{
  const store={},g=play(store);
  const e=g.spawnEnemy('dog',400,360);
  g.killEnemy(e);g.killEnemy(e);
  assert.equal(g.META.coins,g.enemyCoins(e));
  g.META.bag=[];g.bagAdd('mu',3);g.earnCoins(200);
  g.openNpcModal(g.NPCS.find(n=>n.id==='merchant'));
  const start=g.META.coins;
  assert.ok(g.tradeAtMarket('mu',true));
  assert.equal(g.bagCount('mu'),2);assert.equal(g.META.coins,start+1);
  full(g);assert.equal(g.tradeAtMarket('buy_armor_cloud'),false);
  assert.equal(g.META.coins,start+1);
  g.META.bag.pop();
  assert.ok(g.tradeAtMarket('buy_armor_cloud'));
  const h=reload(store);
  assert.equal(h.META.coins,start+1-94);
  assert.equal(h.bagCount('armor_cloud'),1);
  assert.ok(h.equipItem('armor_cloud'));assert.ok(h.G.mods.soar);
  h.openNpcModal(h.NPCS.find(n=>n.id==='merchant'));
  assert.equal(h.tradeAtMarket('armor_cloud',true),false);
  h.META.coins=0;assert.equal(h.tradeAtMarket('t_pill'),false);
});
test('追踪分裂箭两侧各偏一度，飞行总偏角不超过五度，敌弹仍可追转',()=>{
  const g=arena(),aim=Math.PI-.01;
  g.codex().equipped='cthulhu';g.soulHunt('cthulhu').earned=true;
  g.spawnEnemy('dog',g.P.x-120,g.P.y-128);
  g.spawnBlade(aim,20);
  const drift=b=>Math.abs(g.normAng(Math.atan2(b.vy,b.vx)-aim))*180/Math.PI;
  assert.equal(g.bullets.length,2);
  for(const b of g.bullets)assert.ok(Math.abs(drift(b)-1)<1e-6);
  g.fireProjectile({x:g.P.x,y:g.P.y+200},0,100,{foe:true,homing:2,r:4,life:2});
  for(let i=0;i<30;i++){
    g.updateBullets(1/60);
    for(const b of g.bullets.slice(0,2))assert.ok(drift(b)<=5.00001);
  }
  assert.ok(drift(g.bullets[0])>1.5);
  assert.ok(Math.abs(g.bullets[2].vy)>35);
});
test('冲锋锁定原方向并穿过原位置，低血近战怪只撤一次，追上可打断回血',()=>{
  const g=arena();
  const boar=g.spawnEnemy('boar',g.P.x-190,g.P.y);
  boar.cd=0;g.updateEnemies(.01);assert.equal(boar.mode,'wind');
  g.P.y+=100;
  for(let i=0;i<125&&boar.mode!=='walk';i++)g.updateEnemies(.01);
  assert.ok(boar.x>g.P.x+65&&Math.abs(boar.y-g.P.y+100)<1);
  g.enemies.length=0;
  const wolf=g.spawnEnemy('wolf',g.P.x+82,g.P.y);
  const initial=wolf.hp=wolf.maxHp*.25;
  for(let i=0;i<80;i++)g.updateEnemies(.01);
  assert.ok(wolf.retreated&&wolf.x>g.P.x+220);
  assert.ok(wolf.hp>initial&&wolf.hp<initial+wolf.maxHp*.04);
  g.P.x=wolf.x-55;
  g.updateEnemies(.01);assert.equal(wolf.retreat,null);
  const after=wolf.hp;g.updateEnemies(.01);
  assert.equal(wolf.hp,after);assert.ok(!wolf.retreat);
});
test('矿脉有不同的晶面轮廓，受损、散落都可绘制',()=>{
  const g=play(),outlines=new Set();
  g.nodes.length=0;
  for(const t of ['shi','tie','tong','yin','jin','yu','han','shui']){
    const path=[];g.ctx.lineTo=(x,y)=>path.push([x,y]);
    const n=g.makeChunkNode(t,400,360);g.nodes[0]=n;
    g.drawNodes(0);outlines.add(JSON.stringify(path));
    n.hp=1;g.drawNodes(0);g.spawnDrop(n.x,n.y,t,2);
  }
  g.drawDrops();
  assert.ok(outlines.size>=3);
});
test('五境的机关遗迹南门与石印可达，不能闪身穿门或在宝室里偷放传送阵',()=>{
  const g=play();
  for(const realm of ['surface','sky','cave','ash','tide']){
    const sv=g.selectRealmSave(g.snapshot(),realm);
    g.initRealms(sv);g.loadRealmTerrain(sv);
    const landing=g.vaultLanding();
    assert.ok(landing,realm);
    g.P.x=landing.x;g.P.y=landing.y;g.syncWorld(true);
    const c=g.chunks[Math.floor(g.P.x/g.CHUNK)+','+Math.floor(g.P.y/g.CHUNK)];
    const s=c.chest.seal;
    for(const p of s.plates)assert.ok(!g.hitWall(p.x,p.y,g.P.r));
    for(let y=landing.y;y>=s.plates[1].y;y-=8)assert.ok(!g.hitWall(landing.x,y,g.P.r));
    assert.equal(g.buildOkAt('gate',c.chest.x,c.chest.y),false);
    const edge=s.door.y+s.door.h+g.P.r;
    Object.assign(g.P,{x:c.chest.x,y:edge,dvx:0,dvy:-1600,dashT:.17});
    g.updatePlayer(.05);
    assert.ok(g.P.y>=edge-.01);
    for(const ch of s.order){
      const p=s.plates.find(p=>p.ch===ch);
      g.P.x=p.x;g.P.y=p.y;g.activatePlate(s,p);
    }
    assert.ok(!g.hitWall(c.chest.x,s.door.y,g.P.r));
    g.P.x=c.chest.x;g.P.y=c.chest.y;
    if(c.lair)c.lair.state='done';
    if(realm==='sky')g.G.killedBosses={wolfking:1,jiao:1,frost:1,flame:1};
    g.openRuinChest(c.chest);
    assert.equal(c.chest.items.some(i=>i.id==='skyvine'),realm==='sky');
    g.closeChest();
  }
});
test('十八种商品均能购买，装备可穿戴，转卖低于标价，山钱不跨人物',()=>{
  const g=play(),merchant=g.NPCS.find(n=>n.id==='merchant');
  const offers=merchant.trades.filter(t=>t.id.startsWith('buy_'));
  assert.equal(offers.length,18);
  g.earnCoins(3000);
  for(const offer of offers){
    g.openNpcModal(merchant);
    assert.ok(g.salePrice(offer.out)>0&&g.salePrice(offer.out)<offer.price);
    assert.ok(g.tradeAtMarket(offer.id));
    g.closeNpcModal();
    assert.ok(g.bagCount(offer.out));
    if(g.ITEMS[offer.out].kind==='gear')assert.ok(g.equipItem(offer.out));
    assert.ok(Number.isFinite(g.G.mods.dmg)&&g.G.mods.dmg>0);
  }
  const purse=g.META.coins;
  g.toTitle();g.enterMountain(1,'霜台');
  assert.equal(g.META.coins,purse);
  g.toTitle();g.createHero('青荷','storm');
  assert.equal(g.META.coins,0);
});
