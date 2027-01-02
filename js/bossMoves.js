// 阶段技以锁定时的玩家位置为原点，+x 从首领指向玩家。图鉴、地面预警和命中共用图形。
// 圆环给内外半径，直线给中心、方向、总长和总宽。时间为锁定到命中的秒数。
function disk(x,y,r,at){return {x,y,inner:0,r,at}}
function annulus(inner,r,at){return {x:0,y:0,inner,r,at}}
function lane(x,y,angle,length,width,at){return {x,y,angle,length,width,at}}
function spokes(count,offset,at,length,width){
  return Array.from({length:count},(_,i)=>lane(0,0,offset+i*Math.PI/count,length,width,at));
}
const BOSS_MOVES={
  clocklord:[{name:'错齿绞阵',hint:'先穿过斜缝，再换到直角空隙',zones:[...spokes(3,.22,1,580,43),...spokes(3,.75,1.67,540,44)]}],
  lotus:[{name:'镜花双生',hint:'先离开花心，再闪回内圈',zones:[disk(0,0,114,.91),annulus(99,282,1.72),disk(0,0,63,2.49)]}],
  wolfking:[
    {name:'交牙扑月',hint:'离开交点，钻入两爪之间',zones:[lane(0,0,.55,410,55,.96),lane(0,0,-.55,410,55,.96)]}
  ],
  giant:[
    {name:'断山脊',hint:'横移躲开裂地的长线',zones:[lane(15,0,0,560,104,1.04),disk(228,0,105,1.49)]}
  ],
  stonebell:[
    {name:'暮钟回响',hint:'外圈先响，再离开中心',zones:[annulus(112,245,.88),disk(0,0,112,1.72)]}
  ],
  stormbird:[
    {name:'雷羽连坠',hint:'避开依次亮起的雷点',zones:[-2,-1,0,1,2].map(i=>disk(i*93,0,60,1.16+i*.17))}
  ],
  jiao:[
    {name:'双蛟剪水',hint:'水浪合拢前沿缝隙撤离',zones:[
      lane(0,-122,0,430,75,.84),lane(0,122,0,430,75,.84),lane(0,0,0,470,132,1.54)]}
  ],
  mandrill:[
    {name:'裂谷双捶',hint:'先向外躲，再回到内圈',zones:[disk(0,0,99,.92),annulus(98,270,1.72)]}
  ],
  bloodbat:[
    {name:'血翼折返',hint:'斜穿两道先后掠过的血翼',zones:[lane(0,0,.78,545,83,.9),lane(0,0,-.78,545,83,1.52)]}
  ],
  sunhart:[
    {name:'日轮绽放',hint:'靠近日轮，避开外圈和中线',zones:[annulus(145,286,1.14),lane(0,0,0,560,66,1.14)]}
  ],
  flame:[
    {name:'焚野',hint:'离开火核，避开两侧火墙',zones:[disk(0,0,99,1.1),lane(0,-170,0,496,83,.91),lane(0,170,0,496,83,.91)]}
  ],
  frost:[
    {name:'六棱霜牢',hint:'穿过缺口，离开冰牢',slow:1.1,zones:[
      ...[1,2,3,4,5].map(i=>disk(144*Math.cos(i*TAU/6),144*Math.sin(i*TAU/6),71,.87)),disk(0,0,125,1.44)]}
  ],
  kiln:[
    {name:'熔炉开膛',hint:'先躲十字，再离开炉心',zones:[...spokes(2,0,.94,540,68),disk(0,0,154,1.57)]}
  ],
  whale:[
    {name:'三重潮汐',hint:'穿过浪头，别顺浪跑',slow:.85,zones:[-1,0,1].map(i=>lane(i*147,0,Math.PI/2,545,141,1.35+i*.5))}
  ],
  asura_king:[
    {name:'六道轮斩',hint:'避开中心，站到六刃之间',zones:spokes(3,0,1.08,574,58)},
    {name:'逆转业轮',hint:'第二轮转过半格，换到旧刃痕',zones:[...spokes(3,0,.96,600,58),...spokes(3,Math.PI/6,1.87,600,58)]}
  ],
  jormungandr:[
    {name:'盘世绞杀',hint:'先守中心，等中环亮过再出圈',zones:[annulus(177,285,.84),annulus(85,177,1.32),disk(0,0,85,1.84)]},
    {name:'衔尾吞天',hint:'先出圈，再回身，最后离开圆心',zones:[disk(0,0,116,.96),annulus(116,300,1.79),disk(0,0,92,2.6)]}
  ],
  cthulhu:[
    {name:'深海凝视',hint:'离开瞳孔，藏入四眼之间',zones:[
      ...[0,1,2,3].map(i=>disk(173*Math.cos(i*TAU/4),173*Math.sin(i*TAU/4),89,1.08)),disk(0,0,106,1.08)]},
    {name:'沉眠之海',hint:'先入眼心，再斜向离开十字',zones:[annulus(96,327,.91),...spokes(2,0,1.84,646,85),disk(0,0,113,1.84)]}
  ]
};

// 全部落点一起提前，保留多段之间的换位时间和最后的反击窗口。
const BOSS_WARNING_LEAD=1.05;
for(const moves of Object.values(BOSS_MOVES)){
  for(const move of moves){
    for(const z of move.zones)z.at=Math.round((z.at-.15)*1000)/1000;
    move.end=Math.max(...move.zones.map(z=>z.at));
  }
}

