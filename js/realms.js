// 五境共用无界山块、战斗与建造规则。行囊、昼夜和世界进度跨境延续，地形改动彼此独立。
var realmId='surface', realmLayers={}, realmPassages=[], realmNpcs=NPCS;
var REALMS={
  surface:{name:'刃山',ground:'#a0b0ad',glow:'#ffdb97',biomes:BIOME_KEYS,hint:'营地西南有地裂，东南可乘风'},
  cave:{name:'洞天',ground:'#687383',glow:'#acffeb',biomes:[],salt:0x1c956a3b,hint:'循磷光探矿，岩壁间有幽径'},
  sky:{name:'空岛',ground:'#bcc8c2',glow:'#fff0bb',biomes:[],salt:0x4bb321e9,hint:'云海不可踏，沿栈桥渡岛'},
  ash:{name:'焚界',ground:'#9e7865',glow:'#ffb267',biomes:[],salt:0x290d17cb,hint:'熔池灼身，绕开亮红的地火'},
  tide:{name:'溟渊',ground:'#669398',glow:'#97fcff',biomes:[],salt:0x67e2e17f,hint:'驻足月泉，水光可疗伤'}
};

// 每一行分别是群系名、地色、地表细节、矿物、障碍、出没的怪物、巢主、祭品。
function defineLand(id,rows){
  rows.forEach(function(row,i){
    var key=id+i, rgb=parseInt(row[1],16);
    REALMS[id].biomes.push(key);
    BIOMES[key]={name:row[0],realm:id,tint:[rgb>>16,(rgb>>8)&255,rgb&255,0.14],detail:row[2],
      nodes:row[3].split(' '),foes:row[5].split(' ')};
    BIOME_OBST[key]={kinds:row[4].split(' '), n:[4,9]};
    BIOME_BOSS[key]=row[6];
    ALTAR_MAT[key]=row[7];
    BIOME_INTRO[key]='可采'+ITEMS[row[7]].name;
  });
}
defineLand('cave',[
  ['琉璃窟','60bebd','shoal','yu yu han tie shi yin','shards pillar reef boulder','geode bat moth splitter color','stonebell','yu'],
  ['悬钟洞','836ba4','shoal','han shi yu tie gu','pillar pillar cliff boulder','bat bat geode spitter cyclops','bloodbat','han'],
  ['磷苔谷','558774','marsh','cao cao teng shui mu yu','mound bush mudrock log','thorn moth geode bat scarab','stonebell','teng'],
  ['龙骨冢','9c816c','waste','gu gu bei shi han','bones bones deadtree basalt','bat bat minotaur anubis charger','bloodbat','gu'],
  ['矿脉','c19462','shoal','jin jin yin tong tie shi','boulder basalt cliff pillar','geode scarab charger cyclops','giant','jin'],
  ['石笋林','465364','waste','shi tie han yu tong','pillar pillar basalt stump','geode bat splitter xingtian','stonebell','tie'],
  ['冥河','234758','marsh','shui shui bei teng shi','sunk reed reef mudrock','bat jelly deepone tentacle','jiao','shui'],
  ['地心','a14d58','ember','jin bei tie han shi','vent obsid basalt bones','bat geode salamander asura','flame','tie']
]);
defineLand('sky',[
  ['云崖','93bbd8','snow','han yu shui cao shi','snowpine drift boulder pillar','crane kite moth garuda','stormbird','yu'],
  ['风铃林','6d9474','bamboo','teng cao mu song mu','bamboo grove lantern pine','crane thorn nine_fox garuda','sunhart','teng'],
  ['浮石渡','939095','shoal','yu tie shi tong yin','shards cliff pillar lantern','kite geode cyclops charger','giant','yu'],
  ['雷台','806dba','shoal','han tie bei yin jin','pillar pillar lantern basalt','kite kite valkyrie garuda','stormbird','han'],
  ['飞瀑','5aacb3','marsh','shui shui teng yu shi','reed sunk cliff iceblk','crane kite ray spitter','jormungandr','shui'],
  ['流霞','d68582','bamboo','jin yu cao mu song','bush lantern drift bamboo','crane moth nine_fox valkyrie','sunhart','jin'],
  ['孤松','59948a','pine','song song mu shi han','pine snowpine log stump','kite wolf crane berserker','frost','song'],
  ['羽原','d4c582','plain','cao yu gu tong tie','bush bush mound drift','crane crane kite moth garuda','stormbird','gu']
]);
defineLand('ash',[
  ['灰原','85766e','waste','gu bei tie mu shi','deadtree bones stump basalt','wick salamander boar charger','kiln','tie'],
  ['火山口','c23a1d','ember','jin jin tie han shi','vent vent obsid basalt','salamander wick asura splitter','flame','jin'],
  ['余烬林','80573d','pine','mu song cao gu tie','deadtree log stump vent','thorn wick salamander rakshasa','mandrill','song'],
  ['赤砂','dc9c52','plain','tong yin tie gu yu','mound boulder shards deadtree','salamander scarab minotaur anubis','asura_king','tong'],
  ['残城','7e5049','shoal','bei bei shi yin tie','pillar cliff lantern bones','wick charger xingtian cyclops','kiln','yin'],
  ['屠场','94372c','waste','gu gu bei shi tie','bones bones stump basalt','wick asura berserker rakshasa','asura_king','gu'],
  ['黑曜峡','382f3c','shoal','han han shi jin yu','obsid obsid basalt pillar','geode wick salamander minotaur','kiln','han'],
  ['炼狱','fe7046','ember','jin bei tie gu yu','vent basalt bones obsid','salamander wick rakshasa asura','asura_king','jin']
]);
defineLand('tide',[
  ['潮滩','66c6c0','marsh','shui shi cao teng yu','reed sunk reef shards','ray jelly deepone spitter','whale','shui'],
  ['珊瑚海','d58392','bamboo','yu teng yin shui cao','bush grove reed pillar','jelly moth ray medusa','jiao','yu'],
  ['盐泽','a6c2c0','snow','yin shi han tie shui','drift mudrock iceblk reef','ray jelly charger scarab','whale','yin'],
  ['鲸落','555973','waste','gu gu bei yu yin','bones bones sunk shards','ray jelly tentacle deepone','cthulhu','gu'],
  ['冰渊','5b89cc','snow','han han shui shi yu','iceblk drift pillar snowpine','jelly ray valkyrie berserker','frost','han'],
  ['浸没林','356d5b','pine','mu teng song shui cao','sunk reed log stump','thorn jelly deepone medusa','jiao','teng'],
  ['海眼','162e4d','marsh','bei han shui yu shi','reef pillar mudrock obsid','ray jelly color tentacle','cthulhu','shui'],
  ['月湾','92bbe1','shoal','yu jin yin shui cao','lantern reed shards iceblk','jelly ray moth nine_fox','whale','jin']
]);

