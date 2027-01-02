// 正交相机：地平面压缩，立面沿屏幕竖轴向上。
function sceneZoom(){return clamp(Math.min(W/850,H/585),.87,1.36)}
function worldPoint(x,y){
  const z=sceneZoom();
  return {x:cam.x+W/2+(x-W/2)/z,y:cam.y+H/2+(y-H/2)/(z*PITCH)};
}
function terrainPoint(x,y){
  const z=sceneZoom();
  const wx=cam.x+W/2+(x-W/2)/z,wy=cam.y+H/2+(y-H/2)/(z*PITCH)-groundZ(P.x,P.y);
  let gy=wy;
  for(let i=0;i<6;i++)gy=wy+groundZ(wx,gy);
  return {x:wx,y:gy};
}
function pointerAim(){
  const q=worldPoint(input.mx,input.my+ATTACK_HEIGHT*sceneZoom());
  return Math.atan2(q.y-P.y,q.x-P.x);
}
function uprightAt(x,y,h=0){
  ctx.translate(x,y);
  ctx.scale(1,1/PITCH);
  ctx.translate(0,-h);
}
function inkShape(color,...v){
  ctx.beginPath();ctx.moveTo(v[0],v[1]);
  for(let j=2;j<v.length;j+=2)ctx.lineTo(v[j],v[j+1]);
  ctx.closePath();ctx.fillStyle=color;ctx.fill();
}
function inkOval(x,y,w,h,color){
  ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,TAU);ctx.fillStyle=color;ctx.fill();
}
function bloom(x,y,r,color){
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,color+'00');
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
}
const mountainArt=new Image();
mountainArt.src='assets/mountain.png';
function drawTitleScene(){
  ctx.fillStyle='#0c2129';ctx.fillRect(0,0,W,H);
  if(mountainArt.naturalWidth){
    const ratio=mountainArt.naturalWidth/mountainArt.naturalHeight;
    const h=Math.max(H,W/ratio),w=h*ratio;
    ctx.drawImage(mountainArt,(W-w)*(W/H<.8?.79:.66),(H-h)*.27,w,h);
  }
  drawWeather(true);
}
const motes=Array.from({length:200},()=>[Math.random(),Math.random(),Math.random(),Math.random()]);
function drawWeather(title){
  if(!title)drawConditions();
  const depth=title?'surface':realmId;
  const glow=depth==='ash'||depth==='cave'||depth==='tide';
  const count=Math.min(200,Math.ceil(W*H/(title?7200:12000)));
  if(!title){
    const fog=ctx.createLinearGradient(0,0,0,H);
    fog.addColorStop(0,depth==='ash'?'#671b225e':'#1c435771');
    fog.addColorStop(.28,'#12445300');fog.addColorStop(.74,'#01182900');
    fog.addColorStop(1,'#0518286e');ctx.fillStyle=fog;ctx.fillRect(0,0,W,H);
  }
  if(!title && G.passageAt!=null){
    const k=1-(G.t-G.passageAt)/.62;
    if(k>0){
      ctx.save();ctx.globalAlpha=k*k*.84;
      ctx.fillStyle=REALMS[realmId].glow;ctx.fillRect(0,0,W,H);ctx.restore();
    }
  }
  ctx.save();
  ctx.fillStyle=glow?REALMS[depth].glow:'#f8ffff';
  for(let i=0;i<count;i++){
    const [u,v,s,t]=motes[i],speed=(.35+s)*G.t;
    const x=u*W+speed*(glow?7:-28)+16*Math.sin(t*34+speed*.8)-(title?0:cam.x*(.05+s*.1));
    const y=v*H+speed*(glow?-24:40)-(title?0:cam.y*.08);
    ctx.globalAlpha=(.28+.64*t)*(title?.72:1);
    ctx.beginPath();ctx.ellipse(((x%W)+W)%W,((y%H)+H)%H,.3+s,.6+s*1.65,.56,0,TAU);ctx.fill();
  }
  ctx.restore();
}

