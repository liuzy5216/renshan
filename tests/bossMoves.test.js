import test from 'node:test';
import assert from 'node:assert/strict';
import {runInContext} from 'node:vm';
import {launchScene} from './launch.js';

function battle(){
  const g=launchScene();
  g.createHero('霜川','gale');
  g.enterMountain(0,'照影');
  g.enemies.length=0;
  g.P.invuln=1e4;
  return g;
}

function tick(g,e,dt){
  g.bossAI(e,dt,210,-1,0,-1,0,0);
}
const myths=['asura_king','jormungandr','cthulhu'];

test('17 位首领的 20 招在对应刻度出现，预警锁定玩家原位置，狂暴后回血不降阶段',()=>{
  const g=battle(),names=new Set(),forms=new Set();
  for(const id in g.BOSSDEF){
    const limits=myths.includes(id)?[.65,.30]:[.5];
    for(const [i,hp] of limits.entries()){
      g.enemies.length=0;
      const e=g.spawnBoss(id,g.P.x+210,g.P.y);
      e.cd=e.cd2=e.cd3=e.shootCd=10;
      e.hp=e.maxHp*(hp+.01);
      tick(g,e,.01);
      assert.equal(g.bossStage(e),i+1);
      e.hp=e.maxHp*hp;
      tick(g,e,.35);
      assert.equal(e.pattern.phase,i+2,id);
      const cast=e.pattern;
      names.add(cast.move.name);
      forms.add(JSON.stringify(cast.move.zones));
      const first=Math.min(...cast.move.zones.map(z=>z.at));
      assert.ok(first>=.67&&first<=.99,cast.move.name);
      assert.ok(cast.move.zones.some(z=>g.insideBossZone(cast,z,g.P)),id);
      g.syncHUD();
      assert.equal(g.$('castName').textContent,cast.move.name);
      assert.equal(g.$('bossTicks').innerHTML.split('<i ').length-1,limits.length);
      assert.ok(g.bossMoveGuide(id).includes(cast.move.hint));
      g.danger(e);
      e.hp=e.maxHp;
      g.P.x+=80;
      tick(g,e,.13);
      assert.equal(cast.x,g.P.x-80);
      assert.equal(g.bossStage(e),i+2);
      tick(g,e,cast.end+.42);
      assert.equal(e.pattern,null);
      g.P.x-=80;
    }
  }
  assert.equal(names.size,20);
  assert.equal(forms.size,20);
});

test('同一招多重交叠只扣一次血，躲过首拍后仍须躲避后续落点',()=>{
  const g=battle(),e=g.spawnBoss('asura_king',g.P.x+210,g.P.y);
  e.hp=e.maxHp*.22;
  tick(g,e,.33);
  const first=e.pattern,gap={x:first.x-85,y:first.y-48};
  assert.ok(!first.move.zones.slice(0,3).some(z=>g.insideBossZone(first,z,gap)));
  assert.ok(first.move.zones.slice(3).some(z=>g.insideBossZone(first,z,gap)));
  g.P.invuln=0;
  const hp=g.P.hp;
  assert.equal(first.move.zones[0].at,.81);
  assert.equal(first.move.zones[3].at,1.72);
  tick(g,e,.47);
  assert.equal(g.P.hp,hp);
  tick(g,e,.02);
  const after=g.P.hp;
  assert.ok(after<hp);
  g.P.invuln=0;
  tick(g,e,.92);
  assert.equal(g.P.hp,after);

  e.pattern=null;e.moveCd=0;g.P.invuln=1;
  tick(g,e,1);
  assert.equal(g.P.hp,after);
  g.P.invuln=0;
  tick(g,e,.9);
  assert.ok(g.P.hp<after);
});

test('环形安全区与预警一致，跃击不能被截断，切换维度不会残留阶段技',()=>{
  const g=battle(),e=g.spawnBoss('jormungandr',g.P.x+210,g.P.y);
  e.hp=e.maxHp*.6;e.mode='crouch';e.windT=1;e.tx=g.P.x;e.ty=g.P.y;
  tick(g,e,.35);
  assert.ok(!e.pattern);
  e.mode='walk';tick(g,e,.02);
  const cast=e.pattern,z=cast.move.zones[0];
  assert.equal(g.insideBossZone(cast,z,g.P),false);
  assert.ok(g.insideBossZone(cast,z,{x:g.P.x,y:g.P.y+210}));
  assert.ok(!g.insideBossZone(cast,z,{x:g.P.x-340,y:g.P.y}));
  e.hp=e.maxHp*.2;tick(g,e,.02);
  assert.equal(e.pattern,cast);
  tick(g,e,2.4);tick(g,e,.6);
  assert.equal(e.pattern.phase,3);
  g.enterPassage(g.realmPassages.find(p=>p.target==='cave'));
  assert.ok(!g.enemies.some(e=>e.pattern));
  assert.equal(g.$('bossHud').hidden,true);
});

