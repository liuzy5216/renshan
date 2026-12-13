// 营地南边的柚子屋。出门的时刻随山图时间推进，得到的星光则跟着人物。
const YUZU_HOME = {
  x:360, y:596, kidX:420, kidY:614,
  wall:{shape:'r', x:316, y:532, w:88, h:64}
};
function reserveYuzuHome(c){
  if(realmId!=='surface' || c.cx || c.cy) return;
  // 标记清空以保留山块内固有下标，旧档中其它位置的采集记录仍适用。
  const h=YUZU_HOME;
  for(const w of c.walls) if(obHit(w,h.x+12,h.y-12,112)) w.dead=true;
  for(const n of c.nodes) if(hyp(n.x-h.x-12,n.y-h.y+12)<106) n.dead=true;
}

const YUZU_POWER={duration:45, cooldown:60, hits:3};
let yuzuLeap=null;

function yuzuAway(){
  const cycle=G.elapsed%90;
  return cycle<72?0:Math.ceil(90-cycle);
}
function yuzuLeaping(){
  return yuzuLeap && yuzuLeap.owner===META && yuzuLeap.seed===SEED && realmId==='surface';
}
function updateYuzu(dt){
  if(G.state!=='playing') return;
  const power=META.yuzu;
  if(power){
    power.time=Math.max(0,power.time-dt);
    if(!power.time) power.hits=0;
    power.cd=Math.max(0,power.cd-dt);
  }
  const {kidX,kidY}=YUZU_HOME;
  if(!yuzuLeaping()){
    yuzuLeap=null;
    if(realmId!=='surface'||power?.cd>0||yuzuAway()||hyp(P.x-kidX,P.y-kidY)>128) return;
    yuzuLeap={owner:META,seed:SEED,t:0,face:P.x<kidX?-1:1};
    SFX.pick();
  }
  const leap=yuzuLeap;
  leap.t+=dt;
  // 蹲下蓄力 0.1 秒，起跳 0.4 秒，在最高点吃掉光球。
  if(leap.t>=.5 && !leap.eaten){
    leap.eaten=true;
    META.yuzu={time:YUZU_POWER.duration,cd:YUZU_POWER.cooldown,hits:YUZU_POWER.hits};
    metaDirty=true;
    SFX.level();
    banner('柚子的星光罩','45 秒内替你挡下 3 次伤害');
  }
  if(leap.t>=1) yuzuLeap=null;
}
function blockYuzuHit(){
  const power=META.yuzu;
  if(!power || power.time<=0 || power.hits<=0) return false;
  power.hits--;
  P.invuln=.85;
  metaDirty=true;
  SFX.soul();
  pushText(P.x,P.y-48,0,power.hits?'星光护体 · 余 '+power.hits:'星光散去',14,false);
  return true;
}

function yuzuStar(x,y,size,color){
  const a=.23*size;
  inkShape(color,x,y-size,x+a,y-a,x+size*.78,y,x+a,y+a,x,y+size,x-a,y+a,x-size*.78,y,x-a,y-a);
}
function yuzuCaption(text,y){
  ctx.font='600 13px "Songti SC",serif';
  ctx.textAlign='center';
  ctx.lineWidth=3.5;
  ctx.strokeStyle='#122635';
  ctx.strokeText(text,0,y);
  ctx.fillStyle='#ffefba';
  ctx.fillText(text,0,y);
}

// 雪顶柚子屋，圆窗和果灯会在主人离家时熄灭。
function drawYuzuHome(){
  if(realmId!=='surface') return;
  const {x,y}=YUZU_HOME, away=yuzuLeaping()?0:yuzuAway();
  ctx.save();
  uprightAt(x,y);
  inkOval(4,-9,69,25,'#0b1b3044');
  const behind=P.y<y && P.y>y-155 && Math.abs(P.x-x)<62;
  if(behind) ctx.globalAlpha*=.48;
  for(let j=0;j<3;j++){
    inkShape(j===0?'#1d3541':'#617375',-39,-11+j*6,40,-11+j*6,45,-5+j*6,-45,-5+j*6);
  }
  inkShape('#132535',-44,-9,-44,-57,27,-57,27,-3);
  inkShape('#493535',27,-3,27,-57,46,-68,46,-16);
  inkShape('#894d36',-41,-10,-41,-50,23,-50,23,-6);
  inkShape('#202a37',-9,-7,-9,-44,17,-42,17,-4);
  ctx.fillStyle='#ae7346';
  for(let i=0;i<6;i++) ctx.fillRect(-6+4*i,-42,1,35);
  inkOval(12,-23,2,2,'#f4c45f');
  inkOval(-25,-27,14,14,'#302633');
  if(!away) bloom(-25,-27,44,'#ffa053');
  inkOval(-25,-27,11,11,away?'#243646':'#ffdc84');
  ctx.fillStyle='#4f3531';
  ctx.fillRect(-37,-28,24,2);ctx.fillRect(-26,-39,2,24);
  inkShape('#162736',-58,-60,-37,-77,10,-84,42,-74,60,-53,49,-47,26,-40,-49,-46);
  inkShape('#29505c',-58,-58,-38,-76,7,-81,26,-47,-47,-50);
  for(let k=0;k<8;k++){
    const u=-36+6*k,v=-51+10*k;
    inkShape('#162e39',u,-77,u+3,-77,v+5,-49,v,-49);
  }
  inkShape('#cededa',-58,-61,-44,-72,-32,-73,8,-86,45,-78,53,-66,31,-71,21,-69,13,-74,0,-72,-4,-64,-24,-66,-45,-62);
  inkShape('#edf2de',-61,-56,-42,-52,24,-50,57,-57,47,-51,30,-49,24,-44,-2,-48,-25,-46,-49,-50);
  // 悬下来的柚子灯笼。
  ctx.fillStyle='#252836';ctx.fillRect(39,-50,2,18);
  if(!away) bloom(40,-27,34,'#ffc457');
  inkOval(40,-27,11,11,away?'#96552e':'#f59429');
  inkOval(39,-28,8,9,away?'#af7141':'#ffe989');
  inkShape('#589874',40,-37,45,-44,55,-41,48,-36);
  if(!away) yuzuStar(39,-28,7,'#fffde3');
  ctx.globalAlpha=1;
  if(!behind) yuzuCaption(away?'柚子出门了 · '+away+' 秒后回家':'柚子的小屋',-95);
  ctx.restore();
}

