// 五境共用无界山块、战斗与建造规则。行囊、昼夜和世界进度跨境延续，地形改动彼此独立。
var realmId='surface', realmLayers={}, realmPassages=[], realmNpcs=NPCS;
var caveFrom='surface';
const SUBSOILS={sky:'云根洞口（出口在地表）',ash:'熔脉洞口',tide:'潮窟入口'};
function terrainKey(id,parent){
  return id==='cave'&&SUBSOILS[parent]?'cave_'+parent:id;
}
var surfaceWind=null, passageMotion=null;
var REALMS={
  surface:{name:'刃山',ground:'#a0b0ad',glow:'#ffdb97',biomes:BIOME_KEYS,hint:'找洞口下探，乘风登岛 · 研发机关枢纽后建造跨境门'},
  cave:{name:'洞口',ground:'#687383',glow:'#acffeb',biomes:[],salt:0x1c956a3b,hint:'看岩壁上的矿纹，用镐锤打通洞室'},
  sky:{name:'空岛',ground:'#bcc8c2',glow:'#fff0bb',biomes:[],salt:0x4bb321e9,hint:'御风消耗体力，落地恢复 · 沿垂云藤返回'},
  ash:{name:'焚界',ground:'#9e7865',glow:'#ffb267',biomes:[],salt:0x290d17cb,hint:'熔池灼身，绕开亮红的地火'},
  tide:{name:'溟渊',ground:'#669398',glow:'#97fcff',biomes:[],salt:0x67e2e17f,hint:'驻足月泉，水光可疗伤'}
};

// 每一行分别是群系名、地色、地表细节、矿物、障碍、出没的怪物、祭坛首领、特色材料。
function defineLand(id,rows){
  rows.forEach(function(row,i){
    var key=id+i, rgb=parseInt(row[1],16);
    REALMS[id].biomes.push(key);
    BIOMES[key]={name:row[0],realm:id,tint:[rgb>>16,(rgb>>8)&255,rgb&255,0.14],detail:row[2],
      nodes:row[3].split(' '),foes:row[5].split(' ')};
    BIOME_OBST[key]={kinds:row[4].split(' '), n:[4,9]};
    BIOME_BOSS[key]=row[6];
    BIOME_INTRO[key]='可采'+ITEMS[row[7]].name;
  });
}
defineLand('cave',[
  ['琉璃窟','60bebd','shoal','yu yu han tie shi yin','shards pillar reef boulder','geode bat moth splitter color','stonebell','yu'],
  ['悬钟洞','836ba4','shoal','han shi yu tie gu','pillar pillar cliff boulder','bat bat geode spitter cyclops','stonebell','han'],
  ['磷苔谷','558774','marsh','cao cao teng shui mu yu','mound bush mudrock log','thorn moth geode bat scarab','stonebell','teng'],
  ['龙骨冢','9c816c','waste','gu gu bei shi han','bones bones deadtree basalt','bat bat minotaur anubis charger','stonebell','gu'],
  ['矿脉','c19462','shoal','jin jin yin tong tie shi','boulder basalt cliff pillar','geode scarab charger cyclops','stonebell','jin'],
  ['石笋林','465364','waste','shi tie han yu tong','pillar pillar basalt stump','geode bat splitter xingtian','stonebell','tie'],
  ['冥河','234758','marsh','shui shui bei teng shi','sunk reed reef mudrock','bat jelly deepone tentacle','stonebell','shui'],
  ['地心','a14d58','ember','jin bei tie han shi','vent obsid basalt bones','bat geode salamander asura','stonebell','tie']
]);
defineLand('sky',[
  ['云崖','93bbd8','snow','han yu shui cao shi','snowpine drift boulder pillar','crane kite moth garuda','sunhart','yu'],
  ['风铃林','6d9474','bamboo','teng cao mu song mu','bamboo grove lantern pine','crane thorn nine_fox garuda','sunhart','teng'],
  ['浮石渡','939095','shoal','yu tie shi tong yin','shards cliff pillar lantern','kite geode cyclops charger','sunhart','yu'],
  ['雷台','806dba','shoal','han tie bei yin jin','pillar pillar lantern basalt','kite kite valkyrie garuda','sunhart','han'],
  ['飞瀑','5aacb3','marsh','shui shui teng yu shi','reed sunk cliff iceblk','crane kite ray spitter','sunhart','shui'],
  ['流霞','d68582','bamboo','jin yu cao mu song','bush lantern drift bamboo','crane moth nine_fox valkyrie','sunhart','jin'],
  ['孤松','59948a','pine','song song mu shi han','pine snowpine log stump','kite wolf crane berserker','sunhart','song'],
  ['羽原','d4c582','plain','cao yu gu tong tie','bush bush mound drift','crane crane kite moth garuda','sunhart','gu']
]);
defineLand('ash',[
  ['灰原','85766e','waste','gu bei tie mu shi','deadtree bones stump basalt','wick salamander boar charger','kiln','tie'],
  ['火山口','c23a1d','ember','jin jin tie han shi','vent vent obsid basalt','salamander wick asura splitter','kiln','jin'],
  ['余烬林','80573d','pine','mu song cao gu tie','deadtree log stump vent','thorn wick salamander rakshasa','kiln','song'],
  ['赤砂','dc9c52','plain','tong yin tie gu yu','mound boulder shards deadtree','salamander scarab minotaur anubis','asura_king','tong'],
  ['残城','7e5049','shoal','bei bei shi yin tie','pillar cliff lantern bones','wick charger xingtian cyclops','kiln','yin'],
  ['屠场','94372c','waste','gu gu bei shi tie','bones bones stump basalt','wick asura berserker rakshasa','asura_king','gu'],
  ['黑曜峡','382f3c','shoal','han han shi jin yu','obsid obsid basalt pillar','geode wick salamander minotaur','kiln','han'],
  ['炼狱','fe7046','ember','jin bei tie gu yu','vent basalt bones obsid','salamander wick rakshasa asura','asura_king','jin']
]);
defineLand('tide',[
  ['潮滩','66c6c0','marsh','shui shi cao teng yu','reed sunk reef shards','ray jelly deepone spitter','whale','shui'],
  ['珊瑚海','d58392','bamboo','yu teng yin shui cao','bush grove reed pillar','jelly moth ray medusa','whale','yu'],
  ['盐泽','a6c2c0','snow','yin shi han tie shui','drift mudrock iceblk reef','ray jelly charger scarab','whale','yin'],
  ['鲸落','555973','waste','gu gu bei yu yin','bones bones sunk shards','ray jelly tentacle deepone','cthulhu','gu'],
  ['冰渊','5b89cc','snow','han han shui shi yu','iceblk drift pillar snowpine','jelly ray valkyrie berserker','whale','han'],
  ['浸没林','356d5b','pine','mu teng song shui cao','sunk reed log stump','thorn jelly deepone medusa','whale','teng'],
  ['海眼','162e4d','marsh','bei han shui yu shi','reef pillar mudrock obsid','ray jelly color tentacle','cthulhu','shui'],
  ['月湾','92bbe1','shoal','yu jin yin shui cao','lantern reed shards iceblk','jelly ray moth nine_fox','whale','jin']
]);