// 披风、斗笠、腰封与随步摆动的衣摆。人物和山口来客共用骨架。
function wanderer(color,face,stride,bob,role){
  const hero=!role;
  const coat=hero?({storm:'#162131',gale:'#0a413e',flame:'#752722',frost:'#466385',forge:'#6d412b',moon:'#403263',grove:'#2b6239',horus:'#155361',gearborn:'#5b352b',porcelain:'#30577c'})[currentHero()?.trait]||'#0d1b26':color;
  ctx.save();ctx.scale(face,1);
  for(let i of [-1,1]){
    const x=i*(5+stride);
    inkShape('#16222c',i*4-4,-14,i*4+4,-14,x+2,-3,x+6,-1,x+5,1,x-3,1);
  }
  ctx.translate(0,-bob);
  inkShape(coat,-10,-32,5,-34,11,-26,8,-20,16,-5,6,-9,2,-4,-8,-5,-20,-1,-13,-15);
  inkShape('#07141ba6',-10,-30,0,-17,-6,-7,-17,-3,-12,-15);
  inkShape('#e1edf455',-10,-31,-2,-32,5,-17,0,-21,-12,-6,-5,-22);
  inkShape('#0d151f',-11,-32,-2,-28,-9,-16,-16,-14);
  inkShape('#ebe3c7',-9,-21,9,-22,8,-19,-10,-18);
  inkShape(hero?color:'#e4b160',-8,-21,9,-22,8,-20,-8,-19,-11,-9);
  inkOval(1,-38,8.5,10,'#101821');
  inkShape('#ffd99b',2,-39,9,-39,8,-34,5,-33);
  inkShape('#14212b',3,-37,10,-38,5,-35);
  const lineage=hero?currentHero()?.trait:null;
  if(lineage==='gearborn'||lineage==='porcelain'){
    const enamel=lineage==='gearborn'?'#d59657':'#cee9ed';
    inkShape(enamel,-11,-45,1,-52,13,-45,11,-32,-8,-32);
    inkShape('#0b2432',-4,-42,13,-42,11,-36,-4,-37);
    inkOval(6,-39,3,2,'#82ffda');inkOval(-10,-39,6,6,'#273943');inkOval(-10,-39,3,3,enamel);
    inkShape(enamel,-15,-28,-6,-28,-3,-20,-13,-19);
  }else if(lineage==='horus'){
    inkShape('#275273',-12,-34,-10,-46,1,-51,10,-44,11,-36,-2,-31);
    inkShape('#eab55a',5,-39,17,-38,15,-31,12,-35,4,-35);
    inkOval(5,-42,3,1.8,'#ffedbc');
  }else if(hero&&lineage!=='storm'){
    drawHeaddress(lineage,color);
  }else if(role==='guide'){
    inkShape('#fbf1dc',0,-36,8,-35,5,-19,1,-25);
    inkOval(0,-46,7,5,'#eff2dc');
  }else if(role==='smith'){
    inkShape('#b5452d',-8,-43,9,-42,8,-38,-10,-40,-16,-36);
  }else{
    inkOval(0,-41,21,5,'#07151c');
    inkShape('#182832',-23,-41,-5,-52,1,-55,23,-42,11,-40,-10,-40);
    inkShape('#577076',-23,-41,0,-55,-8,-44,2,-53,-2,-43);
    inkShape('#e5d6ae',-23,-41,-5,-52,1,-55,14,-47,0,-52,-17,-41,16,-43,23,-42,2,-40);
    inkShape('#0b1f27',-10,-43,-6,-47,-8,-43);
  }
  if(hero){
    const s=Math.sin(G.t*6)*4;
    inkShape(lineage==='flame'?'#a5201b':coat,-8,-35,10,-33,7,-27,-8,-29,-22,-25+s,-39,-32+s,-55,-24,-42,-36+s,-27,-33+s);
    inkShape(lineage==='storm'?'#f14526':color,-9,-35,8,-33,3,-30,-11,-32,-27,-29+s,-43,-35+s,-26,-32+s);
    inkShape(color,-8,-31,-27,-20+s,-39,-22+s,-57,-13+s,-41,-25+s,-28,-22+s);
    inkOval(3,-30,2,2,color);
    drawWornGear(lineage);
  }else if(role==='merchant'){
    inkShape('#67422b',-17,-35,-8,-34,-10,-13,-18,-15);
    inkShape('#deb76b',-20,-34,-8,-36,-7,-32,-20,-31);
  }
  ctx.restore();
}
function renderPlayer(){
  const form=activeForm();
  const flying=cloudLift(P.x,P.y),lift=passageLift()+flying;
  if(flying){
    ctx.save();
    ctx.globalAlpha=flying/16;
    inkOval(P.x,P.y,27,10,'#e4fafbcc');
    inkOval(P.x-10,P.y-5,14,9,'#f9fff9');
    inkOval(P.x+9,P.y-6,11,7,'#d8f4fe');
    ctx.restore();
  }
  if(lift<0){
    ctx.beginPath();ctx.rect(P.x-220,P.y-400,440,404);ctx.clip();
  }
  ctx.translate(0,-lift/PITCH);
  const h=heroTrait(), color=h?.color||'#ffe0a6',face=Math.cos(P.aim)<0?-1:1;
  const step=flying?0:Math.min(1,hyp(P.vx,P.vy)/120);
  if(P.dashT>0){
    for(let n=3;n>=1;n--){
      ctx.save();ctx.globalAlpha=.32/n;
      uprightAt(P.x-P.dvx*n*.027,P.y-P.dvy*n*.027);
      if(form)drawForm(form);else wanderer(color,face,3,2);ctx.restore();
    }
  }
  const behind=Math.sin(P.ultT>0?P.ultA:P.swing?P.swing.angle:P.aim)<-.2;
  function blade(){ctx.save();ctx.translate(face*6,-ATTACK_HEIGHT/PITCH);drawBlade();ctx.restore()}
  const attacking=!form&&(P.swing||P.ultT>0||P.charge||P.focus!=null||input.attack||P.swingCd>.18);
  if(attacking&&behind)blade();
  ctx.save();
  uprightAt(P.x,P.y);
  ctx.globalAlpha=.44;bloom(0,-16,48,color);
  ctx.globalAlpha=P.invuln>0?.62+.34*Math.abs(Math.sin(G.t*18)):1;
  if(G.companion?.mount){drawMount(G.companion,face,step);ctx.translate(0,-17)}
  if(form)drawForm(form);
  else{
    const bob=Math.abs(Math.cos(G.t*16))*step*3+Math.sin(G.t*3)*.9;
    if(!attacking)carryWeapon(face,bob,true);
    wanderer(color,face,Math.sin(G.t*16)*step*4,bob);
    if(!attacking)carryWeapon(face,bob,false);
  }
  ctx.restore();
  if(attacking&&!behind)blade();
  drawYuzuShield();
}
function pilgrim(n,i){
  ctx.save();uprightAt(n.x,n.y);
  const sway=n.walking?Math.sin(n.stepT||0):0;
  wanderer(n.col,n.face||1,4*sway,Math.abs(sway)*2+Math.sin(G.t*2+i),n.id);
  if(n.home?.job&&n.home.workTarget&&!n.walking)drawWorkTool(n);
  ctx.restore();
}

