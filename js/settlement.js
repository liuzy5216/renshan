// 家具与作坊共用建造、回收、科技树和物品图。作坊内的专属配方必须在对应设施前制作。
const WORKSHOPS={sawmill:'锯木台',loom:'织布机',kiln:'陶窑',stove:'灶台'};
const COMFORT={bed:12,shelf:8,lantern:8,window:6};
const HOME_GOODS=[
  ['sawmill','锯木台','锯',{mu:8,tie:2},0],['loom','织布机','织',{mu:6,teng:4},0],
  ['kiln','陶窑','窑',{shi:10,mu:3},0],['stove','灶台','灶',{shi:6,mu:2},0],
  ['well','石井','井',{shi:6,teng:2},4],['field','菜畦','田',{mu:3,cao:2},0],
  ['shed','采矿棚','矿',{shi:5,mu:6,tie:2},0],
  ['sofa','长榻','榻',{plank:2,cord:2},9,'sawmill'],['screen','花鸟屏风','屏',{plank:2,cao:2},12,'sawmill'],
  ['vase','青瓷花瓶','瓶',{shi:3,cao:2},10,'kiln'],['bonsai','松景盆栽','松',{shi:2,song:1},12,'kiln'],
  ['rug','山纹毯','毯',{teng:4,mu:1},10,'loom'],['scroll','云崖画卷','画',{teng:3,mo:1},13,'loom'],
  ['chime','风铃','铃',{tong:2,teng:1},8],['teaset','茶案','茶',{mu:4,shi:2},8],
  ['fishbowl','锦鲤缸','鲤',{shi:4,shui:1},14,'kiln'],['fireplace','暖炉','炉',{brick:3,mu:3},11],
  ['planter','花箱','花',{mu:3,cao:3},7],['lampstand','落地宫灯','宫',{mu:2,teng:2,song:1},9],
  ['wardrobe','衣柜','柜',{plank:3,nail:2},9,'sawmill']
];
BUILD_PAGES.splice(3,0,HOME_GOODS.slice(0,7).map(v=>v[0]),HOME_GOODS.slice(7,14).map(v=>v[0]),HOME_GOODS.slice(14).map(v=>v[0]));
for(const [id,name,ch,cost,score,where] of HOME_GOODS){
  COMFORT[id]=score;
  BUILDS[id]={name,ch,size:48,decor:true,houseGood:true,station:!!WORKSHOPS[id]};
  const note=score?' · 满意度 +'+score:'';
  frontierItem(id,name,ch,{kind:'build',desc:(WORKSHOPS[id]?'靠近按交互键加工':where?WORKSHOPS[where]+'制作':'山居设施')+note},cost,where||'bag');
  RECIPES.at(-1).grp=where?'家居陈设':'山居设施';
}
frontierItem('rice','山粟','粟',{kind:'mat',desc:'农耕收获，可在灶台熬粥。'});
frontierItem('porridge','山粟粥','粥',{kind:'use',heal:38,desc:'恢复 38 点生命。'},{rice:2},'stove');
frontierItem('soup','灵草羹','羹',{kind:'use',heal:65,rage:12,desc:'恢复 65 点生命和 12 点怒气。'},{rice:3,cao:2},'stove');
for(const [where,out,cost,n] of [['sawmill','plank',{mu:3},4],['loom','cord',{teng:3},4],['kiln','brick',{shi:3},4]]){
  const {ch,name}=ITEMS[out];
  RECIPES.push({id:where+'_'+out,where,out,n,cost,ch,name:name+' ×'+n,grp:'批量加工'});
}
const CHORES={
  wood:{name:'伐木',id:'mu',n:3,seconds:42,tool:'sawmill'},
  mine:{name:'采矿',id:'tie',n:1,seconds:65,tool:'shed'},
  farm:{name:'耕种',id:'rice',n:3,seconds:38,tool:'field'}
};
function homeInfo(home){
  const contents=home.type==='lodge'?builds.filter(b=>hyp(home.x-b.x,home.y-b.y)<=168):homeRooms.get(home)||[];
  const types=new Set(contents.map(b=>b.type));
  const score=Math.min(100,35+[...types].reduce((n,t)=>n+(COMFORT[t]||0),0));
  const boxes=contents.filter(b=>b.type==='chest');
  const work=CHORES[home.job];
  const interval=work?Math.ceil(work.seconds/(1+score/100+(types.has(work.tool)?.5:0))):0;
  return {score,work,boxes,interval,types,station:work&&contents.find(b=>b.type===work.tool)};
}
function orderChore(home,job){
  if(!home?.resident||realmId!=='surface'||!houses().includes(home)||job&&!Object.hasOwn(CHORES,job))return false;
  if(home.job!==job){home.job=job;home.since=G.elapsed;home.turn=0;home.full=false;home.workTarget=null;tickHouseholds(true);saveNow()}
  return true;
}
function workStatus(home){
  const {score,work,boxes,interval,types}=homeInfo(home);
  const name=NPCS.find(n=>n.id===home.resident)?.name;
  if(!name)return '';
  const detail=!work?'休息中':!boxes.length?'待放木箱':home.full?'箱满 · 暂停':
    work.name+' · '+Math.max(0,Math.ceil(interval-(G.elapsed-home.since)))+' 秒后入箱';
  const bonus=score>=80?'双份收获':score>=60?'已解锁专售 · 80 双份收获':'60 解锁专售';
  return '<b>'+name+' · 满意度 '+score+'</b><small>'+bonus+' · '+detail+'</small>'+
    (work?'<small>'+({wood:'木料、松脂',mine:'铁矿、铜矿',farm:'山粟、灵草'})[home.job]+' · '+interval+' 秒一轮 · '+BUILDS[work.tool].name+(types.has(work.tool)?'已提速':'可提速')+'</small>':'');
}
function chorePanel(home){
  if(!home?.resident)return '';
  return '<div class="chore"><div data-shift="'+builds.indexOf(home)+'">'+workStatus(home)+'</div>'+
    [...Object.entries(CHORES),['',{name:'休息'}]].map(([job,v])=>'<button type="button" data-work="'+job+'" data-house="'+builds.indexOf(home)+
    '" aria-pressed="'+((home.job||'')===job)+'">'+v.name+'</button>').join('')+'</div>';
}
function handleWork(e){
  const btn=e.target.closest('[data-work]');
  if(!btn)return false;
  if(orderChore(builds[+btn.dataset.house],btn.dataset.work)){
    if(npcOpen)renderNpcModal();else renderHousing();
  }
  return true;
}
function depositHarvest(boxes,id,n){
  for(const chest of boxes){
    const stack=chest.items?.find(s=>s.id===id);
    if(stack){stack.n+=n;return true}
  }
  const box=boxes.find(b=>(b.items?.length||0)<8);
  if(!box)return false;
  (box.items??=[]).push({id,n});return true;
}
// 按山图游玩时间结算，离开地表后只补算实际经过的游戏时间。满箱时保留一轮待入库。
function tickHouseholds(force=false){
  if(realmId!=='surface'||!force&&G.elapsed<(G.workAt||0))return;
  G.workAt=G.elapsed+1;
  for(const home of builds){
    if(!home.resident||!home.job)continue;
    const {score,work,boxes,interval,station}=homeInfo(home);
    home.workTarget=null;
    if(!work)continue;
    home.since??=G.elapsed;
    if(!boxes.length){home.since=G.elapsed;continue}
    home.full=false;
    while(G.elapsed-home.since>=interval){
      const turn=(home.turn||0)+1;
      let id=work.id;
      if(home.job==='mine'&&turn%2===0)id='tong';
      if(home.job==='wood'&&turn%4===0)id='song';
      if(home.job==='farm'&&turn%3===0)id='cao';
      const n=(id==='song'?1:work.n)*(score>=80?2:1);
      if(!depositHarvest(boxes,id,n)){
        home.full=true;home.since=G.elapsed-interval;break;
      }
      home.turn=turn;home.since+=interval;metaDirty=true;
    }
    if(!home.full)home.workTarget=G.elapsed-home.since>=interval-4?boxes[0]:station||home;
  }
  if(buildMode&&!$('housing').hidden)for(const el of $('housing').querySelectorAll('[data-shift]')){
    const home=builds[+el.dataset.shift];if(home)el.innerHTML=workStatus(home);
  }
}
function residentOffers(n){
  if(!n?.home||homeInfo(n.home).score<60)return [];
  const id=({guide:'plan',merchant:'precision',builder:'wardrobe',scribe:'scroll',smith:'alloy',
    keeper:'magpiecall',engineer:'cog',herbalist:'soup'})[n.id]||'salve';
  const {name,ch}=ITEMS[id];
  return [{id:'home_'+id,out:id,ch,name,desc:'满意度专售 · '+ITEMS[id].desc,price:id==='magpiecall'?80:id==='cog'?14:36}];
}
function buyHomeOffer(id){
  if(!npcOpen||G.state!=='npc')return false;
  const offer=residentOffers(curNpc).find(t=>t.id===id);
  if(!offer||!(META.coins>=offer.price))return toast('山钱不足');
  if(!bagAdd(offer.out,1))return toast('行囊已满');
  META.coins-=offer.price;saveMeta();renderNpcModal();renderBag();syncHUD();SFX.pick();
  return true;
}

