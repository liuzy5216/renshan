// 固定世界坐标格，缩放或换山块时沿用同一个原点。
const BUILD_STEP=64;
const BUILD_PAGES=[
  ['fence','wallstone','door','window','floor','tile','woodwall'],
  ['table','chair','bed','shelf','lantern','chest','campfire'],
  ['bench','anvil','beacon','spike','trap','gate'],
  ['portal_ash','portal_tide','skyvine']
];
const BASIC_COSTS={fence:{mu:4},wallstone:{shi:5}};
for(const [id,name,ch,cost,shape] of [
  ['door','木门','门',{mu:4,teng:1},'block'],['window','花格窗','窗',{mu:3,teng:1},'block'],
  ['floor','松木地板','板',{mu:1},'floor'],['tile','青石地砖','砖',{shi:1},'floor'],
  ['woodwall','木墙','墙',{mu:3},'block'],['chair','靠椅','椅',{mu:2},'seat'],
  ['table','方桌','桌',{mu:3},'desk'],['bed','藤床','床',{mu:4,teng:3}],
  ['shelf','书架','架',{mu:5}],['lantern','纱灯','灯',{mu:2,cao:2}]
]){
  BUILDS[id]={name,ch,size:shape==='block'?64:shape==='floor'?60:42,block:shape==='block',floor:shape==='floor',decor:true};
  frontierItem(id,name,ch,{kind:'build',desc:'营造 · '+name},cost,'bag');
  BASIC_COSTS[id]=cost;
}
RECIPES.push({id:'recycle',where:'bag',grp:'随身',name:'拆解旧机件',ch:'拆',out:'tie',n:2,cost:{ballista:1}});
let buildStroke=null,demolishing=false;
function nextBuildPage(){startBuild(BUILD_PAGES[(buildPage()+1)%BUILD_PAGES.length][0])}
function snapBuild(p){
  const center=v=>(Math.floor(v/BUILD_STEP)+.5)*BUILD_STEP;
  return {x:center(p.x),y:center(p.y)};
}
function buildPlan(id){
  const stock=bagCount(id);
  if(stock)return {cost:{[id]:1},available:true,label:'成品 ×'+stock};
  const recipe=RECIPES.find(r=>r.out===id);
  if(WORKSHOPS[recipe?.where])return {label:'需在'+WORKSHOPS[recipe.where]+'制作 · '+costText(recipe.cost)};
  if(!recipe)return {label:'需要'+ITEMS[id].name};
  if(!recipeKnown(recipe))return {label:'先研发「'+TECH_TREE[recipeNode(recipe)].name+'」'};
  const cost=BASIC_COSTS[id]||recipeCost(recipe);
  const label=Object.entries(cost).map(([k,n])=>ITEMS[k].name+' '+bagCount(k)+'/'+n).join(' · ');
  return {cost,available:bagHas(cost),label};
}
function startBuild(id='fence'){
  if(!BUILDS[id]||!BUILD_PAGES.some(page=>page.includes(id)))return;
  if(G.arena)return toast('封殿战斗中无法建造');
  if(bagOpen)closeBag();
  if(G.state!=='playing')return;
  SFX.unlock();cancelHand();
  input.attack=input.mouseDown=false;
  buildStroke=null;demolishing=false;
  buildMode=true;buildItem=id;
  $('benchTip').classList.add('is-hidden');
  if(!input.hasMouse){input.mx=W*.35;input.my=H*.57}
  $('handActions').hidden=true;
  updateBuildBar();
}
function endBuild(){
  buildMode=false;buildItem=buildStroke=null;demolishing=false;
  $('housing').hidden=true;
  $('handActions').hidden=false;
  $('buildBar').classList.add('is-hidden');
  input.attack=input.mouseDown=false;
  tipShown=false;updateBenchTip();
}
function buildPage(){return BUILD_PAGES.findIndex(p=>p.includes(buildItem))}
function turnBlueprint(delta){
  const ids=BUILD_PAGES.flat();
  startBuild(ids[(ids.indexOf(buildItem)+delta+ids.length)%ids.length]);
}
function updateBuildBar(message){
  if(!buildMode)return;
  $('removeBuild').setAttribute('aria-pressed',String(demolishing));
  const plan=buildPlan(buildItem),page=buildPage(),ids=BUILD_PAGES[page];
  setText($('buildBarName'),demolishing?'拆除模式':BUILDS[buildItem].name);
  const bonus=COMFORT[buildItem]?' · 满意度 +'+COMFORT[buildItem]:'';
  setText($('buildBarNum'),message||(demolishing?'点选建筑退回原料':plan.label+bonus));
  $('buildBarNum').classList.toggle('short',!!message||!plan.available);
  $('buildDial').innerHTML=ids.map((id,i)=>{
    const a=TAU*i/ids.length;
    const pos='left:'+(50+38*Math.sin(a))+'%;top:'+(50-38*Math.cos(a))+'%';
    return '<button type="button" data-plan="'+id+'" style="'+pos+'" aria-pressed="'+(id===buildItem)+
      '" class="'+(buildPlan(id).available?'':'unready')+'" title="'+BUILDS[id].name+'">'+
      itemArt(id)+'<span>'+BUILDS[id].name+'</span></button>';
  }).join('')+'<button type="button" data-plan="next" class="turn-page">'+['墙地','家居','设施','工坊','陈设','雅物','跨境'][page]+'<small>换页 ↻</small></button>';
  $('buildBar').classList.remove('is-hidden');
}
function placeOnGrid(point){
  if(!buildMode||G.state!=='playing')return false;
  const {x,y}=snapBuild(point),plan=buildPlan(buildItem);
  if(!plan.available){updateBuildBar(plan.cost?'材料不足 · '+plan.label:null);return false}
  const ok=placeBuild(buildItem,x,y);
  const why=BUILDS[buildItem].portal&&realmId!=='surface'?'跨境门只能搭在刃山地表':
    buildItem==='skyvine'?'集齐冰火双印后，在刃山近处空地种植':'此格无法放置，请另选空地';
  updateBuildBar(ok?null:why);
  return ok;
}
function drawSiteGrid(){
  const s=BUILD_STEP,x0=Math.floor(cam.x/s)*s,y0=Math.floor(cam.y/s)*s;
  const x1=cam.x+W+s,y1=cam.y+H+2*s;
  ctx.save();ctx.beginPath();
  for(let x=x0;x<=x1;x+=s){
    ctx.moveTo(x,y0-groundZ(x,y0));
    for(let y=y0+s;y<=y1;y+=s)ctx.lineTo(x,y-groundZ(x,y));
  }
  for(let y=y0;y<=y1;y+=s){
    ctx.moveTo(x0,y-groundZ(x0,y));
    for(let x=x0+s;x<=x1;x+=s)ctx.lineTo(x,y-groundZ(x,y));
  }
  ctx.strokeStyle='#10293470';ctx.lineWidth=2.7;ctx.stroke();
  ctx.strokeStyle='#fff4cc98';ctx.lineWidth=1.1;ctx.stroke();ctx.restore();
}
function drawBuildGhost(point){
  const {x,y}=snapBuild(point),s=BUILD_STEP;
  const remove=demolishing||buildStroke?.remove;
  const ok=remove?!!buildingAt(point):buildPlan(buildItem).available&&buildOkAt(buildItem,x,y);
  ctx.save();ctx.translate(0,-groundZ(x,y));
  ctx.fillStyle=remove?'#e27c385e':ok?'#3cffbd6b':'#f735358a';ctx.fillRect(x-s/2,y-s/2,s,s);
  ctx.strokeStyle=remove?'#ffbc67':ok?'#9affc6':'#ff967b';ctx.lineWidth=3;ctx.strokeRect(x-s/2,y-s/2,s,s);
  if(!remove)drawBuildBody({type:buildItem,x,y,t:G.t,cd:0,warm:0,fire:0},ok?.79:.37);
  if(!ok||remove){
    ctx.beginPath();ctx.moveTo(x-14,y-14);ctx.lineTo(x+14,y+14);
    ctx.moveTo(x-14,y+14);ctx.lineTo(x+14,y-14);ctx.stroke();
  }
  ctx.restore();
}