// 露天不生成矿点。普通建材仍可拆障碍获得。
const DEEP_ORES=['tong','tie','yin','jin','han','yu'];
for(const [key,b] of Object.entries(BIOMES)){
  if(b.realm==='cave')continue;
  const wild=['cao','mu','gu','song','teng'];
  b.nodes=b.nodes.map((id,i)=>DEEP_ORES.includes(id)||['shi','shui'].includes(id)||!NODEDEF[id]?wild[i%wild.length]:id);
  if(b.realm)BIOME_INTRO[key]='可采'+ITEMS[NODEDEF[b.nodes[0]].mat].name+' · 矿脉请去洞口';
}
function initRealms(sv){
  realmId=sv && REALMS[sv.realm]?sv.realm:'surface';
  caveFrom=realmId==='cave'&&SUBSOILS[sv?.caveFrom]?sv.caveFrom:'surface';
  realmLayers=sv && sv.layers || {};
  realmPassages.length=0;
  surfaceWind=sv?.wind||null;
  passageMotion=null;
  NPCS=realmId==='surface'?realmNpcs:[];
}

// 两侧近山留给本境祭坛。其余地形仍按种子生成。
function realmDenIndex(cx,cy){
  if(realmId==='surface') return -1;
  if(cy===0 && cx===1) return 0;
  if(cy===0 && cx===-1) return hasRealmEdges()?1:3;
  if(realmId==='sky' && cx===0 && cy===-1) return 4;
  return -1;
}

// 把上次活跃的那层收进 layers，展开目的层。只保留地形数据，避免把整份存档套进下一份存档。
function selectRealmSave(sv, target, parent='surface'){
  var current=sv.realm||'surface', g=sv.g||{};
  if(!target || !REALMS[target]) target='surface';
  if(target!=='cave'||!SUBSOILS[parent])parent='surface';
  const from=terrainKey(current,sv.caveFrom),dest=terrainKey(target,parent);
  if(from===dest)return sv;
  var layers=Object.assign({},sv.layers);
  layers[from]={cuts:sv.cuts,seed:sv.seed,caverns:sv.caverns,ob:sv.ob,dead:sv.dead,ndead:sv.ndead,builds:sv.builds,vis:sv.vis,
    opened:sv.opened,bd:g.bd};
  var base=layers.surface?layers.surface.seed:sv.seed^REALMS[current].salt;
  var next=layers[dest] || {seed:(base^REALMS[target].salt^REALMS[parent].salt)||1,ob:3,caverns:target==='cave'};
  delete layers[dest];
  return Object.assign({},sv,{v:2,realm:target,caveFrom:parent,layers:layers,cuts:next.cuts,
    seed:next.seed,caverns:next.caverns,ob:next.ob,dead:next.dead,ndead:next.ndead,builds:next.builds,vis:next.vis,
    opened:next.opened,g:Object.assign({},g,{bd:next.bd||[]})});
}

function finishTravel(){
  enemies.length=bullets.length=hazards.length=drops.length=reviveQ.length=0;
  parts.length=texts.length=rings.length=slashes.length=bolts.length=0;
  resolveWalls(P,P.r);
  P.vx=P.vy=P.dashT=P.ultT=P.echoPending=0;
  P.swing=P.dashHits=null;
  P.invuln=Math.max(P.invuln,1.5);
  input.attack=input.mouseDown=false;
  clearArts();P.stepLeft=0;G.companion=null;G.bombs=[];G.shells=[];P.formMotion=null;P.focus=null;
  seedWanderers();
  updateCam(1);
  updateBenchTip();
  syncHUD();
  SFX.wave();
  G.passageAt=G.t;
}
function enterPassage(gate){
  if(realmId==='cave'&&gate?.target==='sky')return;
  if(G.arena||G.state!=='playing' || realmPassages.indexOf(gate)===-1) return;
  var sv=selectRealmSave(snapshot(),gate.target,realmId);
  sv.p=passageLanding(gate);
  if(realmId==='cave'&&caveFrom==='sky'&&gate.target==='surface')sv.p=null;
  if(gate.built){
    const p=routeAt(0,0,gate.kind);
    sv.p=[p.x,p.y];sv.g.returnGate=[gate.x,gate.y,gate.kind];
  }else if(gate.target==='surface'&&G.returnGate?.[2]===gate.kind){
    sv.p=G.returnGate.slice(0,2);sv.g.returnGate=null;
  }
  initRealms(sv);
  loadRealmTerrain(sv);finishTravel();
  var land=REALMS[realmId];
  const hint=caveFrom!=='surface'?'按 M 找「归」 · 攀绳返回'+REALMS[caveExit()].name:
    realmId==='sky'&&canGrowVine()&&!META.craft?.skyvine
    ?'打妖或开遗迹宝箱得通天藤种子 · 回地表种下':land.hint;
  banner(land.name+' · '+BIOMES[biomeAt(P.x,P.y)].name,hint);
  saveNow();
}

