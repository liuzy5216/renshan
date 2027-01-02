// 《刃山》玩家状态与属性、普通/神话怪物 AI、Boss 进阶与弹幕系统、NPC 交互、宠物

// 异界也计入首领战绩。避免反复刷图鉴令低阶地图无限膨胀。
function bossPressure(){ return clamp(G.bossKills|0,0,6); }
const MAX_FOES=16;
function spawnLimit(night){
  const limit=night?Math.min(MAX_FOES,4+Math.round(G.threat*1.1)):2;
  return hasBoss()?Math.min(limit,night?4:1):limit;
}

function spawnBoss(bk, x, y){
  if(!BOSSDEF[bk])bk='giant';
  var d=BOSSDEF[bk];
  var e=spawnEnemy('boss', x, y);
  var bkills=bossPressure();
  var sc=(1+.23*bkills)*(1+Math.min(12,G.threat)*.028);
  e.bk=bk; e.name=d.name; e.r=d.r;
  e.hp=e.maxHp=Math.round(d.hp*2.16*sc);
  e.speed=76+d.speed*1.25+8*d.tier; e.dmg=d.dmg*(1+.075*bkills); e.xp=d.xp;
  e.phase=1; e.appear=0.2; e.mode='walk'; e.cd=1.6; e.cd2=5; e.trail=[]; e.hop=0;
  if(bk==='jormungandr'){
    const a=shotAngle(e,P),dx=Math.cos(a),dy=Math.sin(a);
    for(let i=0;i<11;i++){
      const bend=e.r*.64*Math.sin(i*.62),back=i*e.r*.35;
      e.trail.push({x:x-dx*back-dy*bend,y:y-dy*back+dx*bend});
    }
  }
  G.shake=Math.max(G.shake, 9); SFX.wave();
  return e;
}
function shotAngle(from,to){
  return Math.atan2(to.y-from.y,to.x-from.x);
}
function playerShotAim(){
  if(!input.hasMouse||isTouch)return P.aim;
  return pointerAim();
}
function fireProjectile(from,angle,speed,shot,offset=0){
  const dx=Math.cos(angle), dy=Math.sin(angle);
  shot.z=groundZ(from.x,from.y);
  shot.x=from.x+dx*offset;
  shot.y=from.y+dy*offset;
  shot.vx=dx*speed;
  shot.vy=dy*speed;
  if(from.type)from.recoil=.23;
  bullets.push(shot);
}
function bossShoot(e, ang, spd, dmg, opt){
  opt=opt||{};
  if(SFX.volley) SFX.volley(e);
  const shot={r:opt.r||7,dmg,life:opt.life||3.6,foe:true,frost:!!opt.frost,col:opt.col,homing:opt.homing||0};
  // 普通妖物也会调用这个发射函数，只有首领的招式使用专属弹道。
  if(e.bk){
    shot.bossId=e.bk;
    shot.myth=true;
    shot.age=0;
    shot.speed=spd;
    shot.heading=ang;
  }
  fireProjectile(opt.origin||e,ang,spd,shot);
}
function steerBossShot(b,dt){
  const style=BOSS_SHOTS[b.bossId];
  b.age+=dt;
  if(b.homing&&clearSight(b.x,b.y,P.x,P.y)){
    const target=Math.atan2(P.y-b.y,P.x-b.x);
    b.heading+=normAng(target-b.heading)*Math.min(1,b.homing*dt);
  }
  const angle=b.heading+(style.turn?style.turn(b.age):0);
  const speed=b.speed*(style.speed?style.speed(b.age):1);
  b.vx=Math.cos(angle)*speed;
  b.vy=Math.sin(angle)*speed;
}
var hazards = [];
function spawnHazard(type, x, y, r, dur, dps){
  hazards.push({type:type, x:x, y:y, r:r, life:dur, max:dur, dps:dps, tick:.42});
}
// 预警留在施法者身上。首领被击败或玩家换境后，不会再有无来源的延迟命中。
function markStrike(e,x,y,r,delay,mult,kind='impact'){
  delay-=.08;
  (e.marks??=[]).push({x,y,r,delay,left:delay,mult,kind});
}
function resolveStrikes(e,dt){
  if(!e.marks)return;
  for(let i=e.marks.length-1;i>=0;i--){
    const m=e.marks[i];
    m.left-=dt;
    if(m.left>0)continue;
    e.marks.splice(i,1);
    const {x,y,r,kind,mult}=m;
    soulWarning(x,y,r,.26);
    if(kind==='poison'){
      spawnHazard('poison',x,y,r,4.5,e.dmg*mult);
    }else if(kind==='ice'){
      spawnHazard('frost',x,y,r,2.2,e.dmg*mult);
      for(let j=0;j<8;j++)bossShoot(e,j*TAU/8,190,e.dmg*.5,{origin:m,life:2.6,frost:true});
    }else if(kind==='chill'){
      if(P.invuln<=0&&hyp(P.x-x,P.y-y)<r)P.slowT=Math.max(P.slowT||0,1.65);
    }else{
      if(hyp(P.x-x,P.y-y)<r)hurtPlayer(e.dmg*mult,x,y,true);
      if(kind==='eye')spawnBolt(m,m,.25,220);
      G.shake=Math.max(G.shake,5);
    }
  }
}
function windUp(e,angle,speed,time,delay){
  e.mode='wind';e.windT=delay*.9;e.dashT=time;e.dashAngle=angle;
  e.dvx=Math.cos(angle)*speed;e.dvy=Math.sin(angle)*speed;
}
function tickRush(e,dt){
  const r=e.rush;
  if(r.wind>0){r.wind-=dt;return}
  const step=Math.min(r.left,r.speed*dt);
  for(let moved=0;moved<step;moved+=6){
    const n=Math.min(6,step-moved),x=e.x+Math.cos(r.angle)*n,y=e.y+Math.sin(r.angle)*n;
    if(hitWall(x,y,e.r*.84)){r.left=0;G.shake=Math.max(G.shake,4);break}
    e.x=x;e.y=y;r.left-=n;
    if(!r.hit&&hyp(x-P.x,y-P.y)<e.r+P.r&&clearSight(x,y,P.x,P.y)){
      r.hit=true;hurtPlayer(e.dmg*1.15,x,y,true);
    }
  }
  if(r.left<.01)e.rush=null;
}
function bossAI(e, dt, d, ux, uy, mx, my, spd){
  resolveStrikes(e,dt);
  var bk=e.bk||'giant', a=shotAngle(e,P), k, q;
  if(e.rush){tickRush(e,dt);return}
  if(updateBossMove(e,dt,d))return;
  e.rushCd=(e.rushCd??(3.5+.4*BOSSDEF[bk].tier))-dt;
  if(e.rushCd<=0&&d>140&&d<680&&e.mode==='walk'&&!e.cast&&!e.marks?.length&&navLOS(e.x,e.y,P.x,P.y)){
    const speed=640+48*BOSSDEF[bk].tier+(e.enraged?92:0);
    e.rush={left:Math.min(d+118,520),speed,wind:e.enraged?.29:.4,angle:a};
    e.rushCd=e.enraged?4.4:6.1;
    SFX.warning?.(e);return;
  }
  e.cd-=dt; e.cd2-=dt; e.cd3=(e.cd3??3)-dt;
  var enrage=e.enraged;
  // 远处追击，贴身收速；蓄力和出招的时间轴保持独立。
  spd*=1+.42*clamp((d-175)/270,0,1);
  if(enrage) spd *= 1.24;
  if(d>900){e.x+=mx*spd*dt;e.y+=my*spd*dt;return}

  if(OUTLAND[bk])return frontierBoss(e,dt,d,a,mx,my,spd);
  if(bk==='stonebell'||bk==='stormbird'||bk==='bloodbat'||bk==='sunhart'||bk==='kiln'||bk==='whale'){
    realmBossAI(e, dt, d, a, mx, my, spd, enrage);
  } else if(bk==='giant'){
    // 远古巨灵：岩石巨拳砸地多段地刺岩突 + 滚动巨石冲击 + 全屏落石弹幕
    e.x+=mx*spd*dt; e.y+=my*spd*dt;
    e.shootCd-=dt;
    if(e.shootCd<=0){
      e.shootCd = enrage ? 1.5 : 2.5;
      var num = enrage ? 14 : 9;
      for(k=0;k<num;k++) bossShoot(e, k/num*TAU+e.t*0.5, enrage?220:178, e.dmg*(enrage?0.65:0.55), {r:9});
    }
    if(e.cd<=0 && d<480){
      e.cd = enrage ? 2.8 : 4.2;
      // 巨拳砸地多段地刺岩突：向玩家方向打出3段递增震波
      for(k=1;k<=3;k++){
        var sx=e.x+ux*(k*85), sy=e.y+uy*(k*85);
        markStrike(e,sx,sy,64+k*9,.48+k*.16,.85);
        parts.push(makePart(sx, sy, rand(-40,40), rand(-80,-20), rand(4,7), 'ink', 0.5));
      }
      G.shake=Math.max(G.shake, 8);
    }
    if(e.cd2<=0){
      e.cd2 = enrage ? 4.2 : 6.2;
      // 滚动巨石冲击 + 全屏落石弹幕
      bossShoot(e, a, 320, e.dmg*0.9, {r:16, life:4.2});
      var rainN = enrage ? 10 : 6;
      for(k=0;k<rainN;k++){
        var rx=P.x+rand(-320,320), ry=P.y+rand(-240,240);
        markStrike(e,rx,ry,48,.68+k*.045,.6);
      }
    }
  } else if(bk==='wolfking'){
    // 狼王：月圆狼嚎强化自身 + 召唤暗影狼群冲锋 + 爪痕多道交叉剑气
    if(e.mode==='walk'){
      e.x+=mx*spd*dt; e.y+=my*spd*dt;
      if(d<(enrage?500:420) && e.cd<=0 && e.los!==false)windUp(e,a,enrage?780:640,enrage?.48:.40,enrage?.42:.56);
      if(e.cd3<=0 && d<480){
        e.cd3 = enrage ? 1.8 : 2.8;
        // 爪痕多道交叉剑气
        for(q=-2;q<=2;q++) bossShoot(e, a+q*0.22, 290, e.dmg*0.55, {r:6});
        for(q=-1;q<=1;q++) bossShoot(e, a+q*0.14+0.07, 250, e.dmg*0.5, {r:5});
      }
    } else if(e.mode==='wind'){
      e.windT-=dt;
      if(e.windT<=0){
        e.mode='dash';
      }
    } else {
      e.x+=e.dvx*dt; e.y+=e.dvy*dt; e.dashT-=dt;
      if(Math.random()<0.65) parts.push(makePart(e.x, e.y, rand(-20,20), rand(-20,20), rand(2,5), 'ink', 0.35));
      if(hitWall(e.x,e.y,e.r*0.8)){ e.dashT=0; damageWall(e.x, e.y, e.r+14, e.dmg*3); }
      if(e.dashT<=0){
        e.mode='walk'; e.cd=enrage?1.6:2.5;
        for(q=-1;q<=1;q++) bossShoot(e, a+q*0.28, 220, e.dmg*0.5);
      }
    }
    if(e.cd2<=0){
      e.cd2=enrage?5.5:9.0;
      if(countAlive()<MAX_FOES){
        var spawnN = Math.min(MAX_FOES-countAlive(),enrage?2:1);
        for(k=0;k<spawnN;k++){ var m=spawnEnemy(Math.random()<0.6?'wolf':'dog', e.x+rand(-55,55), e.y+rand(-55,55)); m.appear=0.4; }
      }
      e.hp = Math.min(e.maxHp, e.hp + e.maxHp*0.025); // 月圆狼嚎自愈
      rings.push({x:e.x, y:e.y, r:18, maxR:180, life:0.5, max:0.5, dmg:0, hit:new Set(), ink:true});
      for(k=0;k<(enrage?12:8);k++) bossShoot(e, k/(enrage?12:8)*TAU, 190, e.dmg*0.45);
      pushText(e.x, e.y-e.r-24, 0, enrage?'月啸狂嚎！':'嗷——', 18, true);
    }
  } else if(bk==='flame'){
    // 赤炎兽：全场地火点燃灼烧 + 螺旋火焰连射弹幕 + 地狱烈焰冲刺路径留火
    if(e.mode==='walk'){
      e.x+=mx*spd*dt; e.y+=my*spd*dt;
      if(d<(enrage?520:430) && e.cd<=0 && e.los!==false)windUp(e,a,enrage?680:540,enrage?.52:.44,enrage?.43:.58);
      e.shootCd-=dt;
      if(e.shootCd<=0 && d<580){
        e.shootCd=enrage?0.9:1.6;
        // 螺旋火焰连射弹幕
        var arms = enrage ? 6 : 4;
        for(k=0;k<arms;k++) bossShoot(e, k/arms*TAU + e.t*2.4, 210, e.dmg*0.5, {col:'ember', r:8});
      }
      if(e.cd2<=0){
        e.cd2=enrage?3.8:5.8;
        // 全场地火点燃灼烧
        var fireCnt = enrage ? 5 : 3;
        for(k=0;k<fireCnt;k++) spawnHazard('fire', P.x+rand(-220,220), P.y+rand(-180,180), 54, 6.0, e.dmg*0.45);
      }
    } else if(e.mode==='wind'){
      e.windT-=dt;
      if(e.windT<=0){
        e.mode='dash';
      }
    } else {
      e.x+=e.dvx*dt; e.y+=e.dvy*dt; e.dashT-=dt;
      // 地狱烈焰冲刺路径留火
      if((e.fireTick=(e.fireTick||0)-dt)<=0){spawnHazard('fire',e.x,e.y,40,4.5,e.dmg*.4);e.fireTick=.08}
      if(Math.random()<0.7) parts.push(makePart(e.x, e.y, rand(-20,20), rand(-20,20), rand(3,6), 'ember', 0.4));
      if(hitWall(e.x,e.y,e.r*0.8)){ e.dashT=0; damageWall(e.x, e.y, e.r+14, e.dmg*3); }
      if(e.dashT<=0){
        e.mode='walk'; e.cd=enrage?2.2:3.6;
        var bRing = enrage ? 18 : 12;
        for(k=0;k<bRing;k++) bossShoot(e, k/bRing*TAU, 195, e.dmg*0.5, {col:'ember'});
      }
    }
  } else if(bk==='mandrill'){
    // 狂暴山魈：疯狂掷扔投石 + 四方撕裂爪击 + 地面碎裂震荡波
    if(e.mode==='walk'){
      e.x+=mx*spd*dt; e.y+=my*spd*dt;
      if(d<480 && e.cd<=0){ e.mode='crouch'; e.windT=enrage?0.3:0.49; e.tx=P.x; e.ty=P.y; e.landRadius=enrage?160:125; }
      if(e.cd2<=0 && d<520){
        e.cd2=enrage?2.0:3.2;
        // 疯狂掷扔投石（扇面飞石）
        var stN = enrage ? 5 : 3;
        for(q=-Math.floor(stN/2);q<=Math.floor(stN/2);q++) bossShoot(e, a+q*0.24, 240, e.dmg*0.55, {r:11});
      }
      if(e.cd3<=0 && d<220){
        e.cd3=enrage?2.4:3.6;
        // 四方撕裂爪击
        for(k=0;k<4;k++) bossShoot(e, a+k*Math.PI/2, 270, e.dmg*0.6, {r:8});
      }
    } else if(e.mode==='crouch'){
      e.windT-=dt;
      if(e.windT<=0){ e.mode='leap'; e.leapT=0; e.lx0=e.x; e.ly0=e.y; }
    } else if(e.mode==='leap'){
      e.leapT+=dt/(enrage?0.44:0.60);
      var kk=Math.min(1, e.leapT);
      e.x=lerp(e.lx0, e.tx, kk); e.y=lerp(e.ly0, e.ty, kk);
      e.hop=Math.sin(kk*Math.PI);
      if(kk>=1){
        e.mode='walk'; e.cd=enrage?1.7:3.0; e.hop=0;
        var shockR=e.landRadius;
        rings.push({x:e.x, y:e.y, r:16, maxR:shockR, life:0.48, max:0.48, dmg:0, hit:new Set(), ink:true});
        if(hyp(P.x-e.x, P.y-e.y)<shockR) hurtPlayer(e.dmg*(enrage?1.35:1.15), e.x, e.y,true);
        damageWall(e.x, e.y, e.r+30, 80);
        resolveWalls(e, e.r*0.84);
        G.shake=Math.max(G.shake, enrage?12:8);
        splat(e.x, e.y, 'rgba(25,23,19,0.7)', 2);
        var qn = enrage ? 14 : 8;
        for(k=0;k<qn;k++) bossShoot(e, k/qn*TAU, 195, e.dmg*0.48);
      }
    }
  } else if(bk==='jiao'){
    // 水泽蛟：喷吐毒潭腐蚀地面 + 水龙卷旋转吸附追逐 + 密集水波连环环射
    e.x+=mx*spd*dt; e.y+=my*spd*dt;
    if(e.cd<=0 && d<580){
      e.cd=enrage?1.2:2.0;
      // 密集水波连环环射
      var jiaoWays = enrage ? 7 : 5;
      for(q=-Math.floor(jiaoWays/2);q<=Math.floor(jiaoWays/2);q++) bossShoot(e, a+q*0.14, 255, e.dmg*0.55, {col:'water'});
    }
    if(e.cd2<=0){
      e.cd2=enrage?3.4:5.5;
      // 喷吐毒潭腐蚀地面
      spawnHazard('poison', P.x+rand(-90,90), P.y+rand(-90,90), enrage?68:54, 7.5, e.dmg*0.42);
      var swirlN = enrage ? 20 : 12;
      for(k=0;k<swirlN;k++) bossShoot(e, k/swirlN*TAU+e.t*1.2, 165, e.dmg*0.45, {col:'water'});
    }
    if(e.cd3<=0){
      e.cd3=enrage?4.5:6.8;
      // 水龙卷旋转吸附追逐（追踪水弹）
      for(k=0;k<(enrage?3:2);k++){
        bossShoot(e, a+(k-0.5)*0.6, 175, e.dmg*0.6, {col:'water', r:13, life:4.5, homing:1.9});
      }
    }
  } else if(bk==='frost'){
    // 万载雪魄：冰冻减速冰环 + 漫天暴风雪冰锥弹幕 + 绝对零度冰晶爆炸
    e.x+=mx*spd*dt; e.y+=my*spd*dt;
    if(e.cd<=0 && d<580){
      e.cd=enrage?1.0:1.75;
      // 漫天暴风雪冰锥弹幕
      var fways = enrage ? 7 : 5;
      for(q=-Math.floor(fways/2);q<=Math.floor(fways/2);q++) bossShoot(e, a+q*0.18+Math.sin(e.t*3)*0.08, 225, e.dmg*0.5, {frost:true, col:'frost'});
    }
    if(e.cd2<=0){
      e.cd2=enrage?4.0:6.8;
      // 冰冻减速冰环
      var fRing = enrage ? 18 : 12;
      for(k=0;k<fRing;k++) bossShoot(e, k/fRing*TAU, 175, e.dmg*0.42, {frost:true, col:'frost'});
      markStrike(e,e.x,e.y,enrage?210:170,.8,0,'chill');
    }
    if(e.cd3<=0){
      e.cd3=enrage?4.5:7.0;
      // 绝对零度冰晶爆炸（在玩家附近凝结冰晶后爆开）
      var cx0=P.x+rand(-80,80), cy0=P.y+rand(-80,80);
      markStrike(e,cx0,cy0,60,.8,.55,'ice');
    }
  } else if(bk==='cthulhu'){
    // 克苏鲁之影：全屏触手狂舞 + 疯狂精神尖啸弹幕 + 旧日之眼凝视射线
    e.x+=mx*spd*dt; e.y+=my*spd*dt;
    if(e.cd<=0 && d<620){
      e.cd=enrage?1.1:1.9;
      // 疯狂精神尖啸弹幕（交错螺旋）
      var cWays = enrage ? 9 : 6;
      for(k=0;k<cWays;k++) bossShoot(e, k/cWays*TAU + Math.sin(e.t*2.1)*0.6, 205, e.dmg*0.52, {col:'eldritch', r:8, homing:enrage?0.9:0.4});
    }
    if(e.cd2<=0){
      e.cd2=enrage?3.2:5.0;
      // 全屏触手狂舞：玩家周围地面涌出多根触手怪或暗影腐沼震荡
      var tentCnt = Math.min(MAX_FOES-countAlive(),enrage?2:1);
      if(tentCnt>0){
        for(k=0;k<tentCnt;k++){
          var tm=spawnEnemy('tentacle', P.x+rand(-190,190), P.y+rand(-160,160));
          if(tm){ tm.appear=0.2; tm.hp*=0.65; tm.maxHp*=0.65; }
        }
      }
      for(k=0;k<(enrage?5:3);k++) spawnHazard('eldritch', P.x+rand(-200,200), P.y+rand(-160,160), 56, 5.5, e.dmg*0.48);
    }
    if(e.cd3<=0 && d<520){
      e.cd3=enrage?3.4:5.4;
      // 交错凝视。第二条轴线在狂暴后才出现，离开交点即可躲开。
      for(let axis=0;axis<(enrage?2:1);axis++){
        const dir=a+axis*Math.PI/2;
        for(let i=-2;i<=2;i++){
          if(i===0&&axis)continue;
          markStrike(e,P.x+Math.cos(dir)*i*92,P.y+Math.sin(dir)*i*92,52,.85+axis*.22,1.05,'eye');
        }
      }
      pushText(e.x, e.y-e.r-24, 0, '旧日凝视！', 16, true);
    }
  } else if(bk==='asura_king'){
    // 六臂阿修罗：金刚伏魔杵重击 + 业火三昧环射 + 多臂六向怒斩突进
    if(e.mode==='walk'){
      e.x+=mx*spd*dt; e.y+=my*spd*dt;
      if(d<(enrage?460:380) && e.cd<=0 && e.los!==false)windUp(e,a,enrage?740:600,.38,enrage?.40:.55);
      if(e.cd2<=0 && d<560){
        e.cd2=enrage?1.4:2.2;
        // 业火三昧环射
        var aRing = enrage ? 12 : 8;
        for(k=0;k<aRing;k++) bossShoot(e, k/aRing*TAU + e.t*1.6, 235, e.dmg*0.52, {col:'ember', r:8});
      }
      if(e.cd3<=0 && d<340){
        e.cd3=enrage?2.6:4.0;
        // 六臂依次砸向同一圈，内圈和外侧留出闪避空间。
        for(k=0;k<6;k++){
          const dir=a+k*TAU/6;
          markStrike(e,e.x+Math.cos(dir)*125,e.y+Math.sin(dir)*125,enrage?72:62,.63+k*.065,.95);
        }
        SFX.wave();
      }
    } else if(e.mode==='wind'){
      e.windT-=dt;
      if(e.windT<=0){
        e.mode='dash';
      }
    } else {
      e.x+=e.dvx*dt; e.y+=e.dvy*dt; e.dashT-=dt;
      if(Math.random()<0.6) parts.push(makePart(e.x, e.y, rand(-30,30), rand(-30,30), rand(3,6), 'ember', 0.35));
      if(hitWall(e.x,e.y,e.r*0.8)){ e.dashT=0; damageWall(e.x, e.y, e.r+14, e.dmg*2.8); }
      if(e.dashT<=0){
        e.mode='walk'; e.cd=enrage?1.5:2.4;
        // 多臂六向怒斩剑气
        for(k=0;k<6;k++) bossShoot(e, a+k/6*TAU, 310, e.dmg*0.58, {col:'ember', r:7});
      }
    }
  } else if(bk==='jormungandr'){
    // 尘世巨蟒·耶梦加得：剧毒龙息扇面 + 天崩地裂泰山压顶 + 毒沼环绕
    if(e.mode==='walk'){
      e.x+=mx*spd*dt; e.y+=my*spd*dt;
      if(d<460 && e.cd<=0){ e.mode='crouch'; e.windT=enrage?0.32:0.51; e.tx=P.x; e.ty=P.y; e.landRadius=enrage?175:145; }
      if(e.cd2<=0 && d<560){
        e.cd2=enrage?1.5:2.4;
        // 剧毒龙息扇面
        var jWays = enrage ? 9 : 6;
        for(q=-Math.floor(jWays/2);q<=Math.floor(jWays/2);q++){
          bossShoot(e, a+q*0.14, 245, e.dmg*0.54, {col:'poison', r:8});
        }
      }
      if(e.cd3<=0){
        e.cd3=enrage?4.0:6.2;
        // 环世毒沼。正对移动方向留出一处缺口。
        const gap=hyp(P.vx,P.vy)>10?Math.atan2(P.vy,P.vx):a;
        const n=enrage?10:8;
        for(k=1;k<n;k++){
          const dir=gap+k*TAU/n;
          markStrike(e,P.x+Math.cos(dir)*172,P.y+Math.sin(dir)*172,57,.95,.48,'poison');
        }
      }
    } else if(e.mode==='crouch'){
      e.windT-=dt;
      if(e.windT<=0){ e.mode='leap'; e.leapT=0; e.lx0=e.x; e.ly0=e.y; }
    } else if(e.mode==='leap'){
      e.leapT+=dt/(enrage?0.45:0.62);
      var kj=Math.min(1, e.leapT);
      e.x=lerp(e.lx0, e.tx, kj); e.y=lerp(e.ly0, e.ty, kj);
      e.hop=Math.sin(kj*Math.PI);
      if(kj>=1){
        e.mode='walk'; e.cd=enrage?2.0:3.3; e.hop=0;
        var jShock=e.landRadius;
        rings.push({x:e.x, y:e.y, r:20, maxR:jShock, life:0.55, max:0.55, dmg:0, hit:new Set(), ink:true});
        if(hyp(P.x-e.x, P.y-e.y)<jShock) hurtPlayer(e.dmg*(enrage?1.3:1.15), e.x, e.y,true);
        damageWall(e.x, e.y, e.r+36, 95);
        resolveWalls(e, e.r*0.84);
        G.shake=Math.max(G.shake, 14);
        spawnHazard('poison', e.x, e.y, 76, 5.5, e.dmg*0.45);
        for(k=0;k<(enrage?16:10);k++) bossShoot(e, k/(enrage?16:10)*TAU, 200, e.dmg*0.5, {col:'poison'});
      }
    }
  }
  if(bk==='jormungandr'){
    // 相邻鳞节保持间距，腾跃和急转时仍然连贯。命中判定集中在头部。
    let prev=e;
    for(const segment of e.trail){
      const a=shotAngle(prev,segment);
      segment.x=prev.x+Math.cos(a)*e.r*.39;
      segment.y=prev.y+Math.sin(a)*e.r*.39;
      prev=segment;
    }
  }else if(bk==='jiao'){
    const last=e.trail[0];
    if(!last||hyp(last.x-e.x,last.y-e.y)>8){
      e.trail.unshift({x:e.x,y:e.y});
      if(e.trail.length>10)e.trail.pop();
    }
  }
}

