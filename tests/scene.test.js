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
    const p=g.worldPoint(w/2-70*z,h/2+125*.62*z);
    assert.ok(Math.abs(p.x-g.P.x+70)<1e-6 && Math.abs(p.y-g.P.y-125)<1e-6);
    g.input.mx=w/2+100*z;g.input.my=h/2+(62-18)*z;
    assert.ok(Math.abs(g.pointerAim()-Math.PI/4)<1e-6);
  }
});