test('首领实际掉落与图鉴一致，全员保留必掉兵器和妖材，额外材料按首领区分',()=>{
  const g=battle(),packs=new Set();
  for(const id of Object.keys(g.BOSSDEF)){
    g.drops.length=0;
    const e=g.spawnBoss(id,g.P.x+55,g.P.y);
    g.killEnemy(e);g.killEnemy(e);
    const loot=Object.fromEntries(g.drops.filter(d=>!d.trophy).map(d=>[d.type,d.n]));
    packs.add(JSON.stringify(loot));
    assert.equal(JSON.stringify(loot),JSON.stringify(runInContext('BOSS_MATERIALS.'+id,g)));
    assert.ok(loot.gem&&Object.keys(loot).every(k=>g.ITEMS[k]));
    for(const key of ['trace_'+id,'relicWeapon_'+id])assert.equal(g.codex().pending[key].n,1);
    g.openBestiary('主线');
    g.$('bestiary').click({target:{closest:()=>({dataset:{hunt:id}})}});
    assert.ok(g.$('codexDetail').innerHTML.includes(g.costText(loot)));
    g.closeBestiary();
  }
  assert.equal(packs.size,17);
});

test('已有击杀的旧角色首次再战可得神话饰品，跨山图不重复发，满包与读档能补领',()=>{
  const store={},g=launchScene(store);
  g.createHero('夜泊','gale');g.enterMountain(0,'西山');
  const id='cthulhu',key='relicMyth_'+id;
  g.soulHunt(id).kills=2;
  const fight=()=>g.recordHunt({type:'boss',bk:id,x:g.P.x,y:g.P.y});
  g.META.bag=Object.keys(g.ITEMS).slice(0,g.bagCap()).map(id=>({id,n:1}));
  fight();
  for(let i=0;i<40;i++)g.updateDrops(.04);
  assert.equal(g.codex().pending[key].n,1);
  assert.equal(g.claimTrophy(key),false);
  g.toTitle();g.enterMountain(1,'东山');fight();g.toTitle();
  const h=launchScene(store);
  h.heroPrimaryAction();
  assert.equal(h.codex().pending[key].n,1);
  h.META.bag=[];
  for(const k of ['relicWeapon_'+id,'trace_'+id])h.claimTrophy(k);
  h.openBestiary();
  h.$('bestiary').click({target:{closest:()=>({dataset:{filter:'待领'}})}});
  assert.ok(h.$('codexDetail').innerHTML.includes('沉眠之瞳'));
  assert.equal(h.claimTrophy(key),true);
  assert.equal(h.claimTrophy(key),false);
  assert.equal(h.bagCount(key),1);
});

test('三件神话饰品能重铸并同时佩戴，分别联动闪身、挥斩与两类怒斩',()=>{
  const g=battle();g.META.research=18;
  for(const id of ['spirit4','spirit10','spirit18'])assert.ok(g.researchTech(id));
  for(const id of myths){
    const key='relicMyth_'+id;
    const recipe=g.RECIPES.find(r=>r.out===key);
    assert.equal(recipe.where,'anvil');
    for(const [mat,n] of Object.entries(recipe.cost))g.bagAdd(mat,n);
    g.craft(recipe.id);
    assert.ok(g.equipItem(key));
  }
  g.tryDash();
  assert.equal(g.bullets.filter(b=>b.soulEffect==='burn').length,6);
  g.P.swings=3;g.startSwing(1);
  assert.equal(g.bullets.filter(b=>b.soulEffect==='venom').length,3);
  assert.equal(g.bullets.filter(b=>b.relicShape==='firewheel'&&!b.foe).length,6);
  assert.equal(g.bullets.filter(b=>b.relicShape==='fangs'&&!b.foe).length,3);
  g.drawBullets();
  for(const skill of [null,'wolfking']){
    g.bullets.length=0;g.G.rage=100;g.P.ultT=0;
    g.codex().equipped=skill;
    if(skill)g.soulHunt(skill).earned=true;
    g.tryUltimate();
    assert.equal(g.bullets.filter(b=>b.soulEffect==='hunt').length,5);
    assert.equal(g.bullets.filter(b=>b.relicShape==='dreameye'&&!b.foe&&b.homing>0).length,5);
    g.drawBullets();
  }
});

