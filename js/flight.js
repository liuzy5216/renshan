// 只保存当前体力，云隙中体力耗尽会坠入同一座山的地表。
function resetFlight(saved){
  P.flight={energy:clamp(saved?.energy??100,0,100),wingUsed:!!saved?.wingUsed};
}
function tickFlight(dt){
  if(realmId!=='sky'||G.state!=='playing')return;
  if(!P.flight)resetFlight();
  const f=P.flight;
  if(!overCloud(P.x,P.y)){
    f.wingUsed=false;f.energy=Math.min(100,f.energy+dt*34);return;
  }
  f.energy=Math.max(0,f.energy-dt*(G.mods.soar?16:24));
  if(f.energy>0)return;
  if(buildMode)endBuild();
  cancelHand();input.attack=input.mouseDown=false;
  passageMotion={fall:true,x:P.x,y:P.y,t:0,duration:.68,gate:{kind:'sky',target:'surface',x:P.x,y:P.y}};
  G.state='traversing';P.vx=P.vy=P.dashT=0;
  SFX.passage?.('sky',false);updateBenchTip();
}
function finishFall(m){
  const sv=selectRealmSave(snapshot(),'surface');
  sv.p=[Math.round(m.x),Math.round(m.y)];sv.g.returnGate=null;
  if(META.airTrips)delete META.airTrips[routeSeed()];
  G.state='traversing';
  initRealms(sv);loadRealmTerrain(sv);
  // 避开树、封闭遗迹和玩家房屋，优先落在正下方附近的野外。
  let landed=false;
  for(let ring=0;ring<=32&&!landed;ring++){
    for(let i=0;i<Math.max(1,ring*8);i++){
      const a=TAU*i/(ring*8||1),x=m.x+ring*26*Math.cos(a),y=m.y+ring*26*Math.sin(a);
      const c=chunks[Math.floor(x/CHUNK)+','+Math.floor(y/CHUNK)];
      if(!c||hitWall(x,y,P.r+5)||c.ruinRect&&ptInRect(x,y,c.ruinRect,24)||builds.some(b=>hyp(b.x-x,b.y-y)<56))continue;
      P.x=x;P.y=y;landed=true;break;
    }
  }
  if(!landed){P.x=START.x;P.y=START.y}
  G.state='playing';syncWorld(true);finishTravel();
  const loss=Math.ceil(P.maxHp*.25);
  P.hp=Math.max(0,P.hp-loss);P.flash=.45;G.flash=.52;G.shake=13;
  SFX.hurt();syncHUD();
  if(!P.hp)return die();
  banner('失足坠地','体力耗尽 · 生命 −'+loss);saveNow();
}
function syncFlightHUD(){
  const meter=$('flightMeter');
  meter.hidden=realmId!=='sky';
  if(meter.hidden)return;
  const energy=P.flight?.energy??100;
  $('flightFill').style.transform='scaleX('+(energy/100)+')';
  meter.classList.toggle('tired',energy<25);
  setText($('flightValue'),Math.ceil(energy));
  setText($('flightLabel'),energy<25?'危':'飞');
}
function canGrowVine(){
  const stage=huntStage();
  return stage<0||stage>=3;
}
function skySeedReward(e){
  if(realmId!=='sky'||!canGrowVine())return;
  // 首粒必得。未捡走就换境时，可以再次取得。
  if((!bagCount('skyvine')&&!META.craft?.skyvine&&
      !drops.some(d=>d.type==='skyvine'))||e.type==='boss'||Math.random()<.08){
    spawnDrop(e.x,e.y,'skyvine',1,180,{home:true});
  }
}
function syncVines(){
  if(realmId!=='surface')return;
  for(let i=realmPassages.length-1;i>=0;i--)if(realmPassages[i].vine||realmPassages[i].built)realmPassages.splice(i,1);
  for(const b of builds){
    const kind=BUILDS[b.type]?.portal;
    if(kind)realmPassages.push({x:b.x,y:b.y,kind,target:kind,built:true,name:BUILDS[b.type].name,action:'穿门前往'});
    if(b.type==='skyvine')realmPassages.push({x:b.x,y:b.y,kind:'sky',target:'sky',vine:true,
      name:'通天藤',action:'攀往随机'});
  }
}
function randomSkyVine(gate){
  // 每组三乘三山块均有固定返程藤。每次从周围 24 组中重新抽选，避开上一次。
  const cx=routeCenter(Math.floor(gate.x/CHUNK)),cy=routeCenter(Math.floor(gate.y/CHUNK));
  const options=[];
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
    if(i||j)options.push(routeAt(cx+3*i,cy+3*j,'sky'));
  }
  const last=META.lastSkyVine;
  const choices=options.filter(v=>v.x!==last?.x||v.y!==last?.y);
  const v=choices[Math.floor(Math.random()*choices.length)];
  META.lastSkyVine={x:v.x,y:v.y};
  return v;
}
function drawSkyVine(x,y){
  ctx.save();
  uprightAt(x,y);
  const tip=Math.sin(G.t*1.4)*4;
  inkOval(0,0,28,9,'#142f28aa');
  for(let j=0;j<3;j++){
    ctx.strokeStyle=['#14392e','#44814b','#a9c862'][j];
    ctx.lineWidth=[13,8,2][j];
    ctx.beginPath();
    for(let i=0;i<=40;i++)ctx.lineTo(Math.sin(i*.32+j*.74)*6+tip*i/40,-i*4);
    ctx.stroke();
  }
  for(let i=1;i<=9;i++){
    const a=i%2?1:-1,y=-i*16;
    ctx.save();ctx.translate(0,y);ctx.scale(a,1);
    inkShape('#184838',0,0,13,-17,34,-18,21,-3);
    inkShape('#98c968',0,0,13,-17,34,-18,15,-10);
    inkShape('#ebde8e',0,0,24,-14,14,-7);
    ctx.restore();
  }
  bloom(tip,-161,20,'#f7df79');inkOval(tip,-161,5,8,'#fcf2bc');
  ctx.restore();
}