function initRealms(sv){
  realmId=sv && REALMS[sv.realm]?sv.realm:'surface';
  realmLayers=sv && sv.layers || {};
  realmPassages.length=0;
  NPCS=realmId==='surface'?realmNpcs:[];
}

// 东西两侧近山留给本境的巢主，向北深入空岛可遇巨蟒。其余地形仍按种子生成。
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
  sv.p=[gate.x,gate.y+40];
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

// 四种通路驻在初始营地，远方每 4×4 山块也各有一条。上下层在相同坐标相接。
var PASSAGES={
  cave:{x:200,y:450,ch:'洞',title:'地裂',wild:'洞口',action:'探入',color:'#a2efd3',ink:'#316153'},
  sky:{x:520,y:450,ch:'空',title:'上升气流',wild:'通天藤',action:'升往',color:'#fff4c9',ink:'#84602b'},
  ash:{x:90,y:355,ch:'焚',title:'烬门',wild:'烬门',action:'穿越',color:'#ff925e',ink:'#983e26'},
  tide:{x:630,y:355,ch:'溟',title:'潮门',wild:'潮门',action:'潜入',color:'#84e0ff',ink:'#265881'}
};
function chunkPassages(cx,cy){
  var home=cx===0 && cy===0, out=[];
  var keys=['cave','sky','ash','tide'];
  if(!home){
    var entry={'0,1':'cave','0,3':'sky','1,2':'ash','3,2':'tide'}[(cx&3)+','+(cy&3)];
    if(!entry) return out;
    keys=[entry];
  }
  for(var i=0;i<keys.length;i++){
    var id=keys[i];
    if(realmId!=='surface' && realmId!==id) continue;
    var d=PASSAGES[id], back=realmId!=='surface';
    out.push({x:cx*CHUNK+(home?d.x:CHUNK/2), y:cy*CHUNK+(home?d.y:16),
      kind:id,target:back?'surface':id,wild:!home,
      name:back?'归途':(home?d.title:d.wild), action:back?'返回':d.action});
  }
  return out;
}