// 以每片 3×3 山块为一组，地面只生成洞口，其他境沿用原先的回程落点。
// 主洞层与地表共用入口坐标。其他三境中央的矿层各自用绳索返回。
var PASSAGES={
  cave:{ch:'洞',name:'洞口',action:'下探',exit:'天光绳索',back:'攀绳回到',color:'#a2efd3',ink:'#316153'},
  ash:{ch:'焚',name:'火山裂隙',action:'下探',exit:'地热喷口',back:'借热流升回',color:'#ffad69',ink:'#983e26'},
  tide:{ch:'溟',name:'深泉',action:'潜入',exit:'涌泉',back:'浮回',color:'#94edff',ink:'#265881'},
  sky:{ch:'风',name:'上升气流',action:'乘风登上',exit:'垂云藤',back:'沿藤滑回',color:'#fff4c9',ink:'#84602b'}
};
var PASSAGE_RANGE=58, PASSAGE_IDS=Object.keys(PASSAGES);
function routeCenter(c){ return Math.round(c/3)*3; }
function routeSeed(){
  if(realmId==='surface') return SEED;
  return realmLayers.surface?.seed??(SEED^REALMS[realmId].salt);
}
function routeAt(mx,my,id){
  var seed=routeSeed();
  var side=(PASSAGE_IDS.indexOf(id)+Math.floor(h32(mx,my,733,seed)*4))%4;
  var dx=[1,0,-1,0][side],dy=[0,1,0,-1][side];
  var jitter=Math.round((h32(mx,my,741+side,seed)-.5)*60);
  var x=(mx+.5)*CHUNK + dx*(CHUNK/2+18) + dy*jitter;
  var y=(my+.5)*CHUNK + dy*(CHUNK/2+18) + dx*jitter;
  var d=PASSAGES[id],back=realmId!=='surface';
  var name=id==='cave'&&h32(mx,my,742,seed)<.5?'矿洞口':d.name;
  return {x:x,y:y,kind:id,wild:true,target:back?'surface':id,
    name:back?d.exit:name,action:back?d.back:d.action};
}
function caveExit(){return caveFrom==='sky'?'surface':caveFrom}
function chunkPassages(cx,cy){
  const back=realmId==='cave'&&caveFrom!=='surface';
  if(back||(!cx&&!cy&&SUBSOILS[realmId])){
    if(cx||cy)return [];
    return [{x:CHUNK/2,y:CHUNK/2,kind:'cave',back,target:back?caveExit():'cave',
      name:back?'天光绳索':SUBSOILS[realmId],action:back?'攀绳回到':'下探'}];
  }
  var mx=routeCenter(cx),my=routeCenter(cy);
  if(Math.abs(mx-cx)+Math.abs(my-cy)!==1) return [];
  var ids=realmId==='surface'?['cave']:[realmId];
  for(var i=0;i<ids.length;i++){
    var p=routeAt(mx,my,ids[i]);
    if(Math.floor(p.x/CHUNK)===cx && Math.floor(p.y/CHUNK)===cy) return [p];
  }
  return [];
}

// 每股风持续 18~32 秒，再歇 3~7 秒。计时跟随山图，打开背包和山图不会错过风。
function windClear(x,y){
  const c=chunks[Math.floor(x/CHUNK)+','+Math.floor(y/CHUNK)];
  if(c?.ruinRect&&ptInRect(x,y,c.ruinRect,30))return false;
  if(hyp(x-START.x,y-START.y)<212||hitWall(x,y,56)||hyp(x-YUZU_HOME.kidX,y-YUZU_HOME.kidY)<120) return false;
  if(NPCS.some(n=>residentHere(n)&&hyp(x-START.x-n.ox,y-START.y-n.oy)<123)) return false;
  if([builds,nodes,altars,chests,lairs].some(list=>list.some(p=>hyp(x-p.x,y-p.y)<90))) return false;
  return !realmPassages.some(p=>p.kind!=='sky'&&hyp(x-p.x,y-p.y)<140);
}
function syncSurfaceWind(){
  if(realmId!=='surface') return;
  var gust=surfaceWind;
  if(gust){
    var i=realmPassages.indexOf(gust);
    if(i>=0) realmPassages.splice(i,1);
    if(G.elapsed<gust.next){
      if(G.elapsed>=gust.end) return;
      if(hyp(P.x-gust.x,P.y-gust.y)<CHUNK*1.5&&windClear(gust.x,gust.y)){
        realmPassages.push(gust);
        return;
      }
    }
  }
  var offset=rand(0,TAU);
  for(var n=0;n<80;n++){
    var a=offset+n*2.4, r=rand(210,330+n*3);
    var x=Math.round(P.x+Math.cos(a)*r), y=Math.round(P.y+Math.sin(a)*r);
    if(!windClear(x,y)||(gust&&hyp(x-gust.x,y-gust.y)<170)) continue;
    var end=G.elapsed+rand(18,32);
    surfaceWind={x:x,y:y,kind:'sky',target:'sky',name:PASSAGES.sky.name,action:PASSAGES.sky.action,end:end,next:end+rand(3,7)};
    realmPassages.push(surfaceWind);
    return;
  }
  surfaceWind={end:G.elapsed,next:G.elapsed+3};
}
function windStatus(){
  if(!surfaceWind) return '';
  var live=surfaceWind.end>G.elapsed;
  var left=Math.ceil((live?surfaceWind.end:surfaceWind.next)-G.elapsed);
  return live?'风 · 空岛　'+left+' 秒后风停':'风停　约 '+left+' 秒后起风';
}