function paintHomeGood(c,id){
  const ink='#39292b',oak='#a5643d',honey='#f5c774',jade='#53ac96',cream='#fff0bf',red='#d85438';
  const box=(x,y,w,h,t)=>{c.fillStyle=t;c.fillRect(x,y,w,h)};
  const oval=(x,y,w,h,t)=>{c.fillStyle=t;c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);c.fill()};
  const line=(x,y,X,Y,t,w=3)=>{c.strokeStyle=t;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()};
  const frame=()=>{box(-22,-29,44,45,ink);box(-19,-26,38,39,oak)};
  const flower=(x,y)=>{line(x,0,x,y,jade);oval(x,y,5,4,red);oval(x,y,2,2,honey)};
  const legs=()=>{for(const x of [-18,12])box(x,-4,6,22,ink);box(-23,-9,46,12,oak);box(-23,-9,46,3,honey)};
  oval(2,14,24,6,'#171b2240');
  switch(id){
    case 'sawmill':
      legs();oval(4,-13,15,15,ink);
      for(let i=0;i<12;i++){const a=i*TAU/12;line(4,-13,4+16*Math.sin(a),-13+16*Math.cos(a),'#b6cdd1',5)}
      oval(4,-13,6,6,oak);box(-24,-5,48,6,honey);break;
    case 'loom':
      frame();for(let x=-16;x<18;x+=4)box(x,-26,2,39,cream);
      for(let y=-5;y<15;y+=5)box(-18,y,36,4,y%2?jade:red);
      line(-23,-12,23,-19,honey,5);break;
    case 'kiln':case 'stove':case 'fireplace':
      box(-15,-33,11,14,ink);oval(0,-3,23,21,id==='kiln'?oak:'#606d74');
      box(-23,-5,46,22,ink);oval(0,6,10,9,red);oval(-1,9,5,6,honey);
      box(-23,-9,46,4,honey);
      if(id==='stove'){oval(0,-21,17,9,ink);oval(0,-26,16,5,cream);oval(0,-27,13,3,'#ac773f')}
      if(id==='fireplace')box(-26,-22,52,6,oak);break;
    case 'well':case 'shed':
      for(const x of [-19,14])box(x,-24,5,36,oak);
      line(-26,-17,0,-33,ink,7);line(0,-33,26,-17,ink,7);box(-24,-20,48,4,honey);
      if(id==='well'){box(-21,3,42,12,'#63727b');oval(0,3,21,8,'#b2bbba');oval(0,3,15,5,'#1f5471');line(4,-18,4,2,honey,2)}
      else{box(-22,2,44,14,oak);for(let x=-15;x<=15;x+=10)oval(x,2,7,7,x>0?'#d58457':'#8ca1b1');line(-12,8,8,-13,honey);line(1,-20,16,-6,cream,5)}
      break;
    case 'field':case 'planter':
      box(-25,-13,50,31,ink);box(-23,-11,46,26,oak);
      for(const x of [-15,0,15]){
        if(id==='planter')flower(x,-22+x%9);
        else for(const y of [-8,4,14]){line(x,y,x-5,y-10,jade,5);line(x,y,x+5,y-8,'#c1db6f',5)}
      }break;
    case 'wardrobe':case 'screen':case 'scroll':
      frame();
      for(const x of [-17,1])box(x,-25,16,35,id==='wardrobe'?oak:cream);
      if(id==='wardrobe'){box(-1,-28,2,41,ink);for(const x of [-5,5])oval(x,-9,2,3,honey)}
      else{oval(9,-18,5,5,red);line(-17,4,-6,-10,jade,6);line(-6,-10,15,6,'#41595d',6)}
      if(id==='screen')for(const x of [-25,18])box(x,-31,7,47,honey);
      if(id==='scroll')box(-23,-30,46,4,honey);break;
    case 'sofa':legs();box(-22,-25,44,16,ink);box(-19,-22,38,13,red);box(-20,-10,40,10,'#e59862');break;
    case 'teaset':legs();oval(0,-16,9,7,jade);for(const x of [-15,15])oval(x,-11,5,4,cream);break;
    case 'vase':flower(-7,-29);flower(6,-34);oval(0,4,14,14,jade);box(-7,-14,14,13,jade);box(-10,-15,20,4,cream);break;
    case 'fishbowl':oval(0,0,22,19,'#c5efe3');oval(0,2,19,14,'#3f959d');oval(0,-10,21,6,'#84cbc8');oval(3,1,8,4,red);oval(-7,0,3,5,honey);break;
    case 'bonsai':box(-18,5,36,11,oak);line(3,5,-8,-17,ink,7);oval(-8,-17,15,9,'#34785c');oval(8,-10,15,7,jade);break;
    case 'rug':box(-27,-21,54,42,red);for(const x of [-21,21])box(x,-21,2,42,honey);
      for(const s of [-1,1]){line(0,-14,15*s,0,cream);line(15*s,0,0,14,cream)}break;
    case 'lampstand':case 'chime':
      box(-3,-30,6,44,ink);box(-13,12,26,5,oak);box(-19,-30,38,4,honey);
      if(id==='chime')for(const x of [-13,0,13]){line(x,-27,x,0,cream,1);oval(x,-4+Math.abs(x)*.5,5,7,honey)}
      else{oval(0,-14,15,15,red);oval(0,-14,10,14,honey);oval(0,-14,5,12,cream)}break;
  }
}

