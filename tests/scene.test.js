import test from 'node:test';
import assert from 'node:assert/strict';
import { launchScene as runtime } from './launch.js';

test('五境主循环、图鉴、山图、缩放和投影渲染不改变世界坐标',()=>{
  const g=runtime();
  g.frame(12);
  g.createHero('听澜','storm');
  g.enterMountain(0,'风雪渡');
  g.builds.push({type:'portal_ash',x:429,y:360},{type:'portal_tide',x:295,y:360});
  g.rebuildSolids();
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

test('地面选点和近战使用地面反投影，射弹在各缩放比例下直指准星',()=>{
  const g=runtime();
  for(const [w,h] of [[375,800],[720,390],[1280,720],[1920,1080]]){
    g.W=w;g.H=h;g.updateCam(1);
    const z=g.sceneZoom();
    for(const [dx,dy] of [[-70,125],[236,0],[10,170],[-1010,-741],[700,802],[0,0]]){
      const p=g.worldPoint(w/2+dx*z,h/2+.62*dy*z);
      assert.ok(Math.abs(p.x-g.P.x-dx)<1e-6 && Math.abs(p.y-g.P.y-dy)<1e-6);
    }
    g.input.mx=w/2+100*z;
    g.input.my=h/2+(62-18)*z;
    assert.ok(Math.abs(g.pointerAim()-Math.PI/4)<1e-6);
    g.input.hasMouse=true;
    assert.ok(Math.abs(g.playerShotAim()-Math.PI/4)<1e-6);
  }
});

test('原石阶走位无加减速，空地能放置栅栏',()=>{
  const g=runtime();
  g.createHero('松柏','gale');
  g.enterMountain(0,'落霞');
  const {x,y}=g.START;
  g.realmPassages.length=0;
  g.walls.length=0;
  g.rebuildSolids();
  assert.ok(g.buildOkAt('fence',x,y+120));
  assert.ok(g.buildOkAt('fence',x,y+165),'原有小屋已撤，空地可供搭建');
  for(const direction of ['w','s']){
    Object.assign(g.P,{x,y:y+110,vx:0,vy:0});
    g.input.keys={[direction]:true};
    g.updatePlayer(.05);
    assert.equal(Math.abs(g.P.vy),g.G.mods.speed*.8);
  }
});

test('地表、空岛、异境和旧地下的矮岭稀疏且固定，阻挡行走和建造，凿开后重载仍能通过',()=>{
  const g=runtime();
  g.createHero('松柏','gale');
  g.enterMountain(0,'落霞');
  for(const realm of ['surface','cave','sky','ash','tide']){
    const sv={v:2,ob:3,realm,seed:573};
    // 已探索的早期地下保留矮岭，未探索区域使用新岩层。
    if(realm==='cave')sv.vis=Array.from({length:25},(_,i)=>(i%5-2)+','+(Math.floor(i/5)-2));
    g.initRealms(sv);
    g.loadRealmTerrain(sv);
    if(realm==='cave')assert.ok(g.genChunk(6,6).smallRooms);
    const ridges=g.walls.filter(w=>w.ridge);
    assert.ok(ridges.length>0&&ridges.length<15,realm);
    assert.equal(new Set(ridges.map(w=>w.cx+','+w.cy)).size,ridges.length);
    assert.ok(!g.genChunk(0,0).walls.some(w=>w.ridge));
    const w=ridges[0],p=g.obCenter(w);
    assert.ok(g.hitWall(p.x,p.y,1));
    assert.ok(!g.buildOkAt('fence',p.x,p.y));
    g.G.mods.wtype="pick";g.hurtObstacle(w,999,p.x,p.y,true);
    assert.ok(!g.hitWall(p.x,p.y,1));
    g.loadRealmTerrain(g.snapshot());
    assert.ok(g.genChunk(w.cx,w.cy).walls[w.idx].dead);
    assert.ok(!g.hitWall(p.x,p.y,1));
  }
});

test('飞刃能沿准星直线越过矮岭并命中',()=>{
  const g=runtime();
  g.createHero('照影','frost');
  g.enterMountain(0,'青崖');
  const {x,y}=g.START;
  const left=x, right=x+240;
  g.walls.push({k:'cliff',ridge:true,shape:'r',x:x+96,y:y-60,w:48,h:120});
  g.rebuildSolids();
  assert.ok(g.hitWall(x+120,y,4));
  for(const [from,to] of [[left,right],[right,left]]){
    g.bullets.length=g.enemies.length=0;
    Object.assign(g.P,{x:from,y,vx:0,vy:0});
    g.updateCam(1);
    const target=g.spawnEnemy('dog',to,y+60);
    target.hp=target.maxHp=500;
    const z=g.sceneZoom(), dy=target.y-y;
    Object.assign(g.input,{hasMouse:true,mx:g.W/2+(to-from)*z,my:g.H/2+(.62*dy-18)*z});
    g.P.aim=g.pointerAim();
    g.startSwing(1);
    const b=g.bullets[0];
    const startY=y;
    for(let i=0;i<30&&target.hp===500;i++){
      g.updateBullets(1/60);
      assert.ok(Math.abs(b.y-startY-(b.x-from)*dy/(to-from))<1e-6);
    }
    assert.ok(target.hp<500);
    assert.ok(b.hit.has(target.id));
  }
  g.drawBullets();
});

test('敌方射弹、追踪绝技按画面位置命中，木栅栏和石垒仍能拦截',()=>{
  const g=runtime();
  g.createHero('归云','gale');
  g.enterMountain(0,'青崖');
  g.enemies.length=g.walls.length=0;
  g.G.campGrace=false;
  g.P.invuln=0;
  const {x,y,hp}=g.P;
  g.walls.push({k:'cliff',ridge:true,shape:'r',x:x+96,y:y-60,w:48,h:120});
  g.rebuildSolids();
  const e=g.spawnEnemy('spitter',x+240,y);
  Object.assign(e,{hp:500,maxHp:500,shootCd:0,los:false,losT:2});
  function fly(){
    assert.ok(g.bullets.length);
    for(let i=0;i<100&&g.bullets.length;i++)g.updateBullets(1/60);
    assert.equal(g.bullets.length,0);
  }
  // 失去视线不会起手，之前射出的弹仍能越过矮岭。
  g.updateEnemies(1/60);
  assert.equal(g.bullets.length,0);
  g.bossShoot(e,g.shotAngle(e,g.P),205,10);
  fly();
  assert.ok(g.P.hp<hp);
  g.P.aim=0;
  g.soulShots(10,1,0,1,'hunt');
  fly();
  assert.ok(e.hp<500);
  const before=e.hp;
  assert.ok(!g.BUILDS.ballista);
  g.updateBuilds(.01);
  assert.equal(g.bullets.length,0);
  assert.equal(e.hp,before);
  for(const type of ['fence','wallstone']){
    g.builds.push({type,x:x+72,y});
    g.rebuildSolids();
    const health=g.P.hp;
    g.P.invuln=0;
    g.bossShoot(e,g.shotAngle(e,g.P),300,10);
    fly();
    assert.equal(g.P.hp,health);
    g.builds.pop();
  }
});

test('落雷和火星使用同一平面坐标',()=>{
  const g=runtime();
  const p={x:360,y:480};
  const y=p.y;
  g.spawnBolt(p,p,.3,280,-20);
  assert.equal(g.bolts[0].y1,y-280);
  assert.equal(g.bolts[0].y2,y);
  g.parts.push(g.makePart(p.x,p.y,0,-100,3,'ember',.6));
  g.updateParts(.05);
  assert.equal(g.parts[0].y,y-5);
  g.drawBolts();
  g.drawParticles();
});

test('原坡道上两个位置的近战伤害一致',()=>{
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
  assert.ok(Math.abs(damage(y+60)-g.G.mods.dmg)<1e-6);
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

test('十七位首领从相同方向发射时各有独立弹道与图形，普通怪保留原弹道',()=>{
  const g=runtime(), paths=new Set(), sprites=new Set();
  g.createHero('霁月','gale');
  g.enterMountain(0,'琉璃');
  g.P.invuln=100;
  for(const id of Object.keys(g.BOSSDEF)){
    g.bullets.length=g.enemies.length=0;
    const e=g.spawnBoss(id,g.P.x+200,g.P.y);
    g.bossShoot(e,0,200,5);
    const b=g.bullets[0],path=[],drawing=[];
    assert.equal(b.bossId,id);
    for(let i=0;i<45;i++){
      g.updateBullets(1/60);
      if(i%10===0)path.push(b.x.toFixed(3),b.y.toFixed(3));
    }
    for(const key of ['arc','ellipse','lineTo','moveTo'])g.ctx[key]=(...args)=>drawing.push([key,...args]);
    g.drawBullets();
    assert.ok(drawing.length>4,id);
    sprites.add(JSON.stringify(drawing));
    paths.add(path.join(','));
  }
  assert.equal(sprites.size,17);
  assert.equal(paths.size,17);
  g.bullets.length=0;
  g.foeVolley(g.spawnEnemy('crane',0,0),0,1,0,200,'gold');
  g.updateBullets(.1);
  assert.equal(g.bullets[0].x,20);
});

test('大血条选择最近首领，反映血量、狂暴、击杀、远离和跨境',()=>{
  const g=runtime();
  g.createHero('云帆','storm');
  g.enterMountain(0,'清山');
  const panel=g.$('bossHud');
  assert.equal(panel.hidden,true);
  const a=g.spawnBoss('jiao',g.P.x+210,g.P.y);
  const b=g.spawnBoss('wolfking',g.P.x+130,g.P.y);
  b.hp=b.maxHp*.4;
  g.syncHUD();
  assert.equal(panel.hidden,false);
  assert.equal(g.$('bossName').textContent,b.name);
  assert.equal(g.$('bossFill').style.transform,'scaleX(0.4000)');
  assert.equal(g.$('bossPhase').textContent,'狂暴');
  b.dead=true;
  g.syncHUD();
  assert.equal(g.$('bossName').textContent,a.name);
  assert.equal(g.$('bossPhase').textContent,'');
  a.x+=1100;
  g.syncHUD();
  assert.equal(panel.hidden,true);
  a.x-=1100;
  g.syncHUD();
  g.enterPassage(g.realmPassages.find(p=>p.target==='cave'));
  assert.equal(panel.hidden,true);
});