// 先让角色走入地貌，再随气流升起或下潜。过渡中不重载地形，最后一帧才切换山图。
function beginPassage(gate){
  if(G.arena)return;
  if(realmId==='cave'&&gate?.target==='sky')return;
  if(G.state!=='playing'||!realmPassages.includes(gate)||hyp(P.x-gate.x,P.y-gate.y)>=PASSAGE_RANGE) return;
  if(gate.end<=G.elapsed) return;
  var up=gate.kind==='sky'?gate.target==='sky':gate.target==='surface'||gate.back;
  passageMotion={gate:gate,x:P.x,y:P.y,up:up,t:0,duration:gate.kind==='sky'?1.15:.85};
  G.state='traversing';
  P.vx=P.vy=0;
  input.attack=input.mouseDown=false;
  updateBenchTip();
  SFX.passage?.(gate.kind,up);
}
function passageLift(){
  if(!passageMotion) return 0;
  var m=passageMotion, t=clamp((m.t/m.duration-.18)/.82,0,1);
  if(m.fall)return -200*t*t;
  return m.up?(m.gate.kind==='sky'?215:130)*t*t:Math.sin(Math.PI*t)*7-64*t*t;
}
function tickPassage(dt){
  if(!passageMotion||G.state!=='traversing') return;
  var m=passageMotion;
  G.t+=dt;
  m.t+=dt;
  var k=easeOut(clamp(m.t/.32,0,1));
  P.x=lerp(m.x,m.gate.x,k);
  P.y=lerp(m.y,m.gate.y,k);
  updateCam(dt);
  if(m.t<m.duration) return;
  passageMotion=null;
  G.state='playing';
  if(m.fall)return finishFall(m);
  enterPassage(m.gate);
}

// 即使气流已经消散，也能从落脚的云藤滑回起飞点。记录归属人物，避免多人覆盖。
function passageLanding(gate){
  if(gate.kind!=='sky') return [gate.x,gate.y];
  var seed=routeSeed();
  if(gate.target==='sky'){
    var vine=gate.vine?randomSkyVine(gate):routeAt(routeCenter(Math.floor(gate.x/CHUNK)),routeCenter(Math.floor(gate.y/CHUNK)),'sky');
    if(!META.airTrips) META.airTrips={};
    META.airTrips[seed]={x:vine.x,y:vine.y,origin:[gate.x,gate.y]};
    return [vine.x,vine.y];
  }
  var trip=META.airTrips?.[seed];
  if(trip){
    delete META.airTrips[seed];
    if(trip.x===gate.x&&trip.y===gate.y) return trip.origin;
  }
  return [gate.x,gate.y];
}

// 保留旧世界的障碍与采集点下标，只为落点让出位置。
function finishRealmChunk(c){
  if(realmId==='surface'&&!c.cx&&!c.cy){
    for(const w of c.walls)if(obHit(w,YUZU_HOME.kidX,YUZU_HOME.kidY,35))w.dead=true;
  }
  c.passages=chunkPassages(c.cx,c.cy);
  if(realmId==='sky')settleSkyChunk(c);
  c.passages.forEach(function(gate){
    c.walls.forEach(function(w){
      if(!w.solidSeal&&w.k!=='ruinwall'&&w.k!=='cavewall'&&obHit(w,gate.x,gate.y,64)) w.dead=true;
    });
    c.nodes.forEach(function(n){ if(hyp(n.x-gate.x,n.y-gate.y)<66) n.dead=true; });
  });
  if(c.ruin || c.lair || c.altar || (c.cx===0 && c.cy===0)) return;
  if(realmId!=='ash' && realmId!=='tide') return;
  if(crand(c.cx,c.cy,703)>0.64) return;
  for(var i=0;i<8;i++){
    var x=c.cx*CHUNK+160+crand(c.cx,c.cy,731+i)*400;
    var y=c.cy*CHUNK+160+crand(c.cx,c.cy,745+i)*400;
    if(!cwallHit(c.walls,x,y,70)){
      c.pool={x:x,y:y,r:60,tick:0};
      return;
    }
  }
}
function updateRealmPools(dt){
  if(realmId==='surface'){
    if(!surfaceWind||G.elapsed>=surfaceWind.next||
      (G.elapsed>=surfaceWind.end&&realmPassages.includes(surfaceWind))) syncSurfaceWind();
    return;
  }
  if(realmId!=='ash' && realmId!=='tide') return;
  var ch=chunks[actCX+','+actCY], p=ch && ch.pool;
  if(!p || G.state!=='playing') return;
  p.tick-=dt;
  if(p.tick>0 || hyp(P.x-p.x,P.y-p.y)>p.r) return;
  p.tick=1;
  if(realmId==='ash'){
    if(P.dashT<=0&&!wearing('ash')) hurtPlayer(8,p.x,p.y);
  }else if(P.hp<P.maxHp){
    var hp=Math.min(5,P.maxHp-P.hp);
    P.hp+=hp;
    pushText(P.x,P.y-42,0,'月泉 +'+Math.ceil(hp),13,false);
  }
}