// 保留旧世界的障碍与采集点下标，只为落点让出位置。
function finishRealmChunk(c){
  reserveYuzuHome(c);
  c.passages=chunkPassages(c.cx,c.cy);
  c.passages.forEach(function(gate){
    c.walls.forEach(function(w){ if(obHit(w,gate.x,gate.y,64) && w.k!=='ruinwall') w.dead=true; });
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

// 边缘与地图共用同一组坐标。相邻浮岛由栈桥相连，岩窟之间只留狭道。
var EDGE_HALF=58, EDGE_ARM=276, EDGE_POINTS=[
  [-1,-2],[1,-2],[1,-1],[2,-1],[2,1],[1,1],[1,2],[-1,2],[-1,1],[-2,1],[-2,-1],[-1,-1]
].map(function(point){
  return point.map(function(n){ return Math.sign(n)*(Math.abs(n)===1?EDGE_HALF:EDGE_ARM); });
});
function hasRealmEdges(){ return realmId==='sky' || realmId==='cave'; }
function addRealmEdges(){
  if(!hasRealmEdges() || actCX===1e9) return;
  for(var i=-2;i<=3;i++) for(var j=-2;j<=3;j++){
    var x=(actCX+i)*CHUNK,y=(actCY+j)*CHUNK;
    solids.push({x:x-EDGE_HALF,y:y-EDGE_ARM,w:2*EDGE_HALF,h:2*EDGE_ARM});
    solids.push({x:x-EDGE_ARM,y:y-EDGE_HALF,w:2*EDGE_ARM,h:2*EDGE_HALF});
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
  var sky=realmId==='sky', depth=sky?40:31;
  ctx.save(); ctx.translate(x,y);
  if(sky){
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
  } else {
    ctx.translate(0,-depth);
    realmPoly(EDGE_POINTS,'#283443');
    ctx.translate(0,depth);
  }
  for(var i=0;i<EDGE_POINTS.length;i++){
    var a=EDGE_POINTS[i], b=EDGE_POINTS[(i+1)%EDGE_POINTS.length];
    if(a[1]!==b[1] || (sky?a[0]>b[0]:a[0]<b[0])) continue;
    var span=Math.abs(b[0]-a[0]), start=Math.min(a[0],b[0]), y0=a[1]-(sky?0:depth);
    var count=Math.ceil(span/32);
    for(var k=0;k<count;k++){
      var x0=start+span*k/count, x1=start+span*(k+1)/count;
      var rise=sky?depth+8*Math.cos(k*7.8):depth;
      realmPoly([[x0,y0],[x1+1,y0],[x1+1,y0+depth],[x0+5,y0+rise],[x0,y0+depth]],
        ['#344352','#465563','#2c3748','#4a5460'][(i+k)%4]);
      ctx.fillStyle=sky?'#e8e9db':'#5b7179';
      ctx.fillRect(x0,y0,x1-x0,4);
      ctx.fillStyle='rgba(14,24,38,.3)';
      ctx.fillRect(x0,y0+4,2,depth-5);
    }
  }
  if(!sky){
    // 石壁向上收成棱角，夹杂带冷光的晶簇。
    for(var u=0;u<24;u++){
      var px=(u%12-5.5)*44, py=Math.cos(u*5.4)*35-30;
      if(u>11){ var tmp=px; px=py+30; py=tmp-30; }
      var v=22+Math.sin(u*2)*15, bright=u%5===1;
      var tip=[px+9,py-v];
      if(bright) realmAura(px,py,56,'#52fee643');
      realmPoly([[px-13,py],tip,[px,py+10]],bright?'#9ae3d5':'#394e5c');
      realmPoly([[px,py+10],tip,[px+14,py+2]],bright?'#3d938e':'#1f2a3a');
    }
  }
  ctx.restore();
}
function drawRealmGround(c0,c1,r0,r1){
  if(realmId==='surface') return;
  ctx.save();
  if(hasRealmEdges()){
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
  }
  ctx.restore();
}

// 通路底部贴地，门柱、藤蔓和铭牌保持直立。
function drawRealmPassages(){
  for(var i=0;i<realmPassages.length;i++){
    var gate=realmPassages[i], x=gate.x,y=gate.y;
    if(x<cam.x-95 || x>cam.x+W+95 || y<cam.y-100 || y>cam.y+H+175) continue;
    var id=gate.kind, d=PASSAGES[id], back=gate.target==='surface', near=hyp(P.x-x,P.y-y)<100;
    var tint=back?'#fdcf80':d.color;
    ctx.save();
    ctx.translate(x,y);
    ctx.fillStyle='#10222a4d';ctx.beginPath();ctx.ellipse(3,4,44,25,0,0,TAU);ctx.fill();
    realmAura(0,0,near?92:68,tint+'88');
    if(id==='cave' && !back){
      var crack=[[-57,3],[-26,-10],[-34,-15],[2,-11],[22,-20],[17,-12],[54,-18],[26,-2],[36,5],[4,8],[-13,20],[-11,11],[-49,20],[-29,7]];
      if(gate.wild){
        crack=[];
        for(var j=0;j<12;j++){
          var a=j*TAU/12;
          crack.push([Math.cos(a)*(36+j%3*3),Math.sin(a)*(24+j%2*6)]);
        }
      }
      realmPoly(crack,'#304450');
      ctx.lineWidth=2;ctx.strokeStyle='#bbe1c4';ctx.stroke();
      ctx.scale(.87,.75);realmPoly(crack,'#081b24');
      ctx.lineWidth=1.8;ctx.strokeStyle='#63bfa5';ctx.stroke();
      realmAura(0,-2,31,'#54e3b559');
    }else{
      ctx.lineWidth=2;
      ctx.strokeStyle=tint;
      ctx.beginPath();ctx.ellipse(0,0,37,22,0,0,TAU);ctx.stroke();
      ctx.setLineDash([7,5]);
      ctx.lineDashOffset=G.t*8;
      ctx.beginPath();ctx.ellipse(0,0,30,17,0,0,TAU);ctx.stroke();
    }
    ctx.restore();
    ctx.save();
    if(typeof uprightAt==='function') uprightAt(x,y,0);
    else ctx.translate(x,y);
    if(id==='sky' && !back){
      if(gate.wild){
        for(var v=0;v<2;v++){
          ctx.strokeStyle=v?'#23443a':'#546834';ctx.lineWidth=6;
          ctx.beginPath();
          for(var j2=0;j2<96;j2+=3) ctx.lineTo(Math.sin(v*3.14+j2*.084)*11,-j2);
          ctx.stroke();
        }
        for(var l=0;l<8;l++){
          var sy=-7-l*11, side=l%2?1:-1;
          realmPoly([[0,sy],[side*16,sy-10],[side*24,sy-9],[side*13,sy]],l%2?'#6c8e4e':'#426446');
        }
      }else{
        var wind=ctx.createLinearGradient(0,0,0,-69);
        wind.addColorStop(0,'#a3edfeab');wind.addColorStop(1,'#e4ffec00');
        realmPoly([[-14,0],[-34,-72],[34,-72],[14,0]],wind);
        ctx.lineWidth=1.7;
        for(var k=0;k<5;k++){
          var u=(G.t*.53+k/5)%1;
          ctx.globalAlpha=1-u*.9;ctx.strokeStyle=k%2?'#fffdd7':'#e2fffd';
          ctx.beginPath();ctx.ellipse(0,-u*68,12+u*23,4+u*4,-.12,G.t*2+k,G.t*2+k+4.9);ctx.stroke();
        }
      }
    }else if(back || id!=='cave'){
      ctx.fillStyle='#192935dc';ctx.fillRect(-19,-49,38,49);
      realmAura(0,-22,40,tint+'ac');
      for(var side2=-1;side2<=1;side2+=2){
        ctx.fillStyle='#27323a';ctx.fillRect(side2*21-4,-51,8,52);
        ctx.fillStyle='#685949';ctx.fillRect(side2*21-7,-8,14,10);
        ctx.fillStyle=tint;ctx.fillRect(side2*20-1,-42,2,25);
      }
      realmPoly([[-36,-58],[-21,-54],[0,-55],[21,-54],[36,-58],[28,-48],[-28,-48]],'#1e3038');
      realmPoly([[-36,-58],[0,-61],[36,-58],[26,-56],[-26,-56]],'#8a5241');
      ctx.fillStyle=tint;ctx.fillRect(-29,-48,58,2);
      ctx.font='bold 21px "Songti SC",serif';ctx.textAlign='center';ctx.fillText(back?'归':d.ch,0,-18);
    }
    for(var q=0;q<10;q++){
      var p=(q/10+G.t*.45)%1;
      ctx.globalAlpha=(1-p)*.96;
      ctx.fillStyle=tint;
      ctx.fillRect(Math.cos(q*14+G.t)*23,-p*(id==='cave'&&!back?38:74),2,3);
    }
    ctx.globalAlpha=1;
    var label=back?'归 · 刃山':REALMS[gate.target].name;
    var ly=(id==='cave' && !back)?-32:(id==='sky' && gate.wild && !back?-107:-79);
    ctx.textAlign='center';
    ctx.font='600 13px "Songti SC","STSong",serif';
    var half=ctx.measureText(label).width*.5+10;
    realmPoly([[-half-4,ly-5],[-half,ly-15],[half,ly-15],[half+4,ly-5],[half,ly+5],[-half,ly+5]],near?'#131d23f5':'#19262cce');
    ctx.fillStyle=tint;
    ctx.fillRect(-half,ly+4,2*half,1);
    ctx.fillText(label,0,ly);
    ctx.restore();
  }
}

function drawRealmMapEdges(fx,fy,scale){
  if(!hasRealmEdges()) return;
  ctx.fillStyle=realmId==='sky'?'rgba(51,103,139,.28)':'rgba(40,48,67,.34)';
  for(var k in visitedKeys){
    var c=k.split(','),x=fx(+c[0]*CHUNK),y=fy(+c[1]*CHUNK);
    var arm=EDGE_ARM*scale, half=EDGE_HALF*scale;
    ctx.fillRect(x-half,y-arm,half*2,arm*2);
    ctx.fillRect(x-arm,y-half,arm*2,half*2);
  }
}
function drawPassageMarks(fx,fy,sc,mini){
  var radius=mini?2.6:clamp(sc*72,5,11);
  ctx.save();
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='600 '+Math.round(radius*1.36)+'px "Songti SC",serif';
  function dot(gate){
    var x=fx(gate.x), y=fy(gate.y), style=PASSAGES[gate.kind];
    ctx.fillStyle=style.ink; ctx.strokeStyle='#fff7d9';ctx.lineWidth=1;
    ctx.beginPath();ctx.arc(x,y,radius,0,TAU);ctx.fill();ctx.stroke();
    if(!mini){
      ctx.fillStyle='#fff7d9';
      ctx.fillText(gate.target==='surface'?'归':style.ch,x,y+.4);
    }
  }
  if(mini) realmPassages.forEach(dot);
  else for(var key in visitedKeys){
    var q=key.split(',');
    chunkPassages(+q[0],+q[1]).forEach(dot);
  }
  ctx.restore();
}
