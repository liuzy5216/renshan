// 主线只看本山图的首领战绩。图鉴属于人物，换山、换人时不能用图鉴跳过封印。
const HUNTS=[
  {name:'初入刃山',need:1,ids:['wolfking','giant','stonebell','stormbird'],goal:'击败任意一位初境首领',tip:'猎野狗取兽骨，凿石堆取青石。在行囊制作唤狼令，找片空地使用。'},
  {name:'破山入泽',need:1,ids:['jiao','mandrill','sunhart','bloodbat'],goal:'击败任意一位凶煞首领',tip:'从洞口下探采铁，再用木料 ×4、铁矿 ×3 搭工作台，制作唤蛟令或惊魈令。也可去空岛日坛，或带镜莲灯去溟渊。'},
  {name:'冰火双印',need:2,ids:['flame','frost','kiln','whale'],goal:'击败两位不同的极境首领',tip:'用令召来赤炎兽、雪魄，或去焚界、溟渊的祭坛，也可带枢心钥去洞口。每位首领只计一印。'},
  {name:'六道业火',need:1,ids:['asura_king'],goal:'在焚界击败六臂阿修罗',tip:'在工作台制作修罗战令，前往焚界修罗坛献令。玉髓可用玉屑加工。'},
  {name:'巨蟒环世',need:1,ids:['jormungandr'],goal:'在空岛击败尘世巨蟒',tip:'在工作台制作诸神黄昏令，上空岛后使用。乘风或攀通天藤都能上岛，岛上打妖可得藤种。'},
  {name:'沉眠海眼',need:1,ids:['cthulhu'],goal:'在溟渊击败克苏鲁之影',tip:'在工作台制作旧日之令，潜入溟渊，在深渊坛献令。'}
];
const ENCOUNTERS={
  wolfking:{realm:'surface',token:'token_wolf',tip:'侧闪避开扑击。月啸会招来狼群并恢复少量生命。'},
  giant:{realm:'surface',token:'token_giant',altar:'岩坛',cost:{shi:6,gu:3},tip:'横向离开三叠震的落点，小心逐渐加速的滚岩。'},
  stonebell:{realm:'cave',altar:'钟坛',cost:{shi:6,yu:3},tip:'钟波时快时慢。离开脚下的红圈再回身攻击。'},
  stormbird:{realm:'sky',rare:'白天',tip:'雷羽起初缓慢，随后骤然加速。落雷锁定后再闪身。'},
  jiao:{realm:'surface',token:'token_jiao',tip:'绕开毒潭，横切追踪水弹的路线。'},
  mandrill:{realm:'surface',token:'token_mandrill',tip:'山魈蹲下时已锁定落点。跳出红圈再迎击。'},
  sunhart:{realm:'sky',altar:'日坛',cost:{yu:4,teng:5},tip:'冲刺结束会迸出一圈日芒，别追得太近。'},
  bloodbat:{realm:'cave',rare:'夜间',tip:'血翼会追踪。夜侯俯冲后先清掉血蝠。'},
  flame:{realm:'ash',token:'token_flame',tip:'避开冲刺留下的火径，从弯曲的焰尾间穿过。'},
  frost:{realm:'surface',token:'token_frost',tip:'冰晶在脚下凝结时先走开，等爆开再回身。'},
  kiln:{realm:'ash',altar:'炉坛',cost:{tie:6,jin:3},tip:'炉火落地后会沿六个方向蔓延，站在火区之间。'},
  whale:{realm:'tide',altar:'潮坛',cost:{shui:6,yu:4},tip:'远离冰潮中心，留出空间绕过追踪潮环。'},
  asura_king:{realm:'ash',altar:'修罗坛',token:'token_asura',tip:'侧闪避开突进，留意六臂依次砸出的落点。'},
  jormungandr:{realm:'sky',token:'token_jormungandr',tip:'压顶前离开红圈。环形毒沼合围时，穿过空隙飞离。'},
  cthulhu:{realm:'tide',altar:'深渊坛',token:'token_cthulhu',tip:'避开交错的凝视落点。清掉触手，从追踪邪眼之间穿出。'}
};
function huntCount(step){return step.ids.filter(id=>bossKilledCount(id)>0).length}
function huntStage(){return HUNTS.findIndex(step=>huntCount(step)<step.need)}
function huntLock(id){
  const stage=huntStage(),target=HUNTS.findIndex(s=>s.ids.includes(id));
  return stage>=0&&target>stage?'先'+HUNTS[stage].goal:null;
}
function offering(id){
  const route=ENCOUNTERS[id];
  return route.cost||{[route.token]:1};
}
function routeText(id){
  const r=ENCOUNTERS[id],region=REALMS[r.realm].name;
  if(r.rare)return region+' · '+r.rare+'偶遇，无需祭品';
  const paths=[];
  if(r.altar)paths.push(r.altar+'献上'+costText(offering(id)));
  if(r.token&&(!r.altar||r.cost))paths.push('使用'+ITEMS[r.token].name);
  return region+' · '+paths.join('，或');
}
function hasBoss(){return enemies.some(e=>e.type==='boss'&&!e.dead)}
function bossBusy(){return hasBoss()||altars.some(a=>a.ritT>0)}
function summonBlock(id){
  if(bossBusy())return '场上已有首领或仪式正在进行';
  const lock=huntLock(id);
  if(lock)return lock;
  const r=ENCOUNTERS[id];
  if(r.realm!==realmId)return '请前往'+REALMS[r.realm].name+(r.altar&&!r.cost?'的'+r.altar:'')+'使用';
  return null;
}
function bossArrival(id,dist){
  const r=bossRadius(id);
  if(realmId==='cave'){
    navUpdate(0);
    let best=null,score=Infinity;
    for(let i=0;i<NAV.dist.length;i++){
      if(NAV.dist[i]===NAV_INF)continue;
      const x=NAV.ox+(i%NAV.cols+.5)*NAV.cs,y=NAV.oy+(Math.floor(i/NAV.cols)+.5)*NAV.cs;
      const d=hyp(x-P.x,y-P.y);
      if(d<r+63||d>dist+198)continue;
      const weight=Math.abs(d-dist)+.17*NAV.dist[i]*NAV.cs;
      if(weight<score&&!hitWall(x,y,r+3)){best={x,y};score=weight}
    }
    return best;
  }
  for(let i=0;i<24;i++){
    const angle=P.aim+i*2.4,range=dist+Math.floor(i/8)*48;
    const x=P.x+Math.cos(angle)*range,y=P.y+Math.sin(angle)*range;
    if(!hitWall(x,y,r+8))return {x,y};
  }
  return null;
}
// 同一座山共用时钟。切换维度、读档和反复走过边界均不会多掷一次。
function updateRareHunt(){
  if(G.elapsed<G.nextHunt || G.state!=='playing')return;
  G.nextHunt=G.elapsed+20;
  const night=getDayState().isNight;
  const id=realmId==='sky'&&!night?'stormbird':realmId==='cave'&&night?'bloodbat':null;
  if(!id||summonBlock(id)||Math.random()>=.12)return;
  const pos=bossArrival(id,350);
  if(!pos)return;
  spawnBoss(id,pos.x,pos.y);
  G.nextHunt=G.elapsed+CYCLE_DUR;
  banner('奇遇 · '+BOSSDEF[id].name,night?'血翼掠过洞顶':'云层间响起雷鸣');
}