// 旧洞口存档仍按原来的岩壁编号还原开凿进度。
var EDGE_HALF=58, EDGE_ARM=276;
function hasRealmEdges(){ return realmId==='sky' || realmId==='cave'; }
// 轮廓同时供渲染、飞行、建造和地图使用。岛外只有云海，不给悬崖侧面添加碰撞体。
function skyIsle(x,y,rx,ry,seed,kind){
  const steps=kind==='main'?84:36,phase=seed*TAU,points=[];
  const temple=kind==='temple';
  for(let j=0;j<steps;j++){
    const a=j*TAU/steps,u=Math.cos(a),v=Math.sin(a);
    const fold=.072*Math.sin(3*a+phase)+.061*Math.sin(5*a-2*phase)+.028*Math.cos(13*a+phase);
    const d=temple?(1+.20*fold)/Math.pow(u**8+v**8,.125):1+fold;
    points.push([rx*d*u,ry*d*v]);
  }
  return {x,y,rx,ry,seed,kind,points};
}
function islandMargin(isle,x,y){
  const {points,rx,ry}=isle,dx=x-isle.x,dy=y-isle.y;
  if(Math.abs(dx)>rx*1.25||Math.abs(dy)>ry*1.25)return -1e3;
  if(!dx&&!dy)return Math.min(rx,ry);
  const step=Math.floor((Math.atan2(dy/ry,dx/rx)/TAU+1)*points.length)%points.length;
  const a=points[step],b=points[(step+1)%points.length];
  const ux=b[0]-a[0],uy=b[1]-a[1];
  return (ux*(dy-a[1])-uy*(dx-a[0]))/hyp(ux,uy);
}
function islandLayout(c){
  const {cx,cy,ruinRect:R}=c,u=cx*CHUNK,v=cy*CHUNK;
  const r=i=>crand(cx,cy,6031+i),isles=[];
  const key=cx+','+cy,spaced=!visitedKeys[key]||!!bossDone[key+':spaced'];
  c.spaced=spaced;
  if(R)isles.push(skyIsle(R.x+R.w/2,R.y+R.h/2,R.w/2+58,R.h/2+72,r(0),'temple'));
  else{
    const central=!!c.altar||!cx&&!cy;
    const x=u+360+(central?0:(r(1)-.5)*128),y=v+360+(central?0:(r(2)-.5)*124);
    const scale=spaced&&!central?.81:1;
    isles.push(skyIsle(x,y,(191+r(3)*81)*scale,(184+r(4)*85)*scale,r(0),'main'));
    const corner=!cx&&!cy?0:Math.floor(r(5)*4);
    const dx=corner%2?CHUNK-104:104,dy=corner>=2?CHUNK-104:104;
    if(!spaced||!cx&&!cy||r(12)<.18)isles.push(skyIsle(u+dx,v+dy,!cx&&!cy?58:67+21*r(6),58+21*r(7),r(8),'garden'));
  }
  for(const p of c.passages)if(p.kind==='sky')isles.push(skyIsle(p.x,p.y,99,92,r(9),'vine'));
  if(cx===0&&cy===0)isles.push(skyIsle(360,0,81,67,r(10),'garden'));
  // 旧存档里的建筑若悬空，补一座承托它的岛。
  for(const b of builds){
    if(Math.floor(b.x/CHUNK)!==cx||Math.floor(b.y/CHUNK)!==cy)continue;
    if(!isles.some(s=>islandMargin(s,b.x,b.y)>24))isles.push(skyIsle(b.x,b.y,92,82,r(11),'foundation'));
  }
  return isles;
}
function skyMargin(x,y){
  let best=-1e3;
  // 云藤落点可能跨山块边缘。
  for(let a=Math.floor((x-160)/CHUNK);a<=Math.floor((x+160)/CHUNK);a++)
    for(let b=Math.floor((y-160)/CHUNK);b<=Math.floor((y+160)/CHUNK);b++){
      const list=chunks[a+','+b]?.isles;
      if(list)for(const s of list)best=Math.max(best,islandMargin(s,x,y));
    }
  return best;
}
function overCloud(x,y,r=0){
  return realmId==='sky'&&skyMargin(x,y)<r;
}
function cloudLift(x,y){
  if(realmId!=='sky')return 0;
  return clamp(-skyMargin(x,y)/18,0,1)*(12+2*Math.sin(G.t*5));
}
function settleSkyChunk(c){
  c.isles=islandLayout(c);
  const main=c.isles[0];
  for(const w of c.walls){
    if(w.solidSeal||w.k==='ruinwall')continue;
    const p=obCenter(w),b=obBox(w);
    if(islandMargin(main,p.x,p.y)<hyp(b.w,b.h)*.47)w.dead=true;
  }
  for(const [i,n] of c.nodes.entries()){
    if(islandMargin(main,n.x,n.y)>24)continue;
    const a=i*2.4+main.seed*TAU;
    n.x=main.x+main.rx*.54*Math.cos(a);n.y=main.y+main.ry*.54*Math.sin(a);
    if(cwallHit(c.walls,n.x,n.y,26))n.dead=true;
  }
  if(c.altar&&!c.ruin&&islandMargin(main,c.altar.x,c.altar.y)<65){
    c.altar.x=main.x;c.altar.y=main.y;
    for(const w of c.walls)if(obHit(w,main.x,main.y,99))w.dead=true;
  }
}
function realmPoly(points,color){
  ctx.fillStyle=color;
  ctx.beginPath();
  for(var i=0;i<points.length;i++) ctx.lineTo(points[i][0],points[i][1]);
  ctx.closePath();
  ctx.fill();
}
function realmAura(x,y,r,color){
  var light=ctx.createRadialGradient(x,y,0,x,y,r);
  light.addColorStop(0,color);
  light.addColorStop(1,color.slice(0,7)+'00');
  ctx.fillStyle=light;
  ctx.fillRect(x-r,y-r,r*2,r*2);
}
function skyBackdrop(){
  const {x,y}=cam;
  const grad=ctx.createLinearGradient(0,y,0,y+H);
  grad.addColorStop(0,'#fce6bc');grad.addColorStop(.36,'#9fd2dc');grad.addColorStop(1,'#457fae');
  ctx.fillStyle=grad;ctx.fillRect(x-10,y-10,W+20,H+20);
  // 云下远峰比近岛移动得慢，航行时能看出纵深。
  for(let j=0;j<2;j++)for(let i=0;i<13;i++){
    const span=W+680;
    const px=x-340+((i*421+x*(.82-j*.21))%span+span)%span;
    const py=y+H*(.38+.4*j)+87*Math.sin(i*5.2+y*.001);
    const h=91+78*Math.sin(i+.8);
    const veil=ctx.createLinearGradient(px,py-h,px,py+100);
    veil.addColorStop(0,j?'#31769866':'#4885a752');veil.addColorStop(1,'#31769800');
    inkShape(veil,px-183,py+100,px-42,py-h*.4,px,py-h,px+31,py-h*.61,px+181,py+100);
    inkShape('#f0ffff7a',px-42,py-h*.4,px,py-h,px+31,py-h*.61,px+5,py-h*.76,px-7,py-h*.51);
  }
  for(let i=0;i<32;i++){
    const span=W+900,dx=G.t*(8+i%4)+i*353+x*.44,dy=i*227+y*.56;
    const px=x-450+(dx%span+span)%span,py=y-160+(dy%(H+320)+H+320)%(H+320);
    ctx.save();ctx.translate(px,py);ctx.scale(1,.34);realmAura(0,0,180+i%4*60,'#fffef1bf');ctx.restore();
  }
}
function drawIsland(s){
  const {x,y,rx,ry,points,seed,kind}=s;
  const half=points.length/2,depth=ry*(.62+seed*.49);
  ctx.save();ctx.translate(x,y);
  function root(p,i){
    const z=Math.sin(Math.PI*i/half);
    return [p[0]*(.76-.22*z),p[1]+depth*(.38+.57*z+.13*Math.sin(4.8*i+seed))];
  }
  for(let i=0;i<half;i++){
    const a=points[i],b=points[i+1],p=root(a,i),q=root(b,i+1);
    const col=['#425f69','#53757a','#294858','#395564','#78948c'][(i+Math.floor(seed*5))%5];
    realmPoly([a,b,q,p],col);
    realmPoly([a,[b[0],b[1]+10],q],i%2?'#142d463d':'#cba86a36');
    realmPoly([a,b,[b[0]*.96,b[1]+22],[a[0]*.96,a[1]+18]],'#b99e72');
    if(i%4===1)inkShape('#425539',a[0]-6,a[1],a[0]+5,a[1],a[0]+3,a[1]+42,a[0]-1,a[1]+69);
    if(i%5===0){
      const h=depth*.33;
      inkShape('#345366',p[0]-8,p[1]+26,p[0]+10,p[1]+21,p[0]+3,p[1]+h+33);
    }
  }
  if(kind==='main'&&seed>.28){
    const [u,v]=points[Math.floor(half*.27)];
    const veil=ctx.createLinearGradient(0,v,0,v+depth+124);
    veil.addColorStop(0,'#eafef4');veil.addColorStop(.37,'#65dddacc');veil.addColorStop(1,'#dbffff00');
    ctx.fillStyle=veil;ctx.fillRect(u-16,v-4,35,depth+129);
    for(let j=0;j<8;j++){
      const t=(G.t*145+57*j)%(depth+70);
      inkShape('#efffff89',u+j*4-15,v+t,u+j*4-13,v+t+45,u+j*4-11,v+t+6);
    }
  }
  realmPoly(points,'#f9edc2');
  ctx.clip();
  realmPoly(points.map(([u,v])=>[u*.97,v*.97]),seed<.42?'#aab878':'#b5bf78');
  for(let j=0;j<56;j++){
    const a=j*2.399+seed*TAU,d=Math.sqrt((j+.5)/56);
    const u=Math.cos(a)*rx*d,v=Math.sin(a)*ry*d;
    inkOval(u,v,rx*.18,ry*.098,['#ffe29d54','#869e5b52','#ffe29d54','#537e5347'][j%4]);
    if(j%4===0)for(let f=0;f<4;f++)inkShape(f%2?'#fff3b2':'#718c45',u+f*4,v,u+f*4+4+Math.sin(a)*4,v-5-3*Math.cos(a+f*1.8),u+f*4+2,v);
  }
  if(kind==='main'){
    const t=seed*TAU;
    for(let j=-9;j<=9;j++){
      const a=j*.14+t;
      ctx.save();ctx.translate(rx*.49*Math.cos(a),ry*.48*Math.sin(a));ctx.rotate(a);
      inkShape('#f6e9bf9e',-22,-6,20,-8,22,6,-22,6);ctx.restore();
    }
    if(seed>.28){
      const px=rx*.32*Math.cos(t),py=ry*.15*Math.sin(t);
      inkOval(px,py,rx*.34,ry*.22,'#f2dea2');
      inkOval(px,py,rx*.31,ry*.195,'#4aaca1');
      for(let j=0;j<9;j++)inkOval(px+Math.sin(3*j+G.t*.25)*rx*.2,py+ry*(j-4)*.033,11,1.7,'#bff5cbba');
    }
  }
  ctx.restore();
}
function skyOrnament(s){
  const {x,y,rx,ry,seed,kind}=s;
  if(kind==='temple'||kind==='vine'||kind==='foundation')return;
  const big=kind==='main',sign=seed<.5?1:-1;
  const u=x-rx*(big?.57:.34)*sign,v=y-ry*(.24+seed*.34);
  if(!big&&seed<.44){
    ctx.save();uprightAt(u,v);
    for(let i=0;i<3;i++){
      const px=i*17-14,h=[23,46,30][i];
      inkShape('#967f5a',px-6,0,px-7,-h,px+7,-h+2,px+6,0);
      inkShape('#fff3c9',px-6,0,px-7,-h,px,-h+2,px,0);
      inkShape('#e1b763',px-7,-9,px+7,-9,px+7,-5,px-7,-5);
    }
    ctx.restore();return;
  }
  ctx.save();uprightAt(u,v);
  if(hyp(P.x-u,P.y-v)<110)ctx.globalAlpha=.38;
  const scale=(big?.88:.52)+.25*seed;
  ctx.scale(sign*scale,scale);
  inkOval(6,1,42,8,'#40543853');
  inkShape('#573f2c',-14,2,-5,-16,-9,-50,-24,-68,-5,-57,0,-46,17,-78,15,-56,5,-35,7,-9,15,0);
  inkShape('#b38850',-4,-6,-5,-45,1,-28,5,-4);
  for(let j=0;j<20;j++){
    const t=j*2.4+seed,z=Math.sqrt(j/20);
    const a=Math.cos(t)*45*z+Math.sin(G.t+j)*1.5,b=-65+Math.sin(t)*23*z;
    inkOval(a,b,19,11,['#a76a21','#d69422','#f4bb30','#ffc344','#ffe677'][j%5]);
    inkShape('#fff4b3',a-12,b-5,a+6,b-10,a+13,b-6,a+3,b-6);
  }
  ctx.restore();
  if(!big||seed<.26)return;
  const ax=x+rx*.41*sign,ay=y-ry*(.37+.3*seed);
  ctx.save();uprightAt(ax,ay);ctx.scale(sign,1);
  if(hyp(P.x-ax,P.y-ay)<110)ctx.globalAlpha=.3;
  for(const s of [-1,1]){
    const h=s<0?35+52*seed:91;
    ctx.save();ctx.translate(s*37,0);
    inkShape('#a28f70',-13,0,-13,-h,8,-h-8,15,-h,15,-3);
    inkShape('#fff1c7',-13,-1,-13,-h,5,-h-7,5,-2);
    for(const py of [-7,-h+6])inkShape('#d6b467',-17,py,-16,py-6,16,py-6,16,py+1);
    inkShape('#258575',-6,-23,-4,-45,0,-24,-4,-19);ctx.restore();
  }
  inkShape('#e4d9ae',-5,-100,51,-100,57,-89,22,-88,22,-76);
  inkShape('#fff4d4',-5,-100,51,-100,44,-107,0,-107);ctx.restore();
}
function drawSkyRealm(){
  skyBackdrop();
  const visible=[];
  for(const key in activeKeys){
    const c=chunks[key];
    for(const s of c.isles){
      if(s.x+s.rx*1.3<cam.x||s.x-s.rx*1.3>cam.x+W||s.y+3*s.ry+180<cam.y||s.y-s.ry*1.3-200>cam.y+H)continue;
      visible.push(s);
    }
  }
  visible.sort((a,b)=>a.y-b.y);
  for(const s of visible)drawIsland(s);
  for(const key in activeKeys){
    const c=chunks[key],s=c.isles[0];
    ctx.save();ctx.beginPath();
    for(const [x,y] of s.points)ctx.lineTo(s.x+x,s.y+y);
    ctx.closePath();ctx.clip();drawTerrainInk(c);drawChunkDeco(c);ctx.restore();
  }
  for(const s of visible)skyOrnament(s);
}
function drawRealmGround(){
  if(realmId==='surface')return;
  ctx.save();
  for(var key in activeKeys){
    var ch=chunks[key], p=ch.pool;
    if(!p || p.x<cam.x-140 || p.x>cam.x+W+140 || p.y<cam.y-140 || p.y>cam.y+H+140) continue;
    var hot=realmId==='ash';
    ctx.save();
    realmAura(p.x,p.y,128,hot?'#ff692ba4':'#67efe38d');
    ctx.fillStyle=hot?'#702e1c':'#29546a';
    ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,TAU);ctx.fill();
    for(var k=0;k<4;k++){
      var t=(G.t*0.45+k/4)%1;
      ctx.globalAlpha=1-t;
      ctx.lineWidth=hot?12:4;
      ctx.strokeStyle=hot?'#ff9c39':'#a9f9ff';
      ctx.beginPath(); ctx.arc(p.x,p.y,8+(p.r-10)*t,0,TAU);ctx.stroke();
    }
    ctx.globalAlpha=1;
    ctx.textAlign='center';ctx.fillStyle='#fff0cd';
    ctx.font='bold 15px "Songti SC",serif';
    ctx.fillText(hot?'熔池':'月泉',p.x,p.y+6);
    ctx.restore();
  }
  ctx.restore();
}