function lantern(x,y){
  ctx.save();ctx.translate(x,y);ctx.rotate(Math.sin(G.t*1.7+x)*.06);
  ctx.fillStyle='#282024';ctx.fillRect(-.8,0,1.6,48);
  ctx.fillStyle='#bb3426';ctx.fillRect(-2,32,4,14);
  bloom(0,23,36+2*Math.sin(G.t*4),'#ff9042');
  inkOval(0,23,9,12,'#c2321c');inkOval(0,23,6,11,'#f57424');inkOval(0,23,3,10,'#ffd778');
  ctx.fillStyle='#44242a';ctx.fillRect(-6,10,12,3);ctx.fillRect(-6,33,12,3);ctx.restore();
}
function conifer(x,y,r,seed,snow){
  ctx.save();ctx.translate(x,y);ctx.scale(r/30,r/30);
  // 积雪与背光的松针分层，地面投影统一在 drawSunShadows 绘制。
  inkShape('#18262d',-13,4,-6,-17,-4,-99,3,-97,6,-14,15,4,2,0,-3,5);
  for(let i=0;i<6;i++){
    const v=-18-i*16,b=53-i*6.4,off=Math.sin(seed*14+i*69)*6;
    for(let sign of [-1,1]){
      const n=b*sign;
      inkShape(i%2?'#102830':'#172e37',off,v-37,n*.75,v-9,n,v-5,n*.75,v-4,n*.84,v+1,n*.43,v-1,n*.48,v+4,off-sign*6,v-2);
      inkShape(sign===-1?'#385a5e':'#24444a',off,v-32,n*.63,v-14,n,v-7,n*.51,v-9,n*.63,v-5,n*.24,v-10,off,v-6);
      for(let l=1;l<=9;l++){
        const u=(.1+l*.085), h0=v-20+u*18, h1=h0+3+Math.sin(seed*31+l*27+i)*6;
        inkShape(l%3?'#1a3540':'#24424b',n*u-4,h0-7,n*u+4,h0-7,n*u+sign*6,h1);
      }
      if(snow)inkShape('#c4d6d4',off,v-35,n*.57,v-16,n,v-7,n*.7,v-9,n*.35,v-12,n*.56,v-10,off,v-20);
    }
  }
  ctx.restore();
}
function drawRelief(w){
  if(w.strata)return drawStrata(w);
  if(w.ridge){drawRidge(w);return}
  const k=w.k,p=obCenter(w), r=w.r;
  if(k==='pine'||k==='snowpine'){
    uprightAt(p.x,p.y);
    conifer(0,0,r,w.seed,k==='snowpine'||realmId==='sky');return;
  }
  if(k==='deadtree'||k==='bamboo'||k==='grove'){
    uprightAt(p.x,p.y);
    const dead=k==='deadtree';
    for(let j=-2;j<=2;j++){
      const x=j*r*.45, a=x*1.6, y=-(dead?56:79)-sj(w,j)*38;
      inkShape(dead?'#312833':'#193d3e',dead?-5:x-2,0,a-2,y,a+2,y,dead?5:x+2,0);
      for(let l=0;l<4;l++){
        const side=(j+l)%2?1:-1,yy=y+l*16,xx=lerp(a,x,l*.14);
        inkShape(dead?'#312833':'#2b5551',xx-2,yy+14,xx+side*22,yy-5,xx+1,yy+9);
        if(!dead)inkShape('#194347',xx+side*14,yy,xx+side*34,yy+10,xx+side*25,yy+1,xx+side*35,yy-9);
      }
    }
    return;
  }
  if(['boulder','basalt','mudrock','reef','drift'].includes(k)){
    const magma=k==='basalt',ice=k==='drift';
    uprightAt(p.x,p.y);
    ctx.scale(r/36,r/36);
    inkShape(ice?'#91b2c2':'#132834',-37,-14,-22,-40,2,-54,27,-37,36,-5,20,11,-10,14,-31,6);
    inkShape(ice?'#c1d1d9':'#2b424a',-35,-14,-21,-40,-1,-52,3,-32,-8,9,-26,4);
    inkShape(ice?'#e8f5ff':magma?'#904038':'#617676',-35,-16,-22,-42,0,-55,27,-37,8,-34,-12,-22,-13,-30);
    inkShape(magma?'#fa7940':'#b5caca',-26,-35,-22,-43,1,-55,11,-47,-3,-49);
    inkShape(magma?'#ff8846':'#41575e',16,-29,22,-20,12,-13,12,1,8,-11,18,-20);
    if(magma){ctx.globalAlpha*=.4;bloom(14,-14,28,'#ff8e42')}
    return;
  }
  if(['obsid','iceblk','pillar','shards'].includes(k)){
    // 小块晶岩挤在同一条岩床上，外沿和碰撞范围一致，峰顶高度各不相同。
    const ice=k==='iceblk',dark=k==='obsid';
    const face=ice?'#6bb4c3':dark?'#443762':'#405865';
    const light=ice?'#d4fafb':dark?'#bea5eb':'#91aca8';
    const size=k==='pillar'?86:ice?58:37;
    const n=Math.max(3,Math.ceil(w.w/24)),span=w.w/n;
    uprightAt(p.x,w.y+w.h);
    inkOval(0,-6,w.w*.52,12,'#172935');
    for(let j=0;j<n;j++){
      const x=-w.w/2+j*span,y=-sj(w,j+18)*7;
      const top=-w.h*.4-size*(.46+.54*sj(w,j)),peak=x+span*sj(w,j+8);
      inkShape('#16293b',x-4,y-5,x,top*.74,peak,top,x+span,top*.78,x+span+3,y-6,x+span*.5,y+2);
      inkShape(face,x-2,y-5,x,top*.74,peak,top,peak+5,top*.58,x+span*.45,y-1);
      inkShape(light,x,top*.74,peak,top,x+span,top*.78,peak+3,top*.66);
      inkShape(light,x+2,top*.67,x+span*.33,top*.4,x+3,top*.26,x+span*.16,top*.4);
    }
    return;
  }
  if(k==='cavewall'||k==='cliff'||k==='mound'){
    drawOutcrop(w);return;
  }
  if(k==='log'||k==='sunk'){
    ctx.translate(p.x,p.y);
    if(w.h>w.w)ctx.rotate(Math.PI/2);
    const a=Math.max(w.w,w.h)/2,b=Math.min(w.w,w.h)/2;
    ctx.rotate((sj(w,1)-.5)*.09);
    inkShape('#213536',-a,0,-a+8,-b,a*.25,-b*.9,a-4,-b,a,4,a-10,b,-a*.5,b*.87,-a+6,b);
    inkShape('#674635',-a,0,-a+8,-b,a-7,-b*.76,a-4,5,0,b*.43,-a+7,6);
    inkShape('#a1774b',-a+3,-2,-a+9,-b,-13,-b,-28,-b*2,-6,-b,a-7,-b*.7,3,-4);
    inkOval(a-6,0,7,b*.86,'#c3945f');inkOval(a-6,0,4,b*.56,'#6f4530');
    for(let i=1;i<7;i++)inkOval(-a+i*a/4,-b+sj(w,i)*6,9,4,i%2?'#5b7853':'#7e9767');
    return;
  }
  if(w.shape==='r'){
    const h=wallHeight[k]||16;
    const b=w.y+w.h;
    ctx.fillStyle=k==='iceblk'?'#608ca2':'#1c3039';ctx.fillRect(w.x,b-h/PITCH,w.w,h/PITCH);
    for(let j=2;j<w.w;j+=14){
      ctx.fillStyle=j%3?'#81919348':'#05151d66';ctx.fillRect(w.x+j,b-h/PITCH,5,h/PITCH);
    }
    ctx.translate(0,-h/PITCH);drawObstacle(w);
    ctx.fillStyle='#d3e5de99';ctx.fillRect(w.x,b-4,w.w,4);
    if(k==='lantern'){uprightAt(p.x,p.y,42);lantern(0,0)}
    return;
  }
  ctx.translate(p.x,p.y-7);ctx.scale(1,1.38);ctx.translate(-p.x,-p.y);drawObstacle(w);
}