// 只在打开主线时定位。忽略已采完的矿点，不为寻路额外生成山块。
function huntDistance(p){return hyp(p.x-P.x,p.y-P.y)}
function huntNearest(points){
  return points.reduce((best,p)=>!best||huntDistance(p)<huntDistance(best)?p:best,null);
}
function huntBearing(p){
  const dir=['东','东南','南','西南','西','西北','北','东北'][(Math.round(shotAngle(P,p)*4/Math.PI)+8)%8];
  return dir+'方 '+Math.round(huntDistance(p))+' 步';
}
function huntMaterials(recipe){
  const bag=recipe.where==='bag',stock=bag?bagCount:stockCount;
  const missing=Object.keys(recipe.cost).filter(k=>stock(k)<recipe.cost[k]);
  if(!missing.length){
    if(bag)return '材料已齐 · 打开行囊制作'+ITEMS[recipe.out].name;
    const bench=huntNearest(builds.filter(b=>b.type==='bench'));
    return '材料已齐 · '+(bench?'工作台在'+huntBearing(bench):'在行囊做一张工作台并放下');
  }
  const source=huntNearest(nodes.filter(n=>!n.dead&&missing.includes(NODEDEF[n.type]?.mat)));
  if(source){
    const def=NODEDEF[source.type];
    return '先收集'+ITEMS[def.mat].name+' · '+def.label+'在'+huntBearing(source);
  }
  if(realmId!=='cave'&&missing.some(k=>DEEP_ORES.includes(k))){
    const cave=huntNearest(realmPassages.filter(g=>g.target==='cave'));
    return cave?'去地下收集矿石 · 洞口在'+huntBearing(cave):'回到刃山，按 M 找洞口收集矿石';
  }
  if(missing.includes('alloy'))return '在工作台炼星纹钢 · 寒铁、银矿各 2，齿轮 2';
  if(missing.includes('cog'))return '击败机械兽获取齿轮，或在工作台以铜铁加工';
  if(missing.includes('gem'))return '在工作台加工玉髓 · 每枚需要玉屑 ×3';
  return '先收集'+missing.map(k=>ITEMS[k].name).join('、');
}
function huntDirection(id){
  const route=ENCOUNTERS[id],here=route.realm===realmId;
  let label,points;
  if(here&&route.token){
    if(!bagCount(route.token)&&!route.cost){
      return huntMaterials(RECIPES.find(r=>r.out===route.token));
    }
    if(bagCount(route.token)&&(!route.altar||route.cost))return '在空地打开行囊，使用'+ITEMS[route.token].name;
  }
  if(!here){
    const dest=realmId==='cave'?caveFrom:realmId==='surface'||route.realm==='cave'?route.realm:'surface';
    points=realmPassages.filter(p=>p.target===dest);
    label=points[0]?.name||REALMS[dest].name;
    if(!points.length&&['tide','ash'].includes(dest)){
      const id='portal_'+dest,name=ITEMS[id].name;
      return bagCount(id)?'在刃山行囊选择'+name+'并落成':'研发机关枢纽（智慧 10） · 工作台制作'+name+' · '+costText(RECIPES.find(r=>r.out===id).cost);
    }
    if(!points.length&&dest==='sky')return '等待上升气流，按 M 找「风」';
  }else if(route.altar){
    points=altars.filter(a=>a.bk===id);
    label=route.altar;
    if(!points.length&&realmId!=='surface'){
      const west=route.altar&&!route.cost;
      points=[{x:CHUNK*(west?-.5:1.5),y:CHUNK*.5}];
    }
  }else if(route.rare){
    return route.rare+'在'+REALMS[realmId].name+'探索时，有小概率现身';
  }
  if(!points.length)return '按 M 寻找'+label;
  const p=huntNearest(points);
  if(!here)label=p.name;
  if(huntDistance(p)>=(here?92:PASSAGE_RANGE))return label+' · '+huntBearing(p);
  if(here&&p.cd>0)return label+'余烬未冷 · 再等 '+Math.ceil(p.cd)+' 秒';
  if(here&&!bagHas(offering(id)))return label+'就在身旁 · 先收集所缺祭品';
  return label+'就在身旁 · '+(isTouch?'轻触提示':'按 E')+(here?'献祭':'通行');
}
function huntRecipe(id){
  const route=ENCOUNTERS[id];
  if(!route.token)return '';
  const recipe=RECIPES.find(r=>r.out===route.token);
  const stock=recipe.where==='bag'?bagCount:stockCount;
  const mats=Object.entries(recipe.cost).map(([key,n])=>ITEMS[key].name+' '+Math.min(n,stock(key))+'/'+n);
  return bagCount(route.token)?'已携带'+ITEMS[route.token].name+' ×'+bagCount(route.token):
    (recipe.where==='bag'?'行囊制作':'工作台制作')+' · '+ITEMS[route.token].name+'　'+mats.join('　');
}
function syncHuntButton(){
  const node=$('huntTracker'),stage=huntStage(),step=HUNTS[stage];
  setText(node,step?'主线 · '+step.name+'　'+huntCount(step)+'/'+step.need+' ›':'主线 · 五境已定 ✓');
}
function renderHunts(reveal){
  const stage=huntStage(),step=HUNTS[huntPage],done=huntCount(step)>=step.need;
  const list=$('codexList'),detail=$('codexDetail');
  list.innerHTML=HUNTS.map((s,i)=>{
    const count=huntCount(s);
    return '<button type="button" data-chapter="'+i+'" aria-pressed="'+(i===huntPage)+'"><b>'+cnNum(i+1)+'</b><span>'+s.name+'</span><small>'+
      (count>=s.need?'已完成':stage===i?'进行中 '+count+'/'+s.need:'未开启')+'</small></button>';
  }).join('');
  if(reveal)list.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'});
  detail.innerHTML='<div class="hunt-heading"><small>第'+cnNum(huntPage+1)+'章　·　'+(done?'已完成':stage===huntPage?'当前主线':huntLock(step.ids[0]))+
    '</small><h3>'+step.goal+'</h3><p>'+step.tip+'</p>'+chapterChanges(huntPage)+'</div>'+
    step.ids.map(id=>{
      const route=ENCOUNTERS[id],count=bossKilledCount(id);
      const recipe=huntRecipe(id),offer=route.cost?Object.entries(route.cost).map(([k,n])=>ITEMS[k].name+' '+Math.min(n,bagCount(k))+'/'+n).join('　'):'';
      return '<section class="hunt-entry"><button type="button" data-hunt="'+id+'"><canvas width="112" height="112" aria-hidden="true"></canvas><span><strong>'+BOSSDEF[id].name+
        (count?'　✓':'')+'</strong><small>'+routeText(id)+'</small></span>›</button>'+
        (offer?'<p>祭品 · '+offer+'</p>':'')+(recipe?'<p>'+recipe+'</p>':'')+
        bossChanges(id)+'<p class="hunt-way">'+huntDirection(id)+'</p></section>';
    }).join('');
  detail.querySelectorAll('canvas').forEach((c,i)=>codexPortrait(c,step.ids[i],false));
  detail.scrollTop=0;
}