// 地面裂隙、泉眼与气流都贴着实地，攀绳、藤梢和扬起的叶子保持直立。
function passageFloor(gate,back,tint){
  var id=gate.kind, hot=id==='ash';
  ctx.fillStyle='#10222a50';
  ctx.beginPath();ctx.ellipse(3,4,51,37,-.1,0,TAU);ctx.fill();
  realmAura(0,0,74,tint+'65');
  if(id==='tide'){
    ctx.rotate(-.24);
    ['#35596a','#50a79e','#266f7d','#16425b','#072239'].forEach(function(color,i){
      ctx.fillStyle=color;
      ctx.beginPath();ctx.ellipse(0,0,52-i*10,38-i*7,0,0,TAU);ctx.fill();
    });
    ctx.lineWidth=2.5;
    for(var i=0;i<7;i++){
      var t=(i/7+G.t*.39)%1, s=back?t:1-t;
      ctx.strokeStyle=i%2?'#c1f4ff':'#66cfda';
      ctx.globalAlpha=Math.sin(t*Math.PI);
      ctx.beginPath();ctx.ellipse(0,0,8+43*s,6+30*s,0,G.t*3+i*2,G.t*3+i*2+3.4);ctx.stroke();
    }
  }else if(id==='sky'&&!back){
    for(var i=0;i<9;i++){
      var t=G.t*3+i*2.4;
      ctx.strokeStyle=i%2?'#e3ffff':'#e0d4ab';
      ctx.lineWidth=1.7;
      ctx.beginPath();ctx.arc(0,0,23+i*3,t,t+.7);ctx.stroke();
    }
  }else{
    var rock=[[-60,8],[-26,-10],[-34,-15],[2,-11],[22,-27],[17,-12],[62,-22],[26,-2],[36,5],[4,8],[-13,22],[-11,11],[-49,20],[-29,7]];
    if(id==='cave'||back&&!hot){
      rock=[];
      for(var i=0;i<14;i++){
        var a=i*TAU/14;
        rock.push([Math.cos(a)*(40+i%3*4),Math.sin(a)*(28+i%2*7)]);
      }
    }
    realmPoly(rock,hot?'#632c21':'#304450');
    ctx.lineWidth=2;ctx.strokeStyle=hot?'#9a3920':'#b9cfbd';ctx.stroke();
    ctx.scale(.83,.73);realmPoly(rock,hot?'#ff5624':id==='sky'?'#9cc7d8':'#081b24');
    ctx.scale(.84,.52);realmPoly(rock,hot?'#ffce58':id==='sky'?'#edfbff':'#14383c');
    realmAura(0,-2,37,hot?'#fff197b0':'#54e3b559');
  }
}