function onBossKilled(e){
  if(e.sealedKing)winArena();
  const previous=huntStage();
  if(G.bossKills===1)toast("机师公输翎已入驻山口");
  G.bossKills=(G.bossKills|0)+1;
  if(G.bossKills===1)toast('铸甲隐士和牧人已入驻刃山山口');
  if(!G.killedBosses) G.killedBosses={};
  var bk=e.bk||'giant';
  G.killedBosses[bk]=(G.killedBosses[bk]|0)+1;
  if(e.altar){ e.altar.cleared=true; bossDone[e.altar.key]=1; }
  const first=G.killedBosses[bk]===1;
  gainXp(Math.round((e.xp||40)*(first?1.2:.32)));
  const stage=huntStage();
  if(stage!==previous){
    banner(stage<0?'五境已定':'主线 · '+HUNTS[stage].name,stage<0?'神话三战已完成，可继续探索五境':HUNTS[stage].goal+' · 按 J 查看');
  }else{
    banner(e.name+'已除',stage<0?'五境已定':HUNTS[stage].goal+' · '+huntCount(HUNTS[stage])+'/'+HUNTS[stage].need);
  }
  metaDirty=true;
}


function syncNpcPositions(changedOnly=false){
  for(var i=0;i<NPCS.length;i++){
    var n = NPCS[i];
    n.bx = START.x + n.ox;
    n.by = START.y + n.oy;
    const home=builds.find(b=>b.resident===n.id);
    if(changedOnly&&n.home===home)continue;
    n.home=home;
    n.x=n.tx=home?.x??n.bx;
    n.y=n.ty=home?home.y+(home.type==='lodge'?39:0):n.by;
    n.moveWait = n.moveWait || (2.5 + i*1.2);
    n.face = n.face || 1;
    n.walking = false;
  }
}
function updateNpcs(dt){
  if(npcOpen) return; // 正在对话时静止
  for(var i=0;i<NPCS.length;i++){
    var n=NPCS[i];
    if(!residentHere(n))continue;
    if(n.home){
      moveWorker(n,dt);
      continue;
    }
    n.bx = START.x + n.ox;
    n.by = START.y + n.oy;
    // 玩家靠近 70px 内时面向玩家并驻足交谈准备
    var dp = hyp(P.x - n.x, P.y - n.y);
    if(dp < 75){
      n.face = P.x >= n.x ? 1 : -1;
      n.walking = false;
      continue;
    }

    n.moveWait = (n.moveWait || 0) - dt;
    if(n.moveWait <= 0){
      // 随机决定是闲逛走动还是停下歇息
      if(!n.walking){
        // 在基地锚点周围 25~74px 范围内巡逻走动
        var rad = rand(25, 74);
        var ang = rand(0, TAU);
        n.tx = n.bx + Math.cos(ang) * rad;
        n.ty = n.by + Math.sin(ang) * rad;
        n.walking = true;
        n.moveWait = rand(2.2, 4.5);
      } else {
        // 歇息停步
        n.walking = false;
        n.moveWait = rand(2.5, 5.0);
      }
    }

    if(n.walking){
      var dx = n.tx - n.x, dy = n.ty - n.y;
      var d = hyp(dx, dy);
      if(d > 4){
        var spd = 28 * dt; // 悠闲散步速度
        n.x += (dx / d) * Math.min(spd, d);
        n.y += (dy / d) * Math.min(spd, d);
        n.face = dx >= 0 ? 1 : -1;
        n.stepT = (n.stepT || 0) + dt * 5.5;
      } else {
        n.walking = false;
        n.moveWait = rand(2.0, 4.0);
      }
    }
  }
}
function openNpcModal(npc){
  if(!npc) return;
  SFX.unlock();
  if(npc.guest){rescueHerbalist();saveNow()}
  curNpc = npc;
  marketMode='buy';
  npcOpen = true;
  renderNpcModal();
  showOverlay('npcModal');
  if(G.state==='playing'){ G.state='npc'; input.attack=false; }
}
function closeNpcModal(){
  npcOpen = false;
  curNpc = null;
  hideOverlay('npcModal');
  if(G.state==='npc'){ G.state='playing'; input.attack=input.mouseDown; }
}
function renderNpcModal(){
  if(!curNpc) return;
  setText($('npcPortrait'), curNpc.ch);
  setText($('npcRole'), curNpc.role);
  setText($('npcTitle'), curNpc.name);
  setText($('npcBubble'), curNpc.greet);
  $('npcWork').innerHTML=chorePanel(curNpc.home);
  $('marketNav').hidden=curNpc!==merchant;
  if(curNpc===merchant){renderMarket();return}
  var box=$('npcList');
  if(!box) return;
  var html='';
  for(const tr of [...residentOffers(curNpc),...curNpc.trades]){
    var doneOnce = tr.once && META.craft && META.craft[tr.once];
    var lv = tr.lv ? (META.craft[tr.lv]|0) : 0;
    var full = doneOnce || (tr.lv && lv>=(tr.max||5));
    var chips='';
    var hasAll=true;
    for(var k in tr.cost){
      var have=stockCount(k);
      if(have<tr.cost[k]) hasAll=false;
      chips+='<span class="ck'+(have<tr.cost[k]?' lack':'')+'">'+(MATCH[k]||k)+tr.cost[k]+'</span>';
    }
    if(tr.price)chips='<span class="ck">'+tr.price+' 山钱</span>';
    if(!chips) chips='<span class="ck">免费</span>';
    html+='<button class="frow'+(full?' max':'')+'" type="button" data-npctrade="'+tr.id+'"'+(full?' disabled':'')+'>'
        + '<span class="fch">'+tr.ch+'</span>'
        + '<span class="fmeta"><span class="fname">'+tr.name+'</span><span class="fdesc">'+(tr.lv?('已 '+lv+'/'+(tr.max||5)+' · '+tr.desc):tr.desc)+'</span></span>'
        + '<span class="fcost">'+(full?'已得':chips)+'</span>'
        + '</button>';
  }
  box.innerHTML=html;
}
function doNpcTrade(tid){
  if(tid.startsWith('home_'))return buyHomeOffer(tid);
  if(curNpc===merchant)return tradeAtMarket(tid);
  if(!curNpc) return;
  var tr=null;
  for(var i=0;i<curNpc.trades.length;i++) if(curNpc.trades[i].id===tid){ tr=curNpc.trades[i]; break; }
  if(!tr) return;
  if(tr.price||['hire','work','collect'].includes(tid))return travelTrade(curNpc,tr);
  if(tr.once && META.craft && META.craft[tr.once]){ toast('已领过此礼'); return; }
  if(tr.lv){
    var lv=META.craft[tr.lv]|0;
    if(lv>=(tr.max||5)){ toast('已强化至极境'); return; }
  }
  if(!stockHas(tr.cost)){ toast('材料不足'); setText($('npcBubble'), '「材料还差些火候，再去山里寻摸寻摸吧！」'); return; }
  if(tid==='build_lodge')return orderLodge(tr.cost);
  if(tr.out && bagIndex(tr.out)<0 && META.bag.length>=bagCap()){ toast('行囊满了'); return; }
  stockPay(tr.cost);
  if(tr.once){ if(!META.craft) META.craft={}; META.craft[tr.once]=1; }
  if(tr.lv){ if(!META.craft) META.craft={}; META.craft[tr.lv]=(META.craft[tr.lv]|0)+1; computeMods(); }
  if(tr.out) bagAdd(tr.out, tr.n||1);
  renderNpcModal();
  if(tr.tip){
    setText($('npcBubble'), '「'+tr.tip+'」');
  } else {
    setText($('npcBubble'), '「成交！这件 '+tr.name+' 拿好，祝少侠在刃山势如破竹！」');
    toast('获得：'+tr.name);
  }
  if(SFX.pick) SFX.pick();
  saveMeta(); metaDirty=true;
  renderBag(); renderMats(); syncHUD();
}
function drawQuad(e, look, col, r, ctx){
  var gait=Math.sin(e.t*(look==='boar'?9:13))*r*(e.mode==='dash'?0.34:0.22), k;
  // 腿
  ctx.strokeStyle='rgba(25,23,19,0.75)'; ctx.lineWidth=Math.max(2, r*0.16); ctx.lineCap='round';
  var legs=[[0.35,1],[0.35,-1],[-0.5,1],[-0.5,-1]];
  for(k=0;k<4;k++){
    var lx=legs[k][0]*r, sgn=legs[k][1], g=(k===0||k===3?gait:-gait);
    ctx.beginPath(); ctx.moveTo(lx, sgn*r*0.35); ctx.lineTo(lx+g-r*0.12, sgn*r*0.59);
    ctx.lineTo(lx+g+r*0.07,sgn*r*0.67); ctx.stroke();
  }
  // 尾
  if(look==='fox'){
    ctx.fillStyle=col;
    ctx.beginPath(); ctx.ellipse(-r*1.3, Math.sin(e.t*5)*r*0.12, r*0.62, r*0.3, 0, 0, TAU); ctx.fill();
    ctx.fillStyle='rgba(240,232,214,0.95)';
    ctx.beginPath(); ctx.ellipse(-r*1.78, Math.sin(e.t*5)*r*0.12, r*0.2, r*0.17, 0, 0, TAU); ctx.fill();
  } else if(look!=='boar'){
    ctx.strokeStyle=col; ctx.lineWidth=Math.max(2, r*0.14);
    ctx.beginPath(); ctx.moveTo(-r*0.95, 0); ctx.quadraticCurveTo(-r*1.35, Math.sin(e.t*6)*r*0.3, -r*1.55, Math.sin(e.t*6)*r*0.2); ctx.stroke();
  }
  // 身
  ctx.fillStyle=col;
  ctx.beginPath(); ctx.ellipse(-r*0.12, 0, r*0.98, r*(look==='boar'?0.66:0.52), 0, 0, TAU); ctx.fill();
  // 逆光下的鬃毛与肩胛随步伐起伏。
  var king=look==='wolfking';
  ctx.fillStyle=look==='fox'?'#de884e':look==='boar'?'#614639':look==='dog'?'#a07a56':'#8d9aa7';
  for(k=0;k<4;k++){
    var back=(0.38-k*0.23)*r, lift=Math.sin(e.t*8+k)*0.035;
    ctx.beginPath(); ctx.moveTo(back,-r*0.35); ctx.lineTo(back-r*0.5,(-0.51+lift)*r);
    ctx.lineTo(back-r*0.18,-r*0.12); ctx.fill();
  }
  if(king){
    // 鬃
    ctx.fillStyle='#2a2c2e';
    for(k=0;k<9;k++){
      var ma=-Math.PI/2+k/8*Math.PI;
      ctx.beginPath();
      ctx.moveTo(r*0.45+Math.cos(ma)*r*0.35, Math.sin(ma)*r*0.5);
      ctx.lineTo(r*0.3+Math.cos(ma)*r*0.85, Math.sin(ma)*r*(0.95+0.08*Math.sin(e.t*7+k)));
      ctx.lineTo(r*0.45+Math.cos(ma+0.25)*r*0.35, Math.sin(ma+0.25)*r*0.5);
      ctx.fill();
    }
  }
  if(look==='boar'){
    ctx.strokeStyle='rgba(20,16,12,0.7)'; ctx.lineWidth=1.4;
    for(k=0;k<4;k++){ ctx.beginPath(); ctx.moveTo(-r*0.6+k*r*0.3, -r*0.55); ctx.lineTo(-r*0.5+k*r*0.3, -r*0.7); ctx.stroke(); }
  }
  // 头
  var hr=r*(look==='boar'?0.48:0.42);
  ctx.translate(0,Math.sin(e.t*6)*0.045*r);
  ctx.fillStyle=col;
  ctx.beginPath(); ctx.arc(r*0.82, 0, hr, 0, TAU); ctx.fill();
  // 耳
  if(look!=='boar'){
    ctx.beginPath();
    ctx.moveTo(r*0.78, -hr*0.6); ctx.lineTo(r*0.55, -hr*1.35); ctx.lineTo(r*0.98, -hr*0.8);
    ctx.moveTo(r*0.78, hr*0.6); ctx.lineTo(r*0.55, hr*1.35); ctx.lineTo(r*0.98, hr*0.8);
    ctx.fill();
  }
  if(king||look==='wolf'){
    for(var side=-1;side<=1;side+=2){
      ctx.fillStyle=king?'#f1b955':'#aab3c4';
      ctx.beginPath(); ctx.moveTo(1.08*r,side*0.23*r); ctx.lineTo(0.31*r,side*0.49*r);
      ctx.lineTo(0.79*r,side*0.12*r); ctx.fill();
    }
    if(king){
      ctx.lineWidth=r*0.08; ctx.strokeStyle='#f9e9b7';
      ctx.beginPath(); ctx.arc(0.43*r,0,0.21*r,1.2,5.1); ctx.stroke();
    }
  } else if(look==='dog'){
    ctx.strokeStyle='#a53123'; ctx.lineWidth=r*0.16;
    ctx.beginPath(); ctx.moveTo(0.43*r,-0.38*r);ctx.lineTo(0.43*r,0.38*r);ctx.stroke();
    ctx.fillStyle='#ffd67e';ctx.beginPath();ctx.arc(0.43*r,-0.23*r,r*0.075,0,TAU);ctx.fill();
  }
  // 吻
  ctx.fillStyle=(look==='fox')?'rgba(240,232,214,0.95)':'rgba(25,23,19,0.55)';
  ctx.beginPath(); ctx.ellipse(r*1.18, 0, r*(look==='boar'?0.24:0.22), r*(look==='boar'?0.22:0.14), 0, 0, TAU); ctx.fill();
  if(look==='boar'){
    ctx.strokeStyle='rgba(240,232,214,0.95)'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(r*1.1, -r*0.18); ctx.quadraticCurveTo(r*1.35, -r*0.3, r*1.3, -r*0.45); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(r*1.1, r*0.18); ctx.quadraticCurveTo(r*1.35, r*0.3, r*1.3, r*0.45); ctx.stroke();
  }
  // 眼
  ctx.fillStyle=king?'#fa6348':'#ffe8af';
  for(var eye=-1;eye<=1;eye+=2){
    ctx.beginPath(); ctx.ellipse(r*0.92,eye*hr*0.4,Math.max(1.5,r*0.11),Math.max(0.8,r*0.048),eye*-0.6,0,TAU); ctx.fill();
  }
  ctx.lineCap='butt';
}
function drawBlobBoss(e, look, col, r, ctx){
  var k;
  if(look==='flame' || look==='frost'){
    for(k=0;k<10;k++){
      var aa=k/10*TAU+e.t*(look==='flame'?0.8:0.2);
      var ln=r*(look==='flame' ? 1.35+0.15*Math.sin(e.t*9+k*1.7) : 1.4);
      ctx.fillStyle= look==='flame' ? 'rgba(214,96,40,0.85)' : 'rgba(236,244,250,0.95)';
      ctx.beginPath();
      ctx.moveTo(Math.cos(aa-0.18)*r*0.9, Math.sin(aa-0.18)*r*0.9);
      ctx.lineTo(Math.cos(aa)*ln, Math.sin(aa)*ln);
      ctx.lineTo(Math.cos(aa+0.18)*r*0.9, Math.sin(aa+0.18)*r*0.9);
      ctx.fill();
    }
  }
  ctx.beginPath();
  for(var s=0;s<=12;s++){
    var ang=s/12*TAU, rr=r*(1+0.1*Math.sin(ang*3+e.seed+e.t*3));
    if(s===0) ctx.moveTo(Math.cos(ang)*rr, Math.sin(ang)*rr); else ctx.lineTo(Math.cos(ang)*rr, Math.sin(ang)*rr);
  }
  ctx.closePath();
  ctx.fillStyle=col; ctx.fill();
  if(look==='flame'){
    var g=ctx.createRadialGradient(0,0,2,0,0,r*0.8);
    g.addColorStop(0,'rgba(236,140,60,0.75)'); g.addColorStop(1,'rgba(236,140,60,0)');
    ctx.fillStyle=g; ctx.beginPath(); ctx.arc(0,0,r*0.8,0,TAU); ctx.fill();
  }
  if(look==='frost'){ ctx.strokeStyle='rgba(90,130,160,0.7)'; ctx.lineWidth=1.6; ctx.stroke(); }
  if(look==='giant'||look==='ink'||look==='mini'||look==='spitter'||look==='splitter'||look==='charger'){
    drawInkMask(ctx,e,look,r);
    return;
  }
  if(look==='mandrill'){
    // 臂
    ctx.strokeStyle=col; ctx.lineWidth=r*0.3; ctx.lineCap='round';
    var sw=Math.sin(e.t*7)*0.4;
    ctx.beginPath(); ctx.moveTo(0,-r*0.7); ctx.lineTo(r*0.9, -r*1.1+sw*r); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, r*0.7); ctx.lineTo(r*0.9, r*1.1-sw*r); ctx.stroke();
    ctx.lineCap='butt';
    // 红脸
    ctx.fillStyle='#b0402e';
    ctx.beginPath(); ctx.ellipse(r*0.5, 0, r*0.42, r*0.5, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle='rgba(60,100,150,0.9)'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(r*0.3, -r*0.2); ctx.lineTo(r*0.3, r*0.2); ctx.moveTo(r*0.45, -r*0.26); ctx.lineTo(r*0.45, r*0.26); ctx.stroke();
    ctx.fillStyle='#F2EAD8';
    ctx.beginPath(); ctx.moveTo(r*0.82, -r*0.16); ctx.lineTo(r*0.98, -r*0.08); ctx.lineTo(r*0.82, -r*0.02); ctx.fill();
    ctx.beginPath(); ctx.moveTo(r*0.82, r*0.16); ctx.lineTo(r*0.98, r*0.08); ctx.lineTo(r*0.82, r*0.02); ctx.fill();
  }
  var ec=(look==='frost')?'#1d2a33':(look==='flame'?'#F5C060':'#EFE7D6');
  ctx.fillStyle=ec;
  ctx.beginPath(); ctx.arc(r*0.62, -r*0.25, Math.max(2, r*0.09), 0, TAU); ctx.arc(r*0.62, r*0.25, Math.max(2, r*0.09), 0, TAU); ctx.fill();
}
// 墨妖的面具是墨壳裂开后露出的骨瓷，每个变体都有独立轮廓。
function drawInkMask(g,e,look,r){
  const color={giant:'#ee9a63',ink:'#80dfc5',mini:'#b7d9ef',spitter:'#bada69',splitter:'#b49bfe',charger:'#fe6f4b'}[look];
  const beat=Math.sin(e.t*6+e.seed);
  g.save(); g.scale(r,r);
  if(look==='giant'){
    for(let side=-1;side<=1;side+=2){
      g.save(); g.scale(1,side); g.translate(beat*side*0.14,0);
      g.fillStyle='#17191b'; g.strokeStyle=color; g.lineWidth=0.04;
      g.beginPath(); g.moveTo(-0.58,0.55); g.lineTo(0.17,1.34);
      g.lineTo(0.92,1.22);g.lineTo(0.98,0.78);g.lineTo(0.16,0.59);g.closePath();g.fill();g.stroke();
      g.fillStyle='#525052';g.fillRect(0.27,0.84,0.47,0.29);
      g.strokeStyle='#161818';
      for(let k=0;k<3;k++){
        g.beginPath(); g.moveTo(0.35,0.92+k*0.09); g.lineTo(0.77,0.92+k*0.09);g.stroke();
      }
      g.restore();
    }
  }
  if(look==='charger'||look==='giant'){
    g.fillStyle='#f1c893';
    for(let s=-1;s<=1;s+=2){
      g.beginPath();g.moveTo(0.01,s*0.46);g.quadraticCurveTo(0.72,s*1.21,1.38,s*0.59);
      g.quadraticCurveTo(0.5,s*0.77,0.28,s*0.28);g.fill();
    }
  }
  if(look==='mini'||look==='ink'){
    for(let k=0;k<3;k++){
      g.fillStyle=k===1?color:'#1b1916';g.beginPath();
      g.ellipse(-1.14-0.1*Math.sin(e.t*5+k),0.48*(k-1),0.25,0.105,0,0,TAU);g.fill();
    }
  }
  g.fillStyle='#ddd5be';g.beginPath();g.moveTo(-0.55,-0.56);g.lineTo(0.36,-0.51);
  g.lineTo(0.87,0);g.lineTo(0.36,0.51);g.lineTo(-0.55,0.56);g.lineTo(-0.31,0);g.fill();
  for(let k=-1;k<=1;k+=2){
    g.fillStyle='#322430';g.beginPath();g.ellipse(0.26,k*0.25,0.33,0.125,-k*0.39,0,TAU);g.fill();
    g.fillStyle=color;g.beginPath();g.arc(0.34,k*0.23,0.088+beat*0.02,0,TAU);g.fill();
  }
  if(look==='splitter'||look==='giant'){
    g.lineWidth=0.08;g.strokeStyle=color;
    g.beginPath();g.moveTo(-0.88,-0.35);g.lineTo(0.06,0.09);g.lineTo(-0.24,-0.13);g.lineTo(0.9,0);g.stroke();
  }
  if(look==='spitter'){
    g.fillStyle='#324324';g.beginPath();g.arc(0.83,0,0.34,0,TAU);g.fill();
    g.fillStyle=color;g.beginPath();g.arc(0.91,0,0.19+beat*0.07,0,TAU);g.fill();
  }
  g.restore();
}
function drawCreature(e, surface=ctx){ drawMonster(e, surface); }
function drawMonster(e, ctx){
  var r=e.r, bk=(e.type==='boss')?e.bk:null;
  var look=bk ? BOSSDEF[bk].look : e.type;
  var col=e.flash>0 ? '#A8332A' : (bk ? BOSSDEF[bk].col : (BEASTCOL[e.type]||'#1a1814'));
  var f=e.face??(e.seesPlayer===false?e.seed:Math.atan2(P.y-e.y,P.x-e.x));
  var hop=(e.hop||0);
  if((look==='serpent' || look==='jormungandr') && e.trail && e.trail.length){
    ctx.save(); ctx.globalAlpha*=e.appear;
    for(var i=e.trail.length-1;i>=1;i--){
      var tp=e.trail[i], tr=r*(0.88-i*0.055);
      if(look==='jormungandr'){
        ctx.save();ctx.translate(tp.x,tp.y);ctx.rotate(shotAngle(tp,e.trail[i-1]));
        ctx.scale(tr,tr);
        ctx.fillStyle='#112c29';ctx.beginPath();ctx.arc(0,0,1,0,TAU);ctx.fill();
        ctx.fillStyle=i%2?col:'#325c47';ctx.beginPath();ctx.arc(.04,0,.9,0,TAU);ctx.fill();
        ctx.fillStyle=i%2?'#87ba62':'#d3d68b';ctx.beginPath();
        ctx.moveTo(-1.16,0);ctx.lineTo(0,-.42);ctx.lineTo(-.33,0);ctx.lineTo(0,.42);ctx.fill();
        ctx.restore();
      }else{
        ctx.fillStyle=i%2?col:'#3d6a6c';
        ctx.beginPath(); ctx.arc(tp.x, tp.y, Math.max(5,tr), 0, TAU); ctx.fill();
      }
    }
    ctx.restore();
  }
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.globalAlpha*=e.appear;
  if(look==='color'){ ctx.globalAlpha *= (0.45 + 0.35*Math.sin(e.t*5)); }
  ctx.fillStyle='rgba(25,23,19,'+(0.16*(1-hop*0.5)).toFixed(3)+')';
  ctx.beginPath(); ctx.ellipse(3, r*0.55, r*1.1*(1-0.3*hop), r*0.42, 0, 0, TAU); ctx.fill();
  ctx.translate(0, -hop*34);
  ctx.rotate(f);
  if(e.mode==='crouch') ctx.scale(0.88, 1.12);
  if(OUTLAND[look])drawOutlander(ctx,e,look,r);
  else if(REALM_SKINS[look]) drawRealmCreature(ctx,e,look,col,r);
  else if(look==='dog'||look==='fox'||look==='wolf'||look==='boar'||look==='wolfking') drawQuad(e, look, col, r, ctx);
  else if(look==='serpent'){
    ctx.fillStyle=col;
    ctx.beginPath(); ctx.ellipse(0, 0, r*1.15, r*0.78, 0, 0, TAU); ctx.fill();
    ctx.fillStyle='rgba(220,200,120,0.9)';
    ctx.beginPath(); ctx.moveTo(-r*0.2, -r*0.6); ctx.lineTo(-r*0.65, -r*1.15); ctx.lineTo(-r*0.05, -r*0.7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-r*0.2, r*0.6); ctx.lineTo(-r*0.65, r*1.15); ctx.lineTo(-r*0.05, r*0.7); ctx.fill();
    ctx.fillStyle='#F2D27A';
    ctx.beginPath(); ctx.arc(r*0.55, -r*0.3, 3.2, 0, TAU); ctx.arc(r*0.55, r*0.3, 3.2, 0, TAU); ctx.fill();
  } else if(look==='deepone'){
    // 深潜者：水墨触须外圈 + 湿润鳞片躯体 + 幽绿邪眼
    var tN = 5;
    ctx.strokeStyle=col; ctx.lineWidth=3.2; ctx.lineCap='round';
    for(var ti=0;ti<tN;ti++){
      var ta = (ti/(tN-1)-0.5)*1.5 + Math.sin(e.t*5+ti)*0.22;
      ctx.beginPath();
      ctx.moveTo(r*0.4, (ti-(tN-1)/2)*r*0.2);
      ctx.quadraticCurveTo(r*0.95, Math.sin(ta)*r*0.9, r*1.38, Math.sin(ta*1.3)*r*0.7);
      ctx.stroke();
    }
    ctx.fillStyle=col;
    ctx.beginPath(); ctx.ellipse(0, 0, r*0.95, r*0.75, 0, 0, TAU); ctx.fill();
    ctx.fillStyle='#8ef2b8';
    ctx.beginPath(); ctx.arc(r*0.45, -r*0.25, Math.max(2.2,r*0.1), 0, TAU); ctx.arc(r*0.45, r*0.25, Math.max(2.2,r*0.1), 0, TAU); ctx.fill();
    ctx.lineCap='butt';
  } else if(look==='color'){
    // 星之彩碎片：多瓣异色星芒
    var cg = ctx.createRadialGradient(0,0,2,0,0,r*1.3);
    cg.addColorStop(0,'rgba(218,118,242,0.92)');
    cg.addColorStop(0.55,'rgba(116,74,196,0.55)');
    cg.addColorStop(1,'rgba(74,40,120,0)');
    ctx.fillStyle=cg; ctx.beginPath(); ctx.arc(0,0,r*1.3,0,TAU); ctx.fill();
    ctx.fillStyle='#f6d4ff';
    ctx.beginPath();
    for(var ci=0;ci<8;ci++){
      var ca=ci/8*TAU+e.t*2.4, cr=(ci%2===0)?r*1.05:r*0.45;
      if(ci===0) ctx.moveTo(Math.cos(ca)*cr, Math.sin(ca)*cr);
      else ctx.lineTo(Math.cos(ca)*cr, Math.sin(ca)*cr);
    }
    ctx.closePath(); ctx.fill();
  } else if(look==='tentacle'){
    // 狂乱触手怪：盘曲多节触手
    ctx.fillStyle='rgba(20,16,24,0.85)';
    ctx.beginPath(); ctx.arc(0,0,r*0.65,0,TAU); ctx.fill();
    ctx.strokeStyle=col; ctx.lineWidth=r*0.36; ctx.lineCap='round';
    var w1=Math.sin(e.t*6)*r*0.5, w2=Math.cos(e.t*5)*r*0.4;
    ctx.beginPath(); ctx.moveTo(0,0); ctx.bezierCurveTo(r*0.4,w1, r*0.9,-w2, r*1.35,w1*0.6); ctx.stroke();
    ctx.fillStyle='#d45a78';
    ctx.beginPath(); ctx.arc(r*0.5, -r*0.2, 2.2, 0, TAU); ctx.arc(r*0.8, r*0.18, 2.0, 0, TAU); ctx.fill();
    ctx.lineCap='butt';
  } else if(look==='rakshasa' || look==='asura'){
    // 罗刹 / 阿修罗：多臂挥砍剪影 + 朱红怒眼
    var arms = look==='asura'?2:1;
    ctx.strokeStyle=col; ctx.lineWidth=Math.max(3, r*0.22); ctx.lineCap='round';
    for(var ai=1;ai<=arms;ai++){
      var swA = Math.sin(e.t*9 + ai*1.2)*0.45;
      ctx.beginPath(); ctx.moveTo(0,-r*0.45); ctx.lineTo(r*(0.8+ai*0.18), -r*(0.65+ai*0.2)+swA*r); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, r*0.45); ctx.lineTo(r*(0.8+ai*0.18),  r*(0.65+ai*0.2)-swA*r); ctx.stroke();
    }
    ctx.fillStyle=col;
    ctx.beginPath(); ctx.arc(0,0,r*0.82,0,TAU); ctx.fill();
    ctx.fillStyle='#e84a3c';
    ctx.beginPath(); ctx.arc(r*0.42, -r*0.24, Math.max(2,r*0.1), 0, TAU); ctx.arc(r*0.42, r*0.24, Math.max(2,r*0.1), 0, TAU); ctx.fill();
    ctx.lineCap='butt';
  } else if(look==='garuda'){
    // 迦楼罗：金翅振羽剪影
    var flap=Math.sin(e.t*12)*r*0.4;
    ctx.fillStyle=col;
    ctx.beginPath(); ctx.moveTo(r*0.8,0); ctx.lineTo(-r*0.4,-r*1.4+flap); ctx.lineTo(-r*0.8,-r*0.3); ctx.lineTo(-r*0.8,r*0.3); ctx.lineTo(-r*0.4,r*1.4-flap); ctx.closePath(); ctx.fill();
    ctx.fillStyle='#f0c450';
    ctx.beginPath(); ctx.moveTo(r*0.65,-r*0.2); ctx.lineTo(r*1.25,0); ctx.lineTo(r*0.65,r*0.2); ctx.closePath(); ctx.fill();
  } else if(look==='minotaur'){
    // 弥诺陶洛斯：牛角冲撞剪影
    ctx.fillStyle=col;
    ctx.beginPath(); ctx.ellipse(0,0,r*0.95,r*0.75,0,0,TAU); ctx.fill();
    ctx.strokeStyle='#e8dfc8'; ctx.lineWidth=3.2; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(r*0.3,-r*0.55); ctx.quadraticCurveTo(r*0.95,-r*1.1, r*1.25,-r*0.7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(r*0.3, r*0.55); ctx.quadraticCurveTo(r*0.95, r*1.1, r*1.25, r*0.7); ctx.stroke();
    ctx.fillStyle='#e84a3c';
    ctx.beginPath(); ctx.arc(r*0.55,-r*0.25,2.3,0,TAU); ctx.arc(r*0.55,r*0.25,2.3,0,TAU); ctx.fill();
    ctx.lineCap='butt';
  } else if(look==='medusa'){
    // 美杜莎：蛇发盘绕 + 碧绿石化眼
    ctx.strokeStyle='#243d27'; ctx.lineWidth=2.4; ctx.lineCap='round';
    for(var si=0;si<7;si++){
      var sa=si/7*TAU+e.t*1.5;
      ctx.beginPath(); ctx.moveTo(Math.cos(sa)*r*0.5, Math.sin(sa)*r*0.5);
      ctx.lineTo(Math.cos(sa+0.25)*r*1.25, Math.sin(sa+0.25)*r*1.25); ctx.stroke();
    }
    ctx.fillStyle=col; ctx.beginPath(); ctx.arc(0,0,r*0.8,0,TAU); ctx.fill();
    ctx.fillStyle='#8cf56c';
    ctx.beginPath(); ctx.arc(r*0.4,-r*0.22,2.6,0,TAU); ctx.arc(r*0.4,r*0.22,2.6,0,TAU); ctx.fill();
    ctx.lineCap='butt';
  } else if(look==='cyclops'){
    // 独眼巨人：巨躯 + 额心独目
    ctx.fillStyle=col;
    ctx.beginPath(); ctx.arc(0,0,r*0.98,0,TAU); ctx.fill();
    ctx.fillStyle='#F2EAD8';
    ctx.beginPath(); ctx.arc(r*0.45,0,r*0.28,0,TAU); ctx.fill();
    ctx.fillStyle='#A8332A';
    ctx.beginPath(); ctx.arc(r*0.52,0,r*0.13,0,TAU); ctx.fill();
  } else if(look==='anubis'){
    // 阿努比斯死灵侍从：黑金胡狼首耳 + 骨矛
    ctx.fillStyle=col;
    ctx.beginPath(); ctx.ellipse(0,0,r*0.95,r*0.72,0,0,TAU); ctx.fill();
    ctx.fillStyle='#c99b3b';
    ctx.beginPath(); ctx.moveTo(-r*0.1,-r*0.5); ctx.lineTo(-r*0.45,-r*1.4); ctx.lineTo(r*0.25,-r*0.7); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-r*0.1,r*0.5); ctx.lineTo(-r*0.45,r*1.4); ctx.lineTo(r*0.25,r*0.7); ctx.closePath(); ctx.fill();
    ctx.strokeStyle='#e8dfc8'; ctx.lineWidth=2.6;
    ctx.beginPath(); ctx.moveTo(-r*0.6,r*0.65); ctx.lineTo(r*1.25,r*0.65); ctx.stroke();
    ctx.fillStyle='#f4cf58'; ctx.beginPath(); ctx.arc(r*0.45,-r*0.22,2.2,0,TAU); ctx.arc(r*0.45,r*0.22,2.2,0,TAU); ctx.fill();
  } else if(look==='scarab'){
    // 圣甲虫群：流金甲壳 + 六足急振
    ctx.fillStyle=col;
    ctx.beginPath(); ctx.ellipse(0,0,r*1.05,r*0.8,0,0,TAU); ctx.fill();
    ctx.strokeStyle='#f5d96e'; ctx.lineWidth=1.5;
    ctx.beginPath(); ctx.moveTo(-r*0.9,0); ctx.lineTo(r*0.9,0); ctx.stroke();
    ctx.strokeStyle='#3a2e12'; ctx.lineWidth=1.8;
    for(var sci=-1;sci<=1;sci++){
      var sw=Math.sin(e.t*24+sci)*r*0.2;
      ctx.beginPath(); ctx.moveTo(sci*r*0.4,-r*0.7); ctx.lineTo(sci*r*0.4+sw,-r*1.2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(sci*r*0.4,r*0.7); ctx.lineTo(sci*r*0.4-sw,r*1.2); ctx.stroke();
    }
  } else if(look==='berserker'){
    // 北欧狂战士：双斧 + 血红狂气
    var lowHp = e.hp < e.maxHp*0.5;
    if(lowHp){
      ctx.strokeStyle='rgba(220,50,40,0.65)'; ctx.lineWidth=2.5;
      ctx.beginPath(); ctx.arc(0,0,r*1.18,0,TAU); ctx.stroke();
    }
    ctx.fillStyle=col; ctx.beginPath(); ctx.arc(0,0,r*0.85,0,TAU); ctx.fill();
    ctx.fillStyle='#d8d3c8';
    ctx.beginPath(); ctx.moveTo(r*0.3,-r*0.65); ctx.lineTo(r*1.1,-r*1.0); ctx.lineTo(r*0.9,-r*0.35); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(r*0.3,r*0.65); ctx.lineTo(r*1.1,r*1.0); ctx.lineTo(r*0.9,r*0.35); ctx.closePath(); ctx.fill();
    ctx.fillStyle='#ff483b'; ctx.beginPath(); ctx.arc(r*0.42,-r*0.22,2.4,0,TAU); ctx.arc(r*0.42,r*0.22,2.4,0,TAU); ctx.fill();
  } else if(look==='valkyrie'){
    // 女武神之影：冷银双翼 + 寒光长枪
    var vf=Math.sin(e.t*10)*r*0.25;
    ctx.fillStyle='rgba(198,214,230,0.85)';
    ctx.beginPath(); ctx.moveTo(-r*0.1,-r*0.3); ctx.lineTo(-r*1.1,-r*1.3+vf); ctx.lineTo(-r*0.7,-r*0.2); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-r*0.1,r*0.3); ctx.lineTo(-r*1.1,r*1.3-vf); ctx.lineTo(-r*0.7,r*0.2); ctx.closePath(); ctx.fill();
    ctx.fillStyle=col; ctx.beginPath(); ctx.arc(0,0,r*0.78,0,TAU); ctx.fill();
    ctx.strokeStyle='#e6eff7'; ctx.lineWidth=2.6;
    ctx.beginPath(); ctx.moveTo(-r*0.4,0); ctx.lineTo(r*1.45,0); ctx.stroke();
  } else if(look==='xingtian'){
    // 刑天残魂：无首双乳目腹口 + 巨斧重盾
    ctx.fillStyle=col; ctx.beginPath(); ctx.arc(0,0,r*0.92,0,TAU); ctx.fill();
    ctx.fillStyle='#e85242';
    ctx.beginPath(); ctx.arc(r*0.35,-r*0.25,3.2,0,TAU); ctx.arc(r*0.35,r*0.25,3.2,0,TAU); ctx.fill();
    ctx.strokeStyle='#e85242'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(r*0.12,-r*0.2); ctx.lineTo(r*0.12,r*0.2); ctx.stroke();
    // 右斧左盾
    ctx.fillStyle='#c9beae';
    ctx.beginPath(); ctx.moveTo(r*0.5,r*0.5); ctx.lineTo(r*1.25,r*0.95); ctx.lineTo(r*0.95,r*0.25); ctx.closePath(); ctx.fill();
    ctx.strokeStyle=e.shieldUp?'#f0c450':'#7e7464'; ctx.lineWidth=e.shieldUp?4.5:2.8;
    ctx.beginPath(); ctx.arc(r*0.55,-r*0.25,r*0.75,-0.9,0.5); ctx.stroke();
  } else if(look==='nine_fox'){
    // 九尾妖狐：九尾扇开 + 魅惑绯眼
    ctx.strokeStyle=col; ctx.lineWidth=2.6; ctx.lineCap='round';
    for(var fi=0;fi<9;fi++){
      var fa=(fi-4)*0.24 + Math.PI + Math.sin(e.t*5+fi)*0.12;
      ctx.beginPath(); ctx.moveTo(-r*0.3,0); ctx.lineTo(Math.cos(fa)*r*1.4, Math.sin(fa)*r*1.4); ctx.stroke();
    }
    ctx.fillStyle='#d95b66'; ctx.beginPath(); ctx.ellipse(0,0,r*0.9,r*0.65,0,0,TAU); ctx.fill();
    ctx.fillStyle='#ff94d4'; ctx.beginPath(); ctx.arc(r*0.45,-r*0.2,2.4,0,TAU); ctx.arc(r*0.45,r*0.2,2.4,0,TAU); ctx.fill();
    ctx.lineCap='butt';
  }
  else drawBlobBoss(e, look, col, r, ctx);
  ctx.restore();
  if(e.venomT>0){
    ctx.strokeStyle='#b1ed63';ctx.lineWidth=2;
    ctx.beginPath();ctx.arc(e.x,e.y,r*1.15,-Math.PI/2,TAU*e.venomT/3-Math.PI/2);ctx.stroke();
  }
  if(e.slowT>0){
    ctx.strokeStyle='rgba(44,70,82,0.5)'; ctx.lineWidth=1.3;
    ctx.beginPath(); ctx.arc(e.x, e.y, r*1.1, 0, TAU); ctx.stroke();
  }
}

