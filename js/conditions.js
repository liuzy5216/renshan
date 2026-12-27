// 天候与山中异象按山图种子和游戏时钟轮转。切层、读档不会额外触发一轮奖励。
const SKIES={
  surface:['晴','细雨','薄雾','飞雪','雷雨','落叶'],
  sky:['流云','雷雨','飞雪','晴'],tide:['潮雾','细雨','雷雨'],
  cave:['磷光','落尘','幽雾'],ash:['火山灰','火雨','熔光']
};
const OMENS=['机潮','星落','金风'];
function conditions(t=G.elapsed){
  const seed=routeSeed()>>>0, skies=SKIES[realmId],cycle=Math.floor(t/100);
  const weather=skies[(Math.floor(t/40)+seed)%skies.length];
  const event=t%100>=65?OMENS[(cycle+seed)%3]:'';
  return {weather,event,left:Math.ceil(100-t%100)};
}
function residentHere(n){
  if(n.id==='builder')return G.kills>=3;
  if(n.id==='scribe')return G.kills>=8;
  if(n.id==='keeper')return G.bossKills>=1;
  if(n.id==='engineer')return G.bossKills>=2;
  if(n.id==='merchant')return G.kills>=5||!!G.foundVault;
  if(n.id==='smith')return G.bossKills>0;
  if(n.id==='herbalist')return !!G.foundVault;
  return true;
}
realmNpcs.push({id:'herbalist',name:'采药人·白芷',ch:'药',role:'草木郎中',ox:153,oy:59,x:0,y:0,col:'#588778',
  greet:'「多谢少侠替我打开遗迹的石门。我在山里采到的草药，尽管拿来换。」',
  trades:[{id:'h_pill',ch:'丹',name:'九转大还丹',out:'pill_high',n:1,cost:{cao:7,shui:2},desc:'回复 120 生命与 40 怒气'},
  {id:'h_thread',ch:'丝',name:'韧藤丝',out:'silk',n:1,cost:{teng:5,cao:3},desc:'轻甲与饰品材料'}]});
// 第一座解封的遗迹里可直接与白芷说话。拿取宝箱也能完成营救。
function vaultGuest(){
  if(G.foundVault)return null;
  const chest=chests.find(c=>c.seal&&sealStage(c.seal)===3&&!openedKeys[c.ruinKey]&&hyp(P.x-c.x,P.y-c.y)<540);
  if(!chest)return null;
  return {...realmNpcs.find(n=>n.id==='herbalist'),x:chest.x+92,y:chest.y+12,guest:true,walking:false};
}
function rescueHerbalist(){
  if(G.foundVault)return;
  G.foundVault=true;
  toast('白芷重获自由，与多宝在营地等你');
}
function updateConditions(dt){
  updateTraps();
  if(G.annex)return;
  const {weather,event}=conditions();
  if(event&&event!==conditions(G.elapsed-dt).event){
    banner(event,{机潮:'机械兽出没，先拆掉织补蛛',星落:'避开金色落点，捡取寒铁',金风:'斩妖获得双倍山钱'}[event]);
  }
  if(G.skyStrike){
    const s=G.skyStrike;
    s.life-=dt;
    if(s.life<=0){
      G.skyStrike=null;
      if(hyp(P.x-s.x,P.y-s.y)<s.r)hurtPlayer(21,s.x,s.y);
      if(s.star)spawnDrop(s.x,s.y,'han',1,80);
      G.flash=Math.max(G.flash,.26);
      spawnBolt({x:s.x+40,y:s.y-440},s,.38);
    }
  }
  if(G.campGrace||Math.floor((G.elapsed-dt)/8)===Math.floor(G.elapsed/8))return;
  if(event==='机潮'&&countAlive()<spawnLimit(true)&&!enemies.some(e=>e.type==='boss'&&!e.dead)){
    spawnFromNight(MACHINES[Math.floor(G.elapsed/8)%MACHINES.length]);
  }
  const star=event==='星落';
  if(star||weather==='雷雨'||weather==='火雨'){
    G.skyStrike={x:P.x,y:P.y,r:star?76:59,star,life:1.24};
  }
}
function drawStrike(){
  const s=G.skyStrike;
  if(!s)return;
  ctx.save();ctx.translate(s.x,s.y-groundZ(s.x,s.y));
  ctx.strokeStyle=s.star?'#ffe095':'#ff8370';ctx.lineWidth=3;
  ctx.fillStyle=s.star?'#ffbc4366':'#e92c2077';
  for(const r of [s.r,s.r*s.life/1.24]){
    ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.stroke();ctx.fill();
  }
  ctx.restore();
}
function drawConditions(){
  if(G.annex)return;
  const {weather,event}=conditions(),rain=weather.includes('雨');
  ctx.save();
  if(weather.includes('雾')){
    const fog=ctx.createRadialGradient(W/2,H/2,45,W/2,H/2,Math.max(150,Math.min(W,H)*.61));
    fog.addColorStop(0,'#abcaca00');fog.addColorStop(1,'#819aaaba');
    ctx.fillStyle=fog;ctx.fillRect(0,0,W,H);
  }
  if(rain){
    ctx.fillStyle=weather==='火雨'?'#a52a2330':'#10254036';ctx.fillRect(0,0,W,H);
    ctx.strokeStyle=weather==='火雨'?'#ffac60cc':'#b1d8ff8f';ctx.beginPath();
    for(const [u,v,s] of motes){
      const t=G.t*(.6+s);
      const x=(u*W+t*170)%W,y=(v*H+t*620)%H;
      ctx.moveTo(x,y);ctx.lineTo(x+5,y+18);
    }
    ctx.stroke();
  }
  const tint=event==='金风'?'#ffd680':({飞雪:'#fff',落尘:'#dfbf97',火山灰:'#3d2220',落叶:'#df9b42',熔光:'#ff7f35',磷光:'#8afedf'})[weather];
  if(tint)for(const [u,v,s] of motes.slice(0,95)){
    const t=G.t*(.6+s);
    ctx.globalAlpha=.35+.5*s;
    inkOval((u*W+t*50+26*Math.sin(t+u*7)+W)%W,(v*H+t*73)%H,1.6+s,weather==='落叶'?4:1+s,tint);
  }
  ctx.restore();
}
