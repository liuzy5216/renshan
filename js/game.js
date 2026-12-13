// 《刃山》主循环、update/render、输入与触控摇杆、事件绑定与启动

// ================= 输入 =================
var input = {
  keys:{}, mx:0, my:0, attack:false, mouseDown:false, hasMouse:false, touchMode:isTouch
};
var stickL = {active:false, id:null, ox:0, oy:0, dx:0, dy:0, mag:0};
var stickR = {active:false, id:null, ox:0, oy:0, dx:0, dy:0, mag:0};
var touchUI = { l:{x:80,y:0,r:52}, r:{x:0,y:0,r:52}, dash:{x:80,y:0,r:31}, rage:{x:0,y:0,r:31} };

function layoutTouch(){
  var rr = Math.min(58, Math.max(44, Math.min(W,H)*0.072));
  var bottom = 26 + rr;
  touchUI.l = {x: Math.max(66, rr+14), y: H-bottom, r: rr};
  touchUI.r = {x: W-Math.max(66, rr+14), y: H-bottom, r: rr};
  // 闪身与怒斩移至右侧攻击键上方及侧旁，方便右手快速联动
  var br = 31;
  touchUI.rage = {x: touchUI.r.x, y: touchUI.r.y - rr - br - 12, r: br};
  touchUI.dash = {x: touchUI.r.x - rr - br - 12, y: touchUI.r.y - (rr - br)*0.3, r: br};
}

function localPos(ev){
  var r = cv.getBoundingClientRect();
  return { x: ev.clientX - r.left, y: ev.clientY - r.top };
}

function moveVector(){
  var x=0,y=0,k=input.keys;
  if(k['a']||k['arrowleft']) x-=1;
  if(k['d']||k['arrowright']) x+=1;
  if(k['w']||k['arrowup']) y-=1;
  if(k['s']||k['arrowdown']) y+=1;
  if(stickL.active){ x+=stickL.dx; y+=stickL.dy; }
  var mg=hyp(x,y);
  if(mg>1){ x/=mg; y/=mg; }
  return {x:x,y:y};
}

// 山图上没拖动的一下点击：点到传送阵就跳过去，点空白处合上
function mapClick(mx, my){
  if(mapGeom.on){
    var wx=mapGeom.ox+(mx-mapGeom.x)/mapGeom.sc;
    var wy=mapGeom.oy+(my-mapGeom.y)/mapGeom.sc;
    var gbest=null, gbd=Math.max(60, 14/mapGeom.sc);
    var gl=gateList();
    for(var gi=0;gi<gl.length;gi++){
      var gd=hyp(gl[gi].x-wx, gl[gi].y-wy);
      if(gd<gbd){ gbd=gd; gbest=gl[gi]; }
    }
    if(gbest){ teleportTo(gbest); return; }
    // 点在图框里不合上，免得拖图时手滑
    if(mx>=mapGeom.fx && mx<=mapGeom.fx+mapGeom.fw && my>=mapGeom.fy && my<=mapGeom.fy+mapGeom.fh) return;
  }
  closeMap();
}
cv.addEventListener('pointermove', function(ev){
  var d=mapView.drag;
  if(G.state!=='map' || !d || d.id!==ev.pointerId) return;
  var mp=localPos(ev), dx=mp.x-d.x0, dy=mp.y-d.y0;
  if(!d.moved && hyp(dx,dy)<5) return;
  d.moved=true;
  mapView.cx=d.cx0-dx/mapGeom.sc;
  mapView.cy=d.cy0-dy/mapGeom.sc;
  cv.style.cursor='grabbing';
});
function mapPointerUp(ev){
  var d=mapView.drag;
  if(!d || d.id!==ev.pointerId) return;
  mapView.drag=null;
  cv.style.cursor='';
  if(G.state==='map' && !d.moved && ev.type==='pointerup'){ var mp=localPos(ev); mapClick(mp.x, mp.y); }
}
cv.addEventListener('pointerup', mapPointerUp);
cv.addEventListener('pointercancel', mapPointerUp);
cv.addEventListener('wheel', function(ev){
  if(G.state!=='map' || !mapGeom.on) return;
  ev.preventDefault();
  var mp=localPos(ev);
  // 以鼠标所指处为中心缩放
  var wx=mapGeom.ox+(mp.x-mapGeom.x)/mapGeom.sc, wy=mapGeom.oy+(mp.y-mapGeom.y)/mapGeom.sc;
  var z=clamp(mapView.zoom*Math.exp(-ev.deltaY*0.0015), 0.5, 12);
  var nsc=mapGeom.fit*z;
  mapView.zoom=z;
  mapView.cx=wx-(mp.x-mapGeom.x)/nsc;
  mapView.cy=wy-(mp.y-mapGeom.y)/nsc;
}, {passive:false});

cv.addEventListener('pointerdown', function(ev){
  SFX.unlock();
  if(G.state==='map'){
    var mp0=localPos(ev);
    mapView.drag={id:ev.pointerId, x0:mp0.x, y0:mp0.y, cx0:mapView.cx, cy0:mapView.cy, moved:false};
    try{ cv.setPointerCapture(ev.pointerId); }catch(e){}
    return;
  }
  if(buildMode){
    var bp = localPos(ev);
    if(ev.pointerType==='mouse' && ev.button===2){ endBuild(); return; }
    if(ev.pointerType==='mouse' && ev.button!==0) return;
    input.mx=bp.x; input.my=bp.y;
    if(placeBuild(buildItem, bp.x+cam.x, bp.y+cam.y)){
      if(bagCount(buildItem)<=0) endBuild();
      else { updateBuildBar(); }
    }
    return;
  }
  if(G.state!=='playing') return;
  var p = localPos(ev);
  if(ev.pointerType==='mouse'){
    if(ev.button===2){ tryUltimate(); return; }
    if(ev.button===0){
      // 如果直接点中了附近的 NPC，则直接触发交互打开对话
      var wxClick=p.x+cam.x, wyClick=p.y+cam.y;
      for(var nci=0;nci<NPCS.length;nci++){
        var nc=NPCS[nci];
        if(hyp(wxClick-nc.x, wyClick-nc.y)<36 && hyp(P.x-nc.x, P.y-nc.y)<180){
          openNpcModal(nc); return;
        }
      }
      input.hasMouse=true; input.mx=p.x; input.my=p.y;
      P.aim = Math.atan2(p.y+cam.y-P.y, p.x+cam.x-P.x);
      input.attack=true;
      input.mouseDown=true;
    }
    return;
  }
  // 触摸
  if(hyp(p.x-touchUI.dash.x, p.y-touchUI.dash.y) < touchUI.dash.r+14){ tryDash(); return; }
  if(hyp(p.x-touchUI.rage.x, p.y-touchUI.rage.y) < touchUI.rage.r+14){ tryUltimate(); return; }
  if(p.x < W*0.52){
    if(stickL.id!==null) return;
    stickL.id=ev.pointerId; stickL.active=true; stickL.ox=p.x; stickL.oy=p.y; stickL.dx=0; stickL.dy=0; stickL.mag=0;
  } else {
    if(stickR.id!==null) return;
    stickR.id=ev.pointerId; stickR.active=true; stickR.ox=p.x; stickR.oy=p.y; stickR.dx=0; stickR.dy=0; stickR.mag=0;
  }
  try{ cv.setPointerCapture(ev.pointerId); }catch(e){}
});

cv.addEventListener('pointermove', function(ev){
  var p = localPos(ev);
  if(ev.pointerType==='mouse'){
    input.hasMouse=true;
    input.mx=p.x; input.my=p.y;
    return;
  }
  if(stickL.active && stickL.id===ev.pointerId){
    var dx=p.x-stickL.ox, dy=p.y-stickL.oy, mg=hyp(dx,dy)||1;
    var mx=Math.min(mg, touchUI.l.r)/mg;
    stickL.dx=dx*mx/touchUI.l.r; stickL.dy=dy*mx/touchUI.l.r;
    stickL.mag=Math.min(1, mg/touchUI.l.r);
  } else if(stickR.active && stickR.id===ev.pointerId){
    var dx2=p.x-stickR.ox, dy2=p.y-stickR.oy, mg2=hyp(dx2,dy2)||1;
    var m2=Math.min(mg2, touchUI.r.r)/mg2;
    stickR.dx=dx2*m2/touchUI.r.r; stickR.dy=dy2*m2/touchUI.r.r;
    stickR.mag=Math.min(1, mg2/touchUI.r.r);
    if(stickR.mag>0.22) P.aim=Math.atan2(dy2,dx2);
  }
});

function endPointer(ev){
  if(stickL.id===ev.pointerId){ stickL.active=false; stickL.id=null; stickL.dx=0; stickL.dy=0; stickL.mag=0; }
  if(stickR.id===ev.pointerId){ stickR.active=false; stickR.id=null; stickR.dx=0; stickR.dy=0; stickR.mag=0; }
  if(ev.pointerType==='mouse' && ev.button===0){ input.attack=false; input.mouseDown=false; }
}
cv.addEventListener('pointerup', endPointer);
cv.addEventListener('pointercancel', endPointer);
window.addEventListener('pointerup', endPointer);
window.addEventListener('pointercancel', endPointer);
cv.addEventListener('contextmenu', function(e){ e.preventDefault(); });

window.addEventListener('keydown', function(e){
  var k = e.key.toLowerCase();
  if(k===' '||k==='arrowup'||k==='arrowdown'||k==='arrowleft'||k==='arrowright') e.preventDefault();
  input.keys[k]=true;
  if(k==='escape'){
    if(G.state==='chest'){ closeChest(); return; }
    if(G.state==='map'){ closeMap(); return; }
    if(buildMode){ endBuild(); return; }
    if(bagOpen){ closeBag(); return; }
    if(benchOpen){ closeBench(); return; }
    if(anvilOpen){ closeAnvil(); return; }
    if(npcOpen){ closeNpcModal(); return; }
    if(forgeOpen){ closeForge(); return; }
    togglePause(); return;
  }
  if((G.state==='playing'||G.state==='title'||G.state==='dead') && (k==='i'||k==='b'||k==='tab')){
    e.preventDefault();
    if(bagOpen) closeBag(); else openBag();
    return;
  }
  if(G.state==='playing' && k==='e'){
    doInteract(interactTarget());
    return;
  }
  if((G.state==='playing'||G.state==='map') && k==='m'){
    if(G.state==='map') closeMap(); else openMap();
    return;
  }
  if(G.state==='playing' && k===' '){ tryDash(); return; }
  if(G.state==='playing' && k==='q'){ tryUltimate(); return; }
  if(G.state==='playing' && (k>='1' && k<='5')){
    var qn=parseInt(k,10)-1;
    triggerQuickSlot(qn);
    return;
  }
  if(forgeOpen) return;
  if((G.state==='title'||G.state==='dead') && (k==='enter'||k===' ')){ primaryAction(); return; }
});
window.addEventListener('keyup', function(e){ input.keys[e.key.toLowerCase()]=false; });
window.addEventListener('blur', function(){
  input.keys={}; input.attack=false; input.mouseDown=false;
  stickL.active=false; stickL.id=null; stickR.active=false; stickR.id=null;
});


function updateRings(dt){
  for(var i=0;i<rings.length;i++){
    var r=rings[i];
    r.life-=dt;
    var k=1-r.life/r.max;
    r.r=lerp(16, r.maxR, easeOut(clamp(k,0,1)));
    if(!r.ink && r.dmg>0){
      for(var j=0;j<enemies.length;j++){
        var e=enemies[j];
        if(e.dead || r.hit.has(e.id)) continue;
        var d=hyp(e.x-r.x, e.y-r.y);
        if(d < r.r+e.r && d > r.r-80){
          r.hit.add(e.id);
          hitEnemy(e, r.dmg, {angle:Math.atan2(e.y-r.y, e.x-r.x)});
        }
      }
    }
  }
  for(var q=rings.length-1;q>=0;q--) if(rings[q].life<=0) rings.splice(q,1);
}

function makePart(x,y,vx,vy,r,type,life){
  return {x:x,y:y,vx:vx,vy:vy,r:r,type:type,life:life,max:life};
}

function updateParts(dt){
  var drag=Math.pow(0.04, dt);
  for(var i=0;i<parts.length;i++){
    var p=parts[i];
    p.life-=dt;
    p.x+=p.vx*dt; p.y+=p.vy*dt;
    p.vx*=drag; p.vy*=drag;
  }
  for(var k=parts.length-1;k>=0;k--) if(parts[k].life<=0) parts.splice(k,1);
}

function updateTexts(dt){
  for(var i=0;i<texts.length;i++){
    var t=texts[i];
    t.life-=dt;
    t.y-=28*dt;
  }
  for(var k=texts.length-1;k>=0;k--) if(texts[k].life<=0) texts.splice(k,1);
}

function updateSlashes(dt){
  for(var i=0;i<slashes.length;i++){
    var s=slashes[i];
    if(s.cur===undefined) s.cur=s.a0;
    s.life-=dt;
    if(P.swing && P.swing.a0===s.a0 && P.swing.a1===s.a1){
      s.cur=P.swing.angle;
    } else {
      var p=clamp(1-s.life/s.max,0,1);
      var tg=s.a0+(s.a1-s.a0)*easeOut(p);
      s.cur = s.dir>0 ? Math.max(s.cur,tg) : Math.min(s.cur,tg);
    }
  }
  for(var k=slashes.length-1;k>=0;k--) if(slashes[k].life<=0) slashes.splice(k,1);
}

function updateBolts(dt){
  for(var i=0;i<bolts.length;i++) bolts[i].life-=dt;
  for(var k=bolts.length-1;k>=0;k--) if(bolts[k].life<=0) bolts.splice(k,1);
}

// ================= 绘制 =================
function bladePath(L){
  ctx.beginPath();
  ctx.moveTo(10,-9.6);
  ctx.quadraticCurveTo(L*0.40,-13.4, L*0.80,-6.6);
  ctx.quadraticCurveTo(L*0.97,-3.4, L+9,-0.4);
  ctx.quadraticCurveTo(L*1.00,1.6, L*0.86,4.6);
  ctx.quadraticCurveTo(L*0.42,12.8, 10,7.8);
  ctx.closePath();
}

function blitWorld(img){
  if(!img) return;
  var sx=clamp(Math.floor(cam.x)-8, 0, WW);
  var sy=clamp(Math.floor(cam.y)-8, 0, WH);
  var sw=Math.min(W+40, WW-sx), sh=Math.min(H+40, WH-sy);
  if(sw<=0||sh<=0) return;
  ctx.drawImage(img, sx, sy, sw, sh, sx, sy, sw, sh);
}

function wj(w,k){
  var v=Math.sin(w.x*0.017 + w.y*0.029 + k*1.7)*4321.7;
  return (v-Math.floor(v))-0.5;
}

function wallPath(w,i,ex){
  var n=22, per=2*(w.w+w.h), k, t, px, py, nx, ny, d;
  ctx.beginPath();
  for(k=0;k<=n;k++){
    t=(k/n)*per; nx=0; ny=0;
    if(t<w.w){ px=w.x+t; py=w.y; ny=-1; }
    else if(t<w.w+w.h){ px=w.x+w.w; py=w.y+(t-w.w); nx=1; }
    else if(t<w.w*2+w.h){ px=w.x+w.w-(t-w.w-w.h); py=w.y+w.h; ny=1; }
    else { px=w.x; py=w.y+w.h-(t-w.w*2-w.h); nx=-1; }
    d=ex + wj(w,i*41+k)*3.6;
    if(k===0) ctx.moveTo(px+nx*d, py+ny*d);
    else ctx.lineTo(px+nx*d, py+ny*d);
  }
  ctx.closePath();
}


