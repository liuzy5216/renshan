import test from 'node:test';
import assert from 'node:assert/strict';
import {runInContext} from 'node:vm';
import {launchScene} from './launch.js';

function play(role='storm',store={}){
  const g=launchScene(store);
  g.createHero('鹿鸣',role);
  g.enterMountain(0,'归山');
  g.loadRealmTerrain({v:2,ob:3,seed:7261});
  g.enemies.length=0;
  return g;
}
function give(g,cost){
  for(const [id,n] of Object.entries(cost))assert.ok(g.bagAdd(id,n),id);
}

test('智慧门槛先于扣料，首次、重复制作与读图分别计入，机械人物先天领悟',()=>{
  const g=play(),bow=g.RECIPES.find(r=>r.out==='woodbow');
  assert.equal(g.wisdom(),0);
  give(g,bow.cost);
  assert.equal(g.craft(bow.id),false);
  assert.ok(g.bagHas(bow.cost));
  give(g,{mu:4,shi:2,plan:1});
  const recipe=g.RECIPES.find(r=>r.out==='pick');
  g.craft(recipe.id);assert.equal(g.wisdom(),2);
  g.craft(recipe.id);assert.equal(g.wisdom(),3);
  g.useItem('plan');assert.equal(g.wisdom(),6);
  assert.ok(g.researchTech('craft4'));
  g.craft(bow.id);assert.equal(g.bagCount('woodbow'),1);
  g.renderTech();assert.match(g.$('techPane').innerHTML,/折径杖/);
  assert.equal(play('gearborn').wisdom(),6);
  assert.equal(play('porcelain').wisdom(),10);
});

test('器灵归还一次，三武轮换保存，错用工具破岩伤害受限',()=>{
  const store={},g=play('forge',store);
  const m=g.heroMeta({pets:[{item:'blade1'}],eqv:2});
  g.upgradeKit(m);assert.equal(m.bag.find(s=>s.id==='blade1').n,1);
  assert.deepEqual([...g.kit()],[null,'pick','hatchet']);
  g.weaponWheel(true);assert.equal(g.G.state,'wheel');g.render();g.weaponWheel(false);
  const w={k:'cavewall',hp:100,x:0,y:0};
  g.hurtObstacle(w,2000,0,0,true);assert.equal(w.hp,98);
  g.switchHand(1);assert.equal(g.G.mods.wtype,'pick');
  g.hurtObstacle(w,4,0,0,true);assert.ok(w.hp<60);
  give(g,{fold:1});g.stowWeapon('fold',2);
  g.toTitle();const reload=launchScene(store);reload.heroPrimaryAction();
  assert.deepEqual([...reload.kit()],['pick',null,'fold']);
});

test('远程蓄力收紧，寒霜消耗法力，折径只位移，爆罐有引信',()=>{
  const g=play();
  give(g,{woodbow:1,glacier:1,fold:1,bomb:1,flask:1});
  g.P.aim=0;g.P.swingCd=0;
  runInContext('Math.random=()=>.98',g);
  assert.ok(g.equipItem('woodbow'));
  g.tickHand(.01,true);g.tickHand(.01,false);
  const quick=g.bullets.pop();
  g.P.swingCd=0;g.tickHand(1.1,true);g.tickHand(.01,false);
  const slow=g.bullets.pop();
  assert.ok(Math.abs(slow.vy)<Math.abs(quick.vy)*.1);
  g.P.swingCd=0;g.equipItem('glacier');
  const before=g.P.mp;g.shootHand();assert.equal(g.P.mp,before-14);
  g.render();g.bullets.length=0;g.P.mp=3;g.P.swingCd=0;
  g.shootHand();assert.equal(g.bullets.length,0);
  g.useItem('flask');assert.equal(g.P.mp,58);
  const start=g.P.x;
  g.equipItem('fold');g.shootHand();
  assert.ok(g.P.x>start);assert.equal(g.bullets.length,0);assert.equal(g.P.mp,32);
  g.useItem('bomb');g.tickBombs(.3);assert.equal(g.G.bombs.length,1);g.render();
  g.tickBombs(.7);assert.equal(g.G.bombs.length,0);g.update(.02);g.render();
});

test('引魄铃控制稀有掉落，图鉴领取不占格，装备后所有怪物可绘制',()=>{
  const g=play();
  runInContext('Math.random=()=>.03',g);
  g.trySoulDrop(g.P,'wolf');assert.ok(!g.codex().pending.spirit_wolf);
  give(g,{catcher:1});assert.ok(g.equipItem('catcher'));
  g.META.bag=Array.from({length:g.bagCap()},()=>({id:'mu',n:1}));
  g.trySoulDrop(g.P,'wolf');g.trySoulDrop(g.P,'wolf');
  assert.equal(g.codex().pending.spirit_wolf.n,1);
  assert.ok(g.claimTrophy('spirit_wolf'));assert.ok(g.soulHunt('wolf').earned);
  runInContext('Math.random=()=>.1',g);
  g.trySoulDrop(g.P,'dog');assert.ok(!g.codex().pending.spirit_dog);
  g.trySoulDrop(g.P,'wolfking');assert.equal(g.codex().pending.spirit_wolfking.n,1);
  for(const id of runInContext('codexIds',g))g.drawForm(id);
  for(const id of Object.keys(g.ITEMS))assert.equal(g.itemPicture(id).tile.width,88,id);
  g.codex().equipped='wolf';g.render();
});

