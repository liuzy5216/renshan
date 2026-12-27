// 从契约召唤一只随从。移动、冷却与战斗目标仅存在于当前场景。
function isMount(id){return id==='stagcall'||id==='steedcall'}
function renderPets(){
  $('petPane').innerHTML='<p class="lvl-pts">一份契约召唤一位同伴 · 坐骑会自动骑乘</p>'+Object.entries(COMPANIONS).map(([id,[name,ch,source,desc]])=>{
    const active=META.equip.pet===id;
    return '<button class="frow" data-contract="'+(active?'':id)+'" '+(!active&&!bagCount(id)?'disabled':'')+'>'+itemArt(id)+'<span class="fmeta"><b>'+name+'</b><small class="fdesc">'+desc+' · '+source+'</small></span><span>'+(active?'收回':bagCount(id)?'召唤':'未获得')+'</span></button>';
  }).join('');
}
function tickCompanion(dt){
  const id=META.equip.pet;
  if(!COMPANIONS[id]){G.companion=null;return}
  if(G.companion?.id!==id)G.companion={id,x:P.x,y:P.y,cd:.25,mount:isMount(id)};
  const p=G.companion,foe=nearestEnemyTo(P.x,P.y,380);
  const bite=id==='foxcall',dart=id==='botcall',stag=id==='stagcall';
  const target=bite&&foe?foe:{x:P.x+46*Math.cos(G.t*1.8),y:P.y+43*Math.sin(G.t*1.8)};
  p.x=p.mount?P.x:lerp(p.x,target.x,Math.min(1,dt*8));
  p.y=p.mount?P.y:lerp(p.y,target.y,Math.min(1,dt*8));
  if((p.cd-=dt)>0||!foe)return;
  const d=hyp(foe.x-p.x,foe.y-p.y);
  const power=(9+plState().lv*.8)*(1+.25*G.mods.tame);
  if(stag||bite){
    if(d>foe.r+(stag?47:26)||stag&&hyp(P.vx,P.vy)<50)return;
    hitEnemy(foe,power*(stag?2.6:1.6),{quiet:true,angle:shotAngle(p,foe)});
    foe.slowT=Math.max(foe.slowT,.6);
  }else{
    fireProjectile(p,shotAngle(p,foe),432,{r:6,gearShot:dart?'bow':'orb',life:1.25,dmg:power*(dart?.8:1.4),
      hit:new Set(),pierce:dart||p.mount?2:1},7);
  }
  if(Math.random()<.15*G.mods.spirit_sync)soulShots(G.mods.dmg,1,0,.72);
  p.cd=(dart?.53:1.04)*(1-.15*G.mods.bond);
}
function drawCompanion(p){
  const [name,,source,,tint]=COMPANIONS[p.id];
  ctx.save();uprightAt(p.x,p.y,(p.id==='foxcall'?10:37)+Math.sin(G.t*6)*3);
  ctx.scale(.94,.94);
  if(p.id==='foxcall'){
    inkShape(tint,-6,2,-21,-4,-26,-16,-10,-11,5,0);
    inkShape('#fff8df',-26,-16,-14,-12,-20,-8);
    inkShape(tint,-12,-15,-3,-9,10,-15,12,2,0,9,-11,3);
    inkShape('#fff8df',-11,1,0,4,12,0,0,10);
  }else{
    for(const s of [-1,1]){
      const y=Math.sin(G.t*24)*9-6;
      inkShape(tint,s*4,0,s*24,y-10,s*20,y+1,s*3,6);
      inkShape('#fff6ca',s*8,0,s*21,y-5,s*12,3);
    }
    inkOval(0,0,11,10,'#1e333b');inkOval(0,-2,9,8,tint);
    inkShape('#b5622d',-3,3,4,3,0,9);
  }
  for(const s of [-1,1])inkOval(s*5,-2,1.8,2.2,'#152636');
  ctx.restore();
}
function drawMount(p,face,step){
  const c=COMPANIONS[p.id][4],dark='#233342';
  ctx.save();ctx.scale(face,1);
  for(const s of [-1,1])for(const j of [-1,1]){
    const x=s*13+j*4,y=j*s*Math.sin(G.t*14)*8*step;
    inkShape(dark,x-3,-16,x+3,-14,x+y+3,2,x+y-2,2);
  }
  inkOval(0,-16,24,10,dark);inkOval(-1,-18,22,9,c);
  inkShape(c,8,-18,17,-38,29,-40,38,-27,32,-24,23,-27,21,-12);
  inkShape(dark,18,-39,12,-46,21,-41,27,-47,27,-40);
  if(p.id==='stagcall')for(const x of [18,26])inkShape('#ffe094',x,-37,x-8,-56,x-4,-52,x,-47,x+4,-53,x+1,-41);
  inkOval(27,-34,2,2,dark);ctx.restore();
}
function drawForm(id){
  const boss=BOSSDEF[id],r=boss?.r||ETYPES[id]?.r||17;
  ctx.save();ctx.translate(0,-19);ctx.scale(22/r,22/r);
  drawMonster({x:0,y:0,face:P.aim,type:boss?'boss':id,bk:boss?id:null,r,t:G.t,appear:1,mode:P.dashT?'dash':'walk',seed:.5},ctx);
  ctx.restore();
}
function trySoulDrop(e,id){
  if(!ACCESSORY_SLOTS.some(s=>META.equip[s]==='catcher'))return;
  const item='spirit_'+id,book=codex();
  if(soulHunt(id).earned||book.pending[item]||Math.random()>=(BOSSDEF[id] ? .14 : .04))return;
  dropTrophy(e,item);book.unread=id;
}
function ownSoul(id){
  const book=codex();
  soulHunt(id).earned=true;book.unread=id;delete book.pending['spirit_'+id];
  banner('获得化形魄 · '+SOULS[id].name,'按 B 装备化形，怒气满按 Q 施放'+SOULS[id].skill);
  metaDirty=true;return true;
}