function danger(e){
  if(e.rush){
    const rush=e.rush,d=rush.left,r=e.r;
    ctx.save();ctx.translate(e.x,e.y-groundZ(e.x,e.y));ctx.rotate(rush.angle);
    if(rush.wind>0){
      inkShape('#d7463065',0,-r,d,-r,d,r,0,r);
      inkShape('#ffe5ad',0,-1,d-20,-1,d-24,-13,d,0,d-24,13,d-20,1,0,1);
    }else inkShape('#ffe4aa99',0,-r,-120,0,0,r);
    ctx.restore();
  }
  if(e.pattern)drawBossPattern(e);
  if(e.marks)for(const m of e.marks){
    const color=m.kind==='poison'?'#beef65':m.kind==='eye'?'#e4a0ff':'#ff6137';
    terrainCircle(m.x,m.y,m.r);
    ctx.fillStyle='#7f20185e';ctx.fill();
    ctx.strokeStyle=color;ctx.lineWidth=3;ctx.stroke();
    terrainCircle(m.x,m.y,m.r*(1-m.left/m.delay));
    ctx.fillStyle=color+'59';ctx.fill();
  }
  const charge=e.mode==='wind'||e.mode==='crouch'||e.cast;

  if(!charge&&e.mode!=='leap')return;
  ctx.save();
  ctx.globalAlpha=.65+.2*Math.sin(G.t*21);
  if(e.cast||e.mode==='crouch'||e.mode==='leap'){
    const a=e.cast||{x:e.tx,y:e.ty,r:e.landRadius||120};
    terrainCircle(a.x,a.y,a.r);
    ctx.fillStyle='#ce331d52';ctx.fill();
    ctx.strokeStyle='#f73f24';ctx.lineWidth=3;ctx.stroke();
  }else{
    ctx.translate(e.x,e.y-groundZ(e.x,e.y));ctx.rotate(e.dashAngle??Math.atan2(P.y-e.y,P.x-e.x));
    const r=e.r,d=e.type==='boss'?hyp(e.dvx,e.dvy)*e.dashT:(e.chargeLength||205);
    inkShape('#ce291b61',0,-r,d,-r,d,r,0,r);
    inkShape('#fef2b2',0,-1,d,-1,d-18,-11,d+5,0,d-18,11,d,1,0,1);
  }
  ctx.restore();
}
// 同一套攻击时钟驱动蓄势、发射和收势。兽类压低身形，翼类升空，重型首领抡起双臂。
function bossGesture(e,pose,side){
  const r=e.r,k=Math.min(1,pose),s=side<0?-1:1;
  switch(e.bk){
    case 'wolfking':case 'flame':case 'sunhart':case 'mandrill':
      ctx.translate(-s*r*.42*k,r*.2*k);ctx.rotate(-s*.21*k);ctx.scale(1+.2*k,1-.24*k);break;
    case 'stormbird':case 'bloodbat':case 'whale':
      ctx.translate(-s*r*.2*k,-r*.8*k);ctx.rotate(s*k*.34);ctx.scale(1-.14*k,1+.17*k);break;
    case 'jiao':case 'jormungandr':case 'cthulhu':
      ctx.translate(Math.sin(e.t*7)*r*k*.36,-r*.48*k);ctx.rotate(Math.sin(e.t*5)*.36*k);break;
    case 'giant':case 'kiln':case 'asura_king':
      for(let j=0;j<(e.bk==='asura_king'?3:1);j++)for(let sign of [-1,1]){
        ctx.save();ctx.rotate(sign*(.35+j*.6-k*1.3));
        inkShape('#2a2326',sign*r*.35,-5,sign*r*1.48,-13,sign*r*1.4,11,sign*r*.55,10);
        inkOval(sign*r*1.45,0,r*.35,r*.32,BOSS_SHOTS[e.bk].color);
        ctx.restore();
      }
      ctx.translate(-s*r*.21*k,-r*.28*k);ctx.rotate(s*.14*k);break;
    case 'clocklord':case 'lotus':
      ctx.rotate(k*(e.bk==='lotus'?-.7:1.1));ctx.scale(1+k*.13,1+k*.13);break;
    default:
      ctx.translate(0,-r*.43*k);ctx.rotate(s*.28*k);ctx.scale(1+.16*k,1+.1*k);
  }
}
function beastSprite(e,i){
  const wind=e.mode==='wind'||e.cast||e.rush?.wind>0, hit=Math.max(0,e.flash||0),r=e.r;
  ctx.save();
  if(e.raid&&e.raid===activeRaid()){
    ctx.beginPath();ctx.arc(e.x,e.y,r+8,0,TAU);
    ctx.strokeStyle='#ffdc77';ctx.lineWidth=2.6;ctx.stroke();
  }
  uprightAt(e.x,e.y,r*.51+Math.sin(e.t*6)*1.1);
  if(wind){ctx.translate(Math.sin(e.t*58)*1.5,r*.13);ctx.scale(1.12,.81)}
  const boss=e.type==='boss';
  const pulse=e.pattern?Math.max(0,Math.sin(e.pattern.time*Math.PI/e.pattern.end)):0;
  const kick=(e.recoil||0)/.23,pose=(pulse*.8+kick)*(boss?1:.21);
  if(pose){
    const angle=e.face??0,side=Math.cos(angle);
    if(boss)bossGesture(e,pose,side);
    else{
      ctx.translate(-side*pose*r*.3,-pose*r*.28);
      ctx.rotate(pose*.19*side);
      ctx.scale(1+pose*.14,1-pose*.09);
    }
  }
  if(hit){ctx.scale(1+hit,1-hit)}
  if(e.mode==='dash')ctx.transform(1,0,-Math.sign(e.dvx||0)*.28,1,0,0);
  ctx.translate(-e.x,-e.y);
  if(e.conceal&&G.power?.id!=='horus'){
    ctx.globalAlpha*=1-(inSight(e)?.28:.93)*e.conceal;
    drawCreature(e);
    // 小怪伏下时只有一线偶尔闪烁的眼光，不显示名字和血条。
    ctx.globalAlpha=e.conceal*(.22+.46*Math.pow(Math.max(0,Math.sin(e.t*4)),6));
    const side=Math.cos(e.face)>=0?1:-1;
    for(const offset of [-3,3])inkOval(e.x+side*r*.42+offset,e.y-3,1.3,.85,'#fff0ab');
  }else drawEnemies(i);
  if(e.frozen>0){
    ctx.save();ctx.translate(e.x,e.y);
    inkShape('#94e5ff94',-r*1.2,r, -r*1.12,-r*.5, 0,-r*1.54, r*1.13,-r*.4,r*1.18,r);
    inkShape('#e8fbffcc',-r,-r*.35,-r*.1,-r*1.31,-r*.58,r*.32);ctx.restore();
  }
  if(e.carried&&!e.conceal){
    ctx.save();ctx.translate(e.x,e.y+r*.62);ctx.rotate(e.face||0);ctx.scale(.64,.64);
    if(e.carried==='bomb')ctx.drawImage(itemPicture('bomb').tile,0,-10,24,24);
    else drawWeaponShape(ITEMS[e.carried].wtype,39,e.carried);
    ctx.restore();
  }
  if(hit){
    ctx.translate(e.x,e.y);ctx.rotate(e.seed||0);ctx.globalAlpha=Math.min(hit*8,1);
    inkShape('#fff6b2',-r*1.6,0,-3,-2,0,-r*.6,3,-2,r*1.6,0,3,2,0,r*.8,-3,2);
  }
  ctx.restore();
}
// 先绘制接触阴影和技能落点，再按脚下的地面深度统一排序。遮住玩家时淡化前景。
function drawMountain(){
  const sw=W,sh=H,cx=cam.x,cy=cam.y,z=sceneZoom();
  const spellPoint=GROUND_ARTS[META.equip.blade]?fieldTarget():null;
  const ghost=buildMode?terrainPoint(input.mx,input.my):null;
  ctx.save();
  // 沿用地图函数的视口裁剪约定，仅在绘制地面期间换成可见的世界范围。
  try{
    W=sw/z;H=sh/(z*PITCH);
    cam.x=cx+(sw-W)/2;cam.y=cy+(sh-H)/2-groundZ(P.x,P.y);
    ctx.scale(z,z*PITCH);ctx.translate(-cam.x,-cam.y);
    drawGroundWorld();drawDecals();
    for(const b of builds)if(BUILDS[b.type]?.floor&&visible(b.x,b.y)&&canSee(b.x,b.y)){
      ctx.save();ctx.translate(0,-groundZ(b.x,b.y));drawBuildBody(b,1);ctx.restore();
    }
    if(ghost)drawSiteGrid();
    if(realmId==='cave'||realmId==='tide'){
      const g=ctx.createRadialGradient(P.x,P.y,65,P.x,P.y,Math.max(W,H)*(realmId==='cave'?.48:.66));
      g.addColorStop(0,realmId==='cave'?'#9cf4df20':'#89edff20');
      g.addColorStop(1,realmId==='cave'?'#070c1ee8':'#06214c80');
      ctx.fillStyle=g;ctx.fillRect(cam.x,cam.y,W,H);
    }
    const queue=[],field=shadowField(),sun=field.sun;
    function visible(x,y,w=100,h=210){
      return x>cam.x-w&&x<cam.x+W+w&&y>cam.y-w&&y<cam.y+H+h;
    }
    function prop(x,y,r,paint,fade=0,depth=y,height=0,conceal=0){
      if(!visible(x,y,Math.max(90,r),Math.max(225,fade)))return;
      const elevation=groundZ(x,y);
      queue.push({x,y,r,paint,fade,depth,elevation});
      if(conceal>=1)return;
      ctx.save();
      ctx.translate(0,-elevation);ctx.globalAlpha*=1-conceal;
      if(height&&sun&&!overCloud(x,y)){
        ctx.save();
        ctx.globalAlpha*=sun.strength;
        ctx.translate(x,y);
        ctx.rotate(Math.atan2(sun.dy,sun.dx));
        const len=sun.length*height;
        inkOval(len*.48,0,len*.55+r*.41,r*.65,'#0c233b50');
        ctx.restore();
      }
      inkOval(x+r*.19,y+2,r*1.13,r*.68,'#051d2b28');
      inkOval(x,y,r*.75,r*.42,'#08192236');
      ctx.restore();
    }
    if(yuzuHere()&&canSee(YUZU_HOME.kidX,YUZU_HOME.kidY)&&(!yuzuAway()||yuzuLeaping()))prop(YUZU_HOME.kidX,YUZU_HOME.kidY,12,drawYuzu);
    drawSunShadows(field);
    drawStrike();
    for(const c of chests)if(c.seal&&visible(c.x,c.y,640,660))drawSeals(c);
    drawHazards();drawLandmarks();drawBuildLights();drawRings();
    drawBlindSpots();
    walls.forEach((w,i)=>{
      const c=obCenter(w),b=obBox(w);
      if(!visible(c.x,c.y,Math.max(100,b.w/2,b.h/2),b.h/2+225))return;
      const near=obNear(w,P.x,P.y);
      if(!canSee(lerp(near.x,P.x,.001),lerp(near.y,P.y,.001)))return;
      prop(c.x,c.y,w.solidSeal?Math.max(b.w,b.h)/2:b.w/2,()=>drawWalls(i),w.shape==='c'?230:b.h*.5+145,c.y+b.h*.24+(w.door?1:0));
    });
    nodes.forEach((n,i)=>visible(n.x,n.y)&&!oreCovered(n)&&canSee(n.x,n.y)&&prop(n.x,n.y,14,()=>{uprightAt(n.x,n.y,0);ctx.translate(-n.x,-n.y);drawNodes(i)},0,n.y,n.r*1.3));
    chests.forEach((c,i)=>visible(c.x,c.y)&&canSee(c.x,c.y)&&prop(c.x,c.y,23,()=>{uprightAt(c.x,c.y,c.compact?9:15);if(c.compact)ctx.scale(.71,.71);ctx.translate(-c.x,-c.y);drawChests(i)},0,c.y,22));
    builds.forEach(b=>{
      if(BUILDS[b.type]?.floor||!visible(b.x,b.y))return;
      const radius=b.type==='lodge'?64:BUILDS[b.type]?.block?BUILDS[b.type].size*.5:0;
      const ratio=radius?Math.min(1,(radius+1)/(Math.max(Math.abs(P.x-b.x),Math.abs(P.y-b.y))||1)):0;
      if(canSee(lerp(b.x,P.x,ratio),lerp(b.y,P.y,ratio)))prop(b.x,b.y,23,()=>drawBuildBody(b,1),65);
    });
    for(const n of [...travelers(),...(G.escorts||[])]){
      if(visible(n.x,n.y)&&canSee(n.x,n.y))prop(n.x,n.y,18,()=>pilgrim(n,2),0,n.y,45);
    }
    const guest=vaultGuest();
    if(guest&&canSee(guest.x,guest.y))prop(guest.x,guest.y,18,()=>pilgrim(guest,3),0,guest.y,45);
    NPCS.forEach((n,i)=>residentHere(n)&&visible(n.x,n.y)&&canSee(n.x,n.y)&&prop(n.x,n.y,18,()=>pilgrim(n,i),0,n.y,45));
    enemies.forEach((e,i)=>{
      if(e.dead||!canSee(e.x,e.y))return;
      danger(e);
      prop(e.x,e.y,e.r,()=>beastSprite(e,i),0,e.y,e.r*1.6,e.conceal);
    });
    const pet=G.companion;
    if(pet&&!pet.mount&&canSee(pet.x,pet.y))prop(pet.x,pet.y,14,()=>drawCompanion(pet),0,pet.y,20);
    drawBombs();drawFormEffects();drawArts(spellPoint);drawPower();
    prop(P.x,P.y,17,()=>{if(G.power?.id==='moon')ctx.globalAlpha*=.48;renderPlayer()},0,P.y,43);
    queue.sort((a,b)=>a.depth-b.depth);
    for(const obj of queue){
      ctx.save();
      if(obj.fade&&Math.abs(P.x-obj.x)<obj.r*1.55+12&&P.y<obj.depth&&P.y>obj.y-obj.fade)ctx.globalAlpha=.32;
      ctx.translate(0,-obj.elevation);obj.paint();ctx.restore();
    }
    drawDrops();
    ctx.save();ctx.translate(0,-ATTACK_HEIGHT/PITCH);
    drawBullets();drawSlashes();drawBolts();drawParticles();
    ctx.restore();drawTexts();
    if(ghost){ctx.save();drawBuildGhost(ghost);ctx.restore()}
  }finally{
    W=sw;H=sh;cam.x=cx;cam.y=cy;
    ctx.restore();
  }
}