function drawYuzu(){
  if(realmId!=='surface') return;
  const jump=yuzuLeaping()?yuzuLeap:null;
  if(!jump && yuzuAway()) return;
  const {kidX:x,kidY:y}=YUZU_HOME, cd=META.yuzu?.cd||0;
  const t=jump?.t||0, a=clamp((t-.1)/.8,0,1), height=4*a*(1-a)*43;
  const face=jump?.face||(P.x<x?-1:1);
  ctx.save();
  uprightAt(x,y);
  inkOval(1,0,15-height*.13,4,'#16243060');
  if(!jump && cd>0 && hyp(P.x-x,P.y-y)<175) yuzuCaption('柚子 · '+Math.ceil(cd)+' 秒',-58);
  ctx.scale(face,1);
  if(jump && jump.eaten){
    const r=(t-.5)*100;
    ctx.globalAlpha=1-r/50;
    for(let i=0;i<9;i++) yuzuStar(6+r*Math.cos(i*TAU/9),-71+r*Math.sin(i*TAU/9),5,'#ffef9a');
    ctx.globalAlpha=1;
  }else if(jump || !cd){
    const h=-78+Math.cos(G.t*3)*2;
    bloom(8,h,23,'#ffd865');
    inkOval(8,h,8,8,'#ffc655');
    inkOval(6,h-2,5.5,5.5,'#ffef97');
    yuzuStar(5,h-3,5,'#fffde5');
  }
  ctx.translate(0,-height);
  const flex=jump?(t<.1?t*35:t>.9?(1-t)*22:0):Math.sin(G.t*4);
  // 短靴和两角披风，起跳时抬膝、扬起衣角。
  const lift=height*.12;
  inkShape('#18324a',-7,-14,-1,-14,-3,-1-lift,-11,-1-lift);
  inkShape('#213956',2,-15,8,-14,12,-2-lift,4,-2-lift);
  ctx.translate(0,flex);
  const hem=-6+Math.sin(5*G.t)*2-height*.22;
  inkShape('#b5422e',-5,-25,-10,-21,-23,hem,-14,hem-1,-17,hem+5,4,-10);
  inkShape('#ff8b32',-9,-21,-22,hem,-16,hem-1,-7,-16);
  inkShape('#123850',-8,-25,8,-25,10,-10,5,-6,-8,-8,-11,-12);
  inkShape('#80c7be',-8,-24,8,-24,7,-14,-2,-11,-8,-16);
  yuzuStar(1,-17,6,'#ffdf78');
  for(const sign of [-1,1]){
    const hand=-13-height*.39;
    inkShape('#23465e',sign*6,-22,sign*11,-22,sign*16,hand,sign*10,hand+1);
    inkOval(sign*14,hand,3.8,4,'#ffd592');
  }
  // 海青色圆盔，整片星光面罩，额间一轮金月。
  inkOval(0,-32,15,14,'#132639');
  inkOval(-1,-34,13.5,12.5,'#4e929a');
  inkShape('#a8decd',-14,-33,-12,-41,-4,-46,4,-46,-6,-41);
  inkOval(4,-31,12,8,'#0b2437');
  inkOval(5,-31,10,5.7,'#216573');
  bloom(5,-31,14,'#59e8ed');
  yuzuStar(8,-31,5,'#f7ffeb');
  yuzuStar(0,-31,2.8,'#b2fff3');
  inkShape('#ffe493',-13,-45,-11,-53,-7,-46,-3,-44,2,-44,9,-51,7,-42,2,-39,-6,-39);
  inkOval(-12,-29,4,5,'#e5ab53');
  ctx.restore();
}

function drawYuzuShield(){
  const s=META.yuzu;
  if(!s?.hits || s.time<=0) return;
  ctx.save();
  uprightAt(P.x,P.y,24);
  const r=36+1.7*Math.sin(G.t*4);
  if(s.time<5) ctx.globalAlpha=.66+.3*Math.sin(G.t*12);
  const g=ctx.createRadialGradient(0,0,r*.64,0,0,r);
  g.addColorStop(0,'#5cf9ff00');g.addColorStop(.92,'#67efe942');g.addColorStop(1,'#feffd993');
  inkOval(0,0,r,r,g);
  ctx.lineWidth=1.5;ctx.strokeStyle='#d1fff3';
  ctx.beginPath();ctx.arc(0,0,r-2,3.41,4.5);ctx.stroke();
  for(let i=0;i<s.hits;i++){
    const angle=-Math.PI/2+(i-(s.hits-1)/2)*.34;
    const x=Math.cos(angle)*r,y=Math.sin(angle)*r;
    bloom(x,y,10,'#ffd989');
    yuzuStar(x,y,6,'#fffed4');
  }
  ctx.restore();
}