test('全首领增大体型和常速，蓄力、释放、分段落地和图鉴均可绘制',()=>{
  const g=battle();
  for(const [id,d] of Object.entries(g.BOSSDEF)){
    g.enemies.length=0;
    const e=g.spawnBoss(id,g.P.x+150,g.P.y);
    assert.ok(e.r>d.r&&e.speed>(76+1.25*d.speed+8*d.tier)*1.2,id);
    e.appear=1;e.mode='wind';e.windT=.18;e.dashAngle=1;e.windSpan=.4;
    assert.ok(g.bossMotion(e).wind>.5);g.drawCreature(e);
    e.mode='dash';g.danger(e);g.drawCreature(e);
    e.mode='walk';g.codexPortrait(g.cv,id,true);
    const moves=runInContext('BOSS_MOVES.'+id,g);
    for(const move of moves){
      e.pattern={x:g.P.x,y:g.P.y,angle:.1,move,time:0,end:move.end};
      for(const z of move.zones){
        e.pattern.time=z.at-.05;assert.ok(g.bossMotion(e).wind>.8);g.drawCreature(e);
        e.pattern.time=z.at+.05;assert.ok(g.bossMotion(e).hit>.7);g.drawCreature(e);g.danger(e);
      }
    }
  }
});

test('撤离祭坛即使首领在身旁也结束战斗，不结算奖励，不清除无关怪物与弹道',()=>{
  const g=battle(),{P}=g;
  const e=g.spawnBoss('cthulhu',P.x+50,P.y);
  const outside=g.spawnEnemy('wolf',P.x+80,P.y);
  const add=g.spawnEnemy('tentacle',e.x,e.y,e);
  e.altar={x:P.x-300,y:P.y,key:'test:altar'};
  e.hp=1;e.burnT=2;e.burnDps=100;
  g.markStrike(e,P.x,P.y,75,.15,2);
  g.bossShoot(e,0,10,2);g.bossShoot(add,0,20,2);g.bossShoot(outside,0,30,1);
  g.fireProjectile(add,.5,100,{foe:true,life:1,dmg:11,r:5});
  g.spawnHazard('eldritch',P.x,P.y,38,2,10,e);
  g.spawnHazard('fire',P.x,P.y,38,2,10,outside);
  g.soulWarning(e.x,e.y,42,.6,e);g.spawnBolt(e,P,.3,0,0,e);
  const before=[g.G.kills,g.G.bossKills,g.META.coins,g.drops.length];
  P.x=e.altar.x+839;e.x=P.x+40;g.checkBattles();g.drawBattleEdge(e);
  assert.equal(g.hasBoss(),true);
  P.x+=2;g.updateEnemies(.05);
  assert.ok(!g.hasBoss()&&e.dead&&add.dead&&!e.altar.cleared&&!g.bossDone[e.altar.key]);
  assert.deepEqual([g.G.kills,g.G.bossKills,g.META.coins,g.drops.length],before);
  assert.ok(!g.bossBusy()&&g.$('bossHud').hidden);
  assert.ok(g.enemies.includes(outside)&&g.bullets.length===1&&g.hazards.length===1);
  assert.ok(!g.bolts.length&&!g.rings.length&&!e.marks.length);
});

test('野外距离和开战场地分别判断，死亡打断阶段技能与祭坛仪式',()=>{
  const g=battle(),{P}=g;
  const a=g.spawnBoss('wolfking',P.x+200,P.y);
  a.x=P.x+961;g.updateEnemies(.01);
  assert.ok(a.dead&&!g.hasBoss());
  const b=g.spawnBoss('kiln',P.x+200,P.y);
  P.y+=841;b.y=P.y;g.update(.01);assert.ok(b.dead&&!g.hasBoss());
  const e=g.spawnBoss('asura_king',P.x+145,P.y);
  e.hp=e.maxHp*.2;g.updateBossMove(e,.34,145);
  g.bossShoot(e,.3,135,9);g.spawnHazard('fire',e.x,e.y,37,5,3,e);
  g.altars.push({ritT:1});g.die();
  assert.ok(!g.hasBoss()&&!g.bossBusy()&&!e.pattern&&e.dead&&!g.bullets.length&&!g.hazards.length);
  assert.equal(g.G.bossKills,0);assert.ok(g.$('bossHud').hidden);
});