// 住户在屋内的工作点和木箱间往返。复杂隔间里遇到墙会就地工作，不穿墙追箱子。
function moveWorker(n,dt){
  const b=n.home,t=b.job&&b.workTarget||b;
  const x=t.x,y=t.y+(t.type==='lodge'?39:0);
  const dx=x-n.x,dy=y-n.y,d=hyp(dx,dy),gap=t===b?0:29;
  n.walking=false;
  n.face=(t===b?P.x:x)<n.x?-1:1;
  if(d<=gap+1||!clearSight(n.x,n.y,x,y))return;
  const step=Math.min(69*dt,d-gap)/d;
  if(hitWall(n.x+dx*step,n.y+dy*step,10))return;
  n.x+=dx*step;n.y+=dy*step;
  n.walking=true;n.stepT=(n.stepT||0)+dt*10;
}
function drawWorkTool(n){
  ctx.save();ctx.scale(n.face||1,1);ctx.translate(11,-14);
  ctx.rotate(.78+.63*Math.sin(G.t*4));
  ctx.fillStyle='#62391c';ctx.fillRect(-2,-23,4,32);
  ctx.fillStyle='#f6bf70';ctx.fillRect(0,-23,1,32);
  if(n.home.job==='wood')inkShape('#c8dbdc',-4,-23,9,-26,11,-14,2,-18,-4,-18);
  if(n.home.job==='mine')inkShape('#97bfcc',-13,-16,-6,-23,6,-23,13,-16,5,-19,-5,-19);
  if(n.home.job==='farm'){
    ctx.fillStyle='#a5bbc5';ctx.fillRect(-3,-24,12,4);ctx.fillRect(6,-24,4,11);
  }
  inkOval(0,0,3,3,'#f1c593');ctx.restore();
}