// 地图上的遗迹、巢、祭坛

// ================= 属性 =================
// 一切成长都来自「锻物」：材料在 meta 里，跨生死累积
function computeMods(){
  var c = META.craft || {};
  var M = META.lv || {};
  function L(k){ return c[k]|0; }
  var eq = META.equip || {};
  var bon = {hp:0, spd:0, dash:0, ult:0, drink:0, dmgRed:0, dashDist:0, lifesteal:0, mythRed:0, sanity:0, crit:0, freeze:0, frostDmg:0};
  var bmul=1, blen=0, barc=0, bsw=1;
  var slots=EQUIP_SLOTS, i, k;
  for(i=0;i<slots.length;i++){
    if(slots[i]==='blade'&&activeForm())continue;
    var it = ITEMS[eq[slots[i]]];
    if(!it || !it.stats) continue;
    for(k in it.stats){
      var v=it.stats[k];
      if(k==='dmgMul') bmul*=v;
      else if(k==='lenAdd') blen+=v;
      else if(k==='arcAdd') barc+=v;
      else if(k==='swingMul') bsw*=v;
      else bon[k]=(bon[k]||0)+v;
    }
  }
  var m = {
    dmg:      12 * (1 + 0.09*L('quench')) * (1 + 0.06*(M.atk||0)) * bmul * (1 + (bon.frostDmg||0)) * (1 + 0.08*(META.craft&&META.craft.blueprint?META.craft.blueprint:0)),
    bladeLen: (68 * (1 + 0.05*L('extend')) * (1 + 0.04*(M.len||0))) + blen,
    arc:      Math.min(2.9, 2.0 + barc),
    swingCd:  Math.max(0.12, 0.44*bsw / (1 + 0.045*(M.swi||0))),
    speed:    208 * (1 + bon.spd) * (1 + 0.03*(M.spd||0)),
    dashCd:   Math.max(0.32, 1.15 * (1 + bon.dash)),
    dashDist: 1 + (bon.dashDist||0),
    maxHp:    100 + bon.hp + 10*(M.hp||0),
    ult:      1 + bon.ult,
    drink:    bon.drink,
    dmgRed:   Math.min(0.65, bon.dmgRed||0),
    lifesteal:bon.lifesteal||0,
    mythRed:  Math.min(0.60, bon.mythRed||0),
    sanity:   bon.sanity||0,
    soar:     !!bon.soar,
    venom:    bon.venom||0,
    crit:     Math.min(0.75, bon.crit||0),
    shock:0, chain:0, step:bon.dash<-0.05?1:0, burn:0, back:0, throwB:0,
    freeze:bon.freeze||0, pull:0, wrath:0, echo:0, xpGain:1
  };
  // 修行：属性
  var PL=plState(), A=PL.attr, PK=PL.perks;
  m.dmg*=1+0.04*(A.str|0);
  m.maxHp+=8*(A.vit|0);
  m.speed*=1+0.02*(A.agi|0);
  m.swingCd=Math.max(0.12, m.swingCd/(1+0.025*(A.agi|0)));
  m.ult*=1+0.05*(A.wis|0);
  m.xpGain=(1+0.06*(M.xp||0))*(1+0.03*(A.wis|0));
  // 修行：特长
  for(const key of ['back','throwB','chain','shock','burn','freeze','echo','wrath']){
    m[key]=(bon[key]||0)+(PK[key]|0);
  }
  m.drink+=(PK.drink|0); m.gather=PK.gather|0; m.tame=PK.tame|0;
  m.dmg*=1+0.08*(PK.edge|0);
  m.dashCd=Math.max(0.3, m.dashCd*(1-0.1*(PK.swift|0)));
  m.guard=PK.guardP|0; m.luck=(PK.luck|0)+(bon.luck||0);m.trapWard=!!bon.trapWard; m.bond=PK.bond|0;

  // 新增进阶特长属性映射
  for(const key of ['sword_qi','thunder_cnt','thunder_dmg','windwalk','iron_skin','spirit_sync']){
    m[key]=(bon[key]||0)+(PK[key]|0);
  }
  for(const key of ['snowstep','thorns','firefan','stormseal','firewheel','fangs','dreameye'])m[key]=!!bon[key];
  if(m.windwalk > 0) m.speed *= (1 + 0.15*m.windwalk);
  // 兵器种类
  var wit=ITEMS[eq.blade], wt=activeForm()?'form':(wit&&wit.wtype)||'blade', WD=WTYPE[wt];
  m.wallSight=!!bon.wallSight;
  m.wtype=wt;
  m.dmg*=WD.dmg;
  m.bladeLen*=WD.len;
  m.swingCd=Math.max(0.12, m.swingCd*WD.cd);
  m.arc=(WD.arc!=null)?WD.arc:Math.min(2.9, m.arc+(WD.arcAdd||0));
  m.chop=WD.chop||1;
  m.quake=WD.quake||0;
  if(wt==='hammer' && wit && wit.stats && wit.stats.dmgMul) m.quake=1.4;
  applyHeroTrait(m);
  trainHero(m);
  if(wt==='form'){
    const id=activeForm(),boss=BOSSDEF[id];
    const pace=boss?76+boss.speed*1.25+8*boss.tier:ETYPES[id].speed*1.31;
    m.speed=Math.max(m.speed*1.08,pace*1.12);
    m.dmgRed=1-(1-m.dmgRed)*.90;
  }
  m.maxMp=80+(m.mana||0)+(bon.mana||0)+4*(A.wis||0)+(heroTrait()?.mana||0);
  if(META.equip.pet==='stagcall')m.speed*=1.32;
  if(META.equip.pet==='steedcall')m.speed*=1.42;
  if(P.mp!=null)P.mp=Math.min(P.mp,m.maxMp);
  G.mods = m;
  return m;
}