function drawWalls(){
  for(var i=0;i<walls.length;i++){
    var w=walls[i], bb=obBox(w);
    if(bb.x>cam.x+W+80 || bb.x+bb.w<cam.x-80 || bb.y>cam.y+H+80 || bb.y+bb.h<cam.y-80) continue;
    var sh=w.shake||0;
    ctx.save();
    if(sh>0) ctx.translate(Math.sin(sh*70)*3*sh*4, Math.cos(sh*55)*2*sh*4);
    if(w.k && OBST[w.k]) drawObstacle(w);
    else drawStoneWall(w,i);
    ctx.restore();
    // 挨过刀的才露血条
    if(w.hp<w.maxHp && w.hp>0){
      var bw=Math.min(70, Math.max(30, bb.w*0.6)), bx=bb.x+bb.w/2-bw/2, by=bb.y-10;
      ctx.fillStyle='rgba(25,23,19,0.18)'; ctx.fillRect(bx, by, bw, 3);
      ctx.fillStyle='rgba(25,23,19,0.62)'; ctx.fillRect(bx, by, bw*clamp(w.hp/w.maxHp,0,1), 3);
    }
  }
}

// 旧档留下的方墙
function drawStoneWall(w,i){
  ctx.save(); ctx.translate(6,8); wallPath(w,i,2.5);
  ctx.fillStyle='rgba(58,52,42,0.05)'; ctx.fill(); ctx.restore();
  wallPath(w,i,3.2); ctx.fillStyle='rgba(27,24,19,0.20)'; ctx.fill();
  wallPath(w,i,0); ctx.fillStyle='rgba(24,21,16,0.93)'; ctx.fill();
  ctx.strokeStyle='rgba(233,225,206,0.13)'; ctx.lineWidth=1;
  for(var k=0;k<3;k++){
    var yy=w.y+w.h*(0.30+0.20*k)+wj(w,i*3+k)*3;
    ctx.beginPath(); ctx.moveTo(w.x+10, yy); ctx.lineTo(w.x+w.w-10, yy+wj(w,i+k)*5); ctx.stroke();
  }
}

// 不规则圆块（石头、泥团）
function blobPath(x,y,r,seed,n,jit){
  ctx.beginPath();
  for(var k=0;k<=n;k++){
    var a=k/n*TAU, v=Math.sin(seed*91.7+k*12.9898)*43758.5;
    var rr=r*(1-jit+(v-Math.floor(v))*jit*2);
    var px=x+Math.cos(a)*rr, py=y+Math.sin(a)*rr;
    if(k===0) ctx.moveTo(px,py); else ctx.lineTo(px,py);
  }
  ctx.closePath();
}
function shadowEllipse(x,y,rx,ry){
  ctx.fillStyle='rgba(58,52,42,0.10)';
  ctx.beginPath(); ctx.ellipse(x+5, y+8, rx, ry, 0, 0, TAU); ctx.fill();
}
function sj(w,k){ var v=Math.sin(w.seed*977+k*7.31)*9301.7; return v-Math.floor(v); }

function drawObstacle(w){
  var k=w.k, x, y, r, i, a, n;
  ctx.lineCap='round'; ctx.lineJoin='round';
  if(w.shape==='c'){ x=w.x; y=w.y; r=w.r; }

  if(k==='bush'){
    shadowEllipse(x,y,r*0.95,r*0.7);
    for(i=0;i<6;i++){
      a=i/6*TAU+w.seed*6; var br=r*(0.45+sj(w,i)*0.2);
      ctx.fillStyle='rgba(58,78,50,'+(0.70+sj(w,i+9)*0.2).toFixed(3)+')';
      ctx.beginPath(); ctx.arc(x+Math.cos(a)*r*0.45, y+Math.sin(a)*r*0.45, br, 0, TAU); ctx.fill();
    }
    ctx.fillStyle='rgba(44,60,38,0.9)'; ctx.beginPath(); ctx.arc(x, y, r*0.5, 0, TAU); ctx.fill();
    ctx.fillStyle='rgba(233,225,206,0.22)';
    for(i=0;i<5;i++){ ctx.beginPath(); ctx.arc(x+(sj(w,i+20)-0.5)*r*1.2, y+(sj(w,i+30)-0.5)*r*1.2, 1.6, 0, TAU); ctx.fill(); }

  } else if(k==='boulder' || k==='reef' || k==='mudrock'){
    var col = k==='reef' ? [54,60,66] : k==='mudrock' ? [74,62,44] : [36,33,28];
    shadowEllipse(x,y,r,r*0.75);
    blobPath(x,y,r+3,w.seed,12,0.12); ctx.fillStyle='rgba('+col+',0.22)'; ctx.fill();
    blobPath(x,y,r,w.seed,12,0.12); ctx.fillStyle='rgba('+col+',0.93)'; ctx.fill();
    // 亮面与裂纹
    blobPath(x-r*0.22,y-r*0.25,r*0.5,w.seed+3,9,0.18); ctx.fillStyle='rgba(233,225,206,0.10)'; ctx.fill();
    ctx.strokeStyle='rgba(233,225,206,0.16)'; ctx.lineWidth=1.1;
    ctx.beginPath(); ctx.moveTo(x-r*0.5, y+r*0.1); ctx.lineTo(x-r*0.05, y-r*0.12); ctx.lineTo(x+r*0.45, y+r*0.2); ctx.stroke();
    if(k==='reef'){
      ctx.strokeStyle='rgba(100,130,140,0.35)'; ctx.lineWidth=1.2;
      ctx.beginPath(); ctx.arc(x, y, r+8, 0.3+w.seed*3, 1.6+w.seed*3); ctx.stroke();
    } else if(k==='mudrock'){
      ctx.strokeStyle='rgba(64,104,110,0.30)'; ctx.lineWidth=1.2;
      ctx.beginPath(); ctx.ellipse(x, y+r*0.5, r*1.25, r*0.45, 0, 0.2, Math.PI-0.2); ctx.stroke();
    }

  } else if(k==='pine'){
    shadowEllipse(x,y,r*1.2,r*0.9);
    for(var layer=0;layer<3;layer++){
      var lr=r*(1.35-layer*0.32);
      n=9;
      ctx.beginPath();
      for(i=0;i<=n*2;i++){
        a=i/(n*2)*TAU+w.seed*5+layer*0.35;
        var rr2=(i%2===0)?lr:lr*0.66;
        if(i===0) ctx.moveTo(x+Math.cos(a)*rr2, y+Math.sin(a)*rr2); else ctx.lineTo(x+Math.cos(a)*rr2, y+Math.sin(a)*rr2);
      }
      ctx.closePath();
      ctx.fillStyle=['rgba(40,62,46,0.88)','rgba(50,76,56,0.92)','rgba(64,92,68,0.95)'][layer];
      ctx.fill();
    }
    ctx.fillStyle='rgba(72,52,34,0.9)'; ctx.beginPath(); ctx.arc(x, y, 3.2, 0, TAU); ctx.fill();

  } else if(k==='stump' || k==='deadtree'){
    shadowEllipse(x,y,r,r*0.7);
    if(k==='deadtree'){
      // 枯枝伸出碰撞圈外，纯装饰
      ctx.strokeStyle='rgba(60,46,32,0.85)';
      for(i=0;i<5;i++){
        a=i/5*TAU+w.seed*4; var L=r*(1.5+sj(w,i)*0.9);
        ctx.lineWidth=3.2;
        ctx.beginPath(); ctx.moveTo(x, y);
        var mx2=x+Math.cos(a)*L*0.55, my2=y+Math.sin(a)*L*0.55;
        ctx.lineTo(mx2, my2); ctx.lineTo(x+Math.cos(a+0.25)*L, y+Math.sin(a+0.25)*L); ctx.stroke();
        ctx.lineWidth=1.6;
        ctx.beginPath(); ctx.moveTo(mx2, my2); ctx.lineTo(mx2+Math.cos(a-0.7)*L*0.35, my2+Math.sin(a-0.7)*L*0.35); ctx.stroke();
      }
    }
    blobPath(x,y,r,w.seed,10,0.08); ctx.fillStyle= k==='stump'?'rgba(98,74,48,0.95)':'rgba(70,54,38,0.95)'; ctx.fill();
    ctx.strokeStyle='rgba(233,225,206,0.22)'; ctx.lineWidth=1;
    for(i=1;i<=3;i++){ ctx.beginPath(); ctx.arc(x+1, y-1, r*i*0.22, 0, TAU); ctx.stroke(); }
    ctx.strokeStyle='rgba(30,24,16,0.5)'; ctx.lineWidth=1.4;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x+r*0.8*Math.cos(w.seed*9), y+r*0.8*Math.sin(w.seed*9)); ctx.stroke();

  } else if(k==='bones'){
    shadowEllipse(x,y,r,r*0.7);
    ctx.fillStyle='rgba(88,70,50,0.35)';
    blobPath(x,y,r,w.seed,10,0.15); ctx.fill();
    for(i=0;i<7;i++){
      a=sj(w,i)*TAU; var bl=r*(0.6+sj(w,i+7)*0.5);
      var bx2=x+(sj(w,i+14)-0.5)*r, by2=y+(sj(w,i+21)-0.5)*r;
      var ex=bx2+Math.cos(a)*bl*0.5, ey=by2+Math.sin(a)*bl*0.5, sx=bx2-Math.cos(a)*bl*0.5, sy=by2-Math.sin(a)*bl*0.5;
      ctx.strokeStyle='rgba(40,34,26,0.8)'; ctx.lineWidth=6;
      ctx.beginPath(); ctx.moveTo(sx,sy); ctx.lineTo(ex,ey); ctx.stroke();
      ctx.strokeStyle='rgba(232,222,198,0.95)'; ctx.lineWidth=3.6;
      ctx.beginPath(); ctx.moveTo(sx,sy); ctx.lineTo(ex,ey); ctx.stroke();
    }
    // 骷髅
    ctx.fillStyle='rgba(236,228,206,0.98)'; ctx.strokeStyle='rgba(40,34,26,0.85)'; ctx.lineWidth=1.4;
    ctx.beginPath(); ctx.arc(x, y-2, r*0.34, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle='rgba(30,26,20,0.9)';
    ctx.beginPath(); ctx.arc(x-r*0.12, y-3, r*0.08, 0, TAU); ctx.arc(x+r*0.12, y-3, r*0.08, 0, TAU); ctx.fill();

  } else if(k==='reed'){
    ctx.fillStyle='rgba(64,104,110,0.22)';
    ctx.beginPath(); ctx.ellipse(x, y+4, r*1.15, r*0.8, 0, 0, TAU); ctx.fill();
    n=18;
    for(i=0;i<n;i++){
      var rx2=x+(sj(w,i)-0.5)*r*1.7, ry2=y+(sj(w,i+40)-0.5)*r*1.3;
      var rh=r*(0.7+sj(w,i+80)*0.6), lean=(sj(w,i+120)-0.5)*0.9;
      ctx.strokeStyle='rgba(66,84,58,'+(0.65+sj(w,i+160)*0.3).toFixed(3)+')'; ctx.lineWidth=1.8;
      ctx.beginPath(); ctx.moveTo(rx2, ry2+rh*0.3);
      ctx.quadraticCurveTo(rx2+lean*rh*0.3, ry2-rh*0.3, rx2+lean*rh, ry2-rh*0.7); ctx.stroke();
      if(i%3===0){
        ctx.fillStyle='rgba(110,82,52,0.85)';
        ctx.beginPath(); ctx.ellipse(rx2+lean*rh, ry2-rh*0.7, 1.8, 4, lean, 0, TAU); ctx.fill();
      }
    }

  } else if(k==='log' || k==='sunk'){
    var horiz=w.w>=w.h, L2=horiz?w.w:w.h, T=horiz?w.h:w.w;
    ctx.translate(w.x+w.w/2, w.y+w.h/2);
    if(!horiz) ctx.rotate(Math.PI/2);
    if(k==='sunk'){
      ctx.fillStyle='rgba(64,104,110,0.22)';
      ctx.beginPath(); ctx.ellipse(0, 4, L2*0.62, T*1.15, 0, 0, TAU); ctx.fill();
    } else {
      ctx.fillStyle='rgba(58,52,42,0.10)'; ctx.fillRect(-L2/2+5, -T/2+8, L2, T);
    }
    var body=k==='sunk'?'rgba(62,58,44,0.94)':'rgba(92,68,44,0.95)';
    ctx.fillStyle=body;
    ctx.beginPath();
    ctx.moveTo(-L2/2+T*0.3, -T/2);
    ctx.lineTo(L2/2-T*0.3, -T/2+1);
    ctx.quadraticCurveTo(L2/2+2, 0, L2/2-T*0.3, T/2);
    ctx.lineTo(-L2/2+T*0.3, T/2-1);
    ctx.quadraticCurveTo(-L2/2-2, 0, -L2/2+T*0.3, -T/2);
    ctx.fill();
    ctx.strokeStyle='rgba(30,22,14,0.45)'; ctx.lineWidth=1.2;
    for(i=0;i<4;i++){
      var yy2=-T/2+T*(0.2+i*0.2);
      ctx.beginPath(); ctx.moveTo(-L2/2+T*0.5+sj(w,i)*20, yy2); ctx.lineTo(L2/2-T*0.6-sj(w,i+5)*30, yy2+(sj(w,i+9)-0.5)*3); ctx.stroke();
    }
    // 截面年轮
    ctx.fillStyle=k==='sunk'?'rgba(140,128,100,0.9)':'rgba(176,140,96,0.95)';
    ctx.beginPath(); ctx.ellipse(L2/2-T*0.3, 0, T*0.26, T*0.48, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle='rgba(60,44,28,0.6)'; ctx.lineWidth=1;
    ctx.beginPath(); ctx.ellipse(L2/2-T*0.3, 0, T*0.13, T*0.26, 0, 0, TAU); ctx.stroke();
    if(k==='sunk'){
      ctx.fillStyle='rgba(70,110,72,0.55)';
      for(i=0;i<4;i++){ ctx.beginPath(); ctx.arc(-L2/2+L2*(0.2+sj(w,i+30)*0.6), (sj(w,i+33)-0.5)*T*0.6, 3+sj(w,i)*3, 0, TAU); ctx.fill(); }
    }

  } else if(k==='mound' || k==='cliff' || k==='shards'){
    var col2 = k==='mound' ? [104,86,58] : k==='cliff' ? [70,56,40] : [58,62,66];
    ctx.save(); ctx.translate(6,8); wallPath(w,w.idx|0,2.5);
    ctx.fillStyle='rgba(58,52,42,0.08)'; ctx.fill(); ctx.restore();
    wallPath(w,w.idx|0, k==='shards'?5:2.5); ctx.fillStyle='rgba('+col2+',0.22)'; ctx.fill();
    wallPath(w,w.idx|0,0); ctx.fillStyle='rgba('+col2+','+(k==='mound'?0.85:0.94)+')'; ctx.fill();
    var horiz2=w.w>=w.h;
    if(k==='mound'){
      ctx.strokeStyle='rgba(74,90,54,0.7)'; ctx.lineWidth=1.3;
      for(i=0;i<10;i++){
        var gx=w.x+w.w*sj(w,i), gy=w.y+w.h*sj(w,i+10);
        ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx-2, gy-6); ctx.moveTo(gx, gy); ctx.lineTo(gx+2, gy-5); ctx.stroke();
      }
    } else if(k==='cliff'){
      ctx.strokeStyle='rgba(233,225,206,0.16)'; ctx.lineWidth=1.2;
      for(i=0;i<4;i++){
        ctx.beginPath();
        if(horiz2){ var cy3=w.y+w.h*(0.2+i*0.2); ctx.moveTo(w.x+8, cy3); ctx.lineTo(w.x+w.w-8, cy3+(sj(w,i)-0.5)*8); }
        else { var cx3=w.x+w.w*(0.2+i*0.2); ctx.moveTo(cx3, w.y+8); ctx.lineTo(cx3+(sj(w,i)-0.5)*8, w.y+w.h-8); }
        ctx.stroke();
      }
    } else {
      // 碎礁：几块尖石叠在一起
      for(i=0;i<5;i++){
        var px3=w.x+w.w*(0.12+sj(w,i)*0.76), py3=w.y+w.h*(0.15+sj(w,i+5)*0.7), pr=Math.min(w.w,w.h)*0.28;
        ctx.fillStyle='rgba(84,92,98,0.9)';
        ctx.beginPath(); ctx.moveTo(px3-pr, py3+pr*0.5); ctx.lineTo(px3-pr*0.2, py3-pr); ctx.lineTo(px3+pr*0.9, py3+pr*0.4); ctx.closePath(); ctx.fill();
        ctx.strokeStyle='rgba(233,225,206,0.18)'; ctx.lineWidth=1;
        ctx.beginPath(); ctx.moveTo(px3-pr*0.2, py3-pr); ctx.lineTo(px3+pr*0.9, py3+pr*0.4); ctx.stroke();
      }
    }

  } else if(k==='bamboo' || k==='grove'){
    shadowEllipse(x,y,r,r*0.7);
    ctx.fillStyle='rgba(96,128,72,0.18)';
    ctx.beginPath(); ctx.arc(x, y, r*1.05, 0, TAU); ctx.fill();
    n=(k==='grove')?13:6;
    for(i=0;i<n;i++){
      var bxs=x+(sj(w,i)-0.5)*r*1.5, bys=y+(sj(w,i+20)-0.5)*r*1.5, brr=3+sj(w,i+40)*2.2;
      ctx.fillStyle='rgba(72,104,56,0.95)';
      ctx.beginPath(); ctx.arc(bxs, bys, brr, 0, TAU); ctx.fill();
      ctx.strokeStyle='rgba(200,220,160,0.55)'; ctx.lineWidth=0.9;
      ctx.beginPath(); ctx.arc(bxs, bys, brr*0.6, 0, TAU); ctx.stroke();
    }
    ctx.strokeStyle='rgba(86,120,60,0.8)'; ctx.lineWidth=2.2;
    for(i=0;i<n;i++){
      a=sj(w,i+60)*TAU; var ll=r*(0.7+sj(w,i+80)*0.6);
      ctx.beginPath(); ctx.moveTo(x+Math.cos(a)*r*0.3, y+Math.sin(a)*r*0.3);
      ctx.quadraticCurveTo(x+Math.cos(a+0.3)*ll*0.8, y+Math.sin(a+0.3)*ll*0.8, x+Math.cos(a+0.1)*ll*1.15, y+Math.sin(a+0.1)*ll*1.15);
      ctx.stroke();
    }

  } else if(k==='lantern'){
    ctx.fillStyle='rgba(58,52,42,0.14)'; ctx.fillRect(w.x+5, w.y+8, w.w, w.h);
    ctx.fillStyle='rgba(112,110,104,0.96)'; ctx.fillRect(w.x, w.y, w.w, w.h);
    ctx.fillStyle='rgba(70,68,64,0.96)';
    ctx.beginPath(); ctx.moveTo(w.x-4, w.y+w.h*0.3); ctx.lineTo(w.x+w.w/2, w.y-6); ctx.lineTo(w.x+w.w+4, w.y+w.h*0.3); ctx.closePath(); ctx.fill();
    var lg=0.45+Math.sin(G.t*3+w.seed*9)*0.15;
    ctx.fillStyle='rgba(222,170,90,'+lg.toFixed(3)+')';
    ctx.fillRect(w.x+w.w*0.3, w.y+w.h*0.45, w.w*0.4, w.h*0.32);

  } else if(k==='basalt' || k==='vent'){
    shadowEllipse(x,y,r,r*0.75);
    blobPath(x,y,r,w.seed,11,0.12); ctx.fillStyle='rgba(42,32,30,0.95)'; ctx.fill();
    if(k==='basalt'){
      ctx.strokeStyle='rgba(206,90,48,0.75)'; ctx.lineWidth=1.5;
      ctx.beginPath(); ctx.moveTo(x-r*0.55, y-r*0.1); ctx.lineTo(x-r*0.1, y+r*0.12); ctx.lineTo(x+r*0.2, y-r*0.2); ctx.lineTo(x+r*0.55, y+r*0.05); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x-r*0.1, y+r*0.12); ctx.lineTo(x-r*0.05, y+r*0.5); ctx.stroke();
    } else {
      var vg=ctx.createRadialGradient(x, y, 2, x, y, r*0.75);
      var pu=0.7+Math.sin(G.t*4+w.seed*7)*0.25;
      vg.addColorStop(0,'rgba(240,150,60,'+pu.toFixed(3)+')'); vg.addColorStop(1,'rgba(200,70,40,0)');
      ctx.fillStyle=vg; ctx.beginPath(); ctx.arc(x, y, r*0.75, 0, TAU); ctx.fill();
      if(Math.random()<0.05) parts.push(makePart(x+rand(-6,6), y, rand(-10,10), rand(-60,-30), rand(1.5,3), 'ember', 0.6));
    }

  } else if(k==='obsid' || k==='iceblk'){
    var ice=(k==='iceblk');
    ctx.save(); ctx.translate(6,8); wallPath(w,w.idx|0,2.5);
    ctx.fillStyle='rgba(58,52,42,0.08)'; ctx.fill(); ctx.restore();
    wallPath(w,w.idx|0,0); ctx.fillStyle=ice?'rgba(196,220,232,0.96)':'rgba(24,22,30,0.96)'; ctx.fill();
    ctx.strokeStyle=ice?'rgba(110,150,175,0.8)':'rgba(120,110,150,0.5)'; ctx.lineWidth=1.3; ctx.stroke();
    ctx.strokeStyle=ice?'rgba(255,255,255,0.85)':'rgba(220,214,240,0.45)'; ctx.lineWidth=1.4;
    for(i=0;i<3;i++){
      var gx2=w.x+w.w*(0.2+0.3*i), gy2=w.y+w.h*0.3;
      ctx.beginPath(); ctx.moveTo(gx2, gy2); ctx.lineTo(gx2+w.w*0.12, gy2+w.h*0.35); ctx.stroke();
    }

  } else if(k==='snowpine'){
    shadowEllipse(x,y,r*1.2,r*0.9);
    for(var layer2=0;layer2<3;layer2++){
      var lr2=r*(1.35-layer2*0.32);
      ctx.beginPath();
      for(i=0;i<=18;i++){
        a=i/18*TAU+w.seed*5+layer2*0.35;
        var rr3=(i%2===0)?lr2:lr2*0.66;
        if(i===0) ctx.moveTo(x+Math.cos(a)*rr3, y+Math.sin(a)*rr3); else ctx.lineTo(x+Math.cos(a)*rr3, y+Math.sin(a)*rr3);
      }
      ctx.closePath();
      ctx.fillStyle=['rgba(46,70,62,0.9)','rgba(232,240,244,0.92)','rgba(62,90,80,0.95)'][layer2];
      ctx.fill();
    }
    ctx.fillStyle='rgba(244,248,250,0.95)'; ctx.beginPath(); ctx.arc(x, y, r*0.22, 0, TAU); ctx.fill();

  } else if(k==='drift'){
    ctx.fillStyle='rgba(110,140,160,0.18)';
    ctx.beginPath(); ctx.ellipse(x+4, y+7, r*1.05, r*0.75, 0, 0, TAU); ctx.fill();
    blobPath(x,y,r,w.seed,12,0.14); ctx.fillStyle='rgba(240,244,247,0.97)'; ctx.fill();
    ctx.strokeStyle='rgba(150,180,200,0.55)'; ctx.lineWidth=1.2; ctx.stroke();
    ctx.strokeStyle='rgba(170,196,212,0.5)';
    ctx.beginPath(); ctx.arc(x-r*0.2, y-r*0.15, r*0.45, 0.5, 2.2); ctx.stroke();

  } else if(k==='ruinwall'){
    ctx.fillStyle='rgba(58,52,42,0.12)'; ctx.fillRect(w.x+5, w.y+7, w.w, w.h);
    ctx.fillStyle='rgba(122,116,100,0.97)'; ctx.fillRect(w.x, w.y, w.w, w.h);
    ctx.strokeStyle='rgba(60,54,44,0.5)'; ctx.lineWidth=1;
    var horizW=w.w>=w.h, bl=horizW?w.w:w.h, step=26;
    for(var bo2=step;bo2<bl;bo2+=step){
      ctx.beginPath();
      if(horizW){ ctx.moveTo(w.x+bo2, w.y); ctx.lineTo(w.x+bo2, w.y+w.h); }
      else { ctx.moveTo(w.x, w.y+bo2); ctx.lineTo(w.x+w.w, w.y+bo2); }
      ctx.stroke();
    }
    ctx.beginPath();
    if(horizW){ ctx.moveTo(w.x, w.y+w.h/2); ctx.lineTo(w.x+w.w, w.y+w.h/2); }
    else { ctx.moveTo(w.x+w.w/2, w.y); ctx.lineTo(w.x+w.w/2, w.y+w.h); }
    ctx.stroke();
    ctx.fillStyle='rgba(233,225,206,0.25)';
    if(horizW) ctx.fillRect(w.x, w.y, w.w, 2.5); else ctx.fillRect(w.x, w.y, 2.5, w.h);
    ctx.fillStyle='rgba(84,110,64,0.55)';
    for(i=0;i<3;i++){ ctx.beginPath(); ctx.arc(w.x+w.w*sj(w,i), w.y+w.h*sj(w,i+5), 3+sj(w,i+9)*3, 0, TAU); ctx.fill(); }

  } else if(k==='pillar'){
    ctx.fillStyle='rgba(58,52,42,0.12)'; ctx.fillRect(w.x+6, w.y+9, w.w, w.h);
    ctx.fillStyle='rgba(66,72,78,0.95)'; ctx.fillRect(w.x, w.y, w.w, w.h);
    ctx.fillStyle='rgba(98,106,112,0.95)'; ctx.fillRect(w.x+5, w.y+5, w.w-10, w.h-10);
    ctx.strokeStyle='rgba(40,44,48,0.7)'; ctx.lineWidth=1.2;
    ctx.strokeRect(w.x+5, w.y+5, w.w-10, w.h-10);
    ctx.strokeStyle='rgba(160,200,210,0.35)'; ctx.lineWidth=1.4;
    ctx.beginPath(); ctx.moveTo(w.x+w.w*0.3, w.y+w.h*0.3); ctx.lineTo(w.x+w.w*0.55, w.y+w.h*0.62); ctx.lineTo(w.x+w.w*0.7, w.y+w.h*0.45); ctx.stroke();
  }
  ctx.lineCap='butt'; ctx.lineJoin='miter';
}


