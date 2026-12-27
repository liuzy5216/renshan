import test from 'node:test';
import assert from 'node:assert/strict';
import {launchScene} from './launch.js';

function start(id){
  const g=launchScene();
  g.createHero('叶','storm');
  g.enterMountain(0,'云山');
  g.walls.length=g.builds.length=g.enemies.length=g.nodes.length=0;
  g.rebuildSolids();
  Object.assign(g.P,{x:360,y:360,aim:0,swingCd:0});
  g.META.equip.blade=id;
  g.computeMods();
  g.P.mp=g.G.mods.maxMp;
  return g;
}

function wall(g){
  g.walls.push({x:430,y:250,w:20,h:210,shape:'r',k:'sealwall',solidSeal:true});
  g.rebuildSolids();
}

test('青锋轻点只斩一次，蓄满后连续三斩逐次伸长',()=>{
  const g=start('blade1'),p=g.P;
  const dog=g.spawnEnemy('dog',415,360);
  dog.hp=10000;
  g.tickHand(.01,true);
  g.tickHand(.01,false);
  assert.ok(!p.combo);
  const reach=p.swing.reach;
  g.updateSwing(.18);
  p.swingCd=0;
  g.tickHand(1,true);
  assert.ok(!p.swing);
  g.render();
  g.tickHand(.01,false);
  let last=reach;
  for(let i=0;i<3;i++){
    const health=dog.hp;
    assert.ok(p.swing.reach>last);
    last=p.swing.reach;
    g.updateSwing(.18);
    assert.ok(dog.hp<health);
    g.tickHand(.2,false);
  }
  assert.ok(!p.swing&&!p.combo);
});

test('穿云刺延长枪尖，断潮轮击中身后，崩山震裂受墙壁阻隔',()=>{
  const g=start('spear1');
  function charge(id){
    g.META.equip.blade=id;g.computeMods();
    g.P.swingCd=0;
    g.tickHand(1,true);g.tickHand(.01,false);
  }
  charge('spear1');
  assert.ok(g.P.swing.reach>g.G.mods.bladeLen*1.8);
  g.updateSwing(.2);
  const e=g.spawnEnemy('dog',310,360);
  e.hp=10000;
  charge('moonfork');
  for(let i=0;i<2;i++){
    const health=e.hp;
    assert.ok(g.P.swing.spin);
    g.updateSwing(.2);g.tickHand(.25,false);
    assert.ok(e.hp<health);
  }
  charge('hammer2');
  assert.equal(g.G.fields.length,3);
  g.updateSwing(.2);g.tickFields(1);
  wall(g);charge('hammer2');
  assert.equal(g.G.fields.length,0);
});

test('松手前打开山图、暂停或取消触摸不会误出招',()=>{
  const g=start('blade1');
  for(const cancel of [()=>{g.openMap();g.closeMap()},()=>{g.togglePause();g.togglePause()},
    ()=>{g.stickR.id=3;g.endPointer({pointerId:3,type:'pointercancel'})}]){
    g.tickHand(1,true);assert.ok(g.P.charge);
    cancel();g.tickHand(.01,false);assert.ok(!g.P.swing&&!g.P.charge);
  }
});

for(const [id,mp] of [['sandbook',22],['cometbook',28]]){
  test(id+' 在目标处生效，绕过沿途怪物并消耗对应法力',()=>{
    const g=start(id),mana=g.P.mp;
    g.input.hasMouse=true;
    g.terrainPoint=()=>({x:620,y:360});
    const front=g.spawnEnemy('dog',450,360),target=g.spawnEnemy('dog',630,360);
    front.hp=target.hp=10000;
    g.tickHand(1.2,true);g.render();g.tickHand(.01,false);
    assert.equal(g.P.mp,mana-mp);
    assert.equal(g.bullets.length,0);
    assert.equal(g.G.fields[0].x,620);
    g.tickFields(.3);g.render();
    if(id==='sandbook')assert.ok(target.slowT>0&&target.kx<0);
    else assert.equal(target.hp,10000);
    g.tickFields(.4);
    assert.ok(target.hp<10000);
    if(id==='cometbook')assert.ok(target.burnT>0);
    assert.equal(front.hp,10000);
    g.tickFields(3);assert.equal(g.G.fields.length,0);
  });
}

test('正常视线被实体墙和岩壁遮挡，洞明符可临时隔墙指定落点，照壁镜卸下后失效',()=>{
  const g=start('sandbook'),mana=g.P.mp;
  g.input.hasMouse=true;g.terrainPoint=()=>({x:620,y:360});
  wall(g);g.render();
  assert.equal(g.canSee(620,360),false);
  assert.equal(g.canSee(410,360),true);
  g.shootHand();assert.equal(g.P.mp,mana);
  g.bagAdd('sight_scroll',1);g.useItem('sight_scroll');
  assert.ok(g.canSee(620,360));
  g.shootHand();assert.equal(g.P.mp,mana-22);
  assert.ok(g.hitWall(440,360,1));
  g.G.t+=25;
  assert.equal(g.canSee(620,360),false);
  g.walls[0]={x:480,y:360,r:40,k:'cavewall',shape:'c'};g.rebuildSolids();
  assert.equal(g.canSee(620,360),false);
  assert.ok(g.canSee(480,450));
  g.bagAdd('echoeye',1);assert.ok(g.equipItem('echoeye'));
  assert.ok(g.canSee(620,360));
  assert.ok(!g.clearSight(360,360,620,360));
  g.unequip('relic');assert.ok(!g.canSee(620,360));
});

test('触屏松手保留摇杆瞄准距离，鼠标落点预览与实际施法一致',()=>{
  const g=start('cometbook');
  Object.assign(g.stickR,{id:7,mag:.8,active:true});
  g.tickHand(.4,true);
  const q=g.fieldTarget();
  g.endPointer({pointerId:7,type:'pointerup'});
  assert.equal(g.G.fields[0].x,q.x);
  g.P.swingCd=0;
  Object.assign(g.input,{mx:645,my:450,hasMouse:true});
  const aim=g.fieldTarget();
  let preview;
  const draw=g.drawArts;
  g.drawArts=point=>{preview=point;draw(point)};
  g.render();
  assert.deepEqual(preview,aim);
  g.shootHand();
  assert.equal(g.G.fields[1].x,preview.x);
  assert.equal(g.G.fields[1].y,preview.y);
});