function perkById(id){ for(var i=0;i<PERKS.length;i++) if(PERKS[i].id===id)return PERKS[i]; return personalSkills().find(s=>s.id===id); }
function perkState(pk){
  var p=plState(), n=p.perks[pk.id]|0;
  var parentOk=!pk.parent || (p.perks[pk.parent]|0)>0;
  var lvOk=p.lv>=pk.req;
  return {n:n, full:n>=pk.max, parentOk:parentOk, lvOk:lvOk, can:n<pk.max && parentOk && lvOk && p.pp>0};
}
// 行囊扩格：用属性点，一次 +3 格，越扩越贵
var BAG_BASE = 18, BAG_STEP = 3, BAG_UP_MAX = 8;
function bagCap(){ var p=META.pl; return BAG_BASE + BAG_STEP*Math.min(BAG_UP_MAX, (p && p.bagUp)|0); }
function bagUpCost(){ return Math.min(8, 2 + ((plState().bagUp)|0)); }
function expandBag(){
  var p=plState(), n=p.bagUp|0, cost=bagUpCost();
  if(n>=BAG_UP_MAX){ bagNote('行囊已经扩到头了'); return; }
  if(p.pts<cost){ bagNote('属性点不够（要 '+cost+' 点）'); return; }
  p.pts-=cost; p.bagUp=n+1;
  bagNote('行囊多了 '+BAG_STEP+' 格，现在 '+bagCap()+' 格');
  afterEquip();
}
function plState(){
  if(!META.pl || typeof META.pl!=='object') META.pl={};
  var p=META.pl;
  if(!(p.lv>=1)) p.lv=1;
  p.xp=+p.xp||0; p.pts=p.pts|0; p.pp=p.pp|0;
  if(!p.attr || typeof p.attr!=='object') p.attr={};
  if(!p.perks || typeof p.perks!=='object') p.perks={};
  return p;
}
function xpNeed(lv){ return Math.round(24 + lv*12 + lv*lv*1.5); }
function gainXp(n,crafting=false){
  var p=plState();
  p.xp+=n*((G.mods&&G.mods.xpGain)||1);
  var up=0;
  while(p.xp>=xpNeed(p.lv)){
    p.xp-=xpNeed(p.lv);
    p.lv++; up++;
    p.pts+=3;
    if(p.lv%2===0) p.pp+=1;
  }
  if(up){
    computeMods();
    P.maxHp=G.mods.maxHp;
    P.hp=Math.min(P.maxHp, P.hp+P.maxHp*0.3);
    banner('境 '+cnNum(p.lv), '属性点 +3'+(p.lv%2===0?' · 特长点 +1':'')+' · 按 I 去修行');
    if(!crafting)rings.push({x:P.x,y:P.y,r:20,maxR:150,life:0.6,max:0.6,dmg:0,hit:new Set(),ink:true});
    var fn=SFX.upgrade||SFX.level||SFX.pick; if(fn) fn();
    if(bagOpen) renderBag();
  }
  metaDirty=true;
}
function addAttr(id){
  var p=plState();
  if(p.pts<=0) return;
  p.pts--; p.attr[id]=(p.attr[id]|0)+1;
  afterEquip();
}
function addPerk(id){
  var p=plState(), pk=perkById(id);
  if(!pk) return;
  var st=perkState(pk);
  if(!st.can) return;
  var n=st.n;
  p.perks[id]=n+1; p.pp--;
  afterEquip();
}

function nearestEnemyTo(x, y, maxD){
  var best=null, bd=maxD;
  for(var i=0;i<enemies.length;i++){
    var e=enemies[i];
    if(e.dead) continue;
    var d=hyp(e.x-x, e.y-y);
    if(d<bd){ bd=d; best=e; }
  }
  return best;
}
function countAlive(){
  var n=0;
  for(var i=0;i<enemies.length;i++) if(!enemies[i].dead) n++;
  return n;
}

// 起初只有野兽；每打倒一头 Boss，解锁一档墨妖；到了新群系才遇到那里的野兽
function pickType(){
  var key=biomeAt(P.x,P.y);
  var pool=(BIOMES[key]||BIOMES.plain).foes, ok=[], bk=G.bossKills|0;
  for(var i=0;i<pool.length;i++){ var d=ETYPES[pool[i]]; if(d && (d.tier||0)<=bk) ok.push(pool[i]); }
  if(!ok.length) ok=['dog','fox'];
  return ok[(Math.random()*ok.length)|0];
}

function spawnFromNight(type){
  var a=rand(0,TAU), d=rand(Math.max(W,H)*0.58, Math.max(W,H)*0.78);
  var sx=P.x+Math.cos(a)*d, sy=P.y+Math.sin(a)*d;
  if(hitWall(sx,sy,24)){
    for(var tries=0;tries<6;tries++){
      a=rand(0,TAU); d=rand(Math.max(W,H)*0.55, Math.max(W,H)*0.82);
      sx=P.x+Math.cos(a)*d; sy=P.y+Math.sin(a)*d;
      if(!hitWall(sx,sy,24)) break;
    }
  }
  if(hitWall(sx,sy,24))return null;
  return spawnEnemy(type, sx, sy);
}

function spawnEnemy(type, x, y){
  var d=ETYPES[type];
  var bkills=bossPressure();
  var pressure=Math.min(G.threat,12);
  var hpScale=1.68*(1+pressure*.11)*(1+.14*bkills);
  var e={
    id:++UID, type:type, x:x, y:y, r:d.r,
    hp:d.hp*hpScale, maxHp:d.hp*hpScale, xp:d.xp,
    speed:d.speed*1.31*(1+Math.min(G.threat,12)*.01)*(1+.03*bkills), dmg:d.dmg*1.36*(1+pressure*.04)*(1+.07*bkills),
    kx:0, ky:0, flash:0, slowT:0, burnT:0, burnDps:0,
    t:rand(0,10), seed:rand(0,10), appear:0,
    mode:'walk', cd:rand(0.4,1.5), windT:0, dashT:0, dvx:0, dvy:0,
    shootCd:rand(1,2.4), dead:false,
    wallCd:0, breakT:0, los:true, losT:0, stuckT:0, stk:0, lx:x, ly:y
  };
  if(type==='boss') e.appear=0.3;
  e.carried=CARRIED[type]||null;
  enemies.push(e);
  return e;
}

function updateRevives(dt){
  for(var i=reviveQ.length-1;i>=0;i--){
    var r=reviveQ[i];
    r.t-=dt;
    if(r.t>0) continue;
    reviveQ.splice(i,1);
    if(!getDayState().isNight || countAlive()>=spawnLimit(true)) continue;
    var e=spawnFromNight(r.type);
    if(e){
      e.hp=Math.min(e.maxHp, r.hp);
      e.appear=0;
      e.flash=0.12;
      G.revived++;
    }
  }
}