BUILDS.lodge={name:'松梁小筑',size:122,r:116,heal:5,ch:'舍'};
const TOWNSFOLK=[
  {id:'builder',name:'筑师·鲁七',ch:'工',role:'山居木匠',ox:-185,oy:82,col:'#995c39',
    greet:'「斧子伐木，镐子凿岩。备好材料，我就在营地旁替你起座能休养的屋子。」',
    trades:[{id:'build_lodge',name:'建造松梁小筑',ch:'舍',desc:'在营地附近自动选址。靠近每秒恢复 5 点生命。',cost:{mu:16,shi:12,teng:6}}]},
  {id:'scribe',name:'图师·墨衡',ch:'图',role:'藏图人',ox:-208,oy:-177,col:'#44568b',
    greet:'「见过机关的活络劲儿，就能看懂我这卷图了。」',
    trades:[{id:'learn_map',name:'机巧残图',ch:'图',out:'plan',cost:{mo:3,cog:2},desc:'在行囊研读，智慧 +3'},
      {id:'buy_catcher',name:'引魄铃',ch:'铃',out:'catcher',cost:{gem:1,cog:3,gu:4},desc:'装备后斩妖才有机会掉化形魄'}]},
  {id:'keeper',name:'牧人·铃音',ch:'牧',role:'驯兽师',ox:216,oy:-180,col:'#487d5a',
    greet:'「鹿能驮你走远路，狐狸替你拦敌。契约收进宠物栏就能同行。」',
    trades:[{id:'deer',ch:'鹿',name:'云角鹿契',out:'stagcall',cost:{cao:15,teng:8,gu:12},desc:'自动骑乘，移动速度提升 32%'},
      {id:'foxpet',ch:'狐',name:'踏雪狐契',out:'foxcall',cost:{gu:9,cao:6},desc:'追咬和减速'}]},
  {id:'engineer',name:'机师·公输翎',ch:'机',role:'机关师',ox:211,oy:149,col:'#896445',
    greet:'「余下的齿轮不要卖。配上精密仪器，能做帮手和脚力。」',
    trades:[{id:'parts',ch:'仪',name:'精密仪器',out:'precision',cost:{cog:5,tie:4},desc:'星轮蜂和铁蹄驹的核心'},
      {id:'powder',ch:'爆',name:'破阵罐 ×3',out:'bomb',n:3,cost:{song:2,cog:2},desc:'投向准星，炸碎一般岩壁'}]}
];
for(const n of TOWNSFOLK)realmNpcs.push({...n,x:0,y:0});
for(const [id,price] of [['birdcall',88],['plan',54],['flask',12],['bomb',18]]){
  const {name,desc,ch}=ITEMS[id];merchant.trades.push({id:'buy_'+id,name,desc,ch,out:id,n:1,price});
}
function orderLodge(cost){
  if(realmId!=='surface'||G.annex||curNpc?.id!=='builder'||G.state!=='npc')return false;
  if(builds.some(b=>b.type==='lodge')){toast('松梁小筑已经落成');return false}
  for(let r=278;r<=566;r+=48)for(let j=0;j<24;j++){
    const a=2.84+j*TAU/24,x=Math.round(START.x+r*Math.cos(a)),y=Math.round(START.y+r*Math.sin(a));
    if(!buildOkAt('lodge',x,y)||builds.some(b=>hyp(b.x-x,b.y-y)<130)||nodes.some(b=>hyp(b.x-x,b.y-y)<91)||
      chests.some(b=>hyp(b.x-x,b.y-y)<240)||realmNpcs.some(b=>hyp(START.x+b.ox-x,START.y+b.oy-y)<115))continue;
    if(!stockHas(cost))return false;
    stockPay(cost);
    builds.push({x,y,type:'lodge',t:0,cd:0,fire:0,warm:0});rebuildSolids();
    closeNpcModal();saveNow();renderBag();
    banner('松梁小筑落成',huntBearing({x,y})+' · 靠近休养');return true;
  }
  toast('营地附近没有空地，未扣材料');return false;
}
function drawLodge(b){
  ctx.save();uprightAt(b.x,b.y);
  inkOval(0,0,84,24,'#101c2870');
  inkShape('#462d25',-66,-56,66,-56,66,0,0,9,-66,0);
  inkShape('#ddbf88',-61,-54,61,-54,61,-2,-61,-2);
  for(const s of [-1,1]){
    ctx.fillStyle='#734433';ctx.fillRect(s*40-14,-44,28,30);
    ctx.fillStyle='#ffdc91';for(let j=0;j<3;j++)ctx.fillRect(s*40-11+j*8,-41,6,23);
    bloom(s*40,-26,32,'#ffbf52');
  }
  inkShape('#522c27',-16,3,-16,-48,16,-48,16,3);
  for(const y of [-5,0,5])inkShape('#203742',-84,-55+y,-46,-91+y,48,-91+y,84,-55+y,0,-51+y);
  for(let i=-7;i<=7;i++){
    inkShape('#4c7076',i*10,-54,i*6,-87,i*6+4,-87,i*10+4,-54);
  }
  inkShape('#18262b',-87,-54,0,-49,87,-54,81,-47,0,-41,-81,-47);
  ctx.textAlign='center';ctx.fillStyle='#ffedc6';ctx.font='bold 14px serif';ctx.fillText('松梁小筑',0,-64);
  ctx.restore();
}
function drawPortal(b){
  const c=b.type==='portal_tide'?'#6deafa':'#ff8957';
  ctx.save();uprightAt(b.x,b.y);bloom(0,-32,62,c);
  inkOval(0,-34,31,44,'#172838');
  for(let i=0;i<3;i++){
    ctx.beginPath();ctx.ellipse(0,-34,20+i*5,32+i*6,0,G.t+i*2,G.t+i*2+4.9);
    ctx.strokeStyle=i===1?'#ecd39d':c;ctx.lineWidth=3;ctx.stroke();
  }
  ctx.restore();
}