// 野外以开战地点为界，祭坛战以祭坛为界，封殿沿用房间的真实矩形。
const HUNT_RADIUS=840, HUNT_DISTANCE=960;
function bossRadius(id){return Math.round(BOSSDEF[id].r*1.1)}
function bossPace(d){return (76+d.speed*1.25+8*d.tier)*1.22}
function leftBattle(e){
  if(hyp(e.x-P.x,e.y-P.y)>HUNT_DISTANCE)return true;
  if(e.sealedKing)return !G.arena||!ptInRect(P.x,P.y,G.arena.rect,0);
  const base=e.altar||e.origin;
  return base&&hyp(P.x-base.x,P.y-base.y)>HUNT_RADIUS;
}
// 脱战和击杀分开处理，不计战绩、不掷掉落，也不影响附近其他战斗。
function withdrawBoss(e){
  e.dead=true;
  e.pattern=e.cast=e.rush=null;e.marks=[];
  if(e.sealedKing&&G.arena)unsealArena();
  for(const list of [enemies,bullets,hazards,rings,bolts]){
    for(let i=list.length-1;i>=0;i--){
      const o=list[i];
      if(o!==e&&o.encounter!==e.id)continue;
      if(list===enemies)o.dead=true;
      list.splice(i,1);
    }
  }
  G.nextHunt=Math.max(G.nextHunt||0,G.elapsed+20);
  metaDirty=true;
}
function checkBattles(force=false){
  let gone;
  for(const e of enemies){
    if(e.type==='boss'&&!e.dead&&(force||leftBattle(e)))(gone??=[]).push(e);
  }
  if(!gone)return;
  for(const e of gone)withdrawBoss(e);
  syncBossHUD();
}
function drawBattleEdge(e){
  if(e.sealedKing)return;
  const p=e.altar||e.origin;
  if(!p)return;
  const distance=hyp(P.x-p.x,P.y-p.y);
  if(distance<HUNT_RADIUS-290)return;
  const a=shotAngle(p,P),color=BOSS_SHOTS[e.bk].color;
  ctx.save();ctx.translate(p.x,p.y);
  ctx.globalAlpha=clamp(1-(HUNT_RADIUS-distance)/290,0,1);
  const rim=ctx.createRadialGradient(0,0,HUNT_RADIUS-26,0,0,HUNT_RADIUS+10);
  rim.addColorStop(0,color+'00');rim.addColorStop(.71,color+'8c');rim.addColorStop(1,color+'00');
  ctx.beginPath();ctx.arc(0,0,HUNT_RADIUS+10,a-1.3,a+1.3);ctx.lineTo(0,0);
  ctx.fillStyle=rim;ctx.fill();
  ctx.beginPath();ctx.arc(0,0,HUNT_RADIUS,a-1.3,a+1.3);
  ctx.lineWidth=2;ctx.strokeStyle='#fff2c0';ctx.stroke();
  for(let i=-10;i<=10;i++){
    ctx.save();ctx.rotate((Math.round(a*12)+i)/12);ctx.translate(HUNT_RADIUS,0);
    inkShape('#f8eaba',-9,0,0,-5,7,0,0,5);ctx.restore();
  }
  ctx.restore();
}