function drawNodes(){
  for(var i=0;i<nodes.length;i++){
    var n=nodes[i], d=NODEDEF[n.type]||NODEDEF.cao;
    var sx=Math.sin(n.shake*36)*3*n.shake, sy=Math.cos(n.shake*29)*2*n.shake;
    var x=n.x+sx, y=n.y+sy;

    var g=ctx.createRadialGradient(x,y+7,2,x,y+7,d.r*1.6);
    g.addColorStop(0,'rgba(25,23,19,0.14)');
    g.addColorStop(1,'rgba(25,23,19,0)');
    ctx.fillStyle=g;
    ctx.beginPath(); ctx.arc(x,y+7,d.r*1.6,0,TAU); ctx.fill();

    if(n.type==='tong'){
      var rocksT=[[-8,2,10,8],[7,3,11,9],[0,-7,9,8]];
      for(var kt=0;kt<rocksT.length;kt++){
        var rkt=rocksT[kt];
        ctx.beginPath();
        ctx.moveTo(x+rkt[0]-rkt[2], y+rkt[1]+rkt[3]*0.45);
        ctx.lineTo(x+rkt[0]-rkt[2]*0.35, y+rkt[1]-rkt[3]*0.72);
        ctx.lineTo(x+rkt[0]+rkt[2]*0.72, y+rkt[1]-rkt[3]*0.5);
        ctx.lineTo(x+rkt[0]+rkt[2], y+rkt[1]+rkt[3]*0.55);
        ctx.closePath();
        ctx.fillStyle='rgba(156,88,50,0.92)';
        ctx.fill();
      }
      ctx.fillStyle='rgba(235,176,120,0.75)';
      ctx.fillRect(x-6,y-9,2.5,2.5); ctx.fillRect(x+4,y-4,2.5,2.5);

    } else if(n.type==='yin'){
      var rocksY=[[-8,1,11,9],[8,2,10,8],[0,-7,9,8]];
      for(var ky=0;ky<rocksY.length;ky++){
        var rky=rocksY[ky];
        ctx.beginPath();
        ctx.moveTo(x+rky[0]-rky[2], y+rky[1]+rky[3]*0.45);
        ctx.lineTo(x+rky[0]-rky[2]*0.35, y+rky[1]-rky[3]*0.72);
        ctx.lineTo(x+rky[0]+rky[2]*0.72, y+rky[1]-rky[3]*0.5);
        ctx.lineTo(x+rky[0]+rky[2], y+rky[1]+rky[3]*0.55);
        ctx.closePath();
        ctx.fillStyle='rgba(128,136,144,0.95)';
        ctx.fill();
      }
      ctx.fillStyle='rgba(244,248,252,0.88)';
      ctx.fillRect(x-7,y-10,3,2.5); ctx.fillRect(x+4,y-5,3,2.5); ctx.fillRect(x-1,y+2,2.5,2.5);

    } else if(n.type==='jin'){
      var rocksJ=[[-9,2,11,9],[8,3,11,9],[-1,-8,10,8]];
      for(var kj=0;kj<rocksJ.length;kj++){
        var rkj=rocksJ[kj];
        ctx.beginPath();
        ctx.moveTo(x+rkj[0]-rkj[2], y+rkj[1]+rkj[3]*0.45);
        ctx.lineTo(x+rkj[0]-rkj[2]*0.35, y+rkj[1]-rkj[3]*0.72);
        ctx.lineTo(x+rkj[0]+rkj[2]*0.72, y+rkj[1]-rkj[3]*0.5);
        ctx.lineTo(x+rkj[0]+rkj[2], y+rkj[1]+rkj[3]*0.55);
        ctx.closePath();
        ctx.fillStyle='rgba(176,134,38,0.95)';
        ctx.fill();
      }
      ctx.fillStyle='rgba(255,232,128,0.92)';
      ctx.fillRect(x-7,y-10,3,3); ctx.fillRect(x+5,y-5,3,3); ctx.fillRect(x+1,y+3,2.5,2.5);

    } else if(n.type==='tie'){
      var rocks=[[-9,1,11,9],[8,3,12,10],[-1,-8,10,8]];
      for(var k=0;k<rocks.length;k++){
        var rk=rocks[k];
        ctx.beginPath();
        ctx.moveTo(x+rk[0]-rk[2], y+rk[1]+rk[3]*0.45);
        ctx.lineTo(x+rk[0]-rk[2]*0.35, y+rk[1]-rk[3]*0.72);
        ctx.lineTo(x+rk[0]+rk[2]*0.72, y+rk[1]-rk[3]*0.5);
        ctx.lineTo(x+rk[0]+rk[2], y+rk[1]+rk[3]*0.55);
        ctx.closePath();
        ctx.fillStyle='rgba(30,27,21,0.92)';
        ctx.fill();
      }
      ctx.fillStyle='rgba(233,225,206,0.6)';
      ctx.fillRect(x-7,y-11,2,2); ctx.fillRect(x+3,y-7,2,2); ctx.fillRect(x+10,y-2,2,2);

    } else if(n.type==='shi'){
      var slabs=[[-10,4,15,8,-0.14],[4,-3,16,9,0.1],[-2,9,13,7,0.04],[2,-12,12,7,-0.08]];
      for(var si=0;si<slabs.length;si++){
        var sl=slabs[si];
        ctx.save();
        ctx.translate(x+sl[0], y+sl[1]);
        ctx.rotate(sl[4]);
        ctx.fillStyle='rgba(96,102,104,0.94)';
        ctx.fillRect(-sl[2]/2, -sl[3]/2, sl[2], sl[3]);
        ctx.fillStyle='rgba(238,231,214,0.35)';
        ctx.fillRect(-sl[2]/2, -sl[3]/2, sl[2], 1.6);
        ctx.strokeStyle='rgba(25,23,19,0.5)';
        ctx.lineWidth=1;
        ctx.strokeRect(-sl[2]/2+0.5, -sl[3]/2+0.5, sl[2]-1, sl[3]-1);
        ctx.restore();
      }
      ctx.strokeStyle='rgba(25,23,19,0.55)';
      ctx.lineWidth=1.2; ctx.lineCap='round';
      ctx.beginPath(); ctx.moveTo(x+15,y+4); ctx.lineTo(x+23,y+12); ctx.stroke();
      ctx.lineCap='butt';

    } else if(n.type==='gu'){
      ctx.strokeStyle='rgba(25,23,19,0.7)';
      ctx.lineWidth=1.2;
      ctx.fillStyle='rgba(240,234,219,0.95)';
      ctx.beginPath(); ctx.ellipse(x-2,y-2,11,8,0.18,0,TAU); ctx.fill(); ctx.stroke();
      ctx.strokeStyle='rgba(240,234,219,0.95)';
      ctx.lineWidth=3.2; ctx.lineCap='round';
      ctx.beginPath(); ctx.moveTo(x+6,y+7); ctx.lineTo(x+18,y+12); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x-17,y+9); ctx.lineTo(x-7,y+13); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x-13,y-12); ctx.lineTo(x-5,y-9); ctx.stroke();
      ctx.lineCap='butt';
      ctx.fillStyle='rgba(25,23,19,0.75)';
      ctx.beginPath(); ctx.arc(x-6,y-4,1.9,0,TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(x+2,y-4,1.9,0,TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x-2,y+2,2.6,1.4,0,0,TAU); ctx.fill();

    } else if(n.type==='song'){
      // 断桩：树皮外圈 + 木面 + 年轮 + 树脂
      ctx.fillStyle='rgba(62,46,28,0.95)';
      ctx.beginPath(); ctx.ellipse(x, y+5, 16.5, 12.5, 0, 0, TAU); ctx.fill();
      ctx.fillStyle='rgba(150,112,68,0.96)';
      ctx.beginPath(); ctx.ellipse(x, y+2, 12.5, 8.8, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle='rgba(88,62,32,0.8)'; ctx.lineWidth=1.1;
      ctx.beginPath(); ctx.ellipse(x, y+2, 12.5, 8.8, 0, 0, TAU); ctx.stroke();
      ctx.strokeStyle='rgba(104,74,40,0.8)'; ctx.lineWidth=1;
      ctx.beginPath(); ctx.ellipse(x, y+2, 7.4, 4.9, 0, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(x, y+2, 3.2, 2.1, 0, 0, TAU); ctx.stroke();
      // 树皮裂
      ctx.strokeStyle='rgba(46,34,22,0.55)'; ctx.lineWidth=1.1; ctx.lineCap='round';
      ctx.beginPath(); ctx.moveTo(x-15,y-3); ctx.lineTo(x-13,y+4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x+14,y-4); ctx.lineTo(x+12,y+3); ctx.stroke();
      ctx.lineCap='butt';
      // 树脂：一小股垂下来的琥珀
      ctx.fillStyle='rgba(230,168,56,0.95)';
      ctx.beginPath();
      ctx.moveTo(x+6,y+5); ctx.quadraticCurveTo(x+10,y+8, x+8.6,y+14);
      ctx.quadraticCurveTo(x+6.4,y+16, x+4.6,y+13);
      ctx.quadraticCurveTo(x+4,y+7, x+6,y+5);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle='rgba(252,226,160,0.8)';
      ctx.beginPath(); ctx.ellipse(x+6.6,y+8,0.9,2.2,0.15,0,TAU); ctx.fill();

    } else if(n.type==='shui'){
      var crs=[[-9,4,5.4,18,-0.24],[2,6,6.2,22,0.1],[10,1,4.2,13,0.36]];
      for(var ci=0;ci<crs.length;ci++){
        var cq2=crs[ci];
        ctx.save();
        ctx.translate(x+cq2[0], y+cq2[1]);
        ctx.rotate(cq2[4]);
        var cw=cq2[2], chh=cq2[3];
        ctx.beginPath();
        ctx.moveTo(0,-chh/2); ctx.lineTo(cw/2,0); ctx.lineTo(0,chh/2); ctx.lineTo(-cw/2,0);
        ctx.closePath();
        ctx.fillStyle='rgba(104,170,172,0.9)';
        ctx.fill();
        ctx.strokeStyle='rgba(38,86,90,0.55)'; ctx.lineWidth=1;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0,-chh/2); ctx.lineTo(cw/2,0); ctx.lineTo(0,0);
        ctx.closePath();
        ctx.fillStyle='rgba(232,248,246,0.55)';
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle='rgba(210,240,238,0.8)';
      ctx.beginPath(); ctx.arc(x+4, y-9, 1.5, 0, TAU); ctx.fill();

    } else if(n.type==='han'){
      // 寒铁块
      ctx.beginPath();
      ctx.moveTo(x-13,y+9); ctx.lineTo(x-10,y-6); ctx.lineTo(x-2,y-11);
      ctx.lineTo(x+7,y-6); ctx.lineTo(x+12,y+4); ctx.lineTo(x+5,y+11); ctx.lineTo(x-6,y+12);
      ctx.closePath();
      ctx.fillStyle='rgba(58,62,66,0.95)';
      ctx.fill();
      ctx.strokeStyle='rgba(25,23,19,0.55)'; ctx.lineWidth=1.2;
      ctx.stroke();
      // 断面
      ctx.beginPath();
      ctx.moveTo(x-8,y-3); ctx.lineTo(x-2,y-9); ctx.lineTo(x+5,y-4); ctx.lineTo(x-1,y+1);
      ctx.closePath();
      ctx.fillStyle='rgba(122,132,138,0.9)';
      ctx.fill();
      // 霜
      ctx.strokeStyle='rgba(226,242,248,0.85)'; ctx.lineWidth=1.5; ctx.lineCap='round';
      ctx.beginPath(); ctx.moveTo(x-11,y-5); ctx.lineTo(x-7,y-8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x-2,y-11.5); ctx.lineTo(x+3,y-8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x+8,y-5); ctx.lineTo(x+11,y-1); ctx.stroke();
      ctx.lineCap='butt';
      ctx.fillStyle='rgba(236,250,252,0.9)';
      ctx.beginPath(); ctx.arc(x+1,y-6,1.4,0,TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(x-6,y+6,1.2,0,TAU); ctx.fill();

    } else if(n.type==='mu'){
      ctx.fillStyle='rgba(58,52,40,0.92)';
      ctx.beginPath();
      ctx.moveTo(x-11, y+12);
      ctx.quadraticCurveTo(x-9.5, y+2, x-8, y-8);
      ctx.lineTo(x+8, y-8);
      ctx.quadraticCurveTo(x+9.5, y+2, x+11, y+12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle='rgba(238,231,214,0.8)';
      ctx.beginPath(); ctx.ellipse(x, y-8, 8, 3.3, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle='rgba(58,52,40,0.55)';
      ctx.lineWidth=1;
      ctx.beginPath(); ctx.ellipse(x, y-8, 4.6, 1.7, 0, 0, TAU); ctx.stroke();
      ctx.strokeStyle='rgba(58,52,40,0.9)';
      ctx.lineWidth=4; ctx.lineCap='round';
      ctx.beginPath(); ctx.moveTo(x-6, y-4); ctx.lineTo(x-15, y-15); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x+7, y-2); ctx.lineTo(x+14, y-10); ctx.stroke();
      ctx.lineCap='butt';
      ctx.fillStyle='rgba(58,52,40,0.7)';
      ctx.fillRect(x+12, y+9, 14, 4.5);
      ctx.fillRect(x-21, y+11, 11, 4);

    } else if(n.type==='teng'){
      var sw2=Math.sin(n.t*1.1)*1.7;
      ctx.strokeStyle='rgba(74,96,60,0.92)';
      ctx.lineWidth=2.3; ctx.lineCap='round';
      var vines=[[-11,12,-4,-16],[2,13,7,-18],[10,12,15,-7],[-4,13,-15,-5]];
      for(var vv2=0;vv2<vines.length;vv2++){
        var vn=vines[vv2];
        ctx.beginPath();
        ctx.moveTo(x+vn[0], y+vn[1]);
        ctx.quadraticCurveTo(x+vn[0]+8+sw2, y+(vn[1]+vn[3])*0.5, x+vn[2]+sw2*1.3, y+vn[3]);
        ctx.stroke();
      }
      ctx.fillStyle='rgba(74,96,60,0.88)';
      var leafs=[[-6,-8],[3,-13],[10,-3],[-13,1]];
      for(var lf=0;lf<leafs.length;lf++){
        ctx.beginPath();
        ctx.ellipse(x+leafs[lf][0]+sw2, y+leafs[lf][1], 3.7, 2.1, 0.55, 0, TAU);
        ctx.fill();
      }
      ctx.lineCap='butt';

    } else if(n.type==='yu'){
      // 石胎
      ctx.beginPath();
      ctx.moveTo(x-15, y+9);
      ctx.lineTo(x-12, y-5);
      ctx.lineTo(x-3, y-12);
      ctx.lineTo(x+9, y-8);
      ctx.lineTo(x+14, y+3);
      ctx.lineTo(x+8, y+11);
      ctx.lineTo(x-6, y+12);
      ctx.closePath();
      ctx.fillStyle='rgba(74,80,84,0.96)';
      ctx.fill();
      ctx.strokeStyle='rgba(25,23,19,0.55)'; ctx.lineWidth=1.1; ctx.stroke();
      // 石面纹理
      ctx.strokeStyle='rgba(228,232,228,0.22)';
      ctx.lineWidth=0.9;
      ctx.beginPath(); ctx.moveTo(x-11,y+5); ctx.lineTo(x-2,y-8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x+2,y+10); ctx.lineTo(x+11,y-1); ctx.stroke();
      // 玉脉：主脉带支
      ctx.strokeStyle='rgba(126,196,186,0.95)';
      ctx.lineWidth=3.6; ctx.lineCap='round';
      ctx.beginPath();
      ctx.moveTo(x-7, y+10);
      ctx.quadraticCurveTo(x-6, y+1, x-1, y-4);
      ctx.quadraticCurveTo(x+4, y-9, x+8, y-9);
      ctx.stroke();
      ctx.lineWidth=1.8;
      ctx.beginPath();
      ctx.moveTo(x-1, y-4);
      ctx.quadraticCurveTo(x+4, y-1, x+9, y+3);
      ctx.stroke();
      ctx.lineCap='butt';
      // 亮点
      ctx.fillStyle='rgba(224,250,242,0.95)';
      ctx.beginPath(); ctx.arc(x+7,y-9,2.2,0,TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(x-5,y+6,1.3,0,TAU); ctx.fill();

    } else if(n.type==='bei'){
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle='rgba(58,52,42,0.13)';
      ctx.beginPath(); ctx.ellipse(2,9,15,6,0,0,TAU); ctx.fill();
      ctx.fillStyle='rgba(96,98,96,0.9)';
      ctx.beginPath(); ctx.ellipse(0,8,12,4.6,0,0,TAU); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-9,8); ctx.lineTo(-10,-14);
      ctx.lineTo(-3,-21); ctx.lineTo(4,-16); ctx.lineTo(9,-18);
      ctx.lineTo(9,8); ctx.closePath();
      ctx.fillStyle='rgba(112,112,108,0.97)';
      ctx.fill();
      ctx.strokeStyle='rgba(25,23,19,0.55)'; ctx.lineWidth=1.1; ctx.stroke();
      ctx.fillStyle='rgba(238,234,222,0.22)';
      ctx.beginPath(); ctx.moveTo(-8,7); ctx.lineTo(-9,-13); ctx.lineTo(-4,-19); ctx.lineTo(-3,7); ctx.closePath(); ctx.fill();
      ctx.strokeStyle='rgba(25,23,19,0.45)'; ctx.lineWidth=1;
      ctx.beginPath(); ctx.moveTo(-5,-11); ctx.lineTo(5,-11); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-4,-6); ctx.lineTo(3,-6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-2,-1); ctx.lineTo(4,-1); ctx.stroke();
      ctx.fillStyle='rgba(25,23,19,0.30)';
      ctx.beginPath(); ctx.ellipse(2,-3,3.4,5.2,0.3,0,TAU); ctx.fill();
      ctx.restore();

    } else {
      var sway=Math.sin(n.t*1.2)*2.2;
      ctx.strokeStyle='rgba(44,70,82,0.9)';
      ctx.lineWidth=1.7; ctx.lineCap='round';
      var blades=[[-9,3,-12,-14],[-3,4,-2,-20],[3,4,7,-16],[9,3,12,-10]];
      for(var b=0;b<blades.length;b++){
        var bl=blades[b];
        ctx.beginPath();
        ctx.moveTo(x+bl[0], y+bl[1]+3);
        ctx.quadraticCurveTo(x+bl[0]+sway, y+(bl[1]+bl[3])*0.5, x+bl[2]+sway*1.7, y+bl[3]);
        ctx.stroke();
      }
      ctx.lineCap='butt';
      ctx.fillStyle='rgba(44,70,82,0.8)';
      ctx.beginPath();
      ctx.ellipse(x+sway*1.7, y-21, 2.6, 3.4, 0.3, 0, TAU);
      ctx.fill();
    }

    var dist=hyp(P.x-x, P.y-y);
    if(G.state==='playing' && dist<120){
      ctx.save();
      ctx.setLineDash([3,6]);
      ctx.lineDashOffset=-G.t*10;
      ctx.strokeStyle='rgba(25,23,19,0.16)';
      ctx.lineWidth=1;
      ctx.beginPath(); ctx.arc(x,y,d.r*0.95,0,TAU); ctx.stroke();
      ctx.restore();
    }
  }
}

function drawDrops(){
  for(var i=0;i<drops.length;i++){
    var d=drops[i];
    var bob=Math.sin(d.t*4+d.x*0.1)*1.8;
    var a=d.life<4?clamp(d.life/4,0,1):1;
    ctx.save();
    ctx.globalAlpha=a;
    ctx.translate(d.x, d.y+bob);
    ctx.fillStyle='rgba(240,234,219,0.96)';
    ctx.fillRect(-7,-7,14,14);
    ctx.strokeStyle='rgba(25,23,19,0.5)';
    ctx.lineWidth=1;
    ctx.strokeRect(-6.5,-6.5,13,13);
    ctx.fillStyle='rgba(25,23,19,0.92)';
    ctx.font='10px "Songti SC","STSong",serif';
    ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillText(MATCH[d.type], 0, 0.5);
    if(d.n>1){
      ctx.font='600 9px "PingFang SC",sans-serif';
      ctx.fillStyle='#A8332A';
      ctx.fillText('+'+d.n, 7, 8);
    }
    ctx.restore();
  }
}

function drawChests(){
  for(var i=0;i<chests.length;i++){
    var c=chests[i];
    if(c.x<cam.x-90||c.x>cam.x+W+90||c.y<cam.y-90||c.y>cam.y+H+90) continue;
    if(c.t===undefined) c.t=0;
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.fillStyle='rgba(25,23,19,0.18)';
    ctx.beginPath(); ctx.ellipse(0,13,25,8,0,0,TAU); ctx.fill();
    if(c.open){
      ctx.fillStyle='#7a5f3c';
      ctx.beginPath();
      ctx.moveTo(-21,-16); ctx.lineTo(21,-16); ctx.lineTo(17,-35); ctx.lineTo(-17,-35);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle='rgba(25,23,19,0.5)'; ctx.lineWidth=1.3; ctx.stroke();
      ctx.fillStyle='rgba(28,24,18,0.62)';
      ctx.fillRect(-19,-16,38,16);
      ctx.fillStyle='rgba(236,229,212,0.16)';
      ctx.fillRect(-19,-16,38,2.4);
      ctx.fillStyle='#8a6a44';
      ctx.fillRect(-21,-6,42,26);
      ctx.strokeStyle='rgba(25,23,19,0.55)'; ctx.lineWidth=1.5;
      ctx.strokeRect(-21,-6,42,26);
      ctx.fillStyle='rgba(150,118,62,0.8)';
      ctx.fillRect(-21,-2,4,22);
      ctx.fillRect(17,-2,4,22);
    } else {
      ctx.fillStyle='#8f6d46';
      ctx.fillRect(-21,-11,42,30);
      ctx.fillStyle='#a5825a';
      ctx.fillRect(-22,-19,44,12);
      ctx.strokeStyle='rgba(25,23,19,0.55)'; ctx.lineWidth=1.5;
      ctx.strokeRect(-21,-11,42,30);
      ctx.beginPath(); ctx.moveTo(-22,3); ctx.lineTo(22,3); ctx.stroke();
      ctx.fillStyle='rgba(152,120,64,0.92)';
      ctx.fillRect(-21,-13,5,32);
      ctx.fillRect(16,-13,5,32);
      var pul=0.62+Math.sin(G.t*2.4+i)*0.2;
      ctx.fillStyle='rgba(168,51,42,'+pul.toFixed(2)+')';
      ctx.beginPath(); ctx.arc(0,1,4.4,0,TAU); ctx.fill();
      ctx.strokeStyle='rgba(25,23,19,0.45)'; ctx.lineWidth=1;
      ctx.beginPath(); ctx.arc(0,1,4.4,0,TAU); ctx.stroke();
      // 锁孔
      ctx.fillStyle='rgba(30,26,20,0.8)';
      ctx.fillRect(-0.8,0.4,1.6,3.2);
    }
    ctx.restore();
  }
}

function drawBuilds(){
  var i, b;

  // 地面层：火光与桩盘
  for(i=0;i<builds.length;i++){
    b=builds[i];
    if(b.type==='campfire'){
      var fl=0.82+Math.sin(b.t*7.3)*0.1+Math.sin(b.t*3.1)*0.05;
      var g=ctx.createRadialGradient(b.x, b.y, 6, b.x, b.y, 132*fl);
      g.addColorStop(0,'rgba(198,120,52,0.16)');
      g.addColorStop(0.55,'rgba(198,120,52,0.07)');
      g.addColorStop(1,'rgba(198,120,52,0)');
      ctx.fillStyle=g;
      ctx.beginPath(); ctx.arc(b.x, b.y, 132*fl, 0, TAU); ctx.fill();
    } else if(b.type==='spike'){
      ctx.fillStyle='rgba(58,52,42,0.13)';
      ctx.beginPath(); ctx.arc(b.x, b.y+3, 25, 0, TAU); ctx.fill();
    } else if(b.type==='beacon'){
      var bk=0.6+Math.sin(b.t*3.2)*0.16+(b.lit||0)*0.34;
      var bg=ctx.createRadialGradient(b.x, b.y, 6, b.x, b.y, 130);
      bg.addColorStop(0,'rgba(212,176,96,'+(0.13*bk).toFixed(3)+')');
      bg.addColorStop(0.6,'rgba(212,176,96,'+(0.05*bk).toFixed(3)+')');
      bg.addColorStop(1,'rgba(212,176,96,0)');
      ctx.fillStyle=bg;
      ctx.beginPath(); ctx.arc(b.x, b.y, 130, 0, TAU); ctx.fill();
    }
  }

  for(i=0;i<builds.length;i++) drawBuildBody(builds[i], 1);
}

function drawBuildBody(b, alpha){
  var x=b.x, y=b.y;
  ctx.save();
  if(alpha<1) ctx.globalAlpha=alpha;
    if(b.type==='bench'){
      var w=76, h=48;
      ctx.fillStyle='rgba(58,52,42,0.13)';
      ctx.fillRect(x-w/2+8, y-h/2+10, w, h);
      ctx.fillStyle='rgba(214,196,161,0.99)';
      ctx.fillRect(x-w/2, y-h/2, w, h);
      ctx.strokeStyle='rgba(25,23,19,0.13)';
      ctx.lineWidth=1;
      for(var k=1;k<3;k++){
        ctx.beginPath();
        ctx.moveTo(x-w/2+3, y-h/2+h*k/3);
        ctx.lineTo(x+w/2-3, y-h/2+h*k/3);
        ctx.stroke();
      }
      ctx.fillStyle='rgba(58,52,40,0.5)';
      ctx.fillRect(x-w/2+4, y-h/2+4, 3.5, 3.5);
      ctx.fillRect(x+w/2-7.5, y-h/2+4, 3.5, 3.5);
      ctx.fillRect(x-w/2+4, y+h/2-7.5, 3.5, 3.5);
      ctx.fillRect(x+w/2-7.5, y+h/2-7.5, 3.5, 3.5);
      ctx.strokeStyle='rgba(25,23,19,0.7)';
      ctx.lineWidth=1.5;
      ctx.strokeRect(x-w/2+0.8, y-h/2+0.8, w-1.6, h-1.6);
      ctx.fillStyle='rgba(28,25,19,0.92)';
      ctx.fillRect(x-26, y+1, 15, 9);
      ctx.fillRect(x-22, y-5, 8, 6);
      ctx.strokeStyle='rgba(58,50,38,0.92)';
      ctx.lineWidth=2.2; ctx.lineCap='round';
      ctx.beginPath(); ctx.moveTo(x+2, y+13); ctx.lineTo(x+13, y+2); ctx.stroke();
      ctx.lineWidth=6;
      ctx.beginPath(); ctx.moveTo(x+13, y+2); ctx.lineTo(x+18, y-3); ctx.stroke();
      ctx.lineCap='butt';
      ctx.fillStyle='rgba(120,113,98,0.85)';
      ctx.fillRect(x-25, y-13, 16, 5);
      ctx.beginPath(); ctx.arc(x+24, y-12, 5.4, 0, TAU);
      ctx.fillStyle='rgba(25,23,19,0.9)'; ctx.fill();
      ctx.beginPath(); ctx.arc(x+24, y-12, 2, 0, TAU);
      ctx.fillStyle='rgba(168,51,42,0.85)'; ctx.fill();

    } else if(b.type==='anvil'){
      ctx.fillStyle='rgba(58,52,42,0.14)';
      ctx.beginPath(); ctx.ellipse(x+6, y+10, 34, 22, 0, 0, TAU); ctx.fill();
      // 木墩
      ctx.fillStyle='rgba(110,82,52,0.98)';
      ctx.beginPath(); ctx.ellipse(x, y+4, 24, 20, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle='rgba(40,28,16,0.5)'; ctx.lineWidth=1;
      ctx.beginPath(); ctx.ellipse(x, y+4, 15, 12, 0, 0, TAU); ctx.stroke();
      // 铁砧：带角
      ctx.fillStyle='rgba(28,26,24,0.96)';
      ctx.beginPath();
      ctx.moveTo(x-20, y-10); ctx.lineTo(x+14, y-10);
      ctx.quadraticCurveTo(x+30, y-9, x+34, y-2);
      ctx.quadraticCurveTo(x+24, y+0, x+14, y+2);
      ctx.lineTo(x+10, y+8); ctx.lineTo(x-14, y+8); ctx.lineTo(x-18, y+2); ctx.lineTo(x-24, y+2);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle='rgba(233,225,206,0.35)'; ctx.lineWidth=1.3;
      ctx.beginPath(); ctx.moveTo(x-18, y-8.5); ctx.lineTo(x+14, y-8.5); ctx.stroke();
      // 炉火一点
      var fk=0.6+Math.sin((b.t||0)*8)*0.25;
      ctx.fillStyle='rgba(198,100,40,'+(0.55*fk).toFixed(3)+')';
      ctx.beginPath(); ctx.arc(x-26, y+14, 5, 0, TAU); ctx.fill();
      ctx.fillStyle='rgba(168,51,42,0.9)';
      ctx.beginPath(); ctx.arc(x-26, y+14, 2.2, 0, TAU); ctx.fill();

    } else if(b.type==='fence'){
      var fw=50, fh=44;
      ctx.fillStyle='rgba(58,52,42,0.12)';
      ctx.fillRect(x-fw/2+5, y-fh/2+6, fw, fh);
      // 横木
      ctx.fillStyle='rgba(96,78,54,0.95)';
      ctx.fillRect(x-fw/2, y-13, fw, 6.5);
      ctx.fillRect(x-fw/2, y+6.5, fw, 6.5);
      ctx.fillStyle='rgba(240,232,214,0.35)';
      ctx.fillRect(x-fw/2, y-13, fw, 1.6);
      ctx.fillRect(x-fw/2, y+6.5, fw, 1.6);
      // 立柱
      ctx.fillStyle='rgba(48,40,30,0.95)';
      var posts=[-fw/2+1, -8, 8, fw/2-6];
      for(var pi=0;pi<posts.length;pi++){
        ctx.fillRect(x+posts[pi], y-fh/2, 5, fh);
        ctx.fillStyle='rgba(240,232,214,0.22)';
        ctx.fillRect(x+posts[pi], y-fh/2, 1.4, fh);
        ctx.fillStyle='rgba(48,40,30,0.95)';
      }

    } else if(b.type==='wallstone'){
      var bw=30, bh=26, gap=2;
      for(var gy=0;gy<2;gy++){
        for(var gx=0;gx<2;gx++){
          var bx=x-(bw*2+gap)/2+gx*(bw+gap), by=y-(bh*2+gap)/2+gy*(bh+gap);
          ctx.fillStyle='rgba(58,52,42,0.14)';
          ctx.fillRect(bx+4, by+5, bw, bh);
          ctx.fillStyle='rgba(108,113,113,0.97)';
          ctx.fillRect(bx, by, bw, bh);
          ctx.fillStyle='rgba(240,235,220,0.42)';
          ctx.fillRect(bx, by, bw, 3);
          ctx.strokeStyle='rgba(25,23,19,0.62)';
          ctx.lineWidth=1.2;
          ctx.strokeRect(bx+0.6, by+0.6, bw-1.2, bh-1.2);
          ctx.strokeStyle='rgba(25,23,19,0.16)';
          ctx.lineWidth=1;
          ctx.beginPath(); ctx.moveTo(bx+5, by+bh*0.55); ctx.lineTo(bx+bw-5, by+bh*0.55); ctx.stroke();
        }
      }

    } else if(b.type==='campfire'){
      // 灰烬
      ctx.fillStyle='rgba(58,52,42,0.10)';
      ctx.beginPath(); ctx.ellipse(x, y+4, 27, 17, 0, 0, TAU); ctx.fill();
      // 石圈
      ctx.fillStyle='rgba(104,108,106,0.95)';
      for(var st=0;st<8;st++){
        var sa=st/8*TAU+0.4;
        ctx.beginPath();
        ctx.ellipse(x+Math.cos(sa)*18, y+Math.sin(sa)*12+3, 4.4, 3.5, sa, 0, TAU);
        ctx.fill();
      }
      // 柴
      ctx.strokeStyle='rgba(52,40,28,0.96)';
      ctx.lineWidth=5.5; ctx.lineCap='round';
      ctx.beginPath(); ctx.moveTo(x-12,y+7); ctx.lineTo(x+10,y-6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x-9,y-8); ctx.lineTo(x+11,y+6); ctx.stroke();
      ctx.lineCap='butt';
      // 外焰
      var fs=0.9+Math.sin(b.t*8.6)*0.1;
      ctx.fillStyle='rgba(168,51,42,0.92)';
      ctx.beginPath();
      ctx.moveTo(x, y-35*fs);
      ctx.bezierCurveTo(x+13, y-20, x+11, y-7, x+5, y+1);
      ctx.quadraticCurveTo(x, y+5, x-5, y+1);
      ctx.bezierCurveTo(x-11, y-7, x-12, y-19, x, y-35*fs);
      ctx.fill();
      // 内焰
      ctx.fillStyle='rgba(226,158,66,0.96)';
      ctx.beginPath();
      ctx.moveTo(x, y-24*fs);
      ctx.bezierCurveTo(x+7, y-14, x+6, y-5, x+2.4, y+1);
      ctx.quadraticCurveTo(x, y+3, x-2.4, y+1);
      ctx.bezierCurveTo(x-6, y-5, x-7, y-14, x, y-24*fs);
      ctx.fill();
      // 芯
      ctx.fillStyle='rgba(248,214,140,0.9)';
      ctx.beginPath(); ctx.ellipse(x, y-9*fs, 2.4, 5.2, 0, 0, TAU); ctx.fill();

    } else if(b.type==='spike'){
      ctx.save();
      ctx.translate(x, y);
      // 插尖棒的角度与长度
      var stakes=[[-0.42,25],[-1.34,22],[0.62,23],[2.28,21],[3.02,19]];
      for(var sp=0;sp<stakes.length;sp++){
        var sa2=stakes[sp][0], slen=stakes[sp][1];
        ctx.save();
        ctx.rotate(sa2);
        ctx.fillStyle='rgba(74,58,38,0.96)';
        ctx.beginPath();
        ctx.moveTo(3, -3);
        ctx.lineTo(slen-7, -2.4);
        ctx.lineTo(slen, 0);
        ctx.lineTo(slen-7, 2.4);
        ctx.lineTo(3, 3);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle='rgba(240,232,214,0.55)';
        ctx.beginPath();
        ctx.moveTo(3,-3); ctx.lineTo(slen-8,-2); ctx.lineTo(slen-8,-0.6); ctx.lineTo(3,-1.2);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle='rgba(25,23,19,0.55)';
        ctx.beginPath();
        ctx.moveTo(slen-7,-2.3); ctx.lineTo(slen,0); ctx.lineTo(slen-7,2.3);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      // 中心绑绳
      ctx.beginPath(); ctx.arc(0,0,3.6,0,TAU);
      ctx.fillStyle='rgba(35,30,24,0.92)'; ctx.fill();
      ctx.strokeStyle='rgba(168,51,42,0.55)';
      ctx.lineWidth=1;
      ctx.beginPath(); ctx.arc(0,0,5.4,0,TAU); ctx.stroke();
      ctx.restore();

    } else if(b.type==='ballista'){
      var rec=b.fire>0?b.fire*22:0;
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle='rgba(58,52,42,0.14)';
      ctx.fillRect(-21+4, -17+5, 42, 34);
      // 木座
      ctx.fillStyle='rgba(118,94,62,0.98)';
      ctx.fillRect(-21, -17, 42, 34);
      ctx.strokeStyle='rgba(25,23,19,0.68)';
      ctx.lineWidth=1.4;
      ctx.strokeRect(-20.3, -16.3, 40.6, 32.6);
      ctx.fillStyle='rgba(240,232,214,0.3)';
      ctx.fillRect(-20, -16, 40, 2);

      ctx.rotate(b.ang||0);
      // 弓臂
      ctx.strokeStyle='rgba(32,26,19,0.95)';
      ctx.lineWidth=4; ctx.lineCap='round';
      ctx.beginPath(); ctx.moveTo(-4,-15); ctx.quadraticCurveTo(-13,0,-4,15); ctx.stroke();
      // 弦
      ctx.strokeStyle='rgba(240,234,219,0.85)';
      ctx.lineWidth=1.1;
      ctx.beginPath(); ctx.moveTo(-4,-15); ctx.lineTo(-6-rec*0.5, 0); ctx.lineTo(-4,15); ctx.stroke();
      // 箭
      ctx.strokeStyle='rgba(25,23,19,0.9)';
      ctx.lineWidth=2;
      ctx.beginPath(); ctx.moveTo(-8-rec*0.5, 0); ctx.lineTo(15, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(15,0); ctx.lineTo(10,-3.4); ctx.moveTo(15,0); ctx.lineTo(10,3.4); ctx.stroke();
      ctx.fillStyle='rgba(25,23,19,0.9)';
      ctx.fillRect(-11-rec*0.5, -3.4, 4, 6.8);
      ctx.lineCap='butt';
      ctx.restore();

    } else if(b.type==='trap'){
      ctx.save();
      ctx.translate(x, y);
      // 落影
      ctx.fillStyle='rgba(58,52,42,0.12)';
      ctx.beginPath(); ctx.ellipse(3,5,24,16,0,0,TAU); ctx.fill();
      // 坑
      var tg2=ctx.createRadialGradient(0,1,3, 0,1,21);
      tg2.addColorStop(0,'rgba(18,16,12,0.92)');
      tg2.addColorStop(0.65,'rgba(32,28,21,0.86)');
      tg2.addColorStop(1,'rgba(74,62,44,0.62)');
      ctx.fillStyle=tg2;
      ctx.beginPath(); ctx.ellipse(0,1,21,15,0,0,TAU); ctx.fill();
      // 内沿土色
      ctx.strokeStyle='rgba(120,96,62,0.55)';
      ctx.lineWidth=2.6;
      ctx.beginPath(); ctx.ellipse(0,1,20,14,0,0,TAU); ctx.stroke();
      // 木条（横在坑上）
      ctx.strokeStyle='rgba(96,74,46,0.9)';
      ctx.lineWidth=3;
      ctx.beginPath(); ctx.moveTo(-19,7); ctx.lineTo(16,-6); ctx.stroke();
      // 尖桩
      var tps=[[-9,-3,-0.38],[-1,1,-0.06],[7,-2,0.4],[13,2,0.62]];
      for(var tp=0;tp<tps.length;tp++){
        ctx.save();
        ctx.translate(tps[tp][0], tps[tp][1]);
        ctx.rotate(tps[tp][2]);
        ctx.fillStyle='rgba(236,228,210,0.96)';
        ctx.beginPath(); ctx.moveTo(-3,5); ctx.lineTo(0,-14); ctx.lineTo(3,5); ctx.closePath(); ctx.fill();
        ctx.fillStyle='rgba(25,23,19,0.55)';
        ctx.beginPath(); ctx.moveTo(0,-14); ctx.lineTo(3,5); ctx.lineTo(0.4,5); ctx.closePath(); ctx.fill();
        ctx.fillStyle='rgba(168,51,42,0.75)';
        ctx.fillRect(-3.2,2,6.4,1.8);
        ctx.restore();
      }
      // 绳圈
      ctx.strokeStyle='rgba(150,116,66,0.9)';
      ctx.lineWidth=1.5;
      ctx.beginPath(); ctx.ellipse(0,1,23,16.5,0,0,TAU); ctx.stroke();
      ctx.restore();

    } else if(b.type==='beacon'){
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle='rgba(58,52,42,0.14)';
      ctx.beginPath(); ctx.ellipse(3,6,14,7,0,0,TAU); ctx.fill();
      // 石座
      ctx.fillStyle='rgba(96,102,104,0.9)';
      ctx.beginPath(); ctx.ellipse(0,10,11,5.5,0,0,TAU); ctx.fill();
      ctx.fillStyle='rgba(96,74,48,0.98)';
      ctx.beginPath(); ctx.ellipse(0,9,7,3.4,0,0,TAU); ctx.fill();
      // 立柱
      ctx.fillStyle='rgba(96,74,48,0.98)';
      ctx.fillRect(-2.6,-14,5.2,24);
      ctx.fillStyle='rgba(240,232,214,0.22)';
      ctx.fillRect(-2.6,-14,1.6,24);
      // 横臂与吊索
      ctx.fillStyle='rgba(84,64,42,0.98)';
      ctx.fillRect(-10,-15,20,3);
      ctx.strokeStyle='rgba(150,116,66,0.9)';
      ctx.lineWidth=1;
      ctx.beginPath(); ctx.moveTo(-7,-12); ctx.lineTo(-7,-8); ctx.moveTo(7,-12); ctx.lineTo(7,-8); ctx.stroke();
      // 灯笼
      var lk=(b.lit||0);
      ctx.fillStyle='rgba(252,236,190,'+(0.7+lk*0.3).toFixed(2)+')';
      ctx.fillRect(-6,-8,12,13);
      ctx.strokeStyle='rgba(25,23,19,0.85)';
      ctx.lineWidth=1.2;
      ctx.strokeRect(-6,-8,12,13);
      ctx.beginPath(); ctx.moveTo(0,-8); ctx.lineTo(0,5); ctx.stroke();
      // 灯芯光
      ctx.fillStyle='rgba(255,246,210,'+(0.5+lk*0.5).toFixed(2)+')';
      ctx.fillRect(-3.4,1.5,6.8,3);
      // 顶盖与底托
      ctx.fillStyle='rgba(52,44,32,0.95)';
      ctx.beginPath(); ctx.moveTo(-8,-8); ctx.lineTo(8,-8); ctx.lineTo(5.4,-12.5); ctx.lineTo(-5.4,-12.5); ctx.closePath(); ctx.fill();
      ctx.fillRect(-7,5,14,2);
      // 朱砂挂穗
      ctx.fillStyle='rgba(168,51,42,0.85)';
      ctx.fillRect(-0.8,7,1.6,4);
      ctx.restore();
    } else if(b.type==='gate'){
      ctx.save();
      ctx.translate(x,y);
      var gg=ctx.createRadialGradient(0,0,6,0,0,66);
      gg.addColorStop(0,'rgba(126,196,186,0.16)');
      gg.addColorStop(1,'rgba(126,196,186,0)');
      ctx.fillStyle=gg;
      ctx.beginPath(); ctx.arc(0,0,66,0,TAU); ctx.fill();
      // 石基
      ctx.fillStyle='rgba(236,229,212,0.42)';
      ctx.beginPath(); ctx.arc(0,0,33,0,TAU); ctx.fill();
      ctx.lineWidth=7; ctx.lineCap='butt';
      ctx.strokeStyle='rgba(56,54,50,0.9)';
      for(var gq=0;gq<4;gq++){
        var ga=gq*TAU/4+0.18;
        ctx.beginPath(); ctx.arc(0,0,30, ga, ga+TAU/4-0.36); ctx.stroke();
      }
      // 玉环
      ctx.lineWidth=1.6; ctx.strokeStyle='rgba(74,150,140,0.92)';
      ctx.beginPath(); ctx.arc(0,0,21,0,TAU); ctx.stroke();
      ctx.lineWidth=1; ctx.strokeStyle='rgba(74,150,140,0.45)';
      ctx.beginPath(); ctx.arc(0,0,26,0,TAU); ctx.stroke();
      // 六符
      for(var gq2=0;gq2<6;gq2++){
        var ga2=gq2/6*TAU+(b.t||0)*0.35;
        ctx.save(); ctx.rotate(ga2); ctx.translate(0,-23.5);
        ctx.fillStyle='rgba(74,150,140,0.8)';
        ctx.fillRect(-1.4,-3.2,2.8,6.4);
        ctx.restore();
      }
      // 十字刻
      ctx.strokeStyle='rgba(74,150,140,0.5)';
      ctx.lineWidth=1;
      ctx.beginPath();
      ctx.moveTo(-12,0); ctx.lineTo(12,0);
      ctx.moveTo(0,-12); ctx.lineTo(0,12);
      ctx.stroke();
      // 心
      ctx.fillStyle='rgba(226,250,244,'+(0.42+Math.sin((b.t||0)*2.2)*0.16).toFixed(2)+')';
      ctx.beginPath(); ctx.arc(0,0,4.6,0,TAU); ctx.fill();
      ctx.restore();
    } else if(b.type==='chest'){
      ctx.save();
      ctx.translate(x,y);
      var cop=!!b.open;
      // 影
      ctx.fillStyle='rgba(25,23,19,0.16)';
      ctx.beginPath(); ctx.ellipse(0,11,21,7,0,0,TAU); ctx.fill();
      // 箱体
      ctx.fillStyle=cop?'#6d5636':'#8d6c45';
      ctx.fillRect(-19,-14,38,28);
      ctx.strokeStyle='rgba(25,23,19,0.55)';
      ctx.lineWidth=1.4;
      ctx.strokeRect(-19,-14,38,28);
      // 木缝
      ctx.strokeStyle='rgba(43,32,20,0.35)';
      ctx.lineWidth=1;
      for(var cq=1;cq<3;cq++){
        ctx.beginPath(); ctx.moveTo(-19,-14+cq*9.3); ctx.lineTo(19,-14+cq*9.3); ctx.stroke();
      }
      // 铁包角
      ctx.fillStyle='rgba(60,58,54,0.85)';
      ctx.fillRect(-19,-14,6,28);
      ctx.fillRect(13,-14,6,28);
      // 锁扣
      ctx.fillStyle=cop?'rgba(168,51,42,0.55)':'rgba(168,51,42,0.9)';
      ctx.beginPath(); ctx.arc(0,0,3.4,0,TAU); ctx.fill();
      if(cop){
        ctx.fillStyle='rgba(30,26,20,0.55)';
        ctx.fillRect(-15,-8,30,13);
        ctx.fillStyle='rgba(236,229,212,0.35)';
        ctx.fillRect(-15,-8,30,2);
      }
      ctx.restore();
    }
  ctx.restore();
}

function drawPits(){
  for(var i=0;i<pits.length;i++){
    var p=pits[i];
    var pul=1+Math.sin(G.t*1.5+p.t)*0.05;

    var g=ctx.createRadialGradient(p.x,p.y,p.r*0.3, p.x,p.y,p.r*2.2);
    g.addColorStop(0,'rgba(25,23,19,'+(0.20+p.glow*0.16).toFixed(3)+')');
    g.addColorStop(0.45,'rgba(25,23,19,0.07)');
    g.addColorStop(1,'rgba(25,23,19,0)');
    ctx.fillStyle=g;
    ctx.beginPath(); ctx.arc(p.x,p.y,p.r*2.2,0,TAU); ctx.fill();

    // 墨坑
    ctx.beginPath();
    for(var k=0;k<=20;k++){
      var a=k/20*TAU;
      var rr=p.r*(0.60+Math.sin(a*3+p.t)*0.10+Math.sin(a*5-p.t*0.7)*0.05)*pul;
      var px=p.x+Math.cos(a)*rr, py=p.y+Math.sin(a)*rr*0.92;
      if(k===0) ctx.moveTo(px,py); else ctx.lineTo(px,py);
    }
    ctx.closePath();
    ctx.fillStyle='rgba(18,16,12,0.92)';
    ctx.fill();

    // 朱砂圈
    ctx.beginPath();
    ctx.arc(p.x,p.y,p.r*0.94,p.t,G.t*0.7+p.t+TAU);
    ctx.strokeStyle='rgba(168,51,42,'+(0.26+p.glow*0.45).toFixed(3)+')';
    ctx.lineWidth=1.4;
    ctx.stroke();

    // 外圈虚线（缓慢转动）
    ctx.save();
    ctx.setLineDash([7,11]);
    ctx.lineDashOffset=-G.t*16-p.t*10;
    ctx.beginPath();
    ctx.arc(p.x,p.y,p.r*1.30,0,TAU);
    ctx.strokeStyle='rgba(25,23,19,'+(0.16+p.glow*0.25).toFixed(3)+')';
    ctx.lineWidth=1.2;
    ctx.stroke();
    ctx.restore();

    // 穴心的气
    var br=1+Math.sin(G.t*2.2+p.t)*0.18;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4.5*br+p.glow*3, 0, TAU);
    ctx.fillStyle='rgba(168,51,42,'+(0.30+p.glow*0.4).toFixed(3)+')';
    ctx.fill();
  }
}


function drawRings(){
  for(var i=0;i<rings.length;i++){
    var r=rings[i], k=Math.max(0,r.life/r.max);
    ctx.beginPath();
    ctx.arc(r.x,r.y,r.r,0,TAU);
    if(r.ink){
      ctx.strokeStyle='rgba(25,23,19,'+(0.20*k).toFixed(3)+')';
      ctx.lineWidth=1.5+9*k;
    } else {
      ctx.strokeStyle='rgba(44,70,82,'+(0.30*k).toFixed(3)+')';
      ctx.lineWidth=1.6+3.4*k;
    }
    ctx.stroke();
  }
}

function drawEnemies(){
  for(var i=0;i<enemies.length;i++){
    var e=enemies[i];
    if(e.dead) continue;
    var r=e.r;

    if(e.type==='boss' && (e.mode==='crouch' || e.mode==='leap') && e.tx!==undefined){
      ctx.save();
      ctx.setLineDash([6,6]); ctx.strokeStyle='rgba(168,51,42,0.6)'; ctx.lineWidth=2;
      ctx.beginPath(); ctx.arc(e.tx, e.ty, 120, 0, TAU); ctx.stroke();
      ctx.restore();
    }
    if((e.type==='charger' || e.type==='boar' || e.type==='boss') && e.mode==='wind'){
      var ang0=Math.atan2(P.y-e.y, P.x-e.x);
      ctx.save();
      ctx.globalAlpha=0.16+0.34*Math.abs(Math.sin(G.t*16));
      ctx.strokeStyle='#A8332A';
      ctx.lineWidth=2;
      ctx.setLineDash([7,6]);
      ctx.beginPath();
      ctx.moveTo(e.x+Math.cos(ang0)*r, e.y+Math.sin(ang0)*r);
      ctx.lineTo(e.x+Math.cos(ang0)*300, e.y+Math.sin(ang0)*300);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    var custom=(ETYPES[e.type] && ETYPES[e.type].beast) || (e.type==='boss' && e.bk && e.bk!=='giant');
    if(custom){ drawCreature(e); } else {
    ctx.save();
    ctx.translate(e.x,e.y);
    ctx.globalAlpha=e.appear;

    ctx.beginPath();
    var seg=11;
    for(var s=0;s<=seg;s++){
      var ang=s/seg*TAU;
      var rr=r*(1+0.13*Math.sin(ang*3+e.seed+e.t*3.2)+0.06*Math.sin(ang*5-e.t*2.2));
      var px=Math.cos(ang)*rr, py=Math.sin(ang)*rr;
      if(s===0) ctx.moveTo(px,py); else ctx.lineTo(px,py);
    }
    ctx.closePath();
    ctx.fillStyle = e.flash>0 ? '#A8332A' : '#1a1814';
    ctx.fill();

    if(e.type==='boss'){
      ctx.strokeStyle='rgba(168,51,42,0.45)';
      ctx.lineWidth=1.6;
      for(var k=0;k<10;k++){
        var aa=k/10*TAU+e.t*0.35;
        ctx.beginPath();
        ctx.moveTo(Math.cos(aa)*r*1.08, Math.sin(aa)*r*1.08);
        ctx.lineTo(Math.cos(aa)*r*1.3, Math.sin(aa)*r*1.3);
        ctx.stroke();
      }
    }

    ctx.beginPath(); ctx.arc(0,0,r*0.52,0,TAU);
    ctx.fillStyle='rgba(88,79,64,0.40)';
    ctx.fill();

    var ea=Math.atan2(P.y-e.y, P.x-e.x);
    var ex=Math.cos(ea)*r*0.2, ey=Math.sin(ea)*r*0.2;
    var ox=-Math.sin(ea)*r*0.3, oy=Math.cos(ea)*r*0.3;
    ctx.fillStyle='#EFE7D6';
    ctx.beginPath(); ctx.arc(ex+ox, ey+oy, Math.max(1.7,r*0.1), 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(ex-ox, ey-oy, Math.max(1.7,r*0.1), 0, TAU); ctx.fill();

    if(e.slowT>0){
      ctx.strokeStyle='rgba(44,70,82,0.5)';
      ctx.lineWidth=1.3;
      ctx.beginPath(); ctx.arc(0,0,r*1.04,0,TAU); ctx.stroke();
    }
    ctx.restore();
    }

    if(e.type==='boss' || e.hp<e.maxHp){
      var bw=e.type==='boss'?118:Math.max(20,r*1.7);
      var bh=e.type==='boss'?5:2;
      var by=e.y-r-11;
      ctx.fillStyle='rgba(25,23,19,0.14)';
      ctx.fillRect(e.x-bw/2, by, bw, bh);
      ctx.fillStyle=e.type==='boss'?'#A8332A':'rgba(25,23,19,0.5)';
      ctx.fillRect(e.x-bw/2, by, bw*clamp(e.hp/e.maxHp,0,1), bh);
      if(e.type==='boss'){
        ctx.font='12px "Songti SC","STSong",serif'; ctx.textAlign='center';
        ctx.fillStyle='rgba(25,23,19,0.82)';
        ctx.fillText(e.name||'巨灵', e.x, by-5);
        ctx.textAlign='left';
      }
    }
  }
}

function drawBullets(){
  for(var i=0;i<bullets.length;i++){
    var b=bullets[i];
    if(b.foe){
      var bc={ember:'214,96,40', water:'48,112,120', frost:'110,160,196', eldritch:'124,72,170', poison:'58,150,86', gold:'216,164,52', charm:'235,112,186'}[b.col]||'168,51,42';
      ctx.beginPath();
      ctx.arc(b.x,b.y,b.r,0,TAU);
      ctx.fillStyle='rgba('+bc+',0.85)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(b.x-b.vx*0.022, b.y-b.vy*0.022, b.r*0.55,0,TAU);
      ctx.fillStyle='rgba('+bc+',0.25)';
      ctx.fill();
    } else {
      var a=Math.atan2(b.vy,b.vx);
      ctx.save();
      ctx.translate(b.x,b.y);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(-9,-3.2);
      ctx.lineTo(9,0);
      ctx.lineTo(-9,3.2);
      ctx.closePath();
      ctx.fillStyle='#191713';
      ctx.fill();
      ctx.strokeStyle='rgba(240,234,218,0.7)';
      ctx.lineWidth=0.9;
      ctx.stroke();
      ctx.restore();
    }
  }
}

function drawBolts(){
  for(var i=0;i<bolts.length;i++){
    var b=bolts[i], k=b.life/b.max;
    ctx.beginPath();
    var steps=5;
    var nx=-(b.y2-b.y1), ny=(b.x2-b.x1);
    var nl=hyp(nx,ny)||1;
    for(var s=0;s<=steps;s++){
      var t=s/steps;
      var x=lerp(b.x1,b.x2,t), y=lerp(b.y1,b.y2,t);
      var j=(s===0||s===steps)?0:Math.sin(s*7.1+b.life*60)*11*k;
      x+=nx/nl*j; y+=ny/nl*j;
      if(s===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
    }
    ctx.strokeStyle='rgba(44,70,82,'+(0.85*k).toFixed(3)+')';
    ctx.lineWidth=1.7;
    ctx.stroke();
    ctx.strokeStyle='rgba(240,234,218,'+(0.5*k).toFixed(3)+')';
    ctx.lineWidth=0.7;
    ctx.stroke();
  }
}

function drawSlashes(){
  for(var i=0;i<slashes.length;i++){
    var s=slashes[i];
    var k=Math.max(0,Math.min(1,s.life/(s.max*0.55)));
    var a1=(s.cur===undefined?s.a0:s.cur);
    var span=s.a1-s.a0;
    if(Math.abs(a1-s.a0)<0.008) continue;
    var rm=s.r*0.84, half=s.r*0.25, N=20;
    var p0=(a1-s.a0)/span, j, t, u, w, ang;

    ctx.save();
    ctx.translate(P.x,P.y);

    // 一笔：外缘前进、内缘回退，合成锥形墨带
    ctx.beginPath();
    for(j=0;j<=N;j++){
      t=(j/N)*p0; u=(p0>0.001)?(t/p0):0;
      ang=s.a0+span*t;
      w=half*(0.16+0.84*Math.pow(clamp(u,0,1),0.62));
      ctx.lineTo(Math.cos(ang)*(rm+w), Math.sin(ang)*(rm+w));
    }
    for(j=N;j>=0;j--){
      t=(j/N)*p0; u=(p0>0.001)?(t/p0):0;
      ang=s.a0+span*t;
      w=half*(0.16+0.84*Math.pow(clamp(u,0,1),0.62));
      ctx.lineTo(Math.cos(ang)*(rm-w), Math.sin(ang)*(rm-w));
    }
    ctx.closePath();
    ctx.fillStyle='rgba(25,23,19,'+(0.68*k).toFixed(3)+')';
    ctx.fill();

    // 外侧浓墨收边
    ctx.beginPath();
    for(j=0;j<=N;j++){
      t=(j/N)*p0;
      ang=s.a0+span*t;
      u=(p0>0.001)?(t/p0):0;
      w=half*(0.16+0.84*Math.pow(clamp(u,0,1),0.62));
      var rr=rm+w;
      if(j===0) ctx.moveTo(Math.cos(ang)*rr, Math.sin(ang)*rr);
      else ctx.lineTo(Math.cos(ang)*rr, Math.sin(ang)*rr);
    }
    ctx.lineWidth=1.2+1.6*k;
    ctx.lineCap='round';
    ctx.strokeStyle='rgba(25,23,19,'+(0.45*k).toFixed(3)+')';
    ctx.stroke();

    // 刃光：靠近刃口的一道细白
    ctx.beginPath();
    for(j=0;j<=N;j++){
      t=(j/N)*p0;
      ang=s.a0+span*t;
      u=(p0>0.001)?(t/p0):0;
      w=half*(0.16+0.84*Math.pow(clamp(u,0,1),0.62));
      var r2=rm-w+1.2;
      if(j===0) ctx.moveTo(Math.cos(ang)*r2, Math.sin(ang)*r2);
      else ctx.lineTo(Math.cos(ang)*r2, Math.sin(ang)*r2);
    }
    ctx.lineWidth=1.1;
    ctx.strokeStyle='rgba(250,244,230,'+(0.66*k*Math.min(1,p0*2.4)).toFixed(3)+')';
    ctx.stroke();

    ctx.restore();
  }
}



function drawBlade(){
  var m=G.mods;
  if(!m) return;
  var ang = P.ultT>0 ? P.ultA : (P.swing ? P.swing.angle : P.aim);
  var L=m.bladeLen;

  if(P.ultT>0){
    ctx.save();
    ctx.translate(P.x,P.y);
    for(var g=0;g<3;g++){
      ctx.save();
      ctx.rotate(ang - 0.5 - g*0.55);
      ctx.globalAlpha=0.16*(1-g*0.25);
      bladePath(L*0.9);
      ctx.fillStyle='#191713';
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  ctx.save();
  ctx.translate(P.x,P.y);
  if(P.flash>0) ctx.globalAlpha=0.75;
  ctx.rotate(ang);
  if(m.wtype && m.wtype!=='blade'){
    drawWeaponShape(m.wtype, L);
    ctx.restore();
    return;
  }

  // 刀身
  bladePath(L);
  ctx.fillStyle='#191713';
  ctx.fill();
  // 刃口
  ctx.beginPath();
  ctx.moveTo(11,7.0);
  ctx.quadraticCurveTo(L*0.42,12.2, L*0.86,4.2);
  ctx.quadraticCurveTo(L*0.98,1.6, L+7,-0.3);
  ctx.lineWidth=1.3;
  ctx.lineCap='round';
  ctx.strokeStyle='rgba(246,240,224,0.72)';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(11,-9.0);
  ctx.quadraticCurveTo(L*0.40,-12.6, L*0.80,-6.2);
  ctx.lineWidth=1;
  ctx.strokeStyle='rgba(246,240,224,0.22)';
  ctx.stroke();
  // 护手
  ctx.fillStyle='#A8332A';
  ctx.fillRect(6,-8,5,16);
  // 柄
  ctx.fillStyle='#2C4652';
  ctx.fillRect(-3,-4.6,10,9.2);
  ctx.fillStyle='rgba(233,225,206,0.4)';
  ctx.fillRect(-1,-4.6,1.6,9.2);
  // 红缨
  var sway=Math.sin(G.t*5.5)*2.4;
  ctx.strokeStyle='rgba(168,51,42,0.85)';
  ctx.lineWidth=1.8;
  ctx.beginPath();
  ctx.moveTo(0,2);
  ctx.quadraticCurveTo(-10, 6+sway, -19, 3+sway*1.6);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0,2);
  ctx.quadraticCurveTo(-8, 12+sway, -14, 13+sway*1.4);
  ctx.lineWidth=1.2;
  ctx.stroke();

  ctx.restore();
}

function drawBody(){
  ctx.save();
  ctx.translate(P.x,P.y);
  var alpha = P.invuln>0 ? (0.55+0.45*Math.abs(Math.sin(G.t*20))) : 1;
  ctx.globalAlpha=alpha;

  ctx.beginPath(); ctx.arc(0,3,17,0,TAU);
  ctx.fillStyle='rgba(58,52,42,0.09)'; ctx.fill();

  ctx.beginPath(); ctx.arc(0,0,15,0,TAU);
  ctx.fillStyle='#1b1913'; ctx.fill();

  ctx.beginPath(); ctx.arc(0,0,15,0,TAU);
  ctx.lineWidth=1.6; ctx.strokeStyle='rgba(168,51,42,0.9)'; ctx.stroke();

  ctx.save();
  ctx.rotate(G.t*0.7);
  ctx.strokeStyle='rgba(240,234,218,0.3)';
  ctx.lineWidth=1;
  for(var i=0;i<4;i++){
    ctx.beginPath();
    ctx.moveTo(0,-9.5);
    ctx.lineTo(0,-6);
    ctx.stroke();
    ctx.rotate(Math.PI/2);
  }
  ctx.restore();

  var pulse=1+Math.sin(G.t*4.4)*0.12;
  ctx.beginPath(); ctx.arc(0,0,4.4*pulse,0,TAU);
  ctx.fillStyle='#F2EBD9'; ctx.fill();

  ctx.restore();
}

function drawParticles(){
  for(var i=0;i<parts.length;i++){
    var p=parts[i];
    var k=Math.max(0,p.life/p.max);
    ctx.beginPath();
    ctx.arc(p.x,p.y,Math.max(0.5,p.r*k),0,TAU);
    if(p.type==='ember') ctx.fillStyle='rgba(168,51,42,'+(0.75*k).toFixed(3)+')';
    else ctx.fillStyle='rgba(25,23,19,'+(0.55*k).toFixed(3)+')';
    ctx.fill();
  }
}

function drawTexts(){
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  for(var i=0;i<texts.length;i++){
    var t=texts[i];
    var k=clamp(t.life/t.max,0,1);
    var a=k>0.7?1:(k/0.7);
    if(t.txt){
      ctx.font='600 '+t.size+'px "Songti SC","STSong",serif';
      ctx.fillStyle=t.hurt?'rgba(168,51,42,'+a.toFixed(2)+')':'rgba(25,23,19,'+a.toFixed(2)+')';
      ctx.fillText(t.txt,t.x,t.y);
    } else {
      ctx.font='600 '+t.size+'px "Songti SC","STSong",serif';
      ctx.fillStyle=t.hurt?'rgba(168,51,42,'+a.toFixed(2)+')':'rgba(25,23,19,'+(0.85*a).toFixed(2)+')';
      ctx.fillText(String(t.v),t.x,t.y);
    }
  }
  ctx.textAlign='left';
  ctx.textBaseline='alphabetic';
}

function drawReticle(){
  if(!input.hasMouse) return;
  var x=input.mx, y=input.my;
  ctx.save();
  ctx.translate(x,y);
  ctx.strokeStyle='rgba(25,23,19,0.5)';
  ctx.lineWidth=1.1;
  ctx.beginPath(); ctx.arc(0,0,9,0,TAU); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-15,0); ctx.lineTo(-10,0);
  ctx.moveTo(15,0); ctx.lineTo(10,0);
  ctx.moveTo(0,-15); ctx.lineTo(0,-10);
  ctx.moveTo(0,15); ctx.lineTo(0,10);
  ctx.stroke();
  ctx.beginPath(); ctx.arc(0,0,1.8,0,TAU);
  ctx.fillStyle='rgba(168,51,42,0.8)'; ctx.fill();
  ctx.restore();
}

function drawTouchUI(){
  ctx.save();
  ctx.globalAlpha=0.55;
  var l=touchUI.l, r=touchUI.r;
  [l,r].forEach(function(s,idx){
    ctx.beginPath(); ctx.arc(s.x,s.y,s.r,0,TAU);
    ctx.strokeStyle='rgba(25,23,19,0.28)'; ctx.lineWidth=1.4; ctx.stroke();
    var st = idx===0?stickL:stickR;
    var kx=s.x+(st.active?st.dx*s.r:0), ky=s.y+(st.active?st.dy*s.r:0);
    ctx.beginPath(); ctx.arc(kx,ky,s.r*0.42,0,TAU);
    ctx.fillStyle='rgba(25,23,19,0.18)'; ctx.fill();
    ctx.beginPath(); ctx.arc(kx,ky,s.r*0.36,0,TAU);
    ctx.strokeStyle='rgba(168,51,42,0.55)'; ctx.lineWidth=1.2; ctx.stroke();
  });
  // 闪
  var db=touchUI.dash;
  ctx.beginPath(); ctx.arc(db.x,db.y,db.r,0,TAU);
  ctx.fillStyle='rgba(233,225,206,0.55)'; ctx.fill();
  ctx.strokeStyle='rgba(25,23,19,0.3)'; ctx.lineWidth=1.2; ctx.stroke();
  ctx.fillStyle='rgba(25,23,19,0.65)';
  ctx.font='15px "Songti SC","STSong",serif';
  ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillText('闪', db.x, db.y+1);
  // 怒
  var rb=touchUI.rage;
  ctx.beginPath(); ctx.arc(rb.x,rb.y,rb.r,0,TAU);
  ctx.fillStyle = G.rage>=100?'rgba(168,51,42,0.75)':'rgba(233,225,206,0.55)';
  ctx.fill();
  ctx.strokeStyle=G.rage>=100?'rgba(168,51,42,0.9)':'rgba(25,23,19,0.3)';
  ctx.lineWidth=1.2; ctx.stroke();
  ctx.fillStyle = G.rage>=100?'rgba(242,235,218,0.95)':'rgba(25,23,19,0.45)';
  ctx.font='15px "Songti SC","STSong",serif';
  ctx.fillText('怒', rb.x, rb.y+1);
  ctx.textAlign='left'; ctx.textBaseline='alphabetic';
  ctx.restore();
}

function drawTitleScene(){
  var cx=W/2, cy=H*0.455;
  var R=Math.min(W,H)*0.335;

  // 圆相：一笔未合拢的墨圈
  ctx.save();
  ctx.translate(cx,cy);
  ctx.rotate(-0.55);
  ctx.lineCap='round';
  var segs=84, a0=0.42, a1=TAU-0.32;
  for(var i=0;i<segs;i++){
    var t0=a0+(a1-a0)*(i/segs);
    var t1=a0+(a1-a0)*((i+1.15)/segs);
    var taper=Math.sin(Math.PI*((i+0.5)/segs));
    var rr=R*(1+0.014*Math.sin(i*0.83));
    ctx.beginPath();
    ctx.arc(0,0,rr,t0,t1);
    ctx.lineWidth=2+11*taper;
    ctx.strokeStyle='rgba(25,23,19,'+(0.085*taper).toFixed(3)+')';
    ctx.stroke();
  }
  ctx.restore();

  // 浮动墨点
  for(var k=0;k<6;k++){
    var px=cx+Math.sin(G.t*0.22+k*1.7)*W*0.26;
    var py=cy+Math.cos(G.t*0.17+k*2.3)*H*0.2;
    var r2=Math.abs(5+3*Math.sin(G.t*0.5+k));
    ctx.beginPath(); ctx.arc(px,py,r2,0,TAU);
    ctx.fillStyle='rgba(25,23,19,0.045)';
    ctx.fill();
  }
}

function drawHazards(){
  for(var i=0;i<hazards.length;i++){
    var h=hazards[i], a=clamp(h.life/Math.min(1.5,h.max), 0, 1);
    ctx.save();
    ctx.globalAlpha=a*0.78;
    var gr=ctx.createRadialGradient(h.x, h.y, 4, h.x, h.y, h.r);
    if(h.type==='fire'){
      gr.addColorStop(0,'rgba(240,120,38,0.65)');
      gr.addColorStop(0.6,'rgba(196,64,28,0.38)');
      gr.addColorStop(1,'rgba(168,51,42,0)');
    } else if(h.type==='poison'){
      gr.addColorStop(0,'rgba(56,142,88,0.65)');
      gr.addColorStop(0.65,'rgba(38,96,68,0.36)');
      gr.addColorStop(1,'rgba(28,74,56,0)');
    } else if(h.type==='eldritch'){
      gr.addColorStop(0,'rgba(116,64,168,0.68)');
      gr.addColorStop(0.65,'rgba(64,34,104,0.38)');
      gr.addColorStop(1,'rgba(38,20,68,0)');
    } else {
      gr.addColorStop(0,'rgba(150,210,245,0.65)');
      gr.addColorStop(0.65,'rgba(90,156,210,0.36)');
      gr.addColorStop(1,'rgba(70,130,190,0)');
    }
    ctx.fillStyle=gr;
    ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, TAU); ctx.fill();
    ctx.restore();
  }
}

function drawVignette(){
  // 昼夜光影色调与视距微光暗角
  if(G.state!=='title'){
    var ds=getDayState();
    if(ds.dark>0.01){
      // 黄昏暖橙余晖（黎明/黄昏）与黑夜暗冷微光暗角
      if(!ds.isNight && ds.t>DAY_DUR-14){
        ctx.fillStyle='rgba(196,98,38,'+(ds.dark*0.24).toFixed(3)+')';
        ctx.fillRect(0,0,W,H);
      } else {
        var rVis=Math.max(160, Math.min(W,H)*(0.52 - ds.dark*0.22));
        var ng=ctx.createRadialGradient(W/2,H/2,rVis*0.35, W/2,H/2,Math.max(W,H)*0.72);
        ng.addColorStop(0,'rgba(10,16,32,'+(ds.dark*0.22).toFixed(3)+')');
        ng.addColorStop(0.55,'rgba(12,18,36,'+(ds.dark*0.52).toFixed(3)+')');
        ng.addColorStop(1,'rgba(8,12,24,'+(ds.dark*0.80).toFixed(3)+')');
        ctx.fillStyle=ng;
        ctx.fillRect(0,0,W,H);
      }
    }
  }
  if(G.flash>0.001){
    var g=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*0.2, W/2,H/2, Math.max(W,H)*0.75);
    g.addColorStop(0,'rgba(168,51,42,0)');
    g.addColorStop(1,'rgba(168,51,42,'+(0.46*G.flash).toFixed(3)+')');
    ctx.fillStyle=g;
    ctx.fillRect(0,0,W,H);
  }
  if(G.state==='playing' && P.hp/P.maxHp<0.3){
    var pulse=0.14+0.1*Math.sin(G.t*5);
    var g2=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*0.3, W/2,H/2, Math.max(W,H)*0.72);
    g2.addColorStop(0,'rgba(168,51,42,0)');
    g2.addColorStop(1,'rgba(168,51,42,'+pulse.toFixed(3)+')');
    ctx.fillStyle=g2;
    ctx.fillRect(0,0,W,H);
  }
}

function render(){
  ctx.setTransform(DPR,0,0,DPR,0,0);
  ctx.clearRect(0,0,W,H);
  ctx.save();
  if(G.shake>0.2){
    ctx.translate((Math.random()-0.5)*G.shake, (Math.random()-0.5)*G.shake);
  }
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  drawGroundWorld();
  drawDecals();

  if(G.state!=='title'){
    drawHazards();
    drawLandmarks();
    drawNpcs();
    drawWalls();
    drawNodes();
    drawChests();
    drawBuilds();
    drawRings();
    drawEnemies();
    drawPets();
    drawDrops();
    drawBullets();
    drawSlashes();
    drawBlade();
    drawBody();
    drawBolts();
    drawParticles();
    drawTexts();
    drawBuildGhost();
  }
  ctx.restore();

  if(G.state==='title'){
    drawTitleScene();
  } else if(!isTouch && G.state==='playing'){
    drawReticle();
  }
  ctx.restore();

  drawVignette();
  if(G.state==='playing'||G.state==='paused'||G.state==='bag'||G.state==='bench'||G.state==='build'||G.state==='chest') drawMinimap();
  if(G.state==='map') drawBigMap();
  if(isTouch && (G.state==='playing'||G.state==='paused')) drawTouchUI();
}

// ================= 主循环 =================
var last=performance.now();
function frame(now){
  var dt=(now-last)/1000;
  last=now;
  if(!isFinite(dt)||dt<0) dt=0;
  if(dt>0.05) dt=0.05;

  if(G.state==='playing'){
    if(G.hitstop>0){ G.hitstop-=dt; dt*=0.14; }
    update(dt);
  } else if(G.state==='title'){
    G.t+=dt;
  } else if(G.state==='paused'||G.state==='bag'||G.state==='bench'||G.state==='build'||G.state==='map'||G.state==='chest'){
    G.t+=dt*0.25;
  }

  render();
  requestAnimationFrame(frame);
}

// ================= 绑定 =================
function primaryAction(){
  if(G.state==='dead'){ respawn(); return; }
  if(G.state!=='title') return;
  if(curSlot>=0 && saveSlots[curSlot]){ resumeSlot(curSlot); return; }
  for(var i=0;i<SLOTS;i++){ if(saveSlots[i]){ resumeSlot(i); return; } }
  curSlot=0;
  newGame(false);
}
$('startBtn').addEventListener('click', function(){ primaryAction(); });
$('saveBtn').addEventListener('click', function(){ openSaves(); });
$('savesBack').addEventListener('click', function(){ closeSaves(); });
$('saveList').addEventListener('click', function(e){
  var t=e.target;
  while(t && t!==this && !t.getAttribute('data-save')) t=t.parentNode;
  if(!t || t===this) return;
  var act=t.getAttribute('data-save'), i=parseInt(t.getAttribute('data-i'),10);
  if(isNaN(i)) return;
  if(act==='enter'){ resumeSlot(i); }
  else if(act==='new'){
    var had=saveSlots[i];
    if(had && !armConfirm('new'+i, t, '再点一次：换掉山'+CN3[i])) return;
    if(G.state!=='title') saveNow();
    curSlot=i; saveSlots[i]=null; writeSlots();
    closeSaves();
    newGame(!!had);
  }
  else if(act==='del'){
    if(!saveSlots[i]) return;
    if(!armConfirm('del'+i, t, '再点一次：抹去山'+CN3[i])) return;
    saveSlots[i]=null;
    if(curSlot===i){ curSlot=-1; }
    writeSlots(); renderSaves(); updateSaveLine();
  }
});
// 不用原生 confirm（嵌在别的页面里可能被拦）：第一下变成提示，3 秒内再点一下才算数
var armKey=null, armT=0, armBtn=null, armTxt='';
function armConfirm(key, btn, msg){
  var now=Date.now();
  if(armKey===key && now-armT<3000){ armKey=null; if(armBtn) armBtn.textContent=armTxt; return true; }
  if(armBtn && armBtn!==btn) armBtn.textContent=armTxt;
  armKey=key; armT=now; armBtn=btn; armTxt=btn.textContent;
  btn.textContent=msg;
  setTimeout(function(){ if(armKey===key && armBtn===btn){ btn.textContent=armTxt; armKey=null; } }, 3000);
  return false;
}
$('bagBtn').addEventListener('click', function(){ openBag(); });
$('bagBtn2').addEventListener('click', function(){ openBag(); });
$('btnBag').addEventListener('click', function(){ if(bagOpen) closeBag(); else openBag(); });
$('bagBack').addEventListener('click', function(){ closeBag(); });
$('benchBack').addEventListener('click', function(){ closeBench(); });
$('chestBack').addEventListener('click', function(){ closeChest(); });
$('chestStore').addEventListener('click', function(e){
  var t=e.target;
  while(t && t!==this && !t.getAttribute('data-store')) t=t.parentNode;
  if(t && t!==this) chestTake(parseInt(t.getAttribute('data-store'),10)||0);
});
$('chestBag').addEventListener('click', function(e){
  var t=e.target;
  while(t && t!==this && !t.getAttribute('data-put')) t=t.parentNode;
  if(t && t!==this) chestStore(parseInt(t.getAttribute('data-put'),10)||0);
});
$('benchTip').addEventListener('click', function(){ doInteract(interactTarget()); });

var qbElem=$('quickbar');
if(qbElem){
  qbElem.addEventListener('click', function(e){
    var t=e.target.closest && e.target.closest('[data-qidx]');
    if(!t) return;
    var idx=parseInt(t.getAttribute('data-qidx'),10);
    if(!isNaN(idx)) triggerQuickSlot(idx);
  });
}

$('bagGrid').addEventListener('click', function(e){
  var t=e.target;
  while(t && t!==this && !t.getAttribute('data-slot')) t=t.parentNode;
  if(dragJust){ dragJust=false; return; }
  if(t && t!==this){ bagSel=parseInt(t.getAttribute('data-slot'),10)||0; eqSel=null; renderBag(); }
});
$('bagDetail').addEventListener('click', function(e){
  var t=e.target;
  if(!t || !t.getAttribute) return;
  var act=t.getAttribute('data-act');
  if(act==='unequip' && eqSel){ unequip(eqSel); return; }
  if(act==='respirit' && eqSel==='blade'){ awaken(META.equip.blade, true, true); return; }
  if(act==='respirit' && META.bag[bagSel]){ awaken(META.bag[bagSel].id, false, true); return; }
  var s=META.bag[bagSel];
  if(!act || !s) return;
  if(act==='use') useItem(s.id);
  else if(act==='equip') equipItem(s.id);
  else if(act==='place') placeBench(s.id);
  else if(act==='build') startBuild(s.id);
  else if(act==='drop') dropOne();
  else if(act==='destroy') destroyOne();
});
$('bagRecipes').addEventListener('click', function(e){
  var t=e.target;
  while(t && t!==this && !t.getAttribute('data-recipe')) t=t.parentNode;
  if(t && t!==this) craft(t.getAttribute('data-recipe'));
});
$('benchList').addEventListener('click', function(e){
  var t=e.target;
  while(t && t!==this && !t.getAttribute('data-recipe')) t=t.parentNode;
  if(t && t!==this) craft(t.getAttribute('data-recipe'));
});

// ---- 行囊 v2 / 锻器台 / 器灵 ----
document.addEventListener('click', function(e){
  var t=e.target.closest && e.target.closest('[data-close]');
  if(!t) return;
  var w=t.getAttribute('data-close');
  if(w==='bag') closeBag(); else if(w==='bench') closeBench(); else if(w==='anvil') closeAnvil(); else if(w==='chest') closeChest(); else if(w==='npcModal') closeNpcModal();
});
$('bagTabs').addEventListener('click', function(e){
  var t=e.target.closest && e.target.closest('[data-tab]');
  if(t) setBagTab(t.getAttribute('data-tab'));
});
$('eqGrid').addEventListener('click', function(e){
  if(dragJust){ dragJust=false; return; }
  var t=e.target.closest && e.target.closest('[data-eq]');
  if(!t) return;
  eqSel=t.getAttribute('data-eq'); renderBag();
});
$('eqGrid').addEventListener('dblclick', function(e){
  var t=e.target.closest && e.target.closest('[data-eq]');
  if(t) unequip(t.getAttribute('data-eq'));
});
$('bagGrid').addEventListener('dblclick', function(e){
  var t=e.target.closest && e.target.closest('[data-slot]');
  if(!t) return;
  var s=META.bag[parseInt(t.getAttribute('data-slot'),10)];
  if(s && ITEMS[s.id] && ITEMS[s.id].kind==='gear') equipItem(s.id);
  else if(s && ITEMS[s.id] && ITEMS[s.id].kind==='use') useItem(s.id);
});
$('bag').addEventListener('pointerdown', dragDown);
document.addEventListener('pointermove', dragMove, {passive:false});
document.addEventListener('pointerup', dragUp);
document.addEventListener('pointercancel', function(){ if(drag && drag.el && drag.el.parentNode) drag.el.parentNode.removeChild(drag.el); dragTargets(false); drag=null; });
$('skillPane').addEventListener('click', function(e){
  var t=e.target.closest && e.target.closest('[data-attr],[data-perk],[data-learn],[data-bagup]');
  if(!t) return;
  if(t.hasAttribute('data-attr')) addAttr(t.getAttribute('data-attr'));
  else if(t.hasAttribute('data-bagup')) expandBag();
  else if(t.hasAttribute('data-learn')) addPerk(t.getAttribute('data-learn'));
  else { perkSel=t.getAttribute('data-perk'); renderSkill(); }
});
$('skillPane').addEventListener('dblclick', function(e){
  var t=e.target.closest && e.target.closest('[data-perk]');
  if(t) addPerk(t.getAttribute('data-perk'));
});
$('petPane').addEventListener('click', function(e){
  var t=e.target.closest && e.target.closest('[data-pet]');
  if(t) setPetMode(parseInt(t.getAttribute('data-pet'),10), t.getAttribute('data-mode'));
});
$('anvilList').addEventListener('click', function(e){
  var t=e.target.closest && e.target.closest('[data-recipe]');
  if(t) craft(t.getAttribute('data-recipe'));
});
$('awakenList').addEventListener('click', function(e){
  var t=e.target.closest && e.target.closest('[data-awaken]');
  if(t) awaken(t.getAttribute('data-awaken'), t.hasAttribute('data-hand'), false);
});
$('anvilBack').addEventListener('click', function(){ closeAnvil(); });
$('npcBack').addEventListener('click', function(){ closeNpcModal(); });
$('npcList').addEventListener('click', function(e){
  var t=e.target.closest && e.target.closest('[data-npctrade]');
  if(t) doNpcTrade(t.getAttribute('data-npctrade'));
});
var bm0=$('btnMap'); if(bm0) bm0.addEventListener('click', function(){ if(G.state==='playing') openMap(); });
var fb0=$('forgeBtn'); if(fb0) fb0.addEventListener('click', function(){ openForge(); });
var fb1=$('forgeBtn2'); if(fb1) fb1.addEventListener('click', function(){ openForge(); });
$('forgeBack').addEventListener('click', function(){ closeForge(); });
$('forgeList').addEventListener('click', function(e){
  var t=e.target;
  while(t && t!==this && !t.getAttribute('data-upg')) t=t.parentNode;
  if(t && t!==this) buyUpg(t.getAttribute('data-upg'));
});
$('againBtn').addEventListener('click', function(){ respawn(); });
$('resumeBtn').addEventListener('click', function(){ togglePause(); });
$('restartBtn').addEventListener('click', function(){ toTitle(); });
$('btnPause').addEventListener('click', function(){
  if(G.state==='playing'||G.state==='paused') togglePause();
});
$('btnSound').addEventListener('click', function(){
  SFX.unlock();
  var m=SFX.toggle();
  this.classList.toggle('off', m);
  this.setAttribute('aria-label', m?'打开声音':'关闭声音');
});
document.addEventListener('visibilitychange', function(){
  if(document.hidden){
    saveNow();
    if(G.state==='playing'){
      G.state='paused';
      input.attack=false;
      showOverlay('paused');
    }
  }
});
window.addEventListener('beforeunload', function(){ saveNow(); });
window.addEventListener('resize', function(){ resize(); });
window.addEventListener('orientationchange', function(){ setTimeout(resize, 120); });

// ================= 启动 =================
loadMeta();
loadSlots();
updateSoulUI();
computeMods();
buildWorld();
buildPaper();
P.x=START.x; P.y=START.y;
resize();
P.maxHp=G.mods.maxHp;
P.hp=P.maxHp;
updateTitleStats();
updateSaveLine();
updateStartBtn();
requestAnimationFrame(frame);

