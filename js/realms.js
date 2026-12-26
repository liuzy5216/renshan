// 五境共用无界山块、战斗与建造规则。行囊、昼夜和世界进度跨境延续，地形改动彼此独立。
var realmId='surface', realmLayers={}, realmPassages=[], realmNpcs=NPCS;
var surfaceWind=null, passageMotion=null;
var REALMS={
  surface:{name:'刃山',ground:'#a0b0ad',glow:'#ffdb97',biomes:BIOME_KEYS,hint:'在山图寻找地裂、深泉与火山裂隙，风起时可登岛'},
  cave:{name:'洞天',ground:'#687383',glow:'#acffeb',biomes:[],salt:0x1c956a3b,hint:'循磷光探矿，岩壁间有幽径'},
  sky:{name:'空岛',ground:'#bcc8c2',glow:'#fff0bb',biomes:[],salt:0x4bb321e9,hint:'朝云海移动即可御风飞越，顺垂云藤回到地面'},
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

function initRealms(sv){
  realmId=sv && REALMS[sv.realm]?sv.realm:'surface';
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
function selectRealmSave(sv, target){
  var current=sv.realm||'surface', g=sv.g||{};
  if(!target || !REALMS[target]) target='surface';
  if(target===current) return sv;
  var layers=Object.assign({},sv.layers);
  layers[current]={seed:sv.seed,ob:sv.ob,dead:sv.dead,ndead:sv.ndead,builds:sv.builds,vis:sv.vis,
    opened:sv.opened,bd:g.bd};
  var base=layers.surface?layers.surface.seed:sv.seed^REALMS[current].salt;
  var next=layers[target] || {seed:(base^REALMS[target].salt)||1,ob:3};
  delete layers[target];
  return Object.assign({},sv,{v:2,realm:target,layers:layers,
    seed:next.seed,ob:next.ob,dead:next.dead,ndead:next.ndead,builds:next.builds,vis:next.vis,
    opened:next.opened,g:Object.assign({},g,{bd:next.bd||[]})});
}

function enterPassage(gate){
  if(G.state!=='playing' || realmPassages.indexOf(gate)===-1) return;
  var sv=selectRealmSave(snapshot(),gate.target);
  sv.p=passageLanding(gate);
  initRealms(sv);
  enemies.length=bullets.length=hazards.length=drops.length=reviveQ.length=0;
  parts.length=texts.length=rings.length=slashes.length=bolts.length=0;
  loadRealmTerrain(sv);
  resolveWalls(P,P.r);
  P.vx=P.vy=P.dashT=P.ultT=P.echoPending=0;
  P.swing=P.dashHits=null;
  P.invuln=Math.max(P.invuln,1.5);
  input.attack=input.mouseDown=false;
  (META.pets||[]).forEach(function(p){
    p.x=undefined; p.tg=null;
    if(p.mode==='guard'){ p.ax=P.x; p.ay=P.y; }
  });
  seedWanderers();
  updateCam(1);
  updateBenchTip();
  syncHUD();
  SFX.wave();
  G.passageAt=G.t;
  var land=REALMS[realmId];
  banner(land.name+' · '+BIOMES[biomeAt(P.x,P.y)].name,land.hint);
  saveNow();
}

// 以每片 3×3 山块为一组，三个地面入口散落在不同方向的山道上。
// 上下层共享地表种子，回程始终能沿原路走。空岛仅保留向下攀的云藤。
var PASSAGES={
  cave:{ch:'洞',name:'地裂',action:'下探',exit:'天光绳索',back:'攀绳回到',color:'#a2efd3',ink:'#316153'},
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
  var name=id==='cave'&&h32(mx,my,742,seed)<.5?'洞口':d.name;
  return {x:x,y:y,kind:id,wild:true,target:back?'surface':id,
    name:back?d.exit:name,action:back?d.back:d.action};
}
function chunkPassages(cx,cy){
  var mx=routeCenter(cx),my=routeCenter(cy);
  if(Math.abs(mx-cx)+Math.abs(my-cy)!==1) return [];
  var ids=realmId==='surface'?['cave','ash','tide']:[realmId];
  for(var i=0;i<ids.length;i++){
    var p=routeAt(mx,my,ids[i]);
    if(Math.floor(p.x/CHUNK)===cx && Math.floor(p.y/CHUNK)===cy) return [p];
  }
  return [];
}

// 每股风持续 18~32 秒，再歇 3~7 秒。计时跟随山图，打开背包和山图不会错过风。
function windClear(x,y){
  if(hitWall(x,y,56)||hyp(x-YUZU_HOME.kidX,y-YUZU_HOME.kidY)<120) return false;
  // 营地山门和松树是装饰，不在碰撞表中，也要避开它们的树冠与屋檐。
  var dx=Math.abs(x-START.x),dy=y-START.y;
  if((dx<360&&dy>-365&&dy<-130)||(dx>180&&dx<420&&dy>65&&dy<265)) return false;
  if(NPCS.some(n=>hyp(x-START.x-n.ox,y-START.y-n.oy)<123)) return false;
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
  if(G.state!=='playing'||!realmPassages.includes(gate)||hyp(P.x-gate.x,P.y-gate.y)>=PASSAGE_RANGE) return;
  if(gate.end<=G.elapsed) return;
  var up=gate.kind==='sky'?gate.target==='sky':gate.target==='surface';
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
  enterPassage(m.gate);
}

// 即使气流已经消散，也能从落脚的云藤滑回起飞点。记录归属人物，避免多人覆盖。
function passageLanding(gate){
  if(gate.kind!=='sky') return [gate.x,gate.y];
  var seed=routeSeed();
  if(gate.target==='sky'){
    var vine=routeAt(routeCenter(Math.floor(gate.x/CHUNK)),routeCenter(Math.floor(gate.y/CHUNK)),'sky');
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
  reserveYuzuHome(c);
  c.passages=chunkPassages(c.cx,c.cy);
  c.passages.forEach(function(gate){
    c.walls.forEach(function(w){
      if(w.k!=='ruinwall'&&w.k!=='cavewall'&&obHit(w,gate.x,gate.y,64)) w.dead=true;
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
    if(P.dashT<=0) hurtPlayer(8,p.x,p.y);
  }else if(P.hp<P.maxHp){
    var hp=Math.min(5,P.maxHp-P.hp);
    P.hp+=hp;
    pushText(P.x,P.y-42,0,'月泉 +'+Math.ceil(hp),13,false);
  }
}

// 空岛边缘与地图共用同一组坐标，栈桥穿过云海，洞天岩壁另由山块生成。
var EDGE_HALF=58, EDGE_ARM=276, EDGE_POINTS=[
  [-1,-2],[1,-2],[1,-1],[2,-1],[2,1],[1,1],[1,2],[-1,2],[-1,1],[-2,1],[-2,-1],[-1,-1]
].map(function(point){
  return point.map(function(n){ return Math.sign(n)*(Math.abs(n)===1?EDGE_HALF:EDGE_ARM); });
});
function hasRealmEdges(){ return realmId==='sky' || realmId==='cave'; }
// 云隙与栈桥直接按绘制轮廓判断，不参与走位、寻路和弹道碰撞。
function overCloud(x,y,r=0){
  if(realmId!=='sky')return false;
  const dx=Math.abs(x-Math.round(x/CHUNK)*CHUNK),dy=Math.abs(y-Math.round(y/CHUNK)*CHUNK);
  return Math.min(dx,dy)<EDGE_HALF+r && Math.max(dx,dy)<EDGE_ARM+r;
}
function cloudLift(x,y){
  if(!overCloud(x,y))return 0;
  const dx=Math.abs(x-Math.round(x/CHUNK)*CHUNK),dy=Math.abs(y-Math.round(y/CHUNK)*CHUNK);
  return Math.min(1,(EDGE_HALF-Math.min(dx,dy))/26,(EDGE_ARM-Math.max(dx,dy))/26)*(12+2*Math.sin(G.t*5));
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
function drawIslandBridge(){
  var length=CHUNK-2*EDGE_ARM;
  ctx.save();
  ctx.translate(0,CHUNK/2);
  ctx.fillStyle='#4b4645';
  ctx.fillRect(-68,-length/2,136,length);
  for(var j=0;j<11;j++){
    ctx.fillStyle=j%2?'#91775f':'#ad9372';
    ctx.fillRect(-65+j*12,-length/2,11,length);
    ctx.fillStyle='#c2af91';
    ctx.fillRect(-65+j*12,-length/2,1.4,length);
  }
  for(var side=-1;side<=1;side+=2){
    ctx.strokeStyle='#4a3d30'; ctx.lineWidth=3;
    ctx.beginPath(); ctx.moveTo(-75,side*76);
    ctx.quadraticCurveTo(0,side*65,75,side*76); ctx.stroke();
    for(var n=-1;n<=1;n+=2){
      ctx.fillStyle='#453b34'; ctx.fillRect(n*74-5,side*76-14,10,20);
      ctx.fillStyle='#d3ae80'; ctx.fillRect(n*74-5,side*76-14,10,5);
    }
  }
  ctx.restore();
}
function drawRealmEdge(x,y){
  var depth=40;
  ctx.save(); ctx.translate(x,y);
  drawIslandBridge();
  ctx.rotate(-Math.PI/2);
  drawIslandBridge();
  ctx.rotate(Math.PI/2);
  realmPoly(EDGE_POINTS,'#64869a');
  ctx.save(); ctx.clip();
  // 云层在桥下漂移，山尖随镜头以更慢的速度移动。
  var skyWash=ctx.createLinearGradient(0,-280,0,280);
  skyWash.addColorStop(0,'#688aab');skyWash.addColorStop(.46,'#3b647e');
  skyWash.addColorStop(.86,'#8dbcc6');skyWash.addColorStop(1,'#588194');
  ctx.fillStyle=skyWash;ctx.fillRect(-280,-280,560,560);
  for(var j=0;j<10;j++){
    var px=-265+((j*109+1000000+cam.x*.1)%526+526)%526;
    var py=100-Math.abs(px)*.27;
    realmPoly([[px-55,py],[px,py-130-(j%3)*29],[px+38,py]],'#1a405863');
    realmPoly([[px-27,py-61],[px,py-130-(j%3)*29],[px+12,py-82]],'#cfedee55');
  }
  for(var j=0;j<24;j++){
    var step=(G.t*10+j*93)%900;
    ctx.save();ctx.translate(j%2?step-450:0,(j*191)%570-280);
    ctx.scale(1,.45);realmAura(0,0,87+j%4*25,'#f1ffff88');ctx.restore();
  }
  ctx.restore();
  for(var i=0;i<EDGE_POINTS.length;i++){
    var a=EDGE_POINTS[i], b=EDGE_POINTS[(i+1)%EDGE_POINTS.length];
    if(a[1]!==b[1] || a[0]>b[0]) continue;
    var span=Math.abs(b[0]-a[0]), start=Math.min(a[0],b[0]), y0=a[1];
    var count=Math.ceil(span/32);
    for(var k=0;k<count;k++){
      var x0=start+span*k/count, x1=start+span*(k+1)/count;
      var rise=depth+8*Math.cos(k*7.8);
      realmPoly([[x0,y0],[x1+1,y0],[x1+1,y0+depth],[x0+5,y0+rise],[x0,y0+depth]],
        ['#344352','#465563','#2c3748','#4a5460'][(i+k)%4]);
      ctx.fillStyle='#e8e9db';
      ctx.fillRect(x0,y0,x1-x0,4);
      ctx.fillStyle='rgba(14,24,38,.3)';
      ctx.fillRect(x0,y0+4,2,depth-5);
    }
  }
  ctx.restore();
}
function drawRealmGround(c0,c1,r0,r1){
  if(realmId==='surface') return;
  ctx.save();
  if(realmId==='sky'){
    for(var y=r0;y<=r1;y++) for(var x=c0;x<=c1;x++){
      var gx=x*CHUNK, gy=y*CHUNK;
      if(gx<cam.x-460 || gx>cam.x+W+310 || gy<cam.y-460 || gy>cam.y+H+330) continue;
      drawRealmEdge(gx,gy);
    }
  }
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
    if(gate.name==='洞口'||back&&!hot){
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
    var id=gate.kind, back=gate.target==='surface', near=hyp(P.x-x,P.y-y)<PASSAGE_RANGE;
    var tint=back?'#fdcf80':PASSAGES[id].color;
    var moving=passageMotion?.gate===gate;
    ctx.save();
    ctx.translate(x,y);
    passageFloor(gate,back,tint);
    ctx.restore();
    ctx.save();
    uprightAt(x,y,0);
    var top=38;
    if(id==='sky'&&!back){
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
      var label=gate.name+' · '+REALMS[gate.target].name;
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

function drawRealmMapEdges(fx,fy,scale){
  if(realmId!=='sky') return;
  ctx.fillStyle='rgba(51,103,139,.28)';
  for(var k in visitedKeys){
    var c=k.split(','),x=fx(+c[0]*CHUNK),y=fy(+c[1]*CHUNK);
    var arm=EDGE_ARM*scale, half=EDGE_HALF*scale;
    ctx.fillRect(x-half,y-arm,half*2,arm*2);
    ctx.fillRect(x-arm,y-half,arm*2,half*2);
  }
}
function drawPassageMarks(fx,fy,sc,mini){
  var radius=mini?3.6:clamp(sc*72,7,11);
  ctx.save();
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='600 '+Math.round(radius*1.36)+'px "Songti SC",serif';
  function dot(gate){
    var x=fx(gate.x), y=fy(gate.y), style=PASSAGES[gate.kind];
    if(gate.end){
      ctx.strokeStyle='#bb7c28';ctx.lineWidth=1.5;
      ctx.beginPath();ctx.arc(x,y,radius+3+Math.sin(G.t*4),0,TAU);ctx.stroke();
    }
    ctx.fillStyle=style.ink; ctx.strokeStyle='#fff7d9';ctx.lineWidth=1;
    ctx.beginPath();ctx.arc(x,y,radius,0,TAU);ctx.fill();ctx.stroke();
    if(!mini){
      ctx.fillStyle='#fff7d9';
      ctx.fillText(gate.target==='surface'?'归':style.ch,x,y+.4);
    }
  }
  if(mini) realmPassages.forEach(dot);
  else{
    for(var key in visitedKeys){
      var q=key.split(',');
      chunkPassages(+q[0],+q[1]).forEach(dot);
    }
    if(realmPassages.includes(surfaceWind)) dot(surfaceWind);
  }
  ctx.restore();
}