function drawRealmPassages(){
  for(var i=0;i<realmPassages.length;i++){
    var gate=realmPassages[i], x=gate.x,y=gate.y;
    if(x<cam.x-125||x>cam.x+W+125||y<cam.y-125||y>cam.y+H+320) continue;
    var id=gate.kind, back=gate.target==='surface'||gate.back, near=hyp(P.x-x,P.y-y)<PASSAGE_RANGE;
    var tint=back?'#fdcf80':PASSAGES[id].color;
    var moving=passageMotion?.gate===gate;
    ctx.save();
    ctx.translate(x,y);
    passageFloor(gate,back,tint);
    ctx.restore();
    ctx.save();
    uprightAt(x,y,0);
    var top=38;
    if(gate.vine){
      top=180;tint='#cffb91';
    }else if(id==='sky'&&!back){
      top=moving?240:102;
      var wind=ctx.createLinearGradient(0,0,0,-top);
      wind.addColorStop(0,'#bbfff5bc');wind.addColorStop(1,'#e5fcff00');
      realmPoly([[-15,0],[-42,-top],[42,-top],[15,0]],wind);
      ctx.lineWidth=1.8;
      for(var k=0;k<11;k++){
        var u=(G.t*(moving?1.5:.63)+k/11)%1, a=G.t*5+k*2.4, r=15+u*26;
        ctx.globalAlpha=1-u*.82;
        ctx.strokeStyle=k%2?'#fffdd7':'#e2fffd';
        ctx.beginPath();ctx.ellipse(0,-u*top,r,5+u*6,-.18,a,a+4.8);ctx.stroke();
        var lx=r*Math.cos(a),ly=Math.sin(a)*7-u*top;
        realmPoly([[lx,ly],[lx+4,ly-5],[lx+10,ly-5],[lx+6,ly]],k%2?'#a94925':'#e5bd5c');
      }
    }else if(back&&(id==='cave'||id==='sky')){
      top=91;
      var vine=id==='sky';
      for(var v=0;v<2;v++){
        ctx.strokeStyle=vine?(v?'#294435':'#567b44'):(v?'#b69461':'#432e28');
        ctx.lineWidth=v?3:6;
        ctx.beginPath();
        for(var j=0;j<=top;j+=2){
          ctx.lineTo(Math.sin(v*Math.PI+j*.12)*3+(vine?j*.24:0),-j);
        }
        ctx.stroke();
      }
      for(var j=1;j<7;j++){
        var sx=vine?j*3:0,sy=-12*j, side=j%2?1:-1;
        if(vine) realmPoly([[sx,sy],[sx+side*16,sy-10],[sx+side*24,sy-9],[sx+side*13,sy]],j%2?'#88ab54':'#447247');
        else{ctx.fillStyle='#745337';ctx.fillRect(-5,sy,10,4);}
      }
      realmAura(vine?21:0,-top,33,'#fff6c8b0');
    }else{
      if(back||id==='ash') top=66;
      for(var q=0;q<13;q++){
        var p=(q/13+G.t*(id==='tide' ? .62 : .49))%1;
        ctx.globalAlpha=Math.sin(p*Math.PI);
        var px=Math.cos(q*14+G.t)*25,py=-p*top;
        if(id==='tide'){
          ctx.strokeStyle='#d1ffff';ctx.lineWidth=1.3;
          ctx.beginPath();ctx.arc(px,py,1+q%4,0,TAU);ctx.stroke();
        }else{
          ctx.fillStyle=id==='ash'?(q%2?'#fff4a0':'#ff6b22'):tint;
          ctx.fillRect(px,py,2,3+q%4);
        }
      }
    }
    if(!moving){
      ctx.globalAlpha=1;
      var label=gate.target==='cave'?gate.name:gate.name+' · '+REALMS[gate.target].name;
      if(gate.end) label+=' '+Math.ceil(gate.end-G.elapsed)+'秒';
      var ly=-top-10;
      ctx.textAlign='center';
      ctx.font='600 13px "Songti SC","STSong",serif';
      var half=ctx.measureText(label).width*.5+10;
      realmPoly([[-half-4,ly-5],[-half,ly-15],[half,ly-15],[half+4,ly-5],[half,ly+5],[-half,ly+5]],near?'#131d23f5':'#19262cce');
      ctx.fillStyle=tint;
      ctx.fillRect(-half,ly+4,2*half,1);
      ctx.fillText(label,0,ly);
    }
    ctx.restore();
  }
}

