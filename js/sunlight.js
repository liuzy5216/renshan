// 日影以地面世界坐标计算。绘制与伏击共用同一个多边形，镜头、帧率和缩放不参与判定。
const CAMP_PINES=[];
for(const side of [-1,1]){
  for(const [dx,dy,r] of [[166,-249,29],[234,-168,38],[300,-216,24],[236,214,29],[355,162,40],[388,240,34]]){
    CAMP_PINES.push({shape:'c',k:'snowpine',x:CHUNK/2+side*dx,y:CHUNK/2+dy+Math.sin(dx*side)*27,r});
  }
}

function sunlight(){
  if(realmId==='cave'||realmId==='tide')return null;
  const day=getDayState();
  if(day.isNight)return null;
  const east=-Math.cos(Math.PI*day.prog),low=east*east;
  // 早晚斜长，午间短。日出日落两端淡入淡出。
  const strength=Math.min(1,day.t/3,(DAY_DUR-day.t)/4);
  const dx=east*1.55,dy=.67+.16*low;
  return {dx,dy,strength,length:hyp(dx,dy)};
}

const treeHeight={pine:4.5,snowpine:4.5,deadtree:4,bamboo:4.7,grove:3};
const wallHeight={pillar:90,lantern:52,ruinwall:40,sealwall:46,cliff:55,iceblk:35,obsid:35};
const pineProfile=[[0,.17],[.17,.18],[.23,1.6],[.38,.87],[.4,1.31],[.55,.64],[.57,1.07],[.73,.35],[.75,.69],[1,0]];
const branchProfile=[[0,.12],[.44,.22],[.67,1.28],[.57,.32],[.9,.98],[.67,.15],[1,0]];
const bambooProfile=[[0,.73],[.4,.92],[.63,1.69],[.61,1.18],[.85,1.84],[.78,1.12],[.96,1.42],[.81,.66],[1,.61],[.88,.24],[.97,0]];
const stoneProfile=[[0,.98],[.55,1.05],[.89,.8],[1.15,.45],[1.3,0]];
let sunCache=null;

function makeShade(source,x,y,halfW,halfH,height,tree,sun){
  const dx=height*sun.dx,dy=height*sun.dy;
  const pts=[];
  if(tree||!halfH){
    const nx=-sun.dy/sun.length,ny=sun.dx/sun.length;
    // 由树根向梢部依次投射松针。石头的截面更圆钝。
    const profile=!tree?stoneProfile:source.k==='deadtree'?branchProfile:
      source.k==='bamboo'||source.k==='grove'?bambooProfile:pineProfile;
    for(const sign of [1,-1]){
      for(let i=0;i<profile.length;i++){
        const [t,w]=profile[sign>0?i:profile.length-i-1];
        pts.push([x+dx*t+nx*w*halfW*sign,y+dy*t+ny*w*halfW*sign]);
      }
    }
  }else{
    const h=dx>=0?halfW:-halfW;
    pts.push([x-h,y-halfH],[x+h,y-halfH],[x+h+dx,y-halfH+dy],
      [x+h+dx,y+halfH+dy],[x-h+dx,y+halfH+dy],[x-h,y+halfH]);
  }
  const t=tree ? .56 : halfH ? 1 : .95;
  return {source,x,y,pts,tx:x+dx*t,ty:y+dy*t,
    bound:hyp(dx,dy)*1.3+Math.max(halfW*1.85,halfH)};
}

function shadeContains(shade,x,y){
  if(Math.abs(x-shade.x)>shade.bound||Math.abs(y-shade.y)>shade.bound||overCloud(x,y))return false;
  let inside=false;
  const pts=shade.pts;
  for(let i=0,j=pts.length-1;i<pts.length;j=i++){
    const [ax,ay]=pts[i],[bx,by]=pts[j];
    if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
  }
  return inside;
}

// 只为当前山块一带的静态遮挡物投影。位置、日照或障碍变化才重新算。
function shadowField(){
  const tick=Math.floor(G.dayTime*24);
  if(sunCache&&sunCache.tick===tick&&sunCache.realm===realmId)return sunCache;
  const sun=sunlight(),shades=[];
  sunCache={tick,realm:realmId,sun,shades};
  if(!sun||!sun.strength)return sunCache;
  function project(w){
    if(w.dead)return;
    const p=obCenter(w),tree=treeHeight[w.k];
    const height=w.ridge?44:tree?w.r*tree:w.shape==='c'?
      w.r*(['bush','reed','stump','bones','vent'].includes(w.k) ? .85 : 1.55):(wallHeight[w.k]||19);
    shades.push(makeShade(w,p.x,p.y,w.r||w.w/2,w.r?0:w.h/2,height,tree,sun));
  }
  for(const w of walls)project(w);
  if(realmId==='surface'){
    for(const w of CAMP_PINES)project(w);
    const h=YUZU_HOME;
    shades.push(makeShade(h,h.x,h.y-26,56,34,90,false,sun));
    shades.push(makeShade(START,START.x,START.y-240,84,12,114,false,sun));
  }
  for(const b of builds){
    const d=BUILDS[b.type];
    if(!d||d.gate||b.type==='trap')continue;
    shades.push(makeShade(b,b.x,b.y,d.size/2,d.size*.32,d.block?48:d.buff?56:23,false,sun));
  }
  return sunCache;
}

