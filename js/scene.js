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
  const id=hero?currentHero()?.trait:null,metal=id==='gearborn'||id==='porcelain';
  const dark='#08161e',silk=hero?(id==='frost'?'#ccebf0':'#a12316'):'#70604a';
  const rim=metal?(id==='porcelain'?'#ccedea':'#e6ae67'):role==='guide'?'#e5e2d5':hero?'#768e91':color;
  const s=Math.sin(G.t*4)*3+stride;
  ctx.save();ctx.scale(face,1);
  if(!hero)ctx.scale(.91,.91);
  for(const side of [-1,1]){
    const x=side*(5+stride);
    inkShape(dark,side*3-4,-26,side*3+4,-26,x+3,-4,x+8,-2,x+6,0,x-4,0,x-3,-8);
    inkShape('#443c35',x-3,-12,x+3,-14,x+3,-11,x-3,-10);
  }
  ctx.translate(0,-bob);
  // 背披以肩为支点，腰下的散摆随步幅展开。上身轻微前俯。
  mass(ctx,dark,0,-52,-11,-48,[-12,-27,-28-s,-10],-20,-13,-27,-6,-13,-10,-18,-3,3,-13,8,-29);
  mass(ctx,coat,-6,-49,[-11,-23,-26-s,-12],-16,-15,-18,-9,-3,-16,1,-41);
  mass(ctx,'#afc6bc37',-8,-47,[-12,-24,-22,-16],-11,-23,-8,-20,-3,-36);
  inkShape(dark,-4,-52,11,-48,10,-39,6,-31,16,-12,7,-16,6,-10,-1,-14,-10,-9,-6,-31,-13,-45);
  inkShape(coat,-9,-47,1,-52,10,-47,6,-33,0,-31,-7,-36);
  inkShape('#d9ceb1ad',-2,-50,7,-47,3,-38,2,-43);
  inkShape(coat,-3,-30,5,-30,9,-18,5,-20,3,-13,1,-22,-4,-15);
  for(let i=0;i<4;i++)inkShape('#71868740',i*3-6,-30,i*4-10,-14-i%2*5,i*3-4,-24);
  inkShape('#67352a',-8,-34,7,-35,8,-30,-8,-29);
  inkShape('#d4ad6a',-7,-34,7,-35,3,-33,-7,-32);
  inkShape(dark,-12,-46,-5,-43,-9,-29,-2,-27,-8,-23,-16,-26);
  inkShape(coat,-12,-46,-6,-44,-12,-29,-14,-27);
  inkShape(rim,-12,-46,-5,-49,-9,-46,-14,-39);
  inkShape(dark,8,-46,12,-45,16,-31,11,-25,7,-26,10,-32);
  inkShape('#ab8460',12,-30,15,-31,14,-26,10,-25);
  if(role==='merchant'||role==='smith'){
    inkShape('#553225',-16,-49,-8,-44,-11,-26,-19,-28);
    inkShape('#cf9859',-18,-46,-9,-42,-10,-40,-19,-44);
  }
  ctx.save();ctx.translate(1,-15);
  inkShape(dark,-7,-35,-7,-46,-1,-50,6,-49,8,-43,7,-34,0,-32);
  inkShape('#c6936d',3,-43,8,-42,9,-38,7,-38,6,-34,2,-35);
  inkShape(dark,-3,-41,9,-41,6,-39,2,-39,1,-35,-8,-31);
  if(metal){
    const bronze=id==='gearborn'?'#975e35':'#638a97';
    inkShape(bronze,-8,-34,-10,-45,-4,-51,3,-51,10,-45,8,-34,5,-31,1,-36);
    inkShape(rim,-10,-45,-4,-52,4,-51,10,-45,-1,-49,-4,-42);
    inkShape(dark,-2,-44,10,-43,9,-39,4,-40,6,-34,3,-35);
    inkShape('#9dfaff',2,-42,9,-42,5,-40);
    inkShape('#352c28',-7,-42,-2,-39,1,-32,-7,-36);
    inkShape(rim,-9,-44,-6,-41,-4,-30,-7,-33);
    for(const j of [-1,1])inkShape(bronze,j*6,-45,j*13-3,-56,j*9,-49,j*7,-41);
  }else if(id==='horus'){
    inkShape('#214052',-10,-34,-9,-46,1,-52,10,-44,9,-36,-1,-30);
    inkShape('#d5aa5e',3,-40,15,-38,16,-33,12,-35,6,-35);
    inkShape('#fff1b8',1,-44,7,-42,5,-41);
  }else if(hero&&id!=='storm'){
    drawHeaddress(id,color);
  }else if(role==='guide'){
    inkShape('#b2b3a6',-9,-29,-7,-46,-2,-51,5,-49,8,-43,2,-45,-3,-37);
    inkShape('#f6ebcb',1,-37,9,-37,6,-23,5,-27,1,-20,3,-31);
    inkOval(-1,-51,4,3,'#d2cdbb');
  }else{
    mass(ctx,dark,-23,-39,-3,-51,1,-53,23,-42,[4,-39,-23,-39]);
    mass(ctx,'#425051',-22,-40,-2,-52,0,-53,17,-45,3,-47,-10,-42,-7,-46);
    inkShape('#c5b089',-24,-39,-2,-53,1,-53,20,-44,1,-51,-15,-41,23,-43,19,-41);
    inkShape('#687b76',-12,-43,0,-51,-6,-43);
  }
  ctx.restore();
  if(hero){
    mass(ctx,silk,-1,-50,[-17,-50,-28,-44+s],[-38,-41+s,-53,-48+s],[-42,-40+s,-30,-41+s],-36,-38+s,[-18,-44+s,-4,-47]);
    mass(ctx,'#d03e20',-2,-52,[-20,-47,-32,-52+s],[-46,-56+s,-62,-45+s],[-46,-53+s,-34,-50+s],[-17,-44+s,0,-50]);
    inkShape(silk,-8,-52,7,-51,9,-46,-5,-48,-12,-46);
    inkShape('#ed6635',-9,-51,6,-50,-5,-49);
    ctx.save();ctx.translate(0,-12);ctx.scale(.83,1.06);drawWornGear(id);ctx.restore();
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
  canopy(x,y-r*.54,r,true,snow,seed||0);
}
function drawRelief(w){
  if(w.strata)return drawStrata(w);
  if(w.ridge){drawRidge(w);return}
  const k=w.k,p=obCenter(w), r=w.r;
  if(k==='bush'||k==='grove'){
    uprightAt(p.x,p.y);
    canopy(0,0,r||w.w/2,false,false,w.seed||0);return;
  }
  if(k==='pine'||k==='snowpine'){
    uprightAt(p.x,p.y);
    conifer(0,0,r,w.seed,k==='snowpine'||realmId==='sky');return;
  }
  if(k==='deadtree'||k==='bamboo'){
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
    const light=ice?'#eefaff':magma?'#c48358':'#99a9a4',mid=ice?'#739caf':magma?'#683733':'#405461';
    const face=pigment(ctx,-9,-31,49,light,mid,'#142332');
    inkShape(face,-35,3,-32,-25,-16,-42,8,-47,23,-31,34,-9,22,11,-12,9);
    inkShape('#10202cd9',-11,8,0,-14,-5,-13,5,-34,17,-39,28,-30,38,1,11,10);
    inkShape(light,-33,-17,-29,-31,-15,-44,8,-47,20,-36,1,-37,-14,-27,-12,-35);
    inkShape(mid,12,-14,22,-31,34,-13,27,-19,15,0,18,-12);
    inkShape('#a9b9ac88',-31,-21,-14,-26,-21,-14,-16,-15,-31,1);
    for(let j=0;j<13;j++){
      const x=sj(w,j)*35-25,y=-42+Math.abs(x+9)*.5+sj(w,j+11)*7;
      inkShape(ice?'#e4ffff':magma?'#da6949':j%2?'#778359':'#385344',x,y,x+8,y-3,x+6,y+1,x-3,y+3);
    }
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
    drawGroundWorld();drawDecals();drawCraters();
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
  const pad=realmId==='surface'?96:0;
  if(x>cam.x+W+pad||x+CHUNK+pad<cam.x||y>cam.y+H+pad||y+CHUNK+pad<cam.y)return;
  const key=realmId+':'+SEED+':'+ch.cx+','+ch.cy+':'+ch.biome;
  let tile=groundTiles.get(key);
  if(!tile){
    if(groundTiles.size>=18)groundTiles.delete(groundTiles.keys().next().value);
    tile=document.createElement('canvas');
    tile.width=tile.height=CHUNK+2*pad;
    const g=tile.getContext('2d');
    const [ink,light,accent]={
      surface:['#203844','#effbf5','#ae321a'],sky:['#3b6894','#fffaec','#bc7725'],
      cave:['#10243a','#97c6d5','#8bf4ce'],ash:['#301820','#f0b175','#ff4916'],
      tide:['#113355','#b9ece7','#ff9774']
    }[realmId];
    let index=246;
    const roll=()=>crand(ch.cx,ch.cy,index++);
    if(realmId==='surface'){
      g.save();g.translate(pad,pad);paintMeadow(g,ch,roll);g.restore();
    }else{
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
    }
    groundTiles.set(key,tile);
  }
  ctx.drawImage(tile,x-pad,y-pad);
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
    for(let i=0;i<3;i++){
      const x=-17+i*2,y=-32+i*4;
      inkShape('#966138',x,y,x+12,y+2,x+9,y+6,x-3,y+4);
      inkShape('#ecc487',x,y,x+12,y+2,x+1,y+1);
    }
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
  if(back){ctx.translate(-4,-14);ctx.rotate(-2.05)}
  else if(type==='tome'||type==='blink'){
    ctx.translate(18,-30+Math.sin(G.t*4)*4);ctx.rotate(type==='blink'?-1.24:-.24);
  }else if(type==='spear'||type==='glaive'){ctx.translate(17,-12);ctx.rotate(-1.43)}
  else{ctx.translate(10,-26);ctx.rotate(2.83)}
  ctx.scale(.66,.66);
  drawWeaponShape(type,type==='blade'?54:78,META.equip.blade);
  ctx.restore();
}