// 一次拖动每格只处理一次。跳帧时按起止格补齐直线，不会误拆掉家具下的地板。
function dragConstruction(ev,p){
  input.mx=p.x;input.my=p.y;
  if(ev.pointerType==='mouse')input.hasMouse=true;
  const pen=buildStroke,at=snapBuild(terrainPoint(p.x,p.y));
  if(p.x<0||p.x>W||p.y<0||p.y>H){pen.last=null;return}
  const prev=pen.last||at;
  pen.last=at;
  const dx=(at.x-prev.x)/BUILD_STEP,dy=(at.y-prev.y)/BUILD_STEP;
  const steps=Math.max(1,Math.abs(dx),Math.abs(dy));
  for(let n=1;n<=steps;n++){
    const point={x:prev.x+Math.round(dx*n/steps)*BUILD_STEP,y:prev.y+Math.round(dy*n/steps)*BUILD_STEP};
    const key=point.x+','+point.y;
    if(pen.seen.has(key))continue;
    pen.seen.add(key);
    if(pen.remove)removeOnGrid(point);else placeOnGrid(point);
  }
}
function finishConstruction(){
  checkResidents();
  saveMeta();metaDirty=false;renderMats();updateBenchTip();syncHUD();
  if(buildMode&&!$('housing').hidden)renderHousing();
}
function buildingAt(point){
  const p=snapBuild(point);
  let floor=null;
  for(const b of builds){
    const cell=snapBuild(b);
    if(cell.x!==p.x||cell.y!==p.y)continue;
    if(!BUILDS[b.type].floor)return b;
    floor=b;
  }
  return floor;
}
function removeOnGrid(point){
  if(!buildMode||G.state!=='playing'||G.arena)return false;
  const b=buildingAt(point);
  const fail=msg=>{updateBuildBar(msg);return false};
  if(!b)return false;
  if(b.items?.length)return fail('请先清空木箱');
  const r=BUILDS[b.type].size/2+1;
  const distance=Math.max(Math.abs(P.x-b.x),Math.abs(P.y-b.y));
  if(distance>r&&!clearSight(P.x,P.y,lerp(b.x,P.x,r/distance),lerp(b.y,P.y,r/distance)))return fail('隔墙无法拆除');
  const refund=b.paid||(b.type==='lodge'?{mu:16,shi:12,teng:6}:{[b.type]:1});
  const extra=Object.keys(refund).filter(id=>!bagCount(id)).length;
  if(extra>bagCap()-META.bag.length)return fail('行囊空间不足，未拆除');
  for(const [id,n] of Object.entries(refund))bagAdd(id,n);
  builds.splice(builds.indexOf(b),1);
  rebuildSolids();finishConstruction();SFX.pick();
  updateBuildBar();toast('已返还 '+costText(refund));return true;
}
function toggleHouseDoor(b){
  if(!builds.includes(b)||b.type!=='door'||hyp(P.x-b.x,P.y-b.y)>96)return;
  if(b.open&&[P,...enemies,...NPCS.filter(residentHere)].some(p=>!p.dead&&Math.max(Math.abs(p.x-b.x),Math.abs(p.y-b.y))<32+(p.r||14))){
    toast('门口有人，无法关门');return;
  }
  b.open=!b.open;rebuildSolids();updateBenchTip();saveNow();
}

