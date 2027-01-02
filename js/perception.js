// 声音只在发生的瞬间留下一个位置。它与设备音量、玩家的透视效果无关。
function emitNoise(radius,source=P){
  if(source===P&&G.power?.id==='moon')G.power=null;
  for(const e of enemies){
    if(e.dead||hyp(e.x-source.x,e.y-source.y)>radius)continue;
    e.clue={x:source.x,y:source.y,life:5,heard:true};
  }
}
function footstep(dx,dy){
  const distance=hyp(dx,dy);
  if(distance<.1||wearing('plain')||P.dashT>0||G.power?.id==='moon')return;
  P.stepLeft=(P.stepLeft||0)-distance;
  if(P.stepLeft<=0){
    P.stepLeft=48;
    emitNoise(225);
  }
}

// 只向线索所在的格子寻路。相同目标、相同体型共用一次搜索，地形改变后统一失效。
function clueStep(e,clue){
  if(NAV.dirty||!NAV.block)navRebuild();
  const cell=navCell(clue.x,clue.y);
  if(cell<0)return null;
  const pad=Math.max(NAV_PAD,Math.ceil(e.r*.84/8)*8);
  let block=NAV.clearances.get(pad);
  if(!block){
    block=new Uint8Array(NAV.block.length);
    fillNavBlocks(block,pad);
    NAV.clearances.set(pad,block);
  }
  const key=pad*block.length+cell;
  let dist=NAV.searches.get(key);
  if(!dist){
    dist=new Uint16Array(block.length);
    navFlood(cell,dist,block);
    if(NAV.searches.size>=12)NAV.searches.delete(NAV.searches.keys().next().value);
    NAV.searches.set(key,dist);
  }
  const step=navStep(e.x,e.y,dist,block);
  return step==='out'?null:step;
}

function investigate(e,dt){
  if(e.ambush)leaveAmbush(e);
  e.stuckT=e.stk=e.breakT=0;
  e.los=false;e.losT=0;
  const clue=e.clue;
  if(clue&&(clue.life-=dt)<=0)e.clue=null;
  if(e.retreat&&meleeRetreat(e,dt,Infinity,0,0))return;

  // 已锁定的冲撞、落点和地面预警照常结算，不再修改目标。
  if(e.type==='mortar')resolveStrikes(e,dt);
  if(e.type==='boss'){
    if(e.mode==='crouch'||e.mode==='leap'){
      bossAI(e,dt,0,0,0,0,0,0);
      return;
    }
    resolveStrikes(e,dt);
    if(e.rush){tickRush(e,dt);return}
    if(e.pattern){updateBossMove(e,dt,Infinity);return}
    if(e.cast){realmBossAI(e,dt,Infinity,shotAngle(e,e.cast),0,0,0,e.enraged);return}
  }
  if(e.mode==='wind'){
    if((e.windT-=dt)>0)return;
    e.mode='dash';
    if(e.type!=='boss'){
      const speed=e.type==='minotaur'?640:560;
      e.dashT=(e.chargeLength||215)/speed;
      const heading=e.dashAngle??e.face??e.seed;
      e.dvx=Math.cos(heading)*speed;e.dvy=Math.sin(heading)*speed;
    }
    return;
  }
  if(e.mode==='dash'){
    e.x+=e.dvx*dt;e.y+=e.dvy*dt;
    if((e.dashT-=dt)<=0||hitWall(e.x,e.y,e.r*.84)){
      e.mode='walk';e.cd=1.6;
    }
    return;
  }
  if(!e.clue)return;
  const dx=clue.x-e.x,dy=clue.y-e.y,d=hyp(dx,dy);
  if(d<20){
    // 到达后短暂停留、环顾，找不到就放弃。
    clue.life=Math.min(clue.life,1.25);
    e.face=(clue.face??=e.face??0)+Math.sin((1.25-clue.life)*5);
    return;
  }
  const direct=clearSight(e.x,e.y,clue.x,clue.y)&&navLOS(e.x,e.y,clue.x,clue.y);
  const step=direct?null:clueStep(e,clue);
  const speed=e.speed*(e.slowT>0?.6:1)*(clue.heard?.84:1);
  const length=Math.min(speed*dt,d);
  e.x+=(step?step.x:dx/d)*length;
  e.y+=(step?step.y:dy/d)*length;
}