// 碎石、雪痕、落叶与发光矿屑按山块种子烘焙。只保留近处的纹理，避免远行时显存随地图增长。
const groundTiles=new Map();
function drawTerrainInk(ch){
  const x=ch.cx*CHUNK, y=ch.cy*CHUNK;
  if(x>cam.x+W||x+CHUNK<cam.x||y>cam.y+H||y+CHUNK<cam.y)return;
  const key=realmId+':'+SEED+':'+ch.cx+','+ch.cy;
  let tile=groundTiles.get(key);
  if(!tile){
    if(groundTiles.size>=18)groundTiles.delete(groundTiles.keys().next().value);
    tile=document.createElement('canvas');
    tile.width=CHUNK; tile.height=CHUNK;
    const g=tile.getContext('2d');
    const [ink,light,accent]={
      surface:['#203844','#effbf5','#ae321a'],sky:['#3b6894','#fffaec','#bc7725'],
      cave:['#10243a','#97c6d5','#8bf4ce'],ash:['#301820','#f0b175','#ff4916'],
      tide:['#113355','#b9ece7','#ff9774']
    }[realmId];
    let index=246;
    const roll=()=>crand(ch.cx,ch.cy,index++);
    function brush(u,v,w,h,color,alpha){
      g.fillStyle=color;g.globalAlpha=alpha;
      g.beginPath();
      for(let l=0;l<20;l++){
        const a=TAU*l/20;
        g.lineTo(u+Math.cos(a)*w*(.52+roll()*.48),v+Math.sin(a)*h*(.56+roll()*.44));
      }
      g.closePath();g.fill();
    }
    for(let j=0;j<78;j++){
      const u=roll()*CHUNK,v=roll()*CHUNK, w=15+roll()*77,h=8+roll()*46;
      const c=roll()<.6?light:ink;
      brush(u,v,w,h,c,.074);
      brush(u-5,v-4,w*.82,h*.66,c,.058);
      for(let k=0;k<4;k++)brush(u+(roll()-.5)*w*2,v+(roll()-.5)*h*3,w*.36,4,c,.13);
    }
    for(let j=0;j<100;j++){
      const u=roll()*CHUNK,v=roll()*CHUNK, r=roll();
      for(let k=0;k<5;k++){
        const xx=u+roll()*32, yy=v+roll()*33,s=roll()*5+1;
        brush(xx,yy+2,s*1.6,s,ink,.21);
        brush(xx,yy,s*1.6,s,r<.2?accent:r<.4?ink:light,r<.2?.75:.45);
      }
      if(r>.76){
        for(let l=0;l<7;l++){
          const xx=u+l*2, py=v;
          g.strokeStyle=l%2?ink:light;g.globalAlpha=.48;g.lineWidth=1.6;
          g.beginPath();g.moveTo(xx,py);g.lineTo(xx+(l-4)*2,py-8-roll()*17);g.stroke();
        }
      }
    }
    groundTiles.set(key,tile);
  }
  ctx.drawImage(tile,x,y);
}