function seedWanderers(){
  var types=realmId==='surface'?['dog','fox']:[pickType(),pickType()];
  for(var i=0;i<types.length;i++){
    var p=freeSpot(430, 0, P.x, P.y);
    if(hitWall(p.x,p.y,30)) continue;
    var e=spawnEnemy(types[i], p.x, p.y);
    if(e){ e.hp*=0.8; e.maxHp*=0.8; e.speed*=0.88; e.appear=1; }
  }
}

function updateSpawner(dt){
  G.threat = Math.min(20, 1 + Math.floor(G.elapsed/45));
  var ds = getDayState();
  // 白天在山口附近只出现普通野兽，离开山口后按当地群系生成。
  var cap = spawnLimit(ds.isNight);

  var atCamp=realmId==='surface' && hyp(P.x-START.x,P.y-START.y)<330;
  G.spawnTimer -= dt;
  if(G.spawnTimer<=0){
    if(ds.isNight){
      G.spawnTimer = Math.max(1.5, 3.6 - G.threat*0.12) * rand(0.82,1.22);
      if(countAlive() < cap) spawnFromNight(pickType());
    } else {
      G.spawnTimer = atCamp?rand(18,28):rand(8,13);
      if(countAlive() < cap && (!atCamp || Math.random()<0.35)){
        spawnFromNight(!atCamp?pickType():(Math.random()<0.5?'dog':'fox'));
      }
    }
  }
}

// ================= 玩家 =================
function startSwing(power,art={}){
  if(activeForm())return;
  var m=G.mods;
  var dir=(P.swings%2===0)?1:-1;
  P.swings++;
  emitNoise(m.wtype==='hammer'?535:365);
  const aim=art.aim??P.aim,reach=m.bladeLen*(art.reach||1);
  var half=art.spin?Math.PI:m.arc/2;
  var a0=aim-half*dir, a1=aim+half*dir;
  P.swing={
    reach,finisher:art.finisher,spin:art.spin,aim,t:0, dur:Math.min(0.16, m.swingCd*0.82),
    a0:a0, a1:a1, dir:dir, angle:a0, prev:a0,
    hits:new Set(), nodeHits:new Set(), dmg:m.dmg*power, half:half, echo:false
  };
  P.swingCd=m.swingCd;
  slashes.push({a0:a0, a1:a1, dir:dir, life:0.26, max:0.26, r:reach});
  SFX.swing();
  if(art.follow)return;
  triggerHandRelics(m);
}
function triggerHandRelics(m){

  if(wearing('arrow')&&P.swings%4===0)soulShots(m.dmg,3,.19,.77,'slow',3);
  if(m.shock>0){
    rings.push({x:P.x,y:P.y,r:24,maxR:m.bladeLen*1.55,life:0.44,max:0.44,
      dmg:m.dmg*(0.30+0.15*m.shock), hit:new Set()});
  }
  if(m.throwB>0){
    const bladeAim=playerShotAim(),volley=new Map();
    for(var i=0;i<m.throwB;i++){
      var spread=(i-(m.throwB-1)/2)*0.17;
      spawnBlade(bladeAim+spread, m.dmg*0.6,volley);
    }
  }
  if(m.fangs&&P.swings%4===0)soulShots(m.dmg,3,.21,1.1,'venom',3,8,'fangs');
  if(m.firefan&&P.swings%5===0)soulShots(m.dmg,5,.26,.85,'burn',2);
  if(m.chain>0 && P.swings%3===0) chainLightning();

  if(m.back>0){
    var bh=m.arc*0.34;
    slashes.push({a0:P.aim+Math.PI-bh, a1:P.aim+Math.PI+bh, dir:1, life:0.2, max:0.2, r:m.bladeLen*0.9});
    for(var j=0;j<enemies.length;j++){
      var e=enemies[j];
      if(e.dead) continue;
      var dx=e.x-P.x, dy=e.y-P.y, d=hyp(dx,dy);
      if(d>m.bladeLen*0.9+e.r||!clearSight(P.x,P.y,e.x,e.y))continue;
      var ang=Math.atan2(dy,dx);
      if(Math.abs(normAng(ang-(P.aim+Math.PI)))<=bh){
        hitEnemy(e, m.dmg*0.45*m.back, {melee:true,angle:ang});
      }
    }
  }
}

function angInSweep(ang, from, to, dir, tol){
  var a=normAng(ang-from), b=normAng(to-ang);
  if(dir>0) return (a>=-tol) && (b>=-tol);
  return ((-a)>=-tol) && ((-b)>=-tol);
}

function updateSwing(dt){
  var s=P.swing;
  if(!s) return;
  var m=G.mods;
  s.t+=dt;
  var k=Math.min(1,s.t/s.dur);
  var a=s.a0+(s.a1-s.a0)*easeOut(k);
  s.prev=s.angle;
  s.angle=a;

  for(var i=0;i<enemies.length;i++){
    var e=enemies[i];
    if(e.dead || s.hits.has(e.id)) continue;
    var dx=e.x-P.x, dy=e.y-P.y, d=hyp(dx,dy);
    if(d>s.reach+e.r*0.85||!clearSight(P.x,P.y,e.x,e.y))continue;
    var ang=Math.atan2(dy,dx);
    if(s.spin||angInSweep(ang, s.prev, a, s.dir, 0.07)){
      if(s.spin)applySoulEffect(e,'push');
      s.hits.add(e.id);
      const weapon=META.equip.blade;
      const tip=m.wtype==='spear'&&d>s.reach*.76;
      if(weapon==='hookaxe')applySoulEffect(e,'pull');
      if(weapon==='tidespear'&&tip){
        rings.push({x:e.x,y:e.y,r:12,maxR:98,life:.34,max:.34,dmg:m.dmg*.55,hit:new Set(),soulEffect:'slow'});
      }
      if(weapon==='cindermaul')applySoulEffect(e,'burn');
      const lightning=weapon==='duskblade'&&s.hits.size===1&&s.finisher;
      if(weapon==='duskblade'&&s.hits.size===1)restoreMana(4);
      if(lightning)spawnBolt(P,e,.32,130);
      if(weapon==='spear2'&&tip||weapon==='sword_han')applySoulEffect(e,'slow');
      if(weapon==='axe2'||weapon==='blade2')applySoulEffect(e,'bleed');
      if(weapon==='sword_yu'&&s.hits.size===1)soulGuard(.19);
      if(weapon==='sword_yin'&&s.hits.size===1)P.mp=Math.min(m.maxMp,P.mp+5);
      if(weapon==='sword_jin'&&s.hits.size===1)G.rage=Math.min(100,G.rage+3);
      hitEnemy(e,s.dmg+(lightning?m.dmg*1.3:0),{melee:true,angle:ang,ignoreShield:weapon==='sword_mo',forceCrit:tip});
    }
  }

  for(var q=0;q<nodes.length;q++){
    var nd=nodes[q];
    if(s.nodeHits.has(nd)) continue;
    var ndx=nd.x-P.x, ndy=nd.y-P.y, ndd=hyp(ndx,ndy);
    if(ndd>m.bladeLen+nd.r*0.9) continue;
    var nang=Math.atan2(ndy,ndx);
    if(angInSweep(nang, s.prev, a, s.dir, 0.10)){
      s.nodeHits.add(nd);
      hitNode(nd, nang);
    }
  }

  if(!s.mined&&k>=.35&&realmId==='cave'){s.mined=true;strikeStrata(s)}
  // 刀扫到障碍：一刀只记一次
  for(var w2=walls.length-1;w2>=0;w2--){
    var wo=walls[w2];
    if(!s.obHits) s.obHits=new Set();
    if(wo.strata||s.obHits.has(wo)) continue;
    var np=obNear(wo, P.x, P.y);
    if(np.d>m.bladeLen) continue;
    var oang=Math.atan2(np.y-P.y, np.x-P.x);
    var occ=obCenter(wo), cang=Math.atan2(occ.y-P.y, occ.x-P.x);
    if(np.d<4 || angInSweep(oang, s.prev, a, s.dir, 0.10) || angInSweep(cang, s.prev, a, s.dir, 0.10)){
      s.obHits.add(wo);
      hurtObstacle(wo, s.dmg, np.x, np.y, true);
      G.shake=Math.max(G.shake, 1.4);
    }
  }

  if(k>=1 && m.quake && !s.quaked){
    s.quaked=true;
    var qx=P.x+Math.cos(P.aim)*m.bladeLen*0.75, qy=P.y+Math.sin(P.aim)*m.bladeLen*0.75;
    rings.push({x:qx, y:qy, r:16, maxR:96*m.quake, life:0.42, max:0.42, dmg:m.dmg*0.55, hit:new Set()});
    G.shake=Math.max(G.shake, 5);
    splat(qx, qy, 'rgba(25,23,19,0.6)', 1.2);
  }
  if(k>=1){
    if(m.echo>0 && !s.echo){
      s.echo=true;
      var half=s.half;
      slashes.push({a0:s.a1-half*0.55, a1:s.a1+half*0.55, dir:1, life:0.2, max:0.2, r:m.bladeLen*0.88});
      for(var j=0;j<enemies.length;j++){
        var e2=enemies[j];
        if(e2.dead) continue;
        var dx2=e2.x-P.x, dy2=e2.y-P.y, d2=hyp(dx2,dy2);
        if(d2>m.bladeLen*0.88+e2.r||!clearSight(P.x,P.y,e2.x,e2.y))continue;
        var ang2=Math.atan2(dy2,dx2);
        if(Math.abs(normAng(ang2-P.aim))<=half) hitEnemy(e2, s.dmg*0.55, {melee:true,angle:ang2});
      }
    }
    P.swing=null;
  }
}

function spawnBlade(ang,dmg,volley=new Map()){
  var sq = (G.mods && G.mods.sword_qi) || 0;
  var speed = 640 * (1 + 0.15*sq);
  var life = 1.0 * (1 + 0.2*sq);
  var pierce = 2 + sq;
  var sp = typeof equippedSoulProfile === 'function' ? equippedSoulProfile() : null;
  var shotKind = sp ? sp.combat.shot.kind : null;
  var extraCfg = { homing:0, soulTint:null, soulEffect:null, splitFire:false, chainShot:false };
  if(shotKind==='pierce_venom'){
    pierce += 2;
    extraCfg.soulTint = '#b1ed63';
    extraCfg.soulEffect = 'venom';
  } else if(shotKind==='pierce_bleed'){
    pierce += 2;
    extraCfg.soulTint = '#ffb3a7';
    extraCfg.soulEffect = 'bleed';
  } else if(shotKind==='pierce_frost'){
    pierce += 2;
    life *= 1.15;
    extraCfg.soulTint = '#8feafa';
    extraCfg.soulEffect = 'slow';
  } else if(shotKind==='split_fire'){
    extraCfg.soulTint = '#ff8b52';
    extraCfg.soulEffect = 'burn';
    extraCfg.splitFire = true;
  } else if(shotKind==='chain_shot'){
    extraCfg.soulTint = '#bcafff';
    extraCfg.chainShot = true;
  } else if(shotKind==='homing_split'){
    pierce += 1;
    speed *= 0.82;
    life *= 1.45;
    extraCfg.homing = 6.5;
    extraCfg.soulTint = '#fca6c7';
    extraCfg.splitFire = true;
  }
  var count = (shotKind==='split_fire' || shotKind==='homing_split') ? 2 : 1;
  for(var i=0; i<count; i++){
    const spread=shotKind==='homing_split'?Math.PI/180:.11;
    var a = count===1 ? ang : ang + (i===0?-spread:spread);
    fireProjectile(P,a,speed,{
      r:9 + (sq>0?2:0), dmg:dmg * (1 + 0.2*sq) * (count>1?0.78:1), life:life, pierce:pierce, hit:new Set(), foe:false, ang:a,
      arrowAim:extraCfg.homing?ang:undefined, homing:extraCfg.homing, soulTint:extraCfg.soulTint, soulEffect:extraCfg.soulEffect,
      volley,chainShot:extraCfg.chainShot, splitFire:extraCfg.splitFire
    },18);
  }
}

// 闪电连接两端，落雷的起点相对施法者或落点升高。
function spawnBolt(from,to,life,lift=0,dx=0){
  bolts.push({x1:from.x+dx,y1:from.y-lift,
              x2:to.x,y2:to.y,life,max:life});
}
function chainLightning(){
  var chainCnt = 1 + (G.mods.chain||0);
  var extraBolts = (G.mods && G.mods.thunder_cnt) || 0;
  var dmgMul = 0.8 * (1 + 0.3 * ((G.mods && G.mods.thunder_dmg)||0));

  var pool=[];
  for(var i=0;i<enemies.length;i++){
    var e=enemies[i];
    if(!e.dead && hyp(e.x-P.x,e.y-P.y)<380) pool.push(e);
  }
  pool.sort(function(a,b){ return hyp(a.x-P.x,a.y-P.y)-hyp(b.x-P.x,b.y-P.y); });

  if(pool.length && SFX.thunder) SFX.thunder();
  // 1. 连锁闪电
  var source=P;
  for(var j=0;j<chainCnt && j<pool.length;j++){
    var t=pool[j];
    spawnBolt(source,t,0.24);
    hitEnemy(t, G.mods.dmg * dmgMul, {angle:Math.atan2(t.y-P.y,t.x-P.x)});
    if(G.mods && G.mods.thunder_dmg>0){
      t.slowT = Math.max(t.slowT||0, 0.5); // 附带麻痹硬直
    }
    source=t;
  }

  // 2. 九天落雷（额外垂直雷击周围妖物）
  if(extraBolts > 0 && pool.length > 0){
    for(var k=0;k<extraBolts;k++){
      var idx = Math.floor(Math.random() * pool.length);
      var target = pool[idx];
      spawnBolt(target,target,0.28,280,-20);
      hitEnemy(target, G.mods.dmg * dmgMul * 1.25, null);
      G.shake = Math.max(G.shake, 4);
    }
  }
}

function tryDash(){
  if(G.state!=='playing' || P.dashCd>0 || P.dashT>0) return;
  cancelHand();
  var mv=moveVector();
  var dx=mv.x, dy=mv.y;
  if(hyp(dx,dy)<0.1){ dx=Math.cos(P.aim); dy=Math.sin(P.aim); }
  var mg=hyp(dx,dy)||1; dx/=mg; dy/=mg;
  var sp = typeof equippedSoulProfile === 'function' ? equippedSoulProfile() : null;
  var dashKind = sp ? sp.combat.dash.kind : null;
  if(!wearing('shadow'))emitNoise(360);
  else if(G.power?.id==='moon')G.power=null;
  if(wearing('skywing')&&P.flight&&!P.flight.wingUsed&&overCloud(P.x,P.y)){
    P.flight.energy=Math.min(100,P.flight.energy+12);P.flight.wingUsed=true;
  }
  if(wearing('shoal'))restoreMana(5);
  P.dashT=0.17;
  P.dashCd=G.mods.dashCd;
  const dashEffect=({phase_guard:'bleed',ember_trail:'burn',venom_dash:'venom'})[dashKind];
  var invDur = (dashKind==='frost_escape'||dashEffect) ? 0.48 : 0.3;
  P.invuln=Math.max(P.invuln,invDur+(wearing('shadow')?.12:0));
  var dMul = (G.mods && G.mods.dashDist) ? G.mods.dashDist : 1;
  if(dashKind==='blink_bolt') dMul *= 1.32;
  P.dvx=dx*780*dMul; P.dvy=dy*780*dMul;
  P.dashHits=(G.mods.step>0||dashEffect)?new Set():null;
  P.dashEffect=dashEffect;
  P.dashSoulKind = dashKind;
  if(G.mods.firewheel)soulShots(G.mods.dmg,6,TAU/6,1.1,'burn',2,8,'firewheel');
  if(G.mods.snowstep)soulShots(G.mods.dmg,6,TAU/6,.7,'slow');
  if(dashKind==='frost_escape'){
    rings.push({x:P.x,y:P.y,r:16,maxR:118,life:0.38,max:0.38,dmg:G.mods.dmg*0.6,hit:new Set(),soulEffect:'slow'});
    pushText(P.x, P.y-38, 0, '冰霜脱身', 12, false);
  } else if(dashKind==='shadow_clone'){
    rings.push({x:P.x,y:P.y,r:18,maxR:135,life:0.45,max:0.45,dmg:G.mods.dmg*0.85,hit:new Set(),soulEffect:'pull'});
    pushText(P.x, P.y-38, 0, '残影幻身', 12, false);
  } else if(dashKind==='blink_bolt'){
    var target=nearestEnemyTo(P.x,P.y,380);
    if(target){
      spawnBolt(P,target,0.25,220);
      hitEnemy(target, G.mods.dmg*0.95, {quiet:true});
    }
  } else if(dashKind==='ember_trail'){
    pushText(P.x, P.y-38, 0, '炎步余烬', 12, false);
  }
  G.shake=Math.max(G.shake,2);
  SFX.dash();
}

function triggerUltimateRelics(){
  emitNoise(680);
  if(G.mods.stormseal)soulThunder(G.mods.dmg,3,1.25);
  if(G.mods.dreameye)soulShots(G.mods.dmg,5,TAU/5,1.25,'hunt',2,8,'dreameye');
}
function tryUltimate(){
  if(G.state!=='playing') return;
  if(G.rage<100 || P.ultT>0) return;
  cancelHand();
  var sp = typeof equippedSoulProfile === 'function' ? equippedSoulProfile() : null;
  if(sp && typeof castMonsterUltimate === 'function'){
    if(sp.id==='stormbird' && !nearestEnemyTo(P.x,P.y,435)){ toast('附近没有落雷目标'); return; }
    G.rage=0;
    P.invuln=Math.max(P.invuln,1.2);
    G.shake=Math.max(G.shake,9);
    castMonsterUltimate(sp.id);
    triggerUltimateRelics();
    if(sp.combat && sp.combat.ult){
      var ultKind = sp.combat.ult.kind;
      P.ultSoulKind = ultKind;
      if(ultKind==='void_pull')soulHeal(P.maxHp*.06);
      if(ultKind==='thunder_cleave')soulThunder(G.mods.dmg*G.mods.ult,2,.7);
      const ringFx=({burn_nova:'burn',frost_prison:'slow',void_pull:'pull',crit_rend:'bleed',venom_ring:'venom'})[ultKind];
      rings.push({x:P.x,y:P.y,r:24,maxR:300,life:0.52,max:0.52,dmg:G.mods.dmg*0.8*(G.mods.ult||1),hit:new Set(),soulEffect:ringFx,rend:ultKind==='crit_rend'});
    }
    SFX.ult();
    return;
  }
  G.rage=0;
  P.ultT=1.5; P.ultTick=0; P.ultA=P.aim; P.ultSoulKind=null;
  triggerUltimateRelics();
  P.invuln=Math.max(P.invuln,1.7);
  G.shake=Math.max(G.shake,9);
  rings.push({x:P.x,y:P.y,r:30,maxR:370,life:.6,max:.6,dmg:G.mods.dmg*1.1*G.mods.ult,hit:new Set()});
  pushText(P.x,P.y-46,0,'怒',26,false);
  SFX.ult();
}

function updateUlt(dt){
  P.ultT-=dt;
  P.ultA+=dt*13;
  P.ultTick-=dt;
  if(P.ultTick>0)return;
  P.ultTick+=.16;
  const reach=G.mods.bladeLen+24;
  for(const e of enemies){
    if(!e.dead&&hyp(e.x-P.x,e.y-P.y)<reach+e.r){
      hitEnemy(e,G.mods.dmg*G.mods.ult*1.05,{melee:true,angle:shotAngle(P,e)});
    }
  }
}