function drawSunShadows(field){
  const {sun,shades}=field;
  if(!sun||!sun.strength)return;
  ctx.save();
  if(realmId==='sky'){
    // 云隙没有承影的地面，保留栈桥。
    ctx.beginPath();ctx.rect(cam.x,cam.y,W,H);
    for(let i=Math.floor(cam.x/CHUNK);i<=Math.ceil((cam.x+W)/CHUNK);i++){
      for(let j=Math.floor(cam.y/CHUNK);j<=Math.ceil((cam.y+H)/CHUNK);j++){
        const rim=coast(i,j);
        ctx.moveTo(i*CHUNK+rim[0][0],j*CHUNK+rim[0][1]);
        for(const [x,y] of rim)ctx.lineTo(i*CHUNK+x,j*CHUNK+y);
        ctx.closePath();
      }
    }
    ctx.clip('evenodd');
  }
  ctx.lineJoin='round';
  ctx.lineWidth=5;
  ctx.globalAlpha=sun.strength;
  for(const s of shades){
    const r=s.bound;
    if(s.x+r<cam.x||s.y+r<cam.y||s.x-r>cam.x+W||s.y-r>cam.y+H)continue;
    const grad=ctx.createLinearGradient(s.x,s.y,s.tx,s.ty);
    grad.addColorStop(0,'#0c2437a6');
    grad.addColorStop(1,'#142d4366');
    realmPoly(s.pts,grad);
    ctx.strokeStyle='#14243517';ctx.stroke();
  }
  ctx.restore();
}

// 伏击状态不写入存档。只在近处挑一个能直接走到的阴影，避免抢同一个点或隔墙追影。
function findAmbush(e,shades,d){
  let target=null,best=Infinity;
  const reach=Math.min(235,e.speed*2.25);
  for(const s of shades){
    if(Math.abs(s.tx-e.x)>reach+s.bound||Math.abs(s.ty-e.y)>reach+s.bound)continue;
    const here=shadeContains(s,e.x,e.y);
    const x=here?e.x:s.tx,y=here?e.y:s.ty;
    const travel=hyp(x-e.x,y-e.y);
    if(travel>reach)continue;
    const fromPlayer=hyp(P.x-x,P.y-y);
    if(fromPlayer<135||fromPlayer>d+64||fromPlayer>550)continue;
    const cost=travel+.48*fromPlayer;
    if(cost>=best||(!here&&(!shadeContains(s,x,y)||hitWall(x,y,e.r)||!navLOS(e.x,e.y,x,y))))continue;
    if(enemies.some(other=>other!==e&&!other.dead&&other.ambush?.source===s.source))continue;
    target={source:s.source,x,y,wait:0,travel:0};
    best=cost;
  }
  return target;
}

function leaveAmbush(e){
  if(e.conceal>0){
    // 先露出身形，再允许突进或放箭。
    e.cd=Math.max(.24,e.cd);
    e.shootCd=Math.max(.24,e.shootCd);
  }
  e.ambush=null;
  e.conceal=0;
  e.seekCd=4.5;
}

function useAmbush(e,dt,d,speed,field){
  e.seekCd=Math.max(0,(e.seekCd||0)-dt);
  if(!field.sun||field.sun.strength<.4||e.mode!=='walk'||e.breakT>0||e.fleeT>0||
     e.burnT>0||e.bleedT>0||e.venomT>0||e.flash>0||d<121||d>650){
    if(e.ambush)leaveAmbush(e);
    return false;
  }
  if(!e.ambush&&d<=560&&e.seekCd===0){
    e.seekCd=.35+e.seed*.025;
    e.ambush=findAmbush(e,field.shades,d);
  }
  const a=e.ambush;
  if(!a)return false;
  const shade=field.shades.find(s=>s.source===a.source);
  if(!shade||a.travel>2.5||a.wait>2.4||d>560){
    leaveAmbush(e);return false;
  }
  if(shadeContains(shade,e.x,e.y)&&(a.wait||hyp(e.x-a.x,e.y-a.y)<e.r*.65)){
    a.wait+=dt;
    e.conceal=Math.min(1,a.wait/.25);
    e.stuckT=e.stk=0;
    return true;
  }
  if(a.wait>0||!shadeContains(shade,a.x,a.y)){
    leaveAmbush(e);return false;
  }
  a.travel+=dt;
  const step=Math.min(1,speed*dt/(hyp(a.x-e.x,a.y-e.y)||1));
  e.x+=(a.x-e.x)*step;e.y+=(a.y-e.y)*step;
  return true;
}

// 野兽分路包抄；远程妖物在射程内横移，贴近墙体改向。
function flankDirection(e,d,ux,uy){
  if(e.mode!=='walk'||!e.los||e.breakT>0||d<80||d>440)return null;
  if(!enemies.some(o=>o!==e&&!o.dead&&!o.ambush&&o.type!=='boss'&&hyp(e.x-o.x,e.y-o.y)<180))return null;
  const side=(e.id%2?1:-1)*Math.min(.68,(d-80)/130);
  const k=1/Math.sqrt(1+side*side);
  const x=(ux-uy*side)*k,y=(uy+ux*side)*k;
  return hitWall(e.x+x*40,e.y+y*40,e.r)?null:{x,y};
}
function aimedShot(e,d){
  // 只预判一小段平移，不追算玩家的闪身终点。
  const lead=P.dashT>0?0:Math.min(.19,d/1200);
  return Math.atan2(P.y+P.vy*lead-e.y,P.x+P.vx*lead-e.x);
}