function terrainCircle(x,y,r){
  ctx.beginPath();
  // 将危险范围沿地面投影，脚下的落点与伤害判定一致。
  for(let i=0;i<48;i++){
    const a=i*TAU/48,u=x+r*Math.cos(a),v=y+r*Math.sin(a);
    ctx.lineTo(u,v-groundZ(u,v));
  }
  ctx.closePath();
}

// 头冠、衣甲和挂饰分层绘制，人物化形时由妖物模型整体替换。
function drawHeaddress(id,c){
  const gold='#f5c074',ice='#defbff';
  if(id==='gale'){
    inkShape('#1a4445',-5,-42,-24,-54,-33,-39,-19,-48,-7,-37);
    inkShape(c,-11,-40,-24,-47,-16,-46,-31,-59,-5,-46,11,-42);
  }else if(id==='flame'){
    for(const n of [-1,1])inkShape('#b52e21',n*4,-40,n*16,-50,n*11,-61,n*9,-52,0,-47);
    inkShape(gold,-10,-41,-2,-45,1,-57,6,-45,11,-41);
  }else if(id==='frost'){
    for(let i=-1;i<=1;i++)inkShape(ice,i*8-5,-39,i*13,-56+Math.abs(i)*4,i*8+4,-41);
    inkShape(c,-9,-42,13,-42,1,-37);
  }else if(id==='moon'){
    inkShape('#251f45',-16,-31,-12,-51,0,-57,15,-40,1,-42,-7,-28);
    inkOval(-5,-45,8,8,gold);inkOval(-2,-48,7,7,'#251f45');
  }else if(id==='forge'){
    inkShape('#655e53',-11,-33,-14,-46,-2,-53,12,-47,14,-39,0,-42);
    inkShape(gold,-13,-42,-2,-51,14,-43,14,-39,-2,-46);
    inkOval(-8,-39,5,5,'#ce7838');
  }else if(id==='grove'){
    for(let i=0;i<5;i++)inkShape(i%2?c:'#599f5c',-9+i*4,-39,-20+i*8,-49-i%2*7,-3+i*4,-41);
    inkOval(-6,-42,4,4,'#f8b4a3');
  }
}
function drawWornGear(id){
  const eq=META.equip,metal={robe_cloth:'#ceb89a',robe_vine:'#8ca755',armor_bronze:'#d5874f',
    armor_meteor:'#5d7091',armor_jade:'#42dba8',mail:'#8297ad',veil:'#87cfcc',armor_frost_core:'#87cdf6'};
  if(id==='gearborn'){
    inkShape('#d9a466',-9,-47,-8,-60,-5,-60,-5,-47,5,-47,6,-58,9,-58,9,-46);
    inkOval(-7,-60,3,3,'#ff9049');
  }
  if(id==='porcelain')for(const s of [-1,1])inkShape('#dcfbff',s*11,-46,s*21,-57,s*16,-38,s*10,-33);
  if(id==='horus')inkOval(-1,-54,7,7,'#f0b64f');
  if(eq.armor){
    const c=metal[eq.armor]||'#dbc492';
    inkShape(c,-13,-30,-3,-27,0,-23,8,-29,11,-17,0,-11,-10,-17);
    inkShape('#153144aa',-9,-24,1,-18,9,-23,9,-19,1,-15);
    for(const s of [-1,1])inkShape(c,s*5,-31,s*15,-32,s*19,-24,s*9,-25);
  }
  if(eq.guard)inkShape('#f1bd69',10,-24,16,-21,14,-13,8,-17);
  if(eq.grip)inkShape('#e95c43',-7,-19,-6,-7,-12,-4,-9,-20);
  ACCESSORY_SLOTS.map(slot=>eq[slot]).filter(Boolean).forEach((key,i)=>{
    const x=-10+i*7,y=-18+Math.sin(5*G.t+i)*1.5;
    const c=ITEMS[key]?.tint||['#7ef9f7','#ffad69','#f1c5fa','#a2f590'][key.length%4];
    inkShape('#362535',x-4,y,x,y-4,x+4,y,x,y+7);
    inkShape(c,x-3,y,x,y-3,x+3,y,x,y+5);
    if(ITEMS[key]?.owner)inkOval(0,-39,2,2,c);
  });
}
function carryWeapon(face,bob,behind){
  const type=G.mods.wtype||'blade',back=['bow','axe','pick','hammer'].includes(type);
  if(behind!==back)return;
  ctx.save();ctx.scale(face,1);ctx.translate(0,-bob);
  if(back){ctx.translate(-4,-6);ctx.rotate(-2.05)}
  else if(type==='tome'||type==='blink'){
    ctx.translate(18,-30+Math.sin(G.t*4)*4);ctx.rotate(type==='blink'?-1.24:-.24);
  }else if(type==='spear'||type==='glaive'){ctx.translate(17,-12);ctx.rotate(-1.43)}
  else{ctx.translate(7,-16);ctx.rotate(2.83)}
  ctx.scale(.66,.66);
  drawWeaponShape(type,type==='blade'?54:78,META.equip.blade);
  ctx.restore();
}