function applyPull(dt){
  var force=28+22*G.mods.pull;
  for(var i=0;i<enemies.length;i++){
    var e=enemies[i];
    if(e.dead) continue;
    var dx=P.x-e.x, dy=P.y-e.y, d=hyp(dx,dy);
    if(d>190 || d<24) continue;
    e.x+=dx/d*force*dt;
    e.y+=dy/d*force*dt;
  }
}

function updatePlayer(dt){
  if(P.invuln>0) P.invuln-=dt;
  if(P.flash>0) P.flash-=dt;
  if(P.swingCd>0) P.swingCd-=dt;
  if(P.dashCd>0) P.dashCd-=dt;

  if(input.hasMouse && !isTouch){
    P.aim=pointerAim();
  }

  var mv=moveVector();
  if(P.dashT>0){
    P.dashT-=dt;
    // 低帧率或叠加闪身加成时，也不能一帧跨过整道封墙。
    const steps=Math.max(1,Math.ceil(hyp(P.dvx,P.dvy)*dt/P.r));
    for(let i=0;i<steps;i++){
      walkSlope(P,P.dvx*dt/steps,P.dvy*dt/steps,P.r);
    }
    if(P.dashSoulKind==='ember_trail' && Math.random()<0.65){
      parts.push(makePart(P.x, P.y, rand(-20,20), rand(-50,-10), 4, 'ember', 0.4));
    }
    if(P.dashHits){
      for(var i=0;i<enemies.length;i++){
        var e=enemies[i];
        if(e.dead || P.dashHits.has(e.id)) continue;
        if(hyp(e.x-P.x,e.y-P.y) < e.r+P.r+26){
          P.dashHits.add(e.id);
          hitEnemy(e, G.mods.dmg*0.9, null);
          if(P.dashEffect)applySoulEffect(e,P.dashEffect);
        }
      }
    }
    if(Math.random()<0.7){
      parts.push(makePart(P.x+rand(-6,6), P.y+rand(-6,6), rand(-18,18), rand(-18,18), rand(3,7), 'ink', 0.3));
    }
  } else {
    if(P.slowT>0) P.slowT-=dt;
    var spd=G.mods.speed*(P.slowT>0?0.6:1);
    var k=Math.min(1, 16*dt);
    P.vx=lerp(P.vx, mv.x*spd, k);
    P.vy=lerp(P.vy, mv.y*spd, k);
    const ox=P.x,oy=P.y;
    walkSlope(P,P.vx*dt,P.vy*dt,P.r);
    footstep(P.x-ox,P.y-oy);
  }
  tickFlight(dt);
  if(G.state!=='playing')return;

  var wantAttack = !buildMode&&(input.attack||input.keys?.x||(stickR.active&&stickR.mag>0.24));
  tickHand(dt,wantAttack);

  if(P.ultT>0){
    updateUlt(dt);
    if(P.ultT<=0){ P.ultT=0; }
  }
  if(G.mods.pull>0) applyPull(dt);
}

// ================= 伤害 =================
function pushText(x,y,v,txt,size,hurt){
  // 非伤害消息集中到固定信息区，避免盖住玩家、NPC 与攻击预警。
  if(txt&&!v){
    const notes=G.notices??=[];
    const note=notes.find(n=>n.txt===txt);
    if(note){note.until=G.t+1.8;return}
    notes.push({txt,until:G.t+1.8,hurt});
    if(notes.length>3)notes.shift();
    return;
  }
  // 同一文案挨得太近就不重复飘，直接把旧字挪到新位置重来
  for(var i=0;i<texts.length;i++){
    var o=texts[i];
    if(o.txt===txt && o.life>0.25 && Math.abs(o.x-x)<120 && Math.abs(o.y-y)<120){
      o.x=x; o.y=y; o.life=o.max;
      return;
    }
  }
  texts.push({x:x, y:y, v:v, txt:txt, life:0.7, max:0.7, size:size||13, hurt:!!hurt});
}

// 只按首次打掉的血量积怒，持续伤害也参与，狼王回血不会重复送怒。
function depleteHp(e,amount){
  if(amount>0){e.unhurt=0;e.recovering=false}
  e.hp-=amount;
  if(e.type!=='boss'){
    if(e.ambush)leaveAmbush(e);
    if(e.retreat?.left<=0)e.retreat=null;
    return;
  }
  const low=e.lowestHp??e.maxHp;
  if(e.hp>=low)return;
  e.lowestHp=Math.max(0,e.hp);
  const budget=BOSSDEF[e.bk]?.tier===4?225:140;
  G.rage=Math.min(100,G.rage+budget*(low-e.lowestHp)/e.maxHp);
}
function hitEnemy(e, dmg, opts){
  if(e.dead) return;
  if(G.auraDmg) dmg*=1+G.auraDmg;
  var isCrit = opts?.forceCrit || (G.mods.crit>0 && Math.random()<G.mods.crit*(opts?.rend?2:1));
  if(e.type==='boss'&&e.hp<e.maxHp*.25&&wearing('king'))isCrit=true;
  if(isCrit) dmg*=1.8;
  if(e.type==='boss'&&wearing('kingSeal'))dmg*=1.12;
  if(isCrit&&wearing('moonSeal')&&G.t>=G.moonReady&&G.powerReady>G.t){
    G.powerReady-=.6;G.moonReady=G.t+1;
  }
  // 刑天残魂举盾格挡减伤
  if(e.type==='xingtian' && e.shieldUp && !(opts && opts.ignoreShield)){
    dmg*=0.35;
    pushText(e.x, e.y-e.r-14, 0, '格挡', 11, false);
  }
  if(MACHINES.includes(e.type)&&!opts?.ignoreShield&&G.mods.wtype!=='hammer')dmg*=.8;
  dmg=Math.max(1,dmg);
  depleteHp(e,dmg);
  e.flash=0.14;
  if(G.mods.venom&&opts?.melee)applySoulEffect(e,'venom');
  if(G.mods && G.mods.lifesteal>0 && !opts?.quiet && !opts?.ranged){
    var ls = Math.min(dmg,Math.max(0,e.hp+dmg)) * G.mods.lifesteal;
    P.hp = Math.min(P.maxHp, P.hp + ls);
  }
  var ang=(opts && typeof opts.angle==='number') ? opts.angle : Math.atan2(e.y-P.y, e.x-P.x);
  e.kx+=Math.cos(ang)*110;
  e.ky+=Math.sin(ang)*110;
  if(G.mods.burn>0){
    e.burnDps=Math.max(e.burnT>0?e.burnDps:0,4+2*G.mods.burn);
    e.burnT=3;
  }
  if(G.mods.freeze>0) e.slowT=Math.max(e.slowT||0, G.mods.freeze>=2?3.2:2);
  pushText(e.x+rand(-5,5), e.y-e.r-4, Math.round(dmg), isCrit?('暴 '+Math.round(dmg)):null, e.type==='boss'?18:(isCrit?16:13), isCrit);
  for(var i=0;i<3;i++){
    parts.push(makePart(e.x, e.y,
      Math.cos(ang+rand(-0.8,0.8))*rand(50,180),
      Math.sin(ang+rand(-0.8,0.8))*rand(50,180),
      rand(2,5), 'ink', 0.4));
  }
  if(!(opts && opts.quiet)){
    G.hitstop=Math.max(G.hitstop, e.type==='boss'?0.035:0.02);
    G.shake=Math.max(G.shake, e.type==='boss'?5:2.4);
    SFX.hit(e,isCrit);
  }
  if(e.hp<=0) killEnemy(e);
}

function killEnemy(e){
  if(e.dead) return;
  e.dead=true;
  if(e.guardKey)bossDone[e.guardKey]=1;
  if(wearing('spring'))P.dashCd=Math.max(0,P.dashCd-.4);
  if(wearing('wake'))G.powerReady=Math.max(0,G.powerReady-.5);
  if(wearing('waste'))earnCoins(2);
  if(wearing('marsh'))restoreMana(6);
  if(wearing('fangSeal'))P.hp=Math.min(P.maxHp,P.hp+(P.hp<P.maxHp*.3?10:4));
  if(e.lair?.relic)dropTrophy(e,e.lair.relic);
  if(e.lair){e.lair.state='done';bossDone[e.lair.key]=1}
  G.kills++;
  if(G.kills===3)toast('筑师鲁七已入驻 · 带木石和藤请他盖房');
  if(G.kills===8)toast('图师墨衡已来到山口');
  recordHunt(e);
  skySeedReward(e);
  frontierDrop(e);
  if(G.kills===5&&!G.foundVault)toast('多宝已经在刃山山口摆摊');
  earnCoins(enemyCoins(e)*(conditions().event==='金风'?2:1),e.x,e.y);
  if(e.type!=='boss')gainXp((e.xp||1)*4);
  G.rage=Math.min(100, G.rage + (e.type==='boss'?24:7)*(1+0.45*G.mods.wrath));
  if(G.mods.drink>0) P.hp=Math.min(P.maxHp, P.hp+G.mods.drink);
  var loot;
  if(e.type==='boss') loot=Object.entries(BOSS_MATERIALS[e.bk]);
  else if(e.type==='bat'||e.type==='moth') loot=[['gu',1],['mo',1]];
  else if(e.type==='geode') loot=[['han',1],['shi',2]];
  else if(e.type==='crane'||e.type==='kite') loot=[['yu',1],['teng',1]];
  else if(e.type==='salamander'||e.type==='wick') loot=[['tie',2],['jin',1]];
  else if(e.type==='ray'||e.type==='jelly') loot=[['shui',2],['mo',1]];
  else if(e.type==='thorn') loot=[['teng',2],['cao',1]];
  else if(e.type==='charger') loot=[['gu',2]];
  else if(e.type==='splitter') loot=[['gu',1],['mo',1]];
  else if(e.type==='spitter') loot=[['cao',2]];
  else if(e.type==='mini') loot=[['mo',1]];
  else if(e.type==='dog') loot=[['gu',1]];
  else if(e.type==='fox') loot=[['cao',1]].concat(Math.random()<0.4?[['teng',1]]:[]);
  else if(e.type==='wolf') loot=[['gu',2]];
  else if(e.type==='boar') loot=[['gu',2]].concat(Math.random()<0.5?[['mu',1]]:[]);
  else if(e.type==='deepone') loot=[['shui',2],['mo',1]];
  else if(e.type==='color') loot=[['yu',1],['mo',2]];
  else if(e.type==='tentacle') loot=[['teng',2],['mo',2]];
  else if(e.type==='rakshasa') loot=[['gu',2],['tie',1]];
  else if(e.type==='garuda') loot=[['jin',1],['cao',2]];
  else if(e.type==='asura') loot=[['tie',2],['gu',2]];
  else if(e.type==='minotaur') loot=[['gu',3],['tong',2]];
  else if(e.type==='medusa') loot=[['shui',2],['yin',1]];
  else if(e.type==='cyclops') loot=[['shi',3],['han',1]];
  else if(e.type==='anubis') loot=[['gu',2],['jin',1],['mo',1]];
  else if(e.type==='scarab') loot=[['tong',1],['jin',1]];
  else if(e.type==='berserker') loot=[['tie',2],['gu',2]];
  else if(e.type==='valkyrie') loot=[['yin',2],['han',1]];
  else if(e.type==='xingtian') loot=[['han',2],['gu',3],['mo',1]];
  else if(e.type==='nine_fox') loot=[['yu',2],['lingzhi',1],['cao',2]];
  else loot=[['mo',1]];
  for(var li=0;li<loot.length;li++) spawnDrop(e.x, e.y, loot[li][0], loot[li][1]);
  splat(e.x, e.y, e.type==='boss'?'rgba(168,51,42,1)':'rgba(25,23,19,1)', Math.max(0.55, e.r/14));
  if(!G.arena&&!e.guardKey&&!e.lair && e.type!=='boss' && e.type!=='mini' && getDayState().isNight && G.revived + reviveQ.length < G.reviveCap){
    reviveQ.push({t:2.2, type:e.type, hp:e.maxHp*0.55});
  }
  var n=Math.min(16, Math.round(e.r));
  for(var i=0;i<n;i++){
    parts.push(makePart(e.x, e.y, rand(-220,220), rand(-220,220), rand(2,6), 'ink', rand(0.3,0.62)));
  }
  if(e.type==='splitter'){
    for(var s=0;s<2&&countAlive()<MAX_FOES;s++){
      var m=spawnEnemy('mini', e.x+rand(-16,16), e.y+rand(-16,16));
      m.appear=0.65;
    }
  }
  if(e.type==='boss'){
    G.shake=Math.max(G.shake,14);
    for(var q=0;q<3;q++){
      rings.push({x:e.x,y:e.y,r:20,maxR:170+q*70,life:0.55,max:0.55,dmg:0,hit:new Set(),ink:true});
    }
    pushText(e.x, e.y-26, 0, (e.name||'巨灵')+'已碎', 26, false);
    onBossKilled(e);
  }
  SFX.kill();
}

function hurtPlayer(dmg, sx, sy, isMyth){
  if(G.state!=='playing') return;
  if(P.invuln>0) return;
  if(blockYuzuHit()) return;
  if(absorbWithMirror())return;
  if(P.hp<P.maxHp*.3&&wearing('thread'))dmg*=.8;
  dmg*=1-0.06*((G.mods && G.mods.guard)|0);
  if(G.mods && G.mods.dmgRed>0) dmg*=(1-G.mods.dmgRed);
  if(isMyth && G.mods && G.mods.mythRed>0) dmg*=(1-G.mods.mythRed);

  // 天罡护体：低血量触发额外减伤
  if(G.mods && G.mods.iron_skin>0 && (P.hp / P.maxHp) <= 0.35){
    dmg *= (1 - 0.20 * G.mods.iron_skin);
    pushText(P.x, P.y-42, 0, '天罡护体', 16, true);
  }

  P.hp-=dmg;
  P.invuln=0.85;
  if(wearing('snow')&&P.hp>0&&G.t>=G.frostReady){
    if(wearing('winter'))soulShots(G.mods.dmg,8,TAU/8,.82,'burn',2);
    G.frostReady=G.t+6;soulBlast(G.mods.dmg,148,.6,'slow');
  }
  if(G.mods?.thorns&&P.hp>0)soulBlast(G.mods.dmg,145,1.3,'push');
  P.flash=0.35;
  G.flash=Math.min(1, 0.5+dmg/70);
  G.shake=Math.max(G.shake, 11);
  G.hitstop=Math.max(G.hitstop, 0.05);
  if(typeof sx==='number'){
    var dx=P.x-sx, dy=P.y-sy, d=hyp(dx,dy)||1;
    P.vx+=dx/d*150; P.vy+=dy/d*150;
  }
  pushText(P.x, P.y-26, Math.round(dmg), null, 15, true);
  SFX.hurt();
  if(P.hp<=0){ P.hp=0; die(); }
  return true;
}

// ================= 更新 =================
function updateDayNight(dt){
  var prevNight = getDayState().isNight;
  G.dayTime = (G.dayTime||0) + dt;
  if(G.dayTime >= CYCLE_DUR){
    G.dayTime -= CYCLE_DUR;
    G.dayCount = (G.dayCount||1) + 1;
    banner('第 '+G.dayCount+' 天 · 黎明', '晨光破晓，适合采矿建造');
  } else {
    var nowNight = getDayState().isNight;
    if(!prevNight && nowNight){
      banner('夜幕降临', '山中妖兽于暗处游荡而出');
    }
  }
}
function updateHazards(dt){
  for(var i=hazards.length-1;i>=0&&G.state!=='dead';i--){
    var h=hazards[i];
    h.life-=dt;
    h.tick-=dt;
    if(h.tick<=0){
      h.tick=0.55;
      if(hyp(P.x-h.x, P.y-h.y)<h.r){
        if(hurtPlayer(h.dps,h.x,h.y,true) && h.type==='frost') P.slowT=Math.max(P.slowT||0, 1.5);
      }
    }
    if(h.life<=0) hazards.splice(i,1);
  }
}
function update(dt){
  G.t+=dt;
  G.elapsed+=dt;
  updateSoulSkill(dt);
  updateDayNight(dt);
  updateConditions(dt);
  if(G.state==='dead')return;
  if(G.shake>0) G.shake=Math.max(0, G.shake-dt*30);
  if(G.flash>0) G.flash=Math.max(0, G.flash-dt*2.0);
  if(P.flash>0) P.flash-=dt;

  updatePlayer(dt);
  if(G.state!=='playing')return;
  if(G.arena)confineArena(P);
  updateYuzu(dt);
  updateSwing(dt);
  updateNpcs(dt);
  if(G.campGrace && (G.elapsed>=45 || P.swings || realmId!=='surface' || hyp(P.x-START.x,P.y-START.y)>=95)) G.campGrace=false;
  tickPower(dt);
  updateEnemies(dt);
  if(G.state==='dead')return;
  updateBuilds(dt);
  tickFollowers(dt);tickCompanion(dt);tickBombs(dt);updateShells(dt);tickFields(dt);
  updateBullets(dt);
  if(G.state==='dead')return;
  updateHazards(dt);
  if(G.state==='dead')return;
  updateRings(dt);
  if(!G.arena)updateSpawner(dt);
  updateNodes(dt);
  updateDrops(dt);
  updateParts(dt);
  updateTexts(dt);
  updateBolts(dt);
  updateSlashes(dt);
  updateRevives(dt);
  syncWorld(false);
  updateLandmarks(dt);
  navUpdate(dt);
  updateCam(dt);
  updateBenchTip();
  syncHUD();
  if(metaDirty){
    G.saveT=(G.saveT||0)+dt;
    if(G.saveT>1.6){ G.saveT=0; metaDirty=false; saveNow(); }
  }
  if(curSlot>=0){
    G.saveW=(G.saveW||0)+dt;
    if(G.saveW>8){ G.saveW=0; saveNow(); }
  }
}

// 近战小怪一生只撤退一次。逃跑也走实际碰撞，休整时追近或再打中就会打断恢复。
const MELEE_FOES=new Set(['brassbug','briar','dog','fox','wolf','boar','ink','charger','splitter','scarab','berserker',
  'rakshasa','minotaur','valkyrie','xingtian','asura','deepone','salamander','bat','kite']);
