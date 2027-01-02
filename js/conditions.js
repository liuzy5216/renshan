// 天候与山中异象按山图种子和游戏时钟轮转。切层、读档不会额外触发一轮奖励。
const SKIES={
  surface:['晴','细雨','薄雾','飞雪','雷雨','落叶'],
  sky:['流云','雷雨','飞雪','晴'],tide:['潮雾','细雨','雷雨'],
  cave:['磷光','落尘','幽雾'],ash:['火山灰','火雨','熔光']
};
// 天然异象每百秒末尾开启；召唤挑战另存倒计时和击杀数，不参与自然抽签。
const OMENS={
  金风:{hint:'山钱翻倍'},
  百草生:{hint:'采药增收',lands:['surface','cave','sky']},
  星落:{lands:['surface','sky','ash']},
  机潮:{hint:'机械兽出没',boss:'clocklord',foes:MACHINES},
  霜狩:{hint:'霜棱灵结群',boss:'frost',lands:['surface','sky'],foes:['iceling','rimewolf','snowbell']},
  火羽雨:{hint:'焰心鬼出没',boss:'flame',lands:['surface','ash'],foes:['flare','blazeboar','sunbud']},
  回澜:{hint:'洄潮灵出没',boss:'whale',lands:['surface','tide'],foes:['eddy','surgeotter','pearlclam']},
  雷鸣:{hint:'鸣电隼出没',boss:'stormbird',lands:['surface','sky'],foes:['volta','sparkhare','bellbud']}
};
const RAIDS={
  百兽围猎:{item:'beastcall',name:'引兽角',ch:'角',need:6,coins:55,seconds:75,tint:'#bb7252',
    foes:['dog','fox','wolf','boar'],cost:{gu:4,mu:2,teng:2},where:'bag'},
  千机试炼:{item:'gearcall',name:'逆转机匣',ch:'匣',need:9,coins:150,seconds:100,boss:'clocklord',tint:'#59b5c2',
    foes:['needle','harvester','brassbug','prism','mortar','coil'],cost:{cog:3,tie:4,precision:1},where:'bench'}
};
for(const [omen,r] of Object.entries(RAIDS)){
  const lock=r.boss?'先击败'+BOSSDEF[r.boss].name+'。':'';
  frontierItem(r.item,r.name,r.ch,{kind:'use',omen,tint:r.tint,
    desc:lock+'在刃山地表使用，开启「'+omen+'」。'+r.seconds+' 秒内击败 '+r.need+' 只金环目标，得 '+r.coins+' 山钱。'},r.cost,r.where);
  RECIPES.at(-1).grp='异象召唤';
}
function activeRaid(){
  return realmId==='surface'&&G.raid&&RAIDS[G.raid.name]&&G.raid.left>0?G.raid:null;
}
function conditions(t=G.elapsed){
  const seed=routeSeed()>>>0, skies=SKIES[realmId],cycle=Math.floor(t/100);
  const weather=skies[(Math.floor(t/40)+seed)%skies.length],raid=activeRaid();
  if(raid)return {weather,event:raid.name,left:Math.ceil(raid.left)};
  let event='';
  if(t%100>=65){
    const pool=Object.keys(OMENS).filter(id=>{
      const rule=OMENS[id];
      return (!rule.lands||rule.lands.includes(realmId))&&(!rule.boss||bossKilledCount(rule.boss)>0);
    });
    event=pool[(cycle+seed)%pool.length];
  }
  return {weather,event,left:Math.ceil(100-t%100)};
}
function omenText({event,left}){
  if(!event||event==='星落')return '';
  const r=RAIDS[event];
  return event+' · '+(r?G.raid.kills+'/'+r.need:OMENS[event].hint)+' '+left+'秒';
}
function startRaid(id){
  const name=ITEMS[id].omen,rule=RAIDS[name];
  if(!rule||!['playing','bag'].includes(G.state)||!bagCount(id))return false;
  let reason;
  if(realmId!=='surface')reason='请在刃山地表使用';
  else if(rule.boss&&!bossKilledCount(rule.boss))reason='需先击败'+BOSSDEF[rule.boss].name;
  else if(activeRaid()||G.arena||bossBusy())reason='已有挑战或首领战';
  else if(!raidSpot())reason='请到开阔处吹响号令';
  if(reason){toast(reason,true);return false}
  if(!bagTake(id,1))return false;
  if(bagOpen)closeBag();
  G.raid={name,kills:0,left:rule.seconds,next:0};
  G.campGrace=false;G.meteors=[];G.skyStrike=null;
  saveMeta();syncHUD();SFX.wave();return true;
}
function raidSpot(){
  const base=rand(0,TAU);
  for(let i=0;i<18;i++){
    const a=base+i*2.4,d=240+38*(i%4),x=P.x+Math.cos(a)*d,y=P.y+Math.sin(a)*d;
    if(!hitWall(x,y,28)&&clearSight(P.x,P.y,x,y))return {x,y};
  }
}
function tickRaid(raid,dt){
  raid.left-=dt;raid.next-=dt;
  if(raid.left<=0){G.raid=null;toast('挑战结束 · 未达目标');saveNow();return}
  const r=RAIDS[raid.name];
  if(raid.next>0||G.arena||bossBusy()||countAlive()>=MAX_FOES)return;
  for(const e of enemies)if(e.raid===raid&&hyp(e.x-P.x,e.y-P.y)>1000)e.dead=true;
  const alive=enemies.filter(e=>!e.dead&&e.raid===raid).length;
  if(alive>=3||alive+raid.kills>=r.need)return;
  const p=raidSpot();
  raid.next=p?2.6:.5;
  if(!p)return;
  const e=spawnEnemy(r.foes[(raid.kills+alive)%r.foes.length],p.x,p.y);
  e.raid=raid;
}
function scoreRaid(e){
  const raid=activeRaid();
  if(!raid||e.raid!==raid)return;
  const rule=RAIDS[raid.name];
  if(++raid.kills>=rule.need){
    G.raid=null;earnCoins(rule.coins);
    toast(raid.name+'完成 · 山钱 +'+rule.coins);
  }
  metaDirty=true;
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
  toast('白芷重获自由，与多宝在山口等你');
}
// 一阵流星共用风向和生成时的地形。按圆盘面积均匀取点，落下途中不再读取玩家位置。
function meteorShower(){
  if(!OMENS.星落.lands.includes(realmId))return;
  const zone=biomeAt(P.x,P.y),drift=rand(100,210),wave=[];
  const count=5+Math.floor(Math.random()*4),px=Math.floor(P.x/CHUNK),py=Math.floor(P.y/CHUNK);
  for(let i=0;i<100&&wave.length<count;i++){
    const a=rand(0,TAU),d=410*Math.sqrt(Math.random());
    const x=P.x+Math.cos(a)*d,y=P.y+Math.sin(a)*d;
    if(biomeAt(x,y)!==zone||hitWall(x,y,18)||overCloud(x,y,16))continue;
    const cx=Math.floor(x/CHUNK),cy=Math.floor(y/CHUNK),c=chunks[cx+','+cy];
    if(!c||c.ruinRect&&ptInRect(x,y,c.ruinRect,24))continue;
    // 半径小于一块山。斜跨两条边界时，检查两次越界之间经过的山块。
    if(cx!==px&&cy!==py){
      const tx=(Math.max(px,cx)*CHUNK-P.x)/(x-P.x),ty=(Math.max(py,cy)*CHUNK-P.y)/(y-P.y);
      if((tx<ty?pickBiome(cx,py):pickBiome(px,cy))!==zone)continue;
    }
    if(wave.some(m=>hyp(m.x-x,m.y-y)<85))continue;
    wave.push({x,y,age:-rand(0,.17),flight:rand(.47,.75),drift:drift+rand(-14,14),metal:false});
  }
  if(Math.floor(G.elapsed/2)%3===0){
    const sites=wave.filter(craterSite);
    if(sites.length)sites[Math.floor(Math.random()*sites.length)].metal=true;
  }
  (G.meteors??=[]).push(...wave);
}
function tickMeteors(dt){
  const list=G.meteors??=[];
  for(let i=list.length-1;i>=0;i--){
    const m=list[i];
    if(!m.power&&!OMENS.星落.lands.includes(realmId)){list.splice(i,1);continue}
    m.age+=dt;
    if(m.age>=m.flight&&!m.hit){
      m.hit=true;
      landMeteor(m);
      if(G.meteors!==list)return;
      for(let j=0;j<6;j++)parts.push(makePart(m.x,m.y,rand(-84,84),rand(-90,48),rand(2,4),'ember',.28));
    }
    if(m.age>m.flight+.24)list.splice(i,1);
  }
}
function updateConditions(dt){
  updateTraps();if(G.state!=='playing')return;
  tickMeteors(dt);if(G.state!=='playing')return;
  const {weather,event}=conditions(),raid=activeRaid();
  if(raid&&!G.arena&&!bossBusy())tickRaid(raid,dt);
  if(event==='星落')G.skyStrike=null;
  if(G.skyStrike){
    const s=G.skyStrike;
    s.life-=dt;
    if(s.life<=0){
      G.skyStrike=null;
      if(hyp(P.x-s.x,P.y-s.y)<s.r)hurtPlayer(21,s.x,s.y);
      G.flash=Math.max(G.flash,.26);
      spawnBolt({x:s.x+40,y:s.y-440},s,.38);
    }
  }
  if(G.campGrace||G.state!=='playing')return;
  const beat=gap=>Math.floor((G.elapsed-dt)/gap)!==Math.floor(G.elapsed/gap);
  if(event==='星落'){
    if(beat(2))meteorShower();
    return;
  }
  const foes=OMENS[event]?.foes;
  if(foes&&beat(5)&&!bossBusy()&&countAlive()<spawnLimit(true)+1){
    spawnFromNight(foes[Math.floor(G.elapsed/5)%foes.length]);
  }
  if(beat(8)&&(weather==='雷雨'||weather==='火雨'))G.skyStrike={x:P.x,y:P.y,r:59,life:1.24};
}
function drawStrike(){
  for(const m of G.meteors||[]){
    if(m.age<0)continue;
    const t=Math.max(0,1-m.age/m.flight),x=m.x+t*m.drift,y=m.y-t*620-groundZ(m.x,m.y);
    ctx.save();ctx.translate(x,y);
    if(!m.hit){
      if(m.power){ctx.globalAlpha=.86;bloom(0,0,50,'#8ceeff')}
      inkShape('#ff9c5455',-10,-3,m.drift*.36,-220,10,3);
      inkShape('#ffe080',-5,0,m.drift*.21,-130,6,0);
      bloom(0,0,m.metal?53:36,m.power?'#62e5ff':'#ffab41');
      inkOval(0,0,m.metal?13:8,m.metal?15:11,pigment(ctx,0,0,14,'#fff',m.power?'#bfffff':'#fff5bd',m.power?'#6189ef':'#ff6e27'));
    }else{
      const k=(m.age-m.flight)/.24;
      ctx.globalAlpha=1-k;bloom(0,0,28+42*k,'#ffaf54');
      inkOval(0,0,5+28*k,3+17*k,'#ffe7a7');
    }
    ctx.restore();
  }
  const s=G.skyStrike;
  if(!s)return;
  ctx.save();ctx.translate(s.x,s.y-groundZ(s.x,s.y));
  ctx.strokeStyle='#ff8370';ctx.lineWidth=3;ctx.fillStyle='#e92c2077';
  for(const r of [s.r,s.r*s.life/1.24]){
    ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.stroke();ctx.fill();
  }
  ctx.restore();
}
function drawConditions(){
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
  const tint=({金风:'#ffd680',百草生:'#83da92',火羽雨:'#ff843e',回澜:'#8ee4ed',霜狩:'#dcf8ff',雷鸣:'#dcafff',机潮:'#ecc971'})[event]||({飞雪:'#fff',落尘:'#dfbf97',火山灰:'#3d2220',落叶:'#df9b42',熔光:'#ff7f35',磷光:'#8afedf'})[weather];
  if(tint)for(const [u,v,s] of motes.slice(0,95)){
    const t=G.t*(.6+s);
    ctx.globalAlpha=.35+.5*s;
    inkOval((u*W+t*50+26*Math.sin(t+u*7)+W)%W,(v*H+t*73)%H,1.6+s,weather==='落叶'?4:1+s,tint);
  }
  ctx.restore();
}
