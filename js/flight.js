// 体力与上一个实地落脚点跟随人物在该山图的访问记录。换境时重新蓄满。
function resetFlight(saved){
  const anchor=saved?.bank;
  P.flight={
    energy:clamp(saved?.energy??100,0,100),
    bank:anchor?{...anchor}:{x:P.x,y:P.y},
    wingUsed:!!saved?.wingUsed,resting:!!saved?.resting
  };
  // 旧人物可能保存在云隙中，找一个最近的实地，避免耗尽时回到半空。
  const f=P.flight;
  if(realmId==='sky'&&overCloud(f.bank.x,f.bank.y)){
    for(let n=1;n<=20;n++){
      for(const [dx,dy] of [[1,1],[1,-1],[-1,1],[-1,-1]]){
        const x=P.x+dx*n*12,y=P.y+dy*n*12;
        if(!overCloud(x,y,P.r)&&!hitWall(x,y,P.r)){f.bank={x,y};return}
      }
    }
    f.bank={x:START.x,y:START.y};
  }
}
function tickFlight(dt){
  if(G.annex)return;
  if(realmId!=='sky')return;
  if(!P.flight)resetFlight();
  const f=P.flight;
  if(f.resting&&overCloud(P.x,P.y)){
    P.x=f.bank.x;P.y=f.bank.y;P.vx=P.vy=P.dashT=0;
  }
  if(!overCloud(P.x,P.y)){
    f.wingUsed=false;f.energy=Math.min(100,f.energy+dt*34);
    if(f.energy>=25)f.resting=false;
    if(!overCloud(P.x,P.y,3)){f.bank.x=P.x;f.bank.y=P.y}
    return;
  }
  f.energy=Math.max(0,f.energy-dt*(G.mods.soar?16:24));
  if(f.energy>0&&!f.resting)return;
  if(!f.resting)toast('体力耗尽，御风返回岸边 · 恢复至 25 再起飞');
  f.resting=true;
  P.x=f.bank.x;P.y=f.bank.y;
  P.vx=P.vy=P.dashT=0;P.dashHits=null;
  resolveWalls(P,P.r);
  updateCam(1);
}
function syncFlightHUD(){
  const meter=$('flightMeter');
  meter.hidden=realmId!=='sky'||!!G.annex;
  if(meter.hidden)return;
  const energy=P.flight?.energy??100;
  $('flightFill').style.transform='scaleX('+(energy/100)+')';
  meter.classList.toggle('tired',energy<25);
  setText($('flightValue'),Math.ceil(energy));
  setText($('flightLabel'),P.flight?.resting?'歇':'飞');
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
  if(G.annex)return;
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