function meleeRetreat(e,dt,d,ux,uy){
  if(!e.retreat){
    if(e.retreated||e.hp>e.maxHp*.32||d>125||e.mode!=='walk'||!MELEE_FOES.has(e.type))return false;
    if(e.ambush)leaveAmbush(e);
    e.retreated=true;
    let best=-1,heading=Math.atan2(-uy,-ux);
    for(const offset of [0,.65,-.65,1.3,-1.3]){
      const a=Math.atan2(-uy,-ux)+offset;
      let clear=0;
      for(let n=16;n<=160;n+=16){
        if(hitWall(e.x+Math.cos(a)*n,e.y+Math.sin(a)*n,e.r))break;
        clear=n;
      }
      if(clear>best){best=clear;heading=a}
    }
    e.retreat={left:.32,heal:3.2,x:Math.cos(heading),y:Math.sin(heading)};
    e.shieldUp=false;
    pushText(e.x,e.y-32,0,'撤',12,false);
  }
  const a=e.retreat;
  e.stuckT=0;
  if(a.left>0){
    const length=Math.min(a.left,dt)*500;
    e.x+=a.x*length;e.y+=a.y*length;a.left-=dt;
    return true;
  }
  if(d<110||a.heal<=0||e.hp>=e.maxHp*.52||e.flash>0||e.bleedT>0||e.venomT>0||e.burnT>0){
    e.retreat=null;e.cd=Math.max(.3,e.cd);return false;
  }
  e.hp=Math.min(e.maxHp*.52,e.hp+e.maxHp*.06*Math.min(dt,a.heal));
  if(Math.ceil(a.heal)!==Math.ceil(a.heal-dt))pushText(e.x,e.y-34,0,'回气',12,false);
  a.heal-=dt;
  return true;
}
function updateEnemies(dt){
  const field=shadowField();
  for(var i=0;i<enemies.length;i++){
    var e=enemies[i];
    if(e.dead) continue;
    e.t+=dt;e.recoil=Math.max(0,(e.recoil||0)-dt);
    e.unhurt=(e.unhurt||0)+dt;
    e.recovering=e.unhurt>=30&&e.hp<e.maxHp;
    if(e.recovering)e.hp=Math.min(e.maxHp,e.hp+e.maxHp*dt*.13);
    if(e.appear<1) e.appear=Math.min(1, e.appear+dt*4);
    if(e.flash>0) e.flash-=dt;
    if(e.slowT>0) e.slowT-=dt;

    if(e.venomT>0){
      depleteHp(e,e.venomDps*Math.min(e.venomT,dt));
      e.venomT-=dt;
      if(e.hp<=0){killEnemy(e);continue;}
    }
    if(e.bleedT>0){
      e.bleedT-=dt;
      depleteHp(e,e.bleedDps*dt);
      if(Math.random()<dt*6) parts.push(makePart(e.x,e.y,rand(-22,22),rand(16,45),2,'ink',0.22));
      if(e.hp<=0){killEnemy(e);continue;}
    }
    if(e.burnT>0){
      e.burnT-=dt;
      depleteHp(e,e.burnDps*dt);
      if(Math.random()<dt*7){
        parts.push(makePart(e.x+rand(-9,9), e.y+rand(-9,9), rand(-26,26), rand(-70,-14), rand(1.4,3.4), 'ember', 0.42));
      }
      if(e.hp<=0){ killEnemy(e); continue; }
    }

    var dx=P.x-e.x, dy=P.y-e.y, d=hyp(dx,dy)||1;
    if(e.frozen>0){
      e.frozen-=dt;
      if(e.frozen<=0&&e.shatter){
        hitEnemy(e,e.shatter,{quiet:true});e.shatter=0;
      }
      continue;
    }
    const sees=G.power?.id!=='moon'&&clearSight(e.x,e.y,P.x,P.y);
    e.seesPlayer=sees;
    // 初入山的白天，让山口里的人能先辨认入口。离开出生点或挥刀后解除。
    if(G.campGrace && d<310 && e.hp===e.maxHp && e.type!=='boss'){
      if(sees)e.face=Math.atan2(dy,dx);
      continue;
    }
    if(sees){
      e.clue={x:P.x,y:P.y,life:4,heard:false};
    }
    var ux=dx/d, uy=dy/d;
    var spd=e.speed*(e.slowT>0?0.6:1)*(d>520&&e.type!=='boss'?1.45:1);

    // 视线和通行分开判断。只有看得见玩家时才允许使用以玩家为终点的寻路场。
    var mx=ux, my=uy, big=e.r>30;
    if(e.breakT>0) e.breakT-=dt;
    if(sees&&!big && e.breakT<=0){
      e.losT=(e.losT||0)-dt;
      if(e.losT<=0){ e.losT=rand(0.18,0.32); e.los=(d<e.r+P.r+40) || navLOS(e.x,e.y,P.x,P.y); }
      if(!e.los){
        var st=navStep(e.x,e.y);
        if(st===null){ e.breakT=2.6; }
        else if(st!=='out'){ mx=st.x; my=st.y; }
      }
    }
    // 卡死检测：一段时间几乎没挪窝，就转去拆
    e.stuckT=(e.stuckT||0)+dt;
    if(sees&&e.stuckT>1.1){
      var moved=hyp(e.x-(e.lx||e.x), e.y-(e.ly||e.y));
      var holding=e.retreat||e.ambush?.wait>0 || (e.type==='spitter' && d<300) || e.mode==='wind';
      if(moved<16 && d>e.r+P.r+30 && !holding){ e.stk=(e.stk||0)+1; if(e.stk>=2){ e.breakT=3; e.stk=0; } }
      else e.stk=0;
      e.stuckT=0; e.lx=e.x; e.ly=e.y;
    }

    // 伏击中暂停攻击，但仍处理上面的持续伤害和下方的击退、碰撞。
    const retreat=sees&&meleeRetreat(e,dt,d,ux,uy);
    const hiding=sees&&!retreat&&e.type!=='boss'&&useAmbush(e,dt,d,spd,field);
    if(sees&&!retreat&&!hiding&&e.type!=='boss'){
      const flank=flankDirection(e,d,ux,uy);
      if(flank){mx=flank.x;my=flank.y}
    }
    if(!sees){
      investigate(e,dt);
    }else if(retreat||hiding){
      if(!retreat||e.retreat.left<=0)e.face=shotAngle(e,P);
    } else if(e.type==='bat'||e.type==='geode'||e.type==='crane'||e.type==='kite'||e.type==='wick'||
       e.type==='salamander'||e.type==='ray'||e.type==='jelly'||e.type==='moth'||e.type==='thorn'){
      realmFoeAI(e, dt, d, Math.atan2(uy,ux), mx, my, spd);
    } else if(e.type==='driller'||e.type==='brassbug'||e.type==='charger' || e.type==='boar' || e.type==='minotaur'){
      e.cd-=dt;
      if(e.mode==='walk'){
        e.x+=mx*spd*0.55*dt; e.y+=my*spd*0.55*dt;
        if(d<360 && e.cd<=0 && e.los!==false){ e.mode='wind'; e.windT=(e.type==='minotaur'?.52:.62);
          e.dashAngle=shotAngle(e,P);e.chargeLength=clamp(d+88,180,420); }
      } else if(e.mode==='wind'){
        e.windT-=dt;
        if(e.windT<=0){ e.mode='dash'; var chSpd=(e.type==='minotaur'?640:560);
          e.dashT=(e.chargeLength||215)/chSpd;
          const heading=e.dashAngle??shotAngle(e,P);
          e.dvx=Math.cos(heading)*chSpd;e.dvy=Math.sin(heading)*chSpd; }
      } else {
        e.x+=e.dvx*dt; e.y+=e.dvy*dt; e.dashT-=dt;
        if(Math.random()<0.5){
          parts.push(makePart(e.x, e.y, rand(-20,20), rand(-20,20), rand(2,4), 'ink', 0.3));
        }
        if(hitWall(e.x,e.y,e.r*0.8)){
          e.dashT=0;
          damageWall(e.x, e.y, e.r+12, e.dmg*1.8);
          parts.push(makePart(e.x,e.y,rand(-30,30),rand(-30,30),rand(3,6),'ink',0.3));
          if(e.type==='minotaur'){ e.slowT=Math.max(e.slowT, 1.8); pushText(e.x, e.y-e.r-14, 0, '晕！', 13, false); }
        }
        if(e.dashT<=0){ e.mode='walk'; e.cd=1.5; }
      }
    } else if(OUTLAND[e.type]){
      frontierAI(e,dt,d,ux,uy,mx,my,spd);
    } else if(e.type==='spitter' || e.type==='garuda' || e.type==='medusa' || e.type==='cyclops' || e.type==='anubis' || e.type==='nine_fox'){
      if(e.los===false&&d>250){e.x+=mx*spd*dt;e.y+=my*spd*dt}
      else kiteMove(e,dt,d,ux,uy,spd);
      e.shootCd-=dt;
      // 寻路的遮挡只约束走位和冲锋，射弹由飞行途中的防线拦截。
      if(e.shootCd<=0 && d<540){
        var angE=aimedShot(e,d);
        if(e.type==='garuda'){
          e.shootCd=1.8;
          for(var gi=-1;gi<=1;gi++) fireProjectile(e,angE+gi*0.2,260,{r:5, dmg:e.dmg*0.85, life:2.8, foe:true, col:'gold', myth:true});
        } else if(e.type==='medusa'){
          e.shootCd=2.4;
          fireProjectile(e,angE,280,{r:7, dmg:e.dmg, life:3.0, foe:true, frost:true, col:'poison', myth:true});
        } else if(e.type==='cyclops'){
          e.shootCd=2.6;
          fireProjectile(e,angE,210,{r:12, dmg:e.dmg*1.1, life:3.2, foe:true, myth:true});
          if(d<150){ rings.push({x:e.x, y:e.y, r:10, maxR:120, life:0.4, max:0.4, dmg:0, hit:new Set(), ink:true}); }
        } else if(e.type==='anubis'){
          e.shootCd=1.9;
          // 扔掷高速骨矛
          fireProjectile(e,angE,350,{r:6, dmg:e.dmg*1.05, life:2.5, foe:true, col:'gold', myth:true});
        } else if(e.type==='nine_fox'){
          e.shootCd=2.1;
          // 魅惑五路扇形狐火弹幕
          for(var fi=-2;fi<=2;fi++) fireProjectile(e,angE+fi*0.22,220,{r:6, dmg:e.dmg*0.75, life:2.8, foe:true, col:'charm', myth:true});
        } else {
          e.shootCd=2.1;
          fireProjectile(e,angE,205,{r:6, dmg:e.dmg, life:3.4, foe:true});
        }
      }
    } else if(e.type==='scarab'){
      // 圣甲虫群：高速蛇行贴身
      var perpX = -uy, perpY = ux, zig = Math.sin(e.t*12)*0.55;
      e.x+=(mx+perpX*zig)*spd*dt; e.y+=(my+perpY*zig)*spd*dt;
    } else if(e.type==='berserker'){
      // 北欧狂战士：低血狂暴加速（血量低于50%时速度+65%）
      var bRage = (e.hp < e.maxHp*0.5) ? 1.65 : 1.0;
      e.x+=mx*spd*bRage*dt; e.y+=my*spd*bRage*dt;
    } else if(e.type==='valkyrie'){
      // 女武神之影：远距离高速突刺
      e.cd-=dt;
      if(e.mode==='dash'){
        e.x+=e.dvx*dt; e.y+=e.dvy*dt; e.dashT-=dt;
        if(Math.random()<0.7) parts.push(makePart(e.x, e.y, 0, 0, 3, 'ink', 0.25));
        if(e.dashT<=0 || hitWall(e.x,e.y,e.r*0.8)){ e.mode='walk'; e.cd=1.7; }
      } else {
        e.x+=mx*spd*dt; e.y+=my*spd*dt;
        if(d<380 && d>90 && e.cd<=0 && e.los!==false){
          e.mode='dash'; e.dashT=(d+74)/660; e.dvx=ux*660; e.dvy=uy*660;
        }
      }
    } else if(e.type==='xingtian'){
      // 刑天残魂：举盾防御减伤，间隙挥斧重劈并反击震波
      e.cd-=dt;
      e.shieldUp = (e.cd>0.6);
      e.x+=mx*spd*(e.shieldUp?0.75:1.1)*dt; e.y+=my*spd*(e.shieldUp?0.75:1.1)*dt;
      if(e.cd<=0){
        e.cd=2.6;
        if(d<155){
          rings.push({x:e.x, y:e.y, r:14, maxR:125, life:0.38, max:0.38, dmg:0, hit:new Set(), ink:true});
          if(d<115) hurtPlayer(e.dmg*0.9, e.x, e.y, true);
        }
      }
    } else if(e.type==='deepone'){
      e.x+=mx*spd*dt; e.y+=my*spd*dt;
      e.shootCd-=dt;
      if(e.shootCd<=0 && d<220){
        e.shootCd=2.3;
        rings.push({x:e.x, y:e.y, r:10, maxR:110, life:0.45, max:0.45, dmg:0, hit:new Set(), ink:true});
        if(d<110){ P.slowT=Math.max(P.slowT||0, 1.8); }
      }
    } else if(e.type==='color'){
      e.x+=mx*spd*dt + Math.cos(e.t*4)*22*dt;
      e.y+=my*spd*dt + Math.sin(e.t*3.5)*22*dt;
      if(d<e.r+P.r+12 && G.rage>0 && !(G.mods && G.mods.sanity)){ G.rage=Math.max(0, G.rage-12*dt); }
    } else if(e.type==='tentacle'){
      e.x+=mx*spd*0.65*dt; e.y+=my*spd*0.65*dt;
      e.shootCd-=dt;
      if(e.shootCd<=0 && d<200){
        e.shootCd=2.0;
        var ta=shotAngle(e,P);
        fireProjectile(e,ta,250,{r:7, dmg:e.dmg*0.8, life:1.1, foe:true, col:'eldritch'});
      }
    } else if(e.type==='rakshasa' || e.type==='asura'){
      e.cd-=dt;
      if(e.mode==='dash'){
        e.x+=e.dvx*dt; e.y+=e.dvy*dt; e.dashT-=dt;
        if(Math.random()<0.6) parts.push(makePart(e.x, e.y, 0, 0, 3, 'ember', 0.28));
        if(e.dashT<=0 || hitWall(e.x,e.y,e.r*0.8)){ e.mode='walk'; e.cd=(e.type==='rakshasa'?1.2:1.6); }
      } else {
        e.x+=mx*spd*dt; e.y+=my*spd*dt;
        if(d<220 && e.cd<=0 && e.los!==false){
          e.mode='dash'; var rSpd=(e.type==='rakshasa'?520:410); e.dashT=(d+60)/rSpd;
          e.dvx=ux*rSpd; e.dvy=uy*rSpd;
        }
        if(e.type==='asura' && d<130 && e.cd<=0.3){
          e.cd=1.8;
          for(var ai=0;ai<4;ai++) fireProjectile(e,ai*Math.PI/2+e.t,210,{r:6, dmg:e.dmg*0.7, life:0.75, foe:true, col:'ember'});
        }
      }
    } else if(e.type==='boss'){
      bossAI(e, dt, d, ux, uy, mx, my, spd);
    } else if(e.type==='wolf'){
      e.cd-=dt;
      if(e.mode==='dash'){
        e.x+=e.dvx*dt; e.y+=e.dvy*dt; e.dashT-=dt;
        if(e.dashT<=0 || hitWall(e.x,e.y,e.r*0.8)){ e.mode='walk'; e.cd=1.8; }
      } else {
        e.x+=mx*spd*dt; e.y+=my*spd*dt;
        if(d<170 && e.cd<=0 && e.los!==false){ e.mode='dash'; e.dashT=(d+64)/430; e.dvx=ux*430; e.dvy=uy*430; }
      }
    } else if(e.type==='fox'){
      if(e.fleeT>0){ e.fleeT-=dt; e.x-=ux*spd*1.1*dt; e.y-=uy*spd*1.1*dt; }
      else { e.x+=mx*spd*dt; e.y+=my*spd*dt; if(d<e.r+P.r+6) e.fleeT=0.9; }
    } else {
      e.x+=mx*spd*dt; e.y+=my*spd*dt;
    }

    e.x+=e.kx*dt; e.y+=e.ky*dt;
    var kd=Math.min(1, 14*dt);
    e.kx-=e.kx*kd; e.ky-=e.ky*kd;
    var ex0=e.x, ey0=e.y;
    if(e.mode!=='leap') resolveWalls(e, e.r*0.84);
    if(e.sealedKing&&G.arena)confineArena(e);
    var drift=hyp(e.x-ex0, e.y-ey0);
    if(e.wallCd>0) e.wallCd-=dt;
    if(drift>0.5){
      if(sees&&(e.breakT>0 || big)){
        if(e.wallCd<=0){ e.wallCd=0.46; damageWall(e.x, e.y, e.r+14, e.dmg*1.8); }
      } else if(e.los){
        // 格子说看得见，身子却被蹭住：改走流场
        e.los=false; e.losT=0.6;
      }
    }
    var warning=!!(e.mode==='wind'||e.mode==='crouch'||e.cast);
    if(warning && !e.winding && SFX.warning) SFX.warning(e);
    e.winding=warning;
    // 朝向：顺着挪动的方向慢慢转
    var fvx=e.x-(e._px===undefined?e.x:e._px), fvy=e.y-(e._py===undefined?e.y:e._py);
    if(fvx*fvx+fvy*fvy>0.04){
      var fa=Math.atan2(fvy,fvx);
      e.face=(e.face===undefined)?fa:e.face+normAng(fa-e.face)*Math.min(1, dt*10);
    }
    e._px=e.x; e._py=e.y;
    // 远离玩家过久就悄悄挪回视野外一点，免得整张地图都堆着怪
    if(hyp(e.x-P.x, e.y-P.y)>3400){
      if(e.type==='boss'||e.lair){ e.dead=true; if(e.lair) e.lair.state='sleep'; continue; }
      e.x=P.x+rand(-2400,2400); e.y=P.y+rand(-1800,1800);
    }

    if(e.mode!=='leap'&&hyp(P.x-e.x,P.y-e.y)<e.r+P.r-1&&clearSight(e.x,e.y,P.x,P.y)){
      var isM = !!(ETYPES[e.type] && ETYPES[e.type].myth) || e.type==='boss' || e.type==='deepone' || e.type==='color' || e.type==='tentacle' || e.type==='rakshasa' || e.type==='garuda' || e.type==='asura' || e.type==='minotaur' || e.type==='medusa' || e.type==='cyclops';
      hurtPlayer(e.dmg, e.x, e.y, isM);
    }
  }
  for(var r=enemies.length-1;r>=0;r--){
    if(enemies[r].dead) enemies.splice(r,1);
  }
}

function updateBullets(dt){
  if(!bullets.length)return;
  for(var i=0;i<bullets.length;i++){
    var b=bullets[i];
    var target=b.foe?P:(b.homing&&nearestEnemyTo(b.x,b.y,340));
    if(b.bossId){
      steerBossShot(b,dt);
    }else if(b.arrowAim!==undefined&&target){
      // 只给玩家的追踪飞刃微调准星。限制相对发射方向的总偏角，帧率不会累加转弯。
      const cap=Math.PI/36,heading=Math.atan2(b.vy,b.vx);
      const desired=clamp(normAng(shotAngle(b,target)-b.arrowAim),-cap,cap);
      const angle=b.arrowAim+lerp(normAng(heading-b.arrowAim),desired,1-Math.exp(-b.homing*dt));
      const speed=hyp(b.vx,b.vy);
      b.vx=Math.cos(angle)*speed;b.vy=Math.sin(angle)*speed;
    }else if(b.homing&&target&&(!b.foe||clearSight(b.x,b.y,P.x,P.y))){
      var hdx=target.x-b.x, hdy=target.y-b.y, hd=hyp(hdx,hdy)||1;
      var spd0=hyp(b.vx,b.vy)||170;
      var tx=hdx/hd*spd0, ty=hdy/hd*spd0;
      b.vx=lerp(b.vx, tx, Math.min(1, dt*b.homing));
      b.vy=lerp(b.vy, ty, Math.min(1, dt*b.homing));
    }
    b.x+=b.vx*dt; b.y+=b.vy*dt; b.life-=dt;
    if(cwallHit(shotWalls,b.x,b.y,4)){
      b.life=0;
      continue;
    }
    if(b.foe){
      if(hyp(b.x-P.x, b.y-P.y) < P.r+b.r){
        if(hurtPlayer(b.dmg,b.x,b.y,!!b.myth) && b.frost && !(G.mods && G.mods.sanity)) P.slowT=1.6;
        b.life=0;
      }
    } else {
      for(var j=0;j<enemies.length;j++){
        var e=enemies[j];
        if(e.dead || b.hit.has(e.id) || Math.abs(e.x-b.x)>=e.r+b.r) continue;
        if(hyp(e.x-b.x, e.y-b.y) < e.r+b.r){
          b.hit.add(e.id);
          // 同一轮的分裂弹对同一目标递减，穿过多个敌人仍分别计算首发伤害。
          const repeats=b.volley?.get(e.id)||0;
          if(b.volley)b.volley.set(e.id,repeats+1);
          const damage=b.dmg/(1+repeats*.85);
          if(b.soulEffect&&(b.soulEffect!=='drain'||!repeats))applySoulEffect(e,b.soulEffect);
          if(b.chainShot){
            var bestNext=null, bestD=260;
            for(var ni=0;ni<enemies.length;ni++){
              var ne=enemies[ni];
              if(ne.dead || ne===e || b.hit.has(ne.id)) continue;
              var nd=hyp(ne.x-e.x, ne.y-e.y);
              if(nd<bestD){ bestD=nd; bestNext=ne; }
            }
            if(bestNext){
              spawnBolt(e,bestNext,0.22);
              hitEnemy(bestNext, damage*0.65, {quiet:true});
            }
          }
          hitEnemy(e,damage,{angle:Math.atan2(b.vy,b.vx),ranged:true});
          b.pierce--;
          if(b.pierce<=0){ b.life=0; break; }
        }
      }
    }
    if(Math.abs(b.x-P.x)>1600||Math.abs(b.y-P.y)>1600) b.life=0;
  }
  for(var k=bullets.length-1;k>=0;k--) if(bullets[k].life<=0) bullets.splice(k,1);
}



