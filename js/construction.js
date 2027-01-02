// 固定世界坐标格，缩放或换山块时沿用同一个原点。
const BUILD_STEP=64;
const BUILD_PAGES=[
  ['fence','wallstone','bench','chest','campfire','anvil','beacon'],
  ['spike','trap','ballista','gate','portal_ash','portal_tide','skyvine']
];
const BASIC_COSTS={fence:{mu:4},wallstone:{shi:5}};
function snapBuild(p){
  const center=v=>(Math.floor(v/BUILD_STEP)+.5)*BUILD_STEP;
  return {x:center(p.x),y:center(p.y)};
}
function buildPlan(id){
  const stock=bagCount(id);
  if(stock)return {cost:{[id]:1},available:true,label:'成品 ×'+stock};
  const recipe=RECIPES.find(r=>r.out===id);
  if(!recipe)return {label:'需要'+ITEMS[id].name};
  if(!recipeKnown(recipe))return {label:'先研发「'+TECH_TREE[recipeNode(recipe)].name+'」'};
  const cost=BASIC_COSTS[id]||recipeCost(recipe);
  const label=Object.entries(cost).map(([k,n])=>ITEMS[k].name+' '+bagCount(k)+'/'+n).join(' · ');
  return {cost,available:bagHas(cost),label};
}
function startBuild(id='fence'){
  if(!BUILDS[id]||!BUILD_PAGES.some(page=>page.includes(id)))return;
  if(G.annex)return toast('秘境中无法建造');
  if(bagOpen)closeBag();
  if(G.state!=='playing'&&G.state!=='build')return;
  SFX.unlock();cancelHand();
  input.attack=input.mouseDown=false;input.keys={};
  buildMode=true;buildItem=id;G.state='build';
  $('benchTip').classList.add('is-hidden');
  if(!input.hasMouse){input.mx=W*.35;input.my=H*.57}
  $('handActions').hidden=true;
  updateBuildBar();
}
function endBuild(){
  buildMode=false;buildItem=null;
  $('handActions').hidden=false;
  $('buildBar').classList.add('is-hidden');
  if(G.state==='build'){G.state='playing';input.attack=input.mouseDown=false}
  tipShown=false;updateBenchTip();
}
function buildPage(){return BUILD_PAGES.findIndex(p=>p.includes(buildItem))}
function turnBlueprint(delta){
  const ids=BUILD_PAGES.flat();
  startBuild(ids[(ids.indexOf(buildItem)+delta+ids.length)%ids.length]);
}
function updateBuildBar(message){
  if(!buildMode)return;
  const plan=buildPlan(buildItem),page=buildPage(),ids=BUILD_PAGES[page];
  setText($('buildBarName'),BUILDS[buildItem].name);
  setText($('buildBarNum'),message||plan.label);
  $('buildBarNum').classList.toggle('short',!!message||!plan.available);
  $('buildDial').innerHTML=ids.map((id,i)=>{
    const a=TAU*i/ids.length;
    const pos='left:'+(50+38*Math.sin(a))+'%;top:'+(50-38*Math.cos(a))+'%';
    return '<button type="button" data-plan="'+id+'" style="'+pos+'" aria-pressed="'+(id===buildItem)+
      '" class="'+(buildPlan(id).available?'':'unready')+'" title="'+BUILDS[id].name+'">'+
      itemArt(id)+'<span>'+BUILDS[id].name+'</span></button>';
  }).join('')+'<button type="button" data-plan="next" class="turn-page">'+(page?'设施':'营造')+'<small>换页 ↻</small></button>';
  $('buildBar').classList.remove('is-hidden');
}
function placeOnGrid(point){
  if(!buildMode||G.state!=='build')return false;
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
  const ok=buildPlan(buildItem).available&&buildOkAt(buildItem,x,y);
  ctx.save();ctx.translate(0,-groundZ(x,y));
  ctx.fillStyle=ok?'#3cffbd6b':'#f735358a';ctx.fillRect(x-s/2,y-s/2,s,s);
  ctx.strokeStyle=ok?'#9affc6':'#ff967b';ctx.lineWidth=3;ctx.strokeRect(x-s/2,y-s/2,s,s);
  drawBuildBody({type:buildItem,x,y,t:G.t,cd:0,warm:0,fire:0},ok?.79:.37);
  if(!ok){
    ctx.beginPath();ctx.moveTo(x-14,y-14);ctx.lineTo(x+14,y+14);
    ctx.moveTo(x-14,y+14);ctx.lineTo(x+14,y-14);ctx.stroke();
  }
  ctx.restore();
}