const BOSS_PHASES=[[.5],[.65,.30]];
function bossThresholds(id){return BOSS_PHASES[BOSSDEF[id].tier===4?1:0]}
function bossStage(e){
  const ratio=e.hp/e.maxHp;
  const [second,third=-1]=bossThresholds(e.bk);
  return Math.max(e.phase||1,ratio<=third?3:ratio<=second?2:1);
}
function insideBossZone(pattern,z,point){
  const dx=point.x-pattern.x,dy=point.y-pattern.y,c=Math.cos(pattern.angle),s=Math.sin(pattern.angle);
  const x=dx*c+dy*s-z.x,y=dy*c-dx*s-z.y;
  if(z.r){
    const d2=x*x+y*y;
    return d2<=z.r*z.r&&d2>=z.inner*z.inner;
  }
  const ca=Math.cos(z.angle),sa=Math.sin(z.angle);
  return Math.abs(x*ca+y*sa)<=z.length/2&&Math.abs(y*ca-x*sa)<=z.width/2;
}
function updateBossMove(e,dt,d){
  const phase=bossStage(e);
  if(phase>(e.phase||1)){
    e.phase=phase;
    e.enraged=true;
    e.moveCd=.32;
    SFX.thunder?.();
    G.shake=Math.max(G.shake,7);
    soulWarning(e.x,e.y,180,.5,e);
  }
  if(phase===1)return false;
  if(!e.pattern){
    e.moveCd-=dt;
    // 先收完上一招。冲刺、跃击和落点预警不能在变招时被截断。
    if(e.moveCd>0||d>510||e.mode!=='walk'||e.cast||e.marks?.length)return false;
    const move=BOSS_MOVES[e.bk][phase-2];
    e.pattern={move,x:P.x,y:P.y,angle:shotAngle(e,P),time:0,phase,
      end:move.end};
    SFX.warning?.(e);
  }
  const cast=e.pattern,prev=cast.time;
  cast.time+=dt;
  for(const z of cast.move.zones){
    if(prev>=z.at||cast.time<z.at)continue;
    G.shake=Math.max(G.shake,5);
    if(e.bk==='stormbird')spawnBolt({x:cast.x+z.x*Math.cos(cast.angle),y:cast.y+z.x*Math.sin(cast.angle)},e,.22,0,0,e);
    // 同一招只扣一次血。闪身躲过第一拍仍需要应对后续落点。
    if(!cast.hit&&insideBossZone(cast,z,P)&&hurtPlayer(e.dmg*(cast.phase===3?1.16:.93),cast.x,cast.y,true)){
      if(e.dead)return true;
      cast.hit=true;
      if(cast.move.slow&&!G.mods.sanity)P.slowT=Math.max(P.slowT||0,cast.move.slow);
    }
  }
  if(cast.time>=cast.end+.4){
    e.pattern=null;
    e.moveCd=phase!==cast.phase ? .55 : phase===3 ? 3.8 : 5.8;
  }
  return true;
}

// 内沿和外沿一起点亮时结算。稍后的落点用虚线，不覆盖正在爆发的图形。
function drawBossZone(g,z,time,color,id){
  const remaining=z.at-time;
  if(remaining>BOSS_WARNING_LEAD||remaining<-.23)return;
  const progress=clamp(1-remaining/Math.min(BOSS_WARNING_LEAD,z.at),0,1);
  const impact=remaining<=0;
  g.save();
  g.translate(z.x,z.y);
  g.rotate(z.angle||0);
  if(impact)g.globalAlpha*=1+remaining/.23;
  function path(k){
    g.beginPath();
    if(z.r){
      const r=(z.r+z.inner)/2,w=(z.r-z.inner)/2;
      g.arc(0,0,z.inner?r+w*k:z.r*k,0,TAU);
      if(z.inner){
        g.moveTo(r-w*k,0);
        g.arc(0,0,r-w*k,0,TAU,true);
      }
    }else{
      g.rect(-z.length/2,-z.width*k/2,z.length,z.width*k);
    }
  }
  path(1);
  g.fillStyle=impact?'#fff7dbaa':'#330c2054';g.fill();
  g.strokeStyle='#30101f99';g.lineWidth=5;g.stroke();
  if(remaining>.65)g.setLineDash([10,7]);
  g.lineWidth=2.6;g.strokeStyle=impact?'#fff7da':color;g.stroke();
  if(impact&&id){
    g.clip();
    paintBurst(g,id,z,-remaining/.23);
  }else if(!impact){
    path(progress);
    g.setLineDash([]);
    g.fillStyle=color+'48';g.fill();
    g.strokeStyle=remaining<.25?'#fff8db':color+'c0';g.lineWidth=1.6;g.stroke();
  }
  g.restore();
}
function drawBossPattern(e){
  const cast=e.pattern;
  ctx.save();
  ctx.translate(cast.x,cast.y-groundZ(cast.x,cast.y));ctx.rotate(cast.angle);
  const color=BOSS_SHOTS[e.bk].color;
  for(const z of cast.move.zones)drawBossZone(ctx,z,cast.time,color,e.bk);
  ctx.restore();
}

function bossMoveGuide(id){
  return '<div class="codex-label">阶段招式<span>血量降至对应刻度时解锁</span></div>'+
    BOSS_MOVES[id].map((m,i)=>'<div class="boss-move"><b>'+Math.round(100*bossThresholds(id)[i])+
      '%</b><strong>'+m.name+'</strong><span>'+m.hint+'</span></div>').join('');
}