// 从椅子沿地板向四邻检查，遇到缺口即失败。门扇打开时仍有门框。
const homeRooms=new WeakMap();
function houses(){
  if(realmId!=='surface')return [];
  const cells=new Map(),result=builds.filter(b=>b.type==='lodge'),visited=new Set();
  for(const b of builds){
    const key=b.x+','+b.y;
    if(!cells.has(key))cells.set(key,{x:b.x,y:b.y});
    const c=cells.get(key);
    if(BUILDS[b.type].block)c.wall=b;
    else c[b.type]=b;
  }
  for(const start of cells.values()){
    if(!start.chair||start.wall||visited.has(start))continue;
    const pending=[start],chairs=[],inside=new Set();
    let table=false,door=false,closed=true;
    while(pending.length){
      const c=pending.pop();
      if(!c){closed=false;continue}
      if(c.wall){inside.add(c.wall);if(c.wall.type==='door')door=true;continue}
      if(visited.has(c))continue;
      visited.add(c);
      for(const b of Object.values(c))if(b?.type)inside.add(b);
      if(!c.floor&&!c.tile)closed=false;
      if(c.table)table=true;
      if(c.chair)chairs.push(c.chair);
      for(const [u,v] of [[64,0],[-64,0],[0,64],[0,-64]])pending.push(cells.get((c.x+u)+','+(c.y+v)));
    }
    if(closed&&table&&door){
      const home=chairs.find(b=>b.resident)||chairs[0];
      homeRooms.set(home,[...inside]);result.push(home);
    }
  }
  return result;
}
function checkResidents(){
  if(realmId!=='surface')return;
  if(!NPCS.some(n=>n.home))return;
  const valid=houses();
  for(const b of builds)if(b.resident&&!valid.includes(b)){delete b.resident;delete b.job}
  syncNpcPositions(true);
}
function assignHouse(chair,id){
  if(!buildMode||!houses().includes(chair)||id&&!NPCS.some(n=>n.id===id&&residentHere(n)))return false;
  for(const b of builds)if(id&&b.resident===id){delete b.resident;delete b.job}
  chair.resident=id||null;delete chair.job;chair.full=false;
  syncNpcPositions(true);saveNow();renderHousing();return true;
}
function renderHousing(){
  const rooms=houses().sort((a,b)=>hyp(a.x-P.x,a.y-P.y)-hyp(b.x-P.x,b.y-P.y));
  const available=NPCS.filter(residentHere);
  $('housing').innerHTML=realmId!=='surface'?'住户只在刃山地表定居':!rooms.length?
    '用墙和门围好房间，铺满地板，再放一桌一椅。':
    rooms.map((b,i)=>'<section>房间 '+(i+1)+' · 距离 '+Math.ceil(hyp(b.x-P.x,b.y-P.y)/64)+' 格<br>'+
      chorePanel(b)+available.map(n=>'<button data-chair="'+builds.indexOf(b)+'" data-resident="'+(b.resident===n.id?'':n.id)+'">'+
      n.name+(b.resident===n.id?' · 搬出':builds.some(c=>c.resident===n.id)?' · 迁入':' · 入住')+'</button>').join('')+'</section>').join('');
}
function drawFurniture(b){
  ctx.save();ctx.translate(b.x,b.y);
  paintFurniture(ctx,b.type,b.open);
  ctx.restore();
}
function paintFurniture(c,type,open){
  if(BUILDS[type]?.houseGood)return paintHomeGood(c,type);
  const dark='#432e28',wood='#a7643a',gold='#efba72',light='#ffe7a4';
  const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
  if(type==='floor'||type==='tile'){
    const stone=type==='tile';
    box(-32,-32,64,64,stone?'#4f6464':'#6f4835');
    for(let i=0;i<4;i++){
      const y=-31+16*i;
      box(-31,y,62,14,(stone?['#899b95','#7d918c']:['#bf8751','#b07a49'])[i%2]);
      box(-31,y,62,1,'#fff8dc7a');box(i%2?11:-16,y,2,14,'#36271f59');
    }
  }else if(['woodwall','door','window'].includes(type)){
    box(-32,-39,64,6,dark);box(-32,-39,64,2,gold);
    for(const x of [-31,25])box(x,-34,6,58,dark);
    if(open){box(-25,-34,7,57,wood);box(-22,-12,4,6,gold)}
    else{
      box(-25,-34,50,58,dark);
      for(let x=-24;x<25;x+=10)box(x,-33,9,56,wood);
      if(type==='door'){
        for(const y of [-26,10])box(-25,y,50,5,dark);
        box(10,-9,7,8,gold);box(12,-7,3,4,dark);
      }else if(type==='window'){
        box(-23,-31,46,37,'#8ac9cf');
        for(const x of [-14,-2,10])box(x,-31,4,37,dark);
        box(-23,-15,46,4,dark);box(-26,5,52,4,gold);
      }else for(const y of [-25,10])box(-26,y,52,4,gold);
    }
  }else if(type==='lantern'){
    box(-3,-32,6,46,dark);box(-13,13,26,4,wood);box(-12,-29,24,24,'#c74729');
    box(-8,-28,16,21,light);box(-15,-33,30,5,dark);box(-10,-6,20,3,gold);
  }else if(type==='bed'){
    box(-20,-29,40,54,dark);box(-17,-26,34,46,'#f8dfae');box(-12,-23,24,9,'#fff8da');
    box(-17,-11,34,29,'#3c7f83');box(-17,-8,34,4,gold);
  }else if(type==='shelf'){
    box(-22,-35,44,52,dark);
    for(const y of [-30,-8]){
      for(let i=0;i<5;i++)box(-18+i*7,y+(i%3)*2,6,17-i%3*2,['#ae6042','#76a691',gold][i%3]);
      box(-20,y+17,40,3,wood);
    }
  }else{
    const w=type==='chair'?13:24;
    for(const x of [-w+3,w-7])box(x,-12,5,30,dark);
    if(type==='chair'){box(-w,-30,26,25,dark);box(-9,-26,18,16,wood)}
    box(-w,-13,2*w,20,dark);box(-w,-14,2*w,15,wood);box(-w,-14,2*w,3,gold);
    if(type==='table'){box(7,-15,8,9,'#d6e4ce');box(8,-15,6,3,dark)}
  }
}
