import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInContext } from 'node:vm';
import { launch } from './launch.js';

function runtime(){
  const game=launch(),noop=()=>{};
  Object.assign(game,{Image:class{},performance:{now:()=>0},requestAnimationFrame:noop});
  Object.assign(game.document,{addEventListener:noop,querySelectorAll:()=>[]});
  game.cv.getBoundingClientRect=()=>({width:1080,height:720});
  game.ctx.createImageData=()=>({data:new Uint8Array(4)});
  game.ctx.createLinearGradient=game.ctx.createRadialGradient;
  game.ctx.measureText=()=>({width:40});
  game.SFX=new Proxy(game.SFX,{get:(obj,k)=>obj[k]??noop});
  for(const name of ['scene','game']){
    runInContext(readFileSync(new URL('../js/'+name+'.js',import.meta.url),'utf8'),game,{filename:name});
  }
  return game;
}

test('五境主循环、图鉴、山图、缩放和投影渲染不改变世界坐标',()=>{
  const g=runtime();
  g.frame(12);
  g.createHero('听澜','storm');
  g.enterMountain(0,'风雪渡');
  for(const id of ['surface','cave','surface','sky','surface','tide','surface','ash']){
    if(id!==g.realmId)g.enterPassage(g.realmPassages.find(p=>p.target===id));
    g.update(.02);
    const before=[g.W,g.H,g.cam.x,g.cam.y,g.P.x,g.P.y];
    g.render();
    g.openMap();g.render();g.closeMap();
    g.openBestiary();g.render();g.closeBestiary();
    assert.deepEqual([g.W,g.H,g.cam.x,g.cam.y,g.P.x,g.P.y],before);
    assert.equal(g.realmId,id);
  }
});

test('鼠标反投影与建筑放置、瞄准共用同一视角',()=>{
  const g=runtime();
  for(const [w,h] of [[375,800],[720,390],[1280,720],[1920,1080]]){
    g.W=w;g.H=h;g.updateCam(1);
    const z=g.sceneZoom();
    for(const [dx,dy] of [[-70,125],[236,0],[10,170],[-1010,-741],[700,802],[0,0]]){
      const ground=g.terrainZ(g.P.x+dx,g.P.y+dy);
      const p=g.worldPoint(w/2+dx*z,h/2+(.62*dy+g.cam.z-ground)*z);
      assert.ok(Math.abs(p.x-g.P.x-dx)<1e-6 && Math.abs(p.y-g.P.y-dy)<1e-6);
    }
    g.input.mx=w/2+100*z;
    g.input.my=h/2+(62-18+g.cam.z-g.terrainZ(g.P.x+100,g.P.y+100))*z;
    assert.ok(Math.abs(g.pointerAim()-Math.PI/4)<1e-6);
  }
});

test('营地高台的石阶会改变实走速度和可建造区域，镜头跟随脚底高度',()=>{
  const g=runtime();
  g.createHero('松柏','gale');
  g.enterMountain(0,'落霞');
  const {x,y}=g.START;
  assert.ok(g.terrainZ(x,y)>g.terrainZ(x,y+192)+80);
  assert.ok(g.steepSite(x,y+127,25));
  assert.ok(!g.steepSite(x,y-60,20));
  function walk(direction){
    Object.assign(g.P,{x,y:y+110,vx:0,vy:0});
    g.input.keys={[direction]:true};
    g.updatePlayer(.04);
    g.updateCam(1);
    assert.equal(g.cam.z,g.terrainZ(g.P.x,g.P.y));
    return Math.abs(g.P.vy);
  }
  assert.ok(walk('s')>walk('w')*1.2);
  assert.ok(!g.buildOkAt('fence',x,y+165));
});

test('五境山体跨区块无裂缝，远坡投影单调，换种子再返回可重现高度',()=>{
  const g=launch();
  for(const id of ['surface','cave','sky','ash','tide']){
    g.realmId=id;
    g.SEED=573;
    const a=[];
    for(let x=-912;x<912;x+=100){
      for(let y=-800;y<=800;y+=40){
        const z=g.terrainZ(x,y);
        assert.ok(z>=-1e-6&&z<=144+1e-6);
        assert.ok(g.terrainZ(x,y+1)-z<.41);
        a.push(z);
      }
      for(const y of [-720,0,720]){
        assert.ok(Math.abs(g.terrainZ(x,y+.0001)-g.terrainZ(x,y-.0001))<.001);
        if(id==='sky')assert.equal(g.terrainZ(x,y),0);
      }
    }
    assert.ok(Math.max(...a)-Math.min(...a)>60);
    g.SEED=991;
    g.terrainZ(-912,-800);
    g.SEED=573;
    assert.equal(g.terrainZ(-912,-800),a[0]);
  }
});

test('高处挥斩仅对低三丈以上的目标生效',()=>{
  const g=runtime();
  g.createHero('问峰','gale');
  g.enterMountain(0,'雪桥');
  g.enemies.length=0;
  g.G.mods.crit=0;
  const {x,y}=g.START;
  const e=g.spawnEnemy('dog',x,y+116);
  e.hp=e.maxHp=500;
  function damage(fromY){
    Object.assign(g.P,{x,y:fromY,aim:Math.PI/2});
    const before=e.hp;
    g.startSwing(1);
    g.updateSwing(.17);
    return before-e.hp;
  }
  assert.ok(Math.abs(damage(y+60)-g.G.mods.dmg*1.2)<1e-6);
  assert.ok(Math.abs(damage(y+110)-g.G.mods.dmg)<1e-6);
});

test('主循环在气流中绘制升空动作，跨境后仍能沿云藤降落',()=>{
  const g=runtime();
  g.createHero('乘风','storm');
  g.enterMountain(0,'岚山');
  const gust=g.realmPassages.find(p=>p.target==='sky');
  g.P.x=gust.x;g.P.y=gust.y;
  g.doInteract(g.interactTarget());
  let now=0;
  for(let i=0;i<18;i++)g.frame(now+=50);
  assert.ok(g.passageLift()>50);
  for(let i=0;i<6;i++)g.frame(now+=50);
  assert.equal(g.realmId,'sky');
  g.doInteract(g.interactTarget());
  for(let i=0;i<24;i++)g.frame(now+=50);
  assert.equal(g.realmId,'surface');
  assert.equal(g.P.x,gust.x);
  assert.equal(g.P.y,gust.y);
});