// 异界妖物。小怪的招式在巢主战中会升级为多段攻击。
function foeVolley(e,a,count,step,speed,color,options){
  var opt=Object.assign({r:6,col:color},options);
  for(var i=0;i<count;i++) bossShoot(e,a+(i-(count-1)/2)*step,speed,e.dmg*0.65,opt);
}

function realmFoeAI(e,dt,d,a,mx,my,speed){
  var t=e.type, sw=Math.sin(e.t*4);
  e.cd-=dt;
  if(e.mode==='dash'){
    e.x+=e.dvx*dt; e.y+=e.dvy*dt; e.dashT-=dt;
    if(e.dashT<=0 || hitWall(e.x,e.y,e.r*0.8)){
      e.mode='walk'; e.cd=t==='bat'?1.6:2.5;
      if(t==='kite') foeVolley(e,shotAngle(e,P),3,0.4,210,'gold');
    }
    return;
  }
  var ranged=t==='crane'||t==='jelly'||t==='wick'||t==='thorn';
  var drift=(t==='bat'||t==='ray'||t==='moth'||t==='kite')?sw*0.72:0;
  if(ranged&&(e.los||d<230))kiteMove(e,dt,d,Math.cos(a),Math.sin(a),speed,t==='thorn'?185:235);
  else{
    e.x+=(mx-my*drift)*speed*dt;
    e.y+=(my+mx*drift)*speed*dt;
  }
  if(e.cd>0 || d>420) return;
  if(t==='kite' || t==='bat'){
    if(!e.los || d>(t==='bat'?180:315)) return;
    e.mode='dash'; e.dashT=(d+(t==='bat'?42:64))/480;
    e.dvx=Math.cos(a)*480; e.dvy=Math.sin(a)*480;
    return;
  }
  a=ranged?aimedShot(e,d):shotAngle(e,P);
  if(t==='thorn'||t==='geode'){
    if(d>260) return;
    var n=t==='thorn'?8:6;
    foeVolley(e,a,n,TAU/n,170,t==='thorn'?'poison':'frost',{r:5,frost:t==='geode',life:1.8});
    e.cd=3.3;
  } else if(t==='jelly'||t==='ray'){
    foeVolley(e,a,t==='jelly'?2:1,0.7,180,'water',{homing:t==='jelly'?1.25:0,frost:t==='ray',life:2.6});
    e.cd=2.4;
  } else if(t==='salamander'){
    if(!e.los || d>210) return;
    spawnHazard('fire',e.x,e.y,38,3.0,e.dmg*0.5);
    e.cd=2.2;
  } else if(t==='wick'){
    foeVolley(e,a,2,0.27,214,'ember',{r:8});
    e.cd=1.8;
  } else if(t==='crane'){
    foeVolley(e,a,3,0.22,270,'gold',{r:4});
    e.cd=2.3;
  } else if(t==='moth'){
    if(d>260) return;
    foeVolley(e,a,1,0,163,'charm',{r:8,frost:true});
    e.cd=2.6;
  }
}

// 蓄力时锁定落点，给玩家预留一次闪身的时间。
function soulWarning(x,y,r,life){
  rings.push({x:x,y:y,r:10,maxR:r,life:life,max:life,dmg:0,hit:new Set(),ink:true});
}
function realmBossAI(e,dt,d,a,mx,my,speed,angry){
  var id=e.bk, k, angle;
  if(e.mode==='dash'){
    e.x+=e.dvx*dt; e.y+=e.dvy*dt;
    e.dashT-=dt;
    if(e.dashT<=0 || hitWall(e.x,e.y,e.r*0.85)){
      e.mode='walk';
      if(id==='bloodbat'){
        if(countAlive()<MAX_FOES)spawnEnemy('bat',e.x,e.y+34);
      } else {
        foeVolley(e,a,12,TAU/12,175,'gold',{r:7});
      }
    }
    return;
  }
  if(e.cast){
    var cast=e.cast;
    cast.time-=dt;
    if(cast.time>0) return;
    e.cast=null;
    if(id==='bloodbat'||id==='sunhart'){
      angle=Math.atan2(cast.y-e.y,cast.x-e.x);
      e.mode='dash'; e.dashT=0.46;
      e.dvx=Math.cos(angle)*720; e.dvy=Math.sin(angle)*720;
      return;
    }
    if(id==='stonebell'){
      soulWarning(cast.x,cast.y,cast.r,0.35);
      if(hyp(P.x-cast.x,P.y-cast.y)<cast.r) hurtPlayer(e.dmg,cast.x,cast.y,true);
      damageWall(cast.x,cast.y,cast.r,50);
    } else if(id==='stormbird'){
      spawnBolt(cast,cast,0.38,340,-15);
      if(hyp(P.x-cast.x,P.y-cast.y)<cast.r){
        hurtPlayer(e.dmg*1.1,cast.x,cast.y,true);
        P.slowT=Math.max(P.slowT||0,1);
      }
    } else if(id==='kiln'){
      spawnHazard('fire',cast.x,cast.y,cast.r,5.4,e.dmg*0.75);
      for(k=0;k<6;k++){
        angle=k*TAU/6+e.t;
        spawnHazard('fire',cast.x+Math.cos(angle)*185,cast.y+Math.sin(angle)*185,35,3.6,e.dmg*0.54);
      }
    } else if(id==='whale'){
      spawnHazard('frost',cast.x,cast.y,cast.r,4.6,e.dmg*0.65);
      foeVolley(e,a,5,0.5,146,'water',{r:10,homing:1.1});
    }
    G.shake=Math.max(G.shake,5);
    return;
  }
  if(d<540 && e.cd2<=0){
    e.cd2=angry?3.35:5.2;
    var radius={stonebell:132,stormbird:90,bloodbat:50,sunhart:60,kiln:86,whale:119}[id];
    var delay=angry?0.56:0.8;
    e.cast={x:P.x,y:P.y,r:radius,time:delay};
    soulWarning(P.x,P.y,radius,delay);
    return;
  }
  var weave=id==='stormbird'||id==='bloodbat'?Math.sin(e.t*3)*0.75:0;
  e.x+=(mx-my*weave)*speed*dt; e.y+=(my+mx*weave)*speed*dt;
  if(d>580 || e.cd>0) return;
  e.cd=angry?1.4:2.1;
  if(id==='stonebell'){
    var n=angry?16:10;
    foeVolley(e,a,n,TAU/n,187,'frost',{r:8,frost:true});
  } else if(id==='stormbird'){
    foeVolley(e,a,angry?7:5,0.22,273,'gold');
  } else if(id==='bloodbat'){
    foeVolley(e,a,angry?5:3,0.45,222,'charm',{homing:0.85,life:2.7});
  } else if(id==='sunhart'){
    foeVolley(e,a,3,0.34,265,'gold',{r:10});
    if(angry) foeVolley(e,a+Math.PI,3,0.34,265,'gold',{r:10});
  } else if(id==='kiln'){
    foeVolley(e,e.t*0.8,8,TAU/8,198,'ember',{r:9});
    foeVolley(e,a,1,0,308,'ember',{r:14});
  } else {
    foeVolley(e,a,angry?9:5,0.18,204,'water',{r:9,frost:true});
  }
}

// 异界剪影以身体半径为单位。战斗、图鉴共用相同的轮廓和染色。
var REALM_SKINS={
  jormungandr:'#d6f56e',asura_king:'#ffc55a',cthulhu:'#a3facb',
  bat:'#e38c76',bloodbat:'#ff775c',kite:'#bce4e2',crane:'#be4531',stormbird:'#f3d171',
  moth:'#ebdeff',thorn:'#c0d57d',geode:'#86e2eb',stonebell:'#95eadd',
  salamander:'#ff9d55',wick:'#ffbe55',kiln:'#ff8d36',sunhart:'#ffd483',
  ray:'#7bd0e3',jelly:'#a7eae2',whale:'#84dabf'
};
function drawRealmCreature(g,e,id,col,r){
  g.save(); g.scale(r,r);
  var lit=REALM_SKINS[id], dark='#161b23', bone='#f9e5b7', k, side;
  var flap=0.18*Math.sin(10*e.t), pulse=Math.sin(e.t*3);
  function oval(fill,x,y,w,h,ang){
    g.fillStyle=fill; g.beginPath(); g.ellipse(x,y,w,h,ang||0,0,TAU); g.fill();
  }
  function poly(fill,p){
    g.fillStyle=fill; g.beginPath(); g.moveTo(p[0],p[1]);
    for(var j=2;j<p.length;j+=2) g.lineTo(p[j],p[j+1]);
    g.closePath(); g.fill();
  }
  function line(color,w,x,y,x1,y1,x2,y2){
    g.lineWidth=w; g.strokeStyle=color; g.beginPath(); g.moveTo(x,y);
    g.quadraticCurveTo(x1,y1,x2,y2); g.stroke();
  }
  if(id==='jormungandr'){
    // 玉鳞蛇冠、獠牙与分叉蛇信。
    const tongue=1.62+.12*Math.sin(e.t*12);
    poly('#bb3844',[.8,-.06,tongue,-.15,tongue-.19,0,tongue,.15,.8,.06]);
    oval(dark,0,0,1.1,.83);
    for(side=-1;side<=1;side+=2){
      g.save();g.scale(1,side);
      poly(col,[-1.26,.92,-.72,.17,.03,-.08,1.15,0,1.04,.37,.62,.48,-.16,.85]);
      poly('#59885a',[-1.18,.89,-.25,.36,.38,.42,-.32,.74]);
      poly(bone,[-1.19,1.17,-.39,.29,-.13,.47]);
      poly(bone,[.77,.45,1.18,.58,.99,.29]);
      oval(dark,.38,.4,.37,.2,-.38);
      oval(lit,.39,.4,.24,.115,-.38);
      oval(dark,.45,.38,.034,.115);
      poly('#9ec87a',[-.75,.3,-.3,.12,.75,.2,-.1,.36]);
      oval(dark,.96,.17,.085,.04,-.53);
      g.restore();
    }
    poly(lit,[-.73,0,-.3,-.16,.09,0,-.3,.16]);
    g.restore();return;
  }
  if(id==='asura_king'){
    // 火轮外侧三对手臂，对应六处交错重击。
    g.strokeStyle=lit;g.lineWidth=.055;g.beginPath();g.arc(0,0,1.14,0,TAU);g.stroke();
    for(side=-1;side<=1;side+=2){
      g.save();g.scale(1,side);
      for(k=-1;k<=1;k++){
        g.save();g.rotate(k*.86+.08*Math.sin(e.t*5+k));
        poly(col,[-.48,.37,-.42,1.03,-.06,1.52,.13,1.35,-.08,.91,.1,.36]);
        poly('#bf492f',[-.4,.94,-.06,1.52,-.1,1.12,.07,.9]);
        oval(lit,-.08,1.28,.25,.08,-.46);
        oval('#802f24',.06,1.47,.24,.2);
        poly(lit,[-.11,1.51,.02,1.34,.29,1.41,.56,1.64,.2,1.54,.18,1.71]);
        g.restore();
      }
      g.restore();
    }
    oval(col,0,0,.97,.92);
    for(side=-1;side<=1;side+=2){
      g.save();g.scale(1,side);
      poly('#c94929',[-.69,.66,-.36,0,.85,0,.69,.43,.03,.74]);
      poly(lit,[-1.26,.79,-.78,.15,.17,.03,-.25,.25,.14,.6,-.42,.42]);
      poly(dark,[-.1,.28,.62,.07,.48,.48,.19,.52]);
      oval(bone,.32,.29,.21,.065,-.4);
      poly(bone,[.54,.48,1.02,.34,.81,.29]);
      g.restore();
    }
    oval(lit,-.46,0,.25,.13);oval(dark,-.45,0,.08,.08);
    g.restore();return;
  }
  if(id==='cthulhu'){
    for(side=-1;side<=1;side+=2){
      g.save();g.scale(1,side*(1+.09*pulse));
      poly('#172135',[-.16,.31,.22,1.16,-.26,1.69,-1.67,1.44,-1.09,1.03,-1.56,.67,-.92,.64,-1.14,.19]);
      poly('#4e466e',[-.05,.59,-.26,1.55,-1.5,1.4,-.58,1.27,-1.46,.7,-.45,.97]);
      line('#86ccad',.052,.1,.6,.29,1.67,-.73,1.58);
      for(k=0;k<4;k++){
        const wave=.21*Math.sin(e.t*4+k*1.8),y=.1+k*.17;
        line(k%2?'#255f59':'#1a3439',.18,.3,y,1.02,y+wave,1.28,.9*y-wave);
        line('#438573',.075,1.25,.9*y-wave,1.54,.75*y-wave,1.65-k*.05,y*1.6+wave);
      }
      g.restore();
    }
    oval(col,-.13,0,1.03,.79);
    for(k=-1;k<=1;k++)line('#357464',.065,-1,.21*k,-.43,.7*k,.32,.52*k);
    oval(dark,.18,0,.52,.49);oval('#a28adb',.22,0,.38,.41);
    oval(lit,.25,0,.27,.34);oval(dark,.29,0,.094,.32);oval('#fff',.41,-.13,.06,.07);
    g.restore();return;
  }
  if(e.type==='boss'){
    g.lineWidth=0.025; g.strokeStyle=lit;
    g.beginPath(); g.arc(0,0,1.24,e.t,e.t+5.6); g.stroke();
    for(k=0;k<8;k++){
      var phi=e.t+k*TAU/8;
      oval(lit,1.25*Math.cos(phi),1.25*Math.sin(phi),0.115,0.035,phi);
    }
  }
  if(id==='bat'||id==='bloodbat'||id==='crane'||id==='kite'||id==='stormbird'||id==='moth'){
    for(side=-1;side<=1;side+=2){
      g.save(); g.scale(1,side*(1+flap));
      if(id==='bat'||id==='bloodbat'){
        poly(dark,[0,0,0.7,0.86,0.32,1.58,-0.15,1.04,-0.47,1.15,-0.45,0.65,-1.1,0.83,-0.45,0.12]);
        poly(col,[-0.2,0,0.63,0.86,0.29,1.41,-0.12,0.87,-0.4,1,-0.4,0.57,-0.85,0.72]);
        line(lit,0.05,0,0.2,0.6,0.68,0.34,1.4);
        poly(col,[0.16,0.18,0.49,0.58,0.52,0.17]);
      } else if(id==='moth'){
        oval(col,0.24,0.75,0.47,0.77,-0.36);
        oval('#35476a',-0.34,0.61,0.37,0.56,0.47);
        oval(lit,0.29,0.85,0.19,0.19);
        oval(dark,0.34,0.85,0.1,0.1);
        line(bone,0.04,0.54,0.06,0.96,0.2,1.1,0.5);
      } else {
        for(k=0;k<5;k++){
          var x=0.47-k*0.2, end=1.62-k*0.21;
          poly(k%2===0?col:dark,[x,0.15,x-0.4,end,x-0.72,0.13]);
          poly(k===0?lit:bone,[x-0.3,end-0.57,x-0.4,end,x-0.48,end-0.46]);
        }
        poly(col,[0,0,-1.4,0.4,-1,0]);
      }
      g.restore();
    }
    oval(col,0,0,0.75,0.27);
    if(id==='crane'||id==='kite'||id==='stormbird') poly(lit,[0.58,-0.13,1.35,0,0.58,0.13]);
    if(id==='bloodbat') poly(bone,[0.35,-0.25,0.88,-0.2,0.7,0,0.88,0.2,0.35,0.25]);
  } else if(id==='whale'||id==='ray'||id==='jelly'){
    for(side=-1;side<=1;side+=2){
      g.save(); g.scale(1,side);
      if(id==='whale'){
        poly(col,[-1,0,-1.69,0.65+flap,-1.55,0]);
        poly(lit,[0,0.5,-0.71,1.22,-0.1,0.37]);
      } else if(id==='ray'){
        poly(col,[0.59,0,0,1.5+flap,-0.43,0.65,-0.77,0]);
        poly(lit,[0.25,0.7,0,1.5+flap,0.05,0.74]);
        line(lit,0.056,-0.55,0,-1.5,flap,-1.95,-flap);
      } else {
        for(k=0;k<3;k++) line(k===0?lit:col,0.095,0.07,k*0.23,-0.62,k*0.18+flap,-1.66+k*0.23,k*0.3-flap);
      }
      g.restore();
    }
    oval(col,id==='jelly'?0.3:0,0,id==='whale'?1.24:0.76,id==='ray'?0.54:0.73);
    for(k=-2;k<=2;k++) line(lit,0.04,0,k*0.19,0.39,k*0.28,0.78,k*0.17);
  } else if(id==='sunhart'||id==='salamander'){
    for(side=-1;side<=1;side+=2){
      g.save(); g.scale(1,side);
      line(dark,0.14,-0.5,0,-0.7,0.72,-0.28+flap,0.7);
      line(dark,0.14,0.45,0,0.26,0.72,0.66-flap,0.7);
      if(id==='sunhart'){
        line(lit,0.11,0.75,0.14,0.62,1.13,-0.51,1.45);
        for(k=0;k<3;k++) line(bone,0.06,0.66-0.26*k,0.58+0.3*k,0.68-0.26*k,0.97+0.3*k,0.93-0.32*k,1.11+0.25*k);
      }
      g.restore();
    }
    if(id==='salamander'){
      line(col,0.22,-0.62,0,-1.56,pulse*0.6,-1.78,-flap);
      line(lit,0.073,-0.64,0,-1.4,pulse*0.6,-1.87,-flap);
    }
    oval(col,-0.16,0,0.94,0.5); oval(col,0.77,0,0.54,0.36);
    for(k=-3;k<=0;k++) oval(lit,k*0.22,0,0.07,0.25-0.01*k);
  } else {
    var n=id==='thorn'?11:6;
    g.save(); g.rotate(e.t*(id==='geode'?1.5:0.4));
    for(k=0;k<n;k++){
      g.rotate(TAU/n);
      var tip=id==='thorn'?1.3:1.06;
      poly(col,[0,-0.29,tip,0,0,0.43]);
      poly(lit,[0.46,-0.13,tip,0,0.57,0.06]);
    }
    g.restore();
    oval(dark,0,0,0.77,0.77);
    if(id==='stonebell'||id==='wick'||id==='kiln'){
      poly(col,[-0.85,-0.8,-0.9,0.8,0.48,0.51,0.75,0,0.48,-0.51]);
      line(lit,0.085,-0.78,-0.83,-0.6,0,-0.78,0.83);
      for(k=-1;k<=1;k++) line(lit,0.06,-0.64,k*0.37,-0.15,k*0.36,0.31,k*0.25);
    }
    oval(lit,0,0,0.39+flap*0.3,0.29); oval(bone,0.12,0,0.19,0.12);
  }
  oval(dark,0.56,0,0.24,0.235);
  for(side=-1;side<=1;side+=2) oval(e.cast?'#fff':lit,0.61,0.13*side,0.105,0.05,side*0.42);
  g.restore();
}