function drawRealmMapEdges(fx,fy,scale,mini=false){
  if(realmId!=='sky')return;
  for(const key in exploredChunks()){
    const [cx,cy]=key.split(',').map(Number);
    if(mini&&(Math.abs(cx-actCX)>3||Math.abs(cy-actCY)>3))continue;
    ctx.fillStyle='#598ea9';ctx.fillRect(fx(cx*CHUNK),fy(cy*CHUNK),CHUNK*scale+1,CHUNK*scale+1);
  }
  for(const key in exploredChunks()){
    const [i,j]=key.split(',').map(Number);
    if(mini&&(Math.abs(i-actCX)>3||Math.abs(j-actCY)>3))continue;
    const c=chunks[key];
    let isles=c?.isles;
    if(!isles){
      const proxy={cx:i,cy:j,passages:chunkPassages(i,j),altar:realmDenIndex(i,j)!==-1};
      if(!proxy.altar)planRuin(proxy,i,j,pickBiome(i,j),k=>crand(i,j,k),i*CHUNK,j*CHUNK);
      isles=islandLayout(proxy);
    }
    for(const s of isles)realmPoly(s.points.map(([u,v])=>[fx(s.x+u),fy(s.y+v)]),'#ded797');
  }
}
function drawPassageMarks(fx,fy,sc,mini){
  var radius=mini?3.6:clamp(sc*72,7,11);
  ctx.save();
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='600 '+Math.round(radius*1.36)+'px "Songti SC",serif';
  function dot(gate){
    if(!mapped(gate))return;
    var x=fx(gate.x), y=fy(gate.y), style=PASSAGES[gate.kind];
    if(gate.end){
      ctx.strokeStyle='#bb7c28';ctx.lineWidth=1.5;
      ctx.beginPath();ctx.arc(x,y,radius+3+Math.sin(G.t*4),0,TAU);ctx.stroke();
    }
    ctx.fillStyle=style.ink; ctx.strokeStyle='#fff7d9';ctx.lineWidth=1;
    ctx.beginPath();ctx.arc(x,y,radius,0,TAU);ctx.fill();ctx.stroke();
    if(!mini){
      ctx.fillStyle='#fff7d9';
      ctx.fillText(gate.vine?'藤':gate.target==='surface'||gate.back?'归':style.ch,x,y+.4);
    }
  }
  if(mini) realmPassages.forEach(dot);
  else{
    for(var key in exploredChunks()){
      var q=key.split(',');
      chunkPassages(+q[0],+q[1]).forEach(dot);
    }
    if(realmPassages.includes(surfaceWind)) dot(surfaceWind);
    realmPassages.filter(g=>g.vine).forEach(dot);
  }
  ctx.restore();
}