test('建房材料仅扣一次，自动选址并回血，召唤与骑乘互相替换',()=>{
  const g=play();g.G.kills=3;
  const n=g.NPCS.find(n=>n.id==='builder');assert.ok(g.residentHere(n));
  give(g,n.trades[0].cost);
  g.openNpcModal(n);assert.ok(g.doNpcTrade('build_lodge'));
  const b=g.builds.find(b=>b.type==='lodge');assert.ok(b);
  assert.equal(g.bagCount('mu'),0);
  g.P.x=b.x;g.P.y=b.y+45;g.P.hp-=10;
  const hp=g.P.hp;g.updateBuilds(1);assert.equal(g.P.hp,hp+5);
  give(g,n.trades[0].cost);g.openNpcModal(n);assert.equal(g.doNpcTrade('build_lodge'),false);
  assert.equal(g.bagCount('mu'),16);g.closeNpcModal();
  give(g,{birdcall:1,stagcall:1});const speed=g.G.mods.speed;
  g.spawnEnemy('boar',g.P.x+130,g.P.y);g.equipItem('birdcall');g.tickCompanion(.4);
  assert.ok(g.bullets.length);g.render();
  g.equipItem('stagcall');g.tickCompanion(.1);assert.ok(g.G.companion.mount);
  assert.ok(g.G.mods.speed>speed);assert.equal(g.bagCount('birdcall'),1);g.render();
  assert.ok(g.rollChestLoot(false).some(s=>['foxcall','stagcall'].includes(s.id)));
});

test('八种机械怪提供齿轮和仪器，持械者有对应武器',()=>{
  const g=play(),ids=runInContext('MACHINES',g);assert.equal(ids.length,8);
  runInContext('Math.random=()=>.02',g);
  for(const id of ids){
    const e=g.spawnEnemy(id,g.P.x+156,g.P.y);g.drops.length=0;
    g.frontierDrop(e);const out=g.drops.map(d=>d.type);
    assert.ok(out.includes('precision')&&out.includes('cog'));
    if(e.carried)assert.ok(out.includes(e.carried));g.render();
  }
});

test('三才地宫在原山图步行进出、续解，存档记录真实位置',()=>{
  const g=play(),point=g.vaultLanding('入地宫');
  const room=g.genChunk(Math.floor(point.x/720),Math.floor(point.y/720));
  const seal=room.chest.seal;
  const go=p=>{g.P.x=p.x;g.P.y=p.y;g.syncWorld(true);g.doInteract(g.interactTarget())};
  go(seal.buttons[1]);g.update(.02);g.render();
  g.openMap();g.render();g.closeMap();
  assert.ok(!g.buildOkAt('bench',g.P.x,g.P.y));
  assert.equal(g.snapshot().p[0],Math.round(seal.buttons[1].x));
  go(point);assert.equal(g.sealStage(seal),0);assert.equal(g.litButtons(seal),1);
  go(seal.buttons[0]);go(seal.buttons[2]);go(point);
  assert.equal(g.sealStage(seal),3);assert.ok(!g.hitWall(point.x,point.y,g.P.r));g.render();
  g.loadRealmTerrain(g.snapshot());
  assert.equal(g.sealStage(g.chests.find(c=>c.seal?.key===seal.key).seal),3);
});

test('从制作到落成，传送门往返并在跨境存档后保留原门坐标',()=>{
  const store={};let g=play('porcelain',store);
  for(const id of ['craft4','craft10'])assert.ok(g.researchTech(id));
  for(const [realm,x] of [['ash',455],['tide',255]]){
    const id='portal_'+realm;
    const recipe=g.RECIPES.find(r=>r.out===id);
    give(g,recipe.cost);g.craft(recipe.id);
    assert.ok(g.placeBuild(id,x,360));g.render();
    const gate=g.realmPassages.find(p=>p.built&&p.target===realm);
    assert.ok(gate);g.enterPassage(gate);assert.equal(g.realmId,realm);
    g.toTitle();g=launchScene(store);g.heroPrimaryAction();
    assert.equal(g.realmId,realm);
    const back=g.realmPassages.find(p=>p.target==='surface'&&Math.hypot(g.P.x-p.x,g.P.y-p.y)<58);
    assert.ok(back);g.enterPassage(back);
    assert.equal(g.realmId,'surface');assert.equal(g.P.x,x);assert.equal(g.P.y,360);
    assert.ok(g.builds.some(b=>b.type===id));
  }
});
test('八十度照明随准星方向变动，主武器和备武滚轮可逆',()=>{
  const g=play();
  g.P.aim=0;const source={x:g.P.x+88,y:g.P.y};
  assert.ok(g.inSight(source));g.P.aim=Math.PI;assert.ok(!g.inSight(source));
  const kit=[...g.kit()];
  g.rotateHands(true);assert.deepEqual([...g.kit()],[kit[1],kit[2],kit[0]]);
  g.rotateHands(false);assert.deepEqual([...g.kit()],kit);
});
