// 《刃山》地图生成、区块 chunk 管理、矿脉与采集物、遗迹与祭坛、昼夜与地面渲染

function obNear(w,x,y){
  if(w.shape==='c'){
    var dx=x-w.x, dy=y-w.y, d=hyp(dx,dy)||0.0001;
    var s=Math.max(0, d-w.r);
    return {x:w.x+dx/d*w.r, y:w.y+dy/d*w.r, d:s};
  }
  var nx=clamp(x,w.x,w.x+w.w), ny=clamp(y,w.y,w.y+w.h);
  return {x:nx, y:ny, d:hyp(x-nx,y-ny)};
}
function obHit(w,x,y,r){
  if(w.shape==='c'){
    var dx=x-w.x, dy=y-w.y, R=w.r+r;
    return dx*dx+dy*dy < R*R;
  }
  var nx=clamp(x,w.x,w.x+w.w), ny=clamp(y,w.y,w.y+w.h);
  var ex=x-nx, ey=y-ny;
  return ex*ex+ey*ey < r*r;
}
function obBox(w){
  if(w.shape==='c') return {x:w.x-w.r, y:w.y-w.r, w:w.r*2, h:w.r*2};
  return w;
}
function obCenter(w){
  if(w.shape==='c') return {x:w.x, y:w.y};
  return {x:w.x+w.w/2, y:w.y+w.h/2};
}
function cwallHit(list,x,y,r){
  for(var i=0;i<list.length;i++){
    if(obHit(list[i],x,y,r)) return true;
  }
  return false;
}
function makeChunkNode(type,x,y){
  var d=NODEDEF[type];
  if(!d){ type='cao'; d=NODEDEF.cao; }
  return {type:type, x:x, y:y, hp:d.hp, maxHp:d.hp, r:d.r, t:rand(0,6), shake:0, dead:false};
}

function genChunk(cx,cy){
  var key=cx+','+cy;
  if(chunks[key]) return chunks[key];
  var b=pickBiome(cx,cy);
  var c={cx:cx, cy:cy, biome:b, walls:[], nodes:[], pits:[], deco:[], flora:[], ruin:false, ruinAt:null, sleep:false};
  var ox=cx*CHUNK, oy=cy*CHUNK, M=hasRealmEdges()?126:54, i, t;
  function r(k){ return crand(cx,cy,k); }

  if(realmDenIndex(cx,cy)!==-1){
    c.altar={x:ox+CHUNK/2,y:oy+CHUNK/2+(cy===-1?74:0),key:key+':l'};
  } else planRuin(c, cx, cy, b, r, ox, oy);
  // 障碍物：按群系抽种类，全落在边界空带以内；彼此留出能走人的缝
  var bo=BIOME_OBST[b]||BIOME_OBST.plain;
  var nw = bo.n[0] + ((r(2)*(bo.n[1]-bo.n[0]+1))|0);
  if(cx===0&&cy===0) nw=Math.min(nw,3);
  c.dense=realmId==='cave'&&(!visitedKeys[key]||!!bossDone[key+':dense']);
  c.pockets=c.dense&&(!visitedKeys[key]||!!bossDone[key+':pockets']);
  c.smallRooms=c.pockets&&(!visitedKeys[key]||!!bossDone[key+':smallRooms']);
  // 先预留祭坛和首领登场的位置，避免祭坛落在开凿后剩下的小缝里。
  if(c.smallRooms&&!c.ruin&&!c.altar&&Math.max(Math.abs(cx),Math.abs(cy))>=2&&(r(640)<.11||r(660)<.07)){
    c.altar={x:ox+CHUNK/2,y:oy+CHUNK/2,key:key+':l'};
  }
  if(c.dense)nw=0;
  for(i=0;i<nw;i++){
    for(t=0;t<16;t++){
      var s0=100+i*23+t*3;
      var kind=bo.kinds[(r(s0)*bo.kinds.length)|0], od=OBST[kind], ob;
      if(od.shape==='c'){
        var rr0=od.r[0]+r(s0+1)*(od.r[1]-od.r[0]);
        ob={shape:'c', r:rr0,
            x:ox+M+rr0+r(s0+2)*(CHUNK-M*2-rr0*2),
            y:oy+M+rr0+r(s0+3)*(CHUNK-M*2-rr0*2)};
      } else {
        var ww=od.w[0]+r(s0+1)*(od.w[1]-od.w[0]), hh=od.h[0]+r(s0+4)*(od.h[1]-od.h[0]);
        if(kind!=='pillar' && r(s0+5)<0.4){ var sw0=ww; ww=hh; hh=sw0; }   // 竖着摆
        ob={shape:'r', w:ww, h:hh,
            x:ox+M+r(s0+2)*(CHUNK-M*2-ww),
            y:oy+M+r(s0+3)*(CHUNK-M*2-hh)};
      }
      var oc=obCenter(ob);
      if(cx===0&&cy===0 && hyp(oc.x-(ox+CHUNK/2), oc.y-(oy+CHUNK/2))<250) continue;
      var bb=obBox(ob), bad=false;
      if(c.altar && obHit(ob,c.altar.x,c.altar.y,104)) continue;
      if(c.ruinRect && rectNear(bb, c.ruinRect, 60)) continue;
      for(var j=0;j<c.walls.length;j++){
        var o=obBox(c.walls[j]), G2=52;
        if(bb.x<o.x+o.w+G2 && bb.x+bb.w+G2>o.x && bb.y<o.y+o.h+G2 && bb.y+bb.h+G2>o.y){ bad=true; break; }
      }
      if(bad) continue;
      var area=(ob.shape==='c')?Math.PI*ob.r*ob.r:ob.w*ob.h;
      var hp=Math.round(od.hp*(0.8+Math.min(0.6, area/9000)));
      ob.k=kind; ob.hp=hp; ob.maxHp=hp; ob.cx=cx; ob.cy=cy; ob.idx=c.walls.length;
      ob.dead=false; ob.shake=0; ob.seed=r(s0+6);
      c.walls.push(ob);
      break;
    }
  }

  buildRuin(c, r);
  if(c.vault)c.terraces=ruinTerraces(c,r);
  if(c.dense)carveCavern(c,ox,oy,r);
  if(c.pockets)embedOres(c,r,key);
  // 料场
  var pool=BIOMES[b].nodes;
  var nn = (realmId==="cave"?8:3) + ((r(30)*4)|0);
  for(i=0;i<nn;i++){
    for(t=0;t<12;t++){
      var pad=M+10;
      var nx=ox+pad+r(40+i*13+t)*(CHUNK-2*pad), ny=oy+pad+r(41+i*13+t)*(CHUNK-2*pad);
      if(cwallHit(c.walls,nx,ny,44)) continue;
      if(c.vault&&ptInRect(nx,ny,c.ruinRect,5))continue;
      if(c.dense&&c.nodes.some(n=>hyp(nx-n.x,ny-n.y)<60))continue;
      const kind=realmId==='cave'&&i<2?['tie','tong'][i]:pool[(r(42+i*13+t)*pool.length)|0];
      if(c.pockets&&DEEP_ORES.includes(kind)||c.smallRooms&&['shi','shui'].includes(kind))continue;
      var ndObj=makeChunkNode(kind,nx,ny);
      ndObj.key=key; ndObj.nidx=c.nodes.length;
      c.nodes.push(ndObj);
      break;
    }
  }

  // 昼夜系统：取消静态妖穴，改为夜晚自然游荡刷怪

  planAltar(c, cx, cy, r, ox, oy);

  // 地面散痕
  for(i=0;i<68;i++){
    c.deco.push({x:ox+r(70+i*5)*CHUNK, y:oy+r(71+i*5)*CHUNK, t:r(72+i*5), a:r(73+i*5), s:r(74+i*5)});
  }
  // 群系地貌：松、水洼、石簇、枯枝、草丛
  var fcount={plain:5, pine:8, waste:6, marsh:5, shoal:9, bamboo:7, ember:6, snow:8}[b]||8;
  for(i=0;i<fcount;i++){
    for(t=0;t<6;t++){
      var fx=ox+70+r(80+i*11+t)*(CHUNK-140), fy=oy+70+r(81+i*11+t)*(CHUNK-140);
      if(cwallHit(c.walls,fx,fy,40)) continue;
      if(c.ruinRect && ptInRect(fx,fy,c.ruinRect,10)) continue;
      c.flora.push({x:fx, y:fy, s:r(82+i*11+t), a:r(83+i*11+t)});
      break;
    }
  }

  addRegionNodes(c,r,key);
  // 末尾追加，不打乱旧存档中天然障碍和遗迹墙的下标。
  if(realmId==='cave'&&!c.dense) appendCaveWalls(c,ox,oy);
  var ca=chg[key];
  if(ca){ for(i=0;i<ca.length;i++){ if(c.walls[ca[i]]&&!c.walls[ca[i]].solidSeal) c.walls[ca[i]].dead=true; } }
  var nca=nodeChg[key];
  if(nca){ for(i=0;i<nca.length;i++){ if(c.nodes[nca[i]]) c.nodes[nca[i]].dead=true; } }
  if(openedKeys[key] && c.chest){
    c.chest.items=Array.isArray(openedKeys[key])?openedKeys[key]:[];
    c.chest.open=!c.chest.items.length;
  }
  if(c.lair && bossDone[c.lair.key]) c.lair.state='done';
  if(c.altar){
    c.altar.bk=BIOME_BOSS[b];
    c.altar.cd=c.altar.ritT=0;
    c.altar.key ||= key+':a';
    c.altar.cleared=!!bossDone[c.altar.key];
  }
  if(realmId==='cave'&&(G.caverns||c.dense)){
    for(const w of c.walls)if(w.k==='cavewall'&&w.shape==='c'&&!w.strata){
      w.strata=true;w.hp=w.maxHp=w.seed>.85?6:w.seed>.55?4:2;
    }
    for(const n of c.nodes){
      const hp=G.cuts[key+':ore'+n.nidx];
      if(hp>0&&!n.dead)n.hp=hp;
    }
  }
  if(realmId==='cave'&&(G.caverns||c.dense))for(const w of c.walls.slice()){
    if(w.strata&&!w.dead&&G.cuts[key+':'+w.idx])splitStrata(w,c,false);
  }
  markRidge(c);
  finishRealmChunk(c);

  chunks[key]=c;
  return c;
}


// 沿弧线布置岩簇，错开各簇的岩心与分岔位置。外围留出通往洞口的山道。
function cavernSpurs(c,x,y){
  const roll=i=>crand(c.cx,c.cy,840+i);
  const start=roll(0)*TAU,branches=2+Math.floor(roll(1)*2);
  const hp=OBST.cavewall.hp;
  function rock(x,y,r){
    const idx=c.walls.length;
    c.walls.push({k:'cavewall',shape:'c',x,y,r,idx,cx:c.cx,cy:c.cy,hp,maxHp:hp,dead:false,shake:0,seed:roll(50+idx)});
  }
  const u=x+86*(roll(2)-.5),v=y+86*(roll(3)-.5);
  rock(u,v,44+roll(4)*26);
  for(let i=0;i<branches;i++){
    const off=10+10*i,bend=(roll(off)-.5)*1.8;
    const length=2+Math.floor(roll(off+1)*3);
    let a=start+TAU*i/branches+roll(off+2)*.78;
    for(let j=1;j<=length;j++){
      a+=bend/length;
      const r=33+roll(off+2+j)*20,d=j*(165+roll(off+8)*29)/length;
      const px=u+Math.cos(a)*d,py=v+Math.sin(a)*d;
      // 只在既定的边带内长出岩壁，避开正中的遗迹和矿脉。
      if(Math.min(Math.abs(px-x),Math.abs(py-y))+r>119||Math.max(Math.abs(px-x),Math.abs(py-y))+r>258)continue;
      rock(px,py,r);
    }
  }
  // 侧壁向矿层伸出，给矿点、洞口、祭坛和建筑留出通路。
  const key=c.cx+','+c.cy;
  if(visitedKeys[key]&&!bossDone[key+':spur'])return;
  c.spur=true;
  const gates=chunkPassages(c.cx,c.cy);
  const vertical=roll(130)<.5,side=roll(131)<.5?1:-1;
  for(let j=0;j<6;j++){
    const a=CHUNK/2+side*(248-43*Math.sin(j*.65)),b=207+j*52;
    const px=x+(vertical?a:b),py=y+(vertical?b:a),r=34+13*roll(140+j);
    if(c.ruinRect&&ptInRect(px,py,c.ruinRect,r+56))continue;
    if([...c.nodes,...gates,c.altar].some(p=>p&&hyp(p.x-px,p.y-py)<r+74))continue;
    rock(px,py,r);
  }
}

function appendCaveWalls(c,x,y){
  if(G.caverns)return cavernSpurs(c,x,y);
  var h=EDGE_HALF, span=(EDGE_ARM-h)/2, hp=OBST.cavewall.hp;
  function add(left,top,width,height){
    var idx=c.walls.length;
    c.walls.push({shape:'r',k:'cavewall',x:left,y:top,w:width,h:height,
      hp:hp,maxHp:hp,cx:c.cx,cy:c.cy,idx:idx,dead:false,shake:0,seed:crand(c.cx,c.cy,810+idx)});
  }
  add(x-h,y-h,2*h,2*h);
  for(var i=0;i<2;i++){
    var offset=h+i*span;
    add(x+offset,y-h,span,2*h);
    add(x-offset-span,y-h,span,2*h);
    add(x-h,y+offset,2*h,span);
    add(x-h,y-offset-span,2*h,span);
  }
}

function rectNear(bb, R, pad){
  return bb.x<R.x+R.w+pad && bb.x+bb.w+pad>R.x && bb.y<R.y+R.h+pad && bb.y+bb.h+pad>R.y;
}
function ptInRect(x,y,R,pad){ return x>R.x-pad && x<R.x+R.w+pad && y>R.y-pad && y<R.y+R.h+pad; }

// 遗迹：先占地，障碍避开；断墙院落之后再砌
function planRuin(c, cx, cy, b, r, ox, oy){
  if(cx===0 && cy===0) return;
  var ch={waste:0.30, shoal:0.26, ember:0.30, snow:0.20, bamboo:0.22}[b]||0.16;
  const key=cx+','+cy;
  if(r(600)>=ch||!openedKeys[key]&&(visitedKeys[key]?bossDone[key+':plain']:r(600)>=ch*.40))return;
  planHall(c,r);
  if(c.expanded){
    c.walkIn=c.vault&&['封王殿','千扉宫','入地宫'].includes(vaultLock(cx,cy));
    const w=c.walkIn?616:c.cottage?294+r(601)*55:544+r(601)*32;
    const h=c.walkIn?616:c.cottage?240+r(602)*46:464+r(602)*48;
    c.ruinRect={x:ox+(CHUNK-w)/2,y:oy+(CHUNK-h)/2,w,h};
    c.ruin=true;return;
  }
  const M=hasRealmEdges()?124:c.grand?90:70;
  const w=c.grand?Math.min(CHUNK-2*M,450+r(601)*90):300+r(601)*90;
  const h=c.grand?360+r(602)*86:230+r(602)*70;
  c.ruinRect={x:ox+M+r(603)*(CHUNK-2*M-w), y:oy+M+r(604)*(CHUNK-2*M-h), w:w, h:h};
  c.ruin=true;
}
function buildRuin(c, r){
  var R=c.ruinRect;
  if(!R) return;
  var T=20, door=c.vault||c.modern?2:(r(610)*4)|0, DG=c.grand?112:86;
  for(var s=0;s<4;s++){
    var horiz=(s%2===0), len=horiz?R.w:R.h, gaps=[];
    if(s===door) gaps.push([len/2-DG/2, len/2+DG/2]);
    else if(!c.vault&&r(611+s)<0.45){ var g0=44+r(615+s)*(len-150); gaps.push([g0, g0+58]); }
    var segs=[], a=0;
    for(var gi=0;gi<gaps.length;gi++){ if(gaps[gi][0]-a>16) segs.push([a,gaps[gi][0]]); a=gaps[gi][1]; }
    if(len-a>16) segs.push([a,len]);
    for(var q=0;q<segs.length;q++){
      var s0=segs[q][0], s1=segs[q][1], ob;
      if(s===0) ob={x:R.x+s0, y:R.y, w:s1-s0, h:T};
      else if(s===2) ob={x:R.x+s0, y:R.y+R.h-T, w:s1-s0, h:T};
      else if(s===3) ob={x:R.x, y:R.y+s0, w:T, h:s1-s0};
      else ob={x:R.x+R.w-T, y:R.y+s0, w:T, h:s1-s0};
      ob.shape='r'; ob.k='ruinwall'; ob.hp=ob.maxHp=150; ob.cx=c.cx; ob.cy=c.cy;
      if(c.walkIn||c.vault&&s!==2&&!(c.modern&&r(777)<.35)){ob.k='sealwall';ob.solidSeal=true}
      ob.idx=c.walls.length; ob.dead=false; ob.shake=0; ob.seed=r(630+s*5+q);
      c.walls.push(ob);
    }
  }
  var mx=R.x+R.w/2, my=R.y+R.h/2;
  c.chest={x:mx, y:my-14, open:false, rich:true, ruinKey:c.cx+','+c.cy};
  var n1=makeChunkNode('bei', R.x+54, R.y+54); n1.key=c.cx+','+c.cy; n1.nidx=c.nodes.length; c.nodes.push(n1);
  var n2=makeChunkNode('bei', R.x+R.w-54, R.y+R.h-54); n2.key=c.cx+','+c.cy; n2.nidx=c.nodes.length; c.nodes.push(n2);
  if(c.modern){
    c.chest.region=c.biome;
    if(c.cottage){
      // 双扇木门朝内敞开，走中间不需要交互。
      for(const offset of [-56,45])c.walls.push({x:mx+offset,y:R.y+R.h-52,w:11,h:52,shape:'r',k:'ruinwall',
        woodDoor:true,hp:40,maxHp:40,cx:c.cx,cy:c.cy,idx:c.walls.length,seed:r(791),dead:false,shake:0});
    }
    if(['surface','cave'].includes(realmId)&&r(790)<.16)c.chest.visitor=r(792)<.5?'peddler':'hunter';
    const ward=c.vault&&HALL_WARDS[vaultLock(c.cx,c.cy)];
    if(ward){
      c.lair={guard:ward[0],relic:'find_'+ward[1],state:'sleep',key:c.chest.ruinKey+':g',ruin:true};
      c.chest.lair=c.lair;
    }
  }
  if(c.cottage){c.chest.rich=false;return}
  var v=r(620);
  if(v<0.42){
    c.lair={x:mx, y:my+48, guard:({surface:'boar',sky:'kite',cave:'geode',ash:'salamander',tide:'ray'})[realmId], state:'sleep', key:c.cx+','+c.cy+':g', ruin:true};
    c.chest.lair=c.lair;
  } else if(v<0.64&&!c.vault){
    c.altar={x:mx+R.w*0.27, y:my+26};
  }
  if(c.vault)buildVault(c,r);
}
// 保留旧图野外石阵的坐标和存档键，改为主动献祭。
function planAltar(c, cx, cy, r, ox, oy){
  if(c.altar || c.ruin) return;
  var far=Math.max(Math.abs(cx),Math.abs(cy));
  if(far<2) return;
  if(r(640)<0.11){
    for(var t=0;t<10;t++){
      var x=ox+150+r(641+t*2)*(CHUNK-300), y=oy+150+r(642+t*2)*(CHUNK-300);
      if(cwallHit(c.walls,x,y,110)) continue;
      var bad=false;
      for(var i=0;i<c.pits.length;i++) if(hyp(c.pits[i].x-x, c.pits[i].y-y)<220) bad=true;
      if(bad) continue;
      c.altar={x,y,key:cx+','+cy+':l'};
      return;
    }
  } else if(r(660)<0.07){
    // 野外祭坛
    for(var t2=0;t2<10;t2++){
      var ax=ox+120+r(661+t2*2)*(CHUNK-240), ay=oy+120+r(662+t2*2)*(CHUNK-240);
      if(cwallHit(c.walls,ax,ay,70)) continue;
      c.altar={x:ax, y:ay};
      return;
    }
  }
}


function costText(c){ return Object.keys(c).map(k=>(ITEMS[k]?.name||MATCH[k]||k)+'×'+c[k]).join(' '); }
function useAltar(a){
  const lock=summonBlock(a.bk);
  if(lock){toast(lock);return}
  if(a.cd>0){toast('祭坛余烬未冷，'+Math.ceil(a.cd)+' 秒后再来');return}
  const cost=offering(a.bk);
  if(!bagHas(cost)){toast('祭品不够 · '+costText(cost));return}
  a.ritT=2.4;
  banner(ENCOUNTERS[a.bk].altar+'燃起',BOSSDEF[a.bk].name+' 将至');
  if(SFX.ult)SFX.ult();
}
function updateLandmarks(dt){
  tickWalkIn();
  updateRealmPools(dt);
  updateRareHunt();
  var i, a;
  for(const L of lairs){
    if(L.seal&&sealStage(L.seal)<3)continue;
    if(L.state!=='sleep'||G.state!=='playing'||hyp(P.x-L.x,P.y-L.y)>=210||!clearSight(L.x,L.y,P.x,P.y))continue;
    const e=spawnEnemy(L.guard,L.x,L.y);
    e.lair=L; L.state='awake';
    e.hp=e.maxHp=Math.round(e.maxHp*2);
    e.r*=1.2;
    if(L.relic){e.speed*=1.18;e.dmg*=1.3}
    banner('遗迹守卫','击败守卫，解开宝箱');
  }
  for(a of altars){
    if(a.cd>0)a.cd-=dt;
    if(a.ritT>0){
      a.ritT-=dt;
      if(Math.random()<.5)parts.push(makePart(a.x+rand(-20,20),a.y+rand(-10,10),rand(-20,20),rand(-90,-30),rand(2,4),'ember',.6));
      if(a.ritT>0)continue;
      const cost=offering(a.bk);
      if(summonBlock(a.bk)||!bagHas(cost)||hyp(a.x-P.x,a.y-P.y)>450){toast('仪式中断，祭品已保留');continue}
      const pos=bossArrival(a.bk,205);
      if(!pos){toast('附近没有空地，祭品已保留');continue}
      bagPay(cost); saveMeta(); renderMats();
      const e=spawnBoss(a.bk,pos.x,pos.y);
      e.altar=a; a.cd=90;
      soulWarning(e.x,e.y,150,.6,e);
    }
  }
  // 守卫未被击败就离场，下次接近遗迹时重新出现
  G.lairChk=(G.lairChk||0)-dt;
  if(G.lairChk<=0){
    G.lairChk=1;
    for(i=0;i<lairs.length;i++){
      if(lairs[i].state!=='awake') continue;
      var alive=false;
      for(var j=0;j<enemies.length;j++) if(enemies[j].lair===lairs[i] && !enemies[j].dead) alive=true;
      if(!alive) lairs[i].state='sleep';
    }
  }
}
// 交互：离得最近的那个
function interactTarget(){
  var best=null, bd=1e9;
  function cand(kind, o, rad){
    if(!o) return;
    var d=hyp(o.x-P.x, o.y-P.y);
    if((kind==='ruin'||kind==='plate')&&d<rad&&groundZ(o.x,o.y)-groundZ(P.x,P.y)>6)return;
    if(d<rad&&d<bd&&(!['npc','ruin','plate'].includes(kind)||clearSight(P.x,P.y,o.x,o.y))){ bd=d; best={kind:kind, o:o}; }
  }
  cand('bench', nearBench(), 96);
  cand('anvil', nearAnvil(), 96);
  cand('ruin', nearRuinChest(), 84);
  cand('npc',vaultGuest(),78);
  for(const n of talkers())cand('npc',n,78);
  for(const c of chests){
    if(!c.seal||sealStage(c.seal)===3&&!c.seal.inline)continue;
    for(const p of c.seal.plates){
      if(p.id&&bossDone[p.id]||p.summon&&c.seal.arena.won||G.arena)continue;
      cand('plate',p,62);
    }
  }
  cand('chest', nearChest(), 96);
  for(var bi=0;bi<builds.length;bi++){
    if(builds[bi].type==='door')cand('door',builds[bi],96);
    else if(BUILDS[builds[bi].type]?.block)cand('reclaim',builds[bi],RECLAIM_RANGE);
  }
  for(var gi=0;gi<realmPassages.length;gi++) cand('passage',realmPassages[gi],PASSAGE_RANGE);
  for(var ni=0;ni<NPCS.length;ni++) if(residentHere(NPCS[ni]))cand('npc', NPCS[ni], 96);
  for(var i=0;i<altars.length;i++) cand('altar', altars[i], 92);
  return best;
}
function plateSeal(p){return chests.find(c=>c.seal?.plates.includes(p))?.seal}
function interactLabel(t){
  if(t.kind==='plate'&&plateSeal(t.o)?.inline)return walkInLabel(plateSeal(t.o),t.o);
  if(t.kind==='plate')return (isTouch?'轻触':'按 E')+(t.o.ch==='验'?' · 验印 · ':' · 点亮「'+t.o.ch+'」 · ')+sealHint(plateSeal(t.o));
  if(t.kind==='passage') return (isTouch?'轻触':'按 E')+' · '+t.o.name+' · '+t.o.action+(t.o.target==='cave'?'地下':REALMS[t.o.target].name);
  if(t.kind==='npc') return '按 E · 与 '+t.o.name+' 交谈';
  if(t.kind==='bench') return '按 E · '+BUILDS[t.o.type].name;
  if(t.kind==='anvil') return '按 E · 锻器台';
  if(t.kind==='chest') return (isTouch?'轻触':'按 E')+' · 木箱';
  if(t.kind==='door')return '按 E · '+(t.o.open?'关门':'开门');
  if(t.kind==='reclaim') return (isTouch?'轻触':'按 E')+' · 拆下并收回'+BUILDS[t.o.type].name;
  if(t.kind==='ruin'){
    if(t.o.seal&&sealStage(t.o.seal)<3)return '宝箱未解封 · '+sealHint(t.o.seal);
    if(t.o.lair && t.o.lair.state!=='done') return '守卫未除 · 宝箱封着';
    var contents=t.o.items;
    return (isTouch?'轻触':'按 E')+' · 开宝箱'+(contents?(contents.length?' · 剩 '+contents.length+' 组':' · 空'):'');
  }
  if(t.kind==='altar'){
    var a=t.o;
    if(a.ritT>0) return '祭坛燃着……';
    if(a.cd>0) return '祭坛余烬 · '+Math.ceil(a.cd)+' 秒';
    return (isTouch?'轻触':'按 E')+' · '+ENCOUNTERS[a.bk].altar+' · '+BOSSDEF[a.bk].name+' · '+(huntLock(a.bk)||costText(offering(a.bk)));
  }
  return '';
}
function doInteract(t){
  if(!t) return;
  if(t.kind==='passage') beginPassage(t.o);
  else if(t.kind==='npc') openNpcModal(t.o);
  else if(t.kind==='bench') openBench();
  else if(t.kind==='anvil') openAnvil();
  else if(t.kind==='ruin') openRuinChest(t.o);
  else if(t.kind==='plate') activatePlate(plateSeal(t.o),t.o);
  else if(t.kind==='chest') openChest(t.o);
  else if(t.kind==='door')toggleHouseDoor(t.o);
  else if(t.kind==='reclaim') reclaimWall(t.o);
  else if(t.kind==='altar') useAltar(t.o);
}

// ---------- 画：遗迹地面、巢、祭坛 ----------
function drawRuinFloor(ch){
  var R=ch.ruinRect;
  if(!R || R.x>cam.x+W+40 || R.x+R.w<cam.x-40 || R.y>cam.y+H+40 || R.y+R.h<cam.y-40) return;
  const [ink,edge]=ruinTheme(ch.biome);
  ctx.fillStyle=ink+'61';ctx.strokeStyle=edge+'b8';ctx.lineWidth=3;
  ctx.strokeRect(R.x+31,R.y+31,R.w-62,R.h-62);
  ctx.fillRect(R.x,R.y,R.w,R.h);
  // 风羽、潮汐、熔火与结晶分别镶在院落四角。
  for(const a of [-1,1])for(const b of [-1,1]){
    ctx.save();ctx.translate(R.x+R.w/2+a*(R.w/2-66),R.y+R.h/2+b*(R.h/2-68));
    ctx.strokeStyle=edge;ctx.fillStyle=edge;ctx.globalAlpha=.6;
    if(realmId==='tide'||ch.biome==='shoal'||ch.biome==='marsh'){
      for(let n=-1;n<=1;n++){ctx.beginPath();ctx.arc(0,n*10-13,24,.13*Math.PI,.87*Math.PI);ctx.stroke()}
    }else{
      const count=realmId==='sky'?3:realmId==='ash'||ch.biome==='ember'?5:realmId==='cave'||ch.biome==='snow'?6:4;
      for(let i=0;i<count;i++){
        ctx.rotate(TAU/count);inkShape(edge,0,-34,7,-10,0,-4,-5,-12);
      }
    }
    ctx.restore();
  }
  ctx.strokeStyle='rgba(90,82,66,0.16)'; ctx.lineWidth=1;
  for(var gx=R.x+40; gx<R.x+R.w; gx+=40){ ctx.beginPath(); ctx.moveTo(gx, R.y+20); ctx.lineTo(gx, R.y+R.h-20); ctx.stroke(); }
  for(var gy=R.y+40; gy<R.y+R.h; gy+=40){ ctx.beginPath(); ctx.moveTo(R.x+20, gy); ctx.lineTo(R.x+R.w-20, gy); ctx.stroke(); }
  if(ch.cottage)drawCottage(R,ch.biome);
  // 裂缝与苔
  ctx.strokeStyle='rgba(60,54,42,0.22)'; ctx.lineWidth=1.3;
  ctx.beginPath(); ctx.moveTo(R.x+R.w*0.2, R.y+R.h*0.7); ctx.lineTo(R.x+R.w*0.35, R.y+R.h*0.55); ctx.lineTo(R.x+R.w*0.32, R.y+R.h*0.4); ctx.stroke();
  ctx.fillStyle='rgba(80,104,62,0.16)';
  ctx.beginPath(); ctx.ellipse(R.x+R.w*0.75, R.y+R.h*0.3, 28, 14, 0.3, 0, TAU); ctx.fill();
}

function drawLandmarks(){
  drawRealmPassages();
  var i;
  for(i=0;i<lairs.length;i++){
    var L=lairs[i];
    if(L.x<cam.x-160||L.x>cam.x+W+160||L.y<cam.y-160||L.y>cam.y+H+160) continue;
    ctx.save();
    if(L.state==='sleep'){
      ctx.font='600 13px "Songti SC",serif';ctx.textAlign='center';
      ctx.fillStyle='#812d20';ctx.fillText('守卫驻守',L.x,L.y-22);
    }
    ctx.restore();
  }
  for(i=0;i<altars.length;i++){
    var A=altars[i];
    if(A.x<cam.x-80||A.x>cam.x+W+80||A.y<cam.y-80||A.y>cam.y+H+80) continue;
    ctx.save();
    ctx.fillStyle='rgba(58,52,42,0.14)'; ctx.fillRect(A.x-30+5, A.y-24+8, 60, 48);
    ctx.fillStyle='rgba(128,120,104,0.95)'; ctx.fillRect(A.x-30, A.y-24, 60, 48);
    ctx.fillStyle='rgba(158,150,132,0.98)'; ctx.fillRect(A.x-21, A.y-16, 42, 32);
    ctx.strokeStyle='rgba(40,36,28,0.5)'; ctx.lineWidth=1.2; ctx.strokeRect(A.x-21, A.y-16, 42, 32);
    // 香炉
    ctx.fillStyle='rgba(30,26,20,0.92)';
    ctx.beginPath(); ctx.ellipse(A.x, A.y, 10, 7, 0, 0, TAU); ctx.fill();
    var hot=A.ritT>0 ? 1 : (A.cd>0 ? 0.35 : 0.65);
    var fl=0.7+Math.sin(G.t*9+i)*0.3;
    var cs=[[-24,-18],[24,-18],[-24,18],[24,18]];
    for(var c2=0;c2<4;c2++){
      ctx.fillStyle='rgba(236,228,206,0.95)'; ctx.fillRect(A.x+cs[c2][0]-2, A.y+cs[c2][1]-6, 4, 8);
      ctx.fillStyle='rgba(214,120,48,'+(hot*fl).toFixed(3)+')';
      ctx.beginPath(); ctx.ellipse(A.x+cs[c2][0], A.y+cs[c2][1]-9, 2.2, 3.6, 0, 0, TAU); ctx.fill();
    }
    ctx.font='600 14px "Songti SC",serif';ctx.textAlign='center';
    ctx.lineWidth=3;ctx.strokeStyle='#142932';ctx.fillStyle='#fff0b7';
    const caption=ENCOUNTERS[A.bk].altar+' · '+BOSSDEF[A.bk].name;
    ctx.strokeText(caption,A.x,A.y-44);ctx.fillText(caption,A.x,A.y-44);
    if(A.ritT>0){
      ctx.strokeStyle='rgba(168,51,42,'+(0.5+0.3*Math.sin(G.t*14)).toFixed(3)+')'; ctx.lineWidth=2;
      ctx.beginPath(); ctx.arc(A.x, A.y-80, 40+(2.4-A.ritT)*30, 0, TAU); ctx.stroke();
    }
    ctx.restore();
  }
}

// ---------- 画：野兽与各色 Boss ----------

function drawMapMarks(FX, FY, sc, z){
  var k, i;
  for(k in activeKeys){
    var ch=chunks[k];
    if(!ch || !ch.ruinRect) continue;
    var R=ch.ruinRect, cleared=ch.chest && ch.chest.open;
    ctx.strokeStyle=cleared?'rgba(25,23,19,0.3)':'rgba(138,106,32,0.95)'; ctx.lineWidth=1.4;
    ctx.strokeRect(FX(R.x), FY(R.y), Math.max(5,R.w*sc), Math.max(5,R.h*sc));
    if(ch.vault&&z===1&&mapped({x:R.x+R.w/2,y:R.y})){
      ctx.save();ctx.font='bold 12px serif';ctx.textAlign='center';ctx.fillStyle='#744624';
      ctx.fillText(sealStage(ch.chest.seal)===3?'已解':ch.chest.seal.lock||'三印',FX(R.x+R.w/2),FY(R.y)-4);ctx.restore();
    }
  }
  for(const c of chests){
    if(mapped(c)&&!c.open){
      ctx.fillStyle='#965516';ctx.fillRect(FX(c.x)-3*z,FY(c.y)-3*z,6*z,6*z);
    }
    if(z===1&&c.seal?.inline)for(const p of c.seal.plates){
      if(!mapped(p)||p.latch||p.id&&bossDone[p.id]||p.summon&&c.seal.arena.won)continue;
      ctx.save();ctx.font='bold 11px serif';ctx.textAlign='center';ctx.fillStyle=p.pad?'#125b6c':'#9b3324';
      ctx.fillText(p.ch,FX(p.x),FY(p.y)+4);ctx.restore();
    }
  }
  for(i=0;i<lairs.length;i++){
    var L=lairs[i];if(!mapped(L))continue;var lx=FX(L.x), ly=FY(L.y), s=6*z+2;
    ctx.fillStyle=L.state==='done'?'rgba(25,23,19,0.3)':'rgba(168,51,42,0.95)';
    ctx.beginPath(); ctx.moveTo(lx, ly-s); ctx.lineTo(lx+s, ly); ctx.lineTo(lx, ly+s); ctx.lineTo(lx-s, ly); ctx.closePath(); ctx.fill();
    if(z===1 && sc>.08 && L.state!=='done'){
      ctx.save();
      ctx.font='600 11px "Songti SC",serif';ctx.textAlign='center';
      ctx.lineWidth=3;ctx.strokeStyle='#efe6d3';
      var name='遗迹守卫', width=Math.min(sc*CHUNK*.95,120);
      ctx.strokeText(name,lx,ly-s-3,width);
      ctx.fillText(name,lx,ly-s-3,width);
      ctx.restore();
    }
  }
  for(i=0;i<altars.length;i++){
    var A=altars[i];if(!mapped(A))continue;var ax=FX(A.x), ay=FY(A.y), t=5*z+2;
    ctx.fillStyle='rgba(176,132,40,0.95)';
    ctx.beginPath(); ctx.moveTo(ax, ay-t); ctx.lineTo(ax+t, ay+t*0.8); ctx.lineTo(ax-t, ay+t*0.8); ctx.closePath(); ctx.fill();
    if(z===1){
      const label=ENCOUNTERS[A.bk].altar+(A.cleared?' ✓':'');
      ctx.save();ctx.textAlign='center';ctx.font='600 12px "Songti SC",serif';
      ctx.strokeStyle='#122934';ctx.lineWidth=3;ctx.fillStyle='#ffdc91';
      ctx.strokeText(label,ax,ay-t-4);ctx.fillText(label,ax,ay-t-4);ctx.restore();
    }
  }
}

function syncWorld(force){
  recordSteps();
  var pcx=Math.floor(P.x/CHUNK), pcy=Math.floor(P.y/CHUNK);
  if(!force && pcx===actCX && pcy===actCY) return;
  actCX=pcx; actCY=pcy;
  var R=2, want={}, dx, dy, k, c, i;
  for(dy=-R;dy<=R;dy++) for(dx=-R;dx<=R;dx++) want[(pcx+dx)+','+(pcy+dy)]=1;
  for(k in activeKeys){ if(!want[k]){ c=chunks[k]; if(c) c.sleep=true; delete activeKeys[k]; } }
  walls.length=0; nodes.length=0; pits.length=0; chests.length=0; lairs.length=0; altars.length=0;
  realmPassages.length=0;
  for(k in want){
    var pp=k.split(','), cxx=+pp[0], cyy=+pp[1];
    c=genChunk(cxx,cyy);
    realmPassages.push.apply(realmPassages,c.passages);
    c.sleep=false; activeKeys[k]=1; visitedKeys[k]=1;
    if(REGIONS[c.biome])bossDone[k+':region']=1;
    if(c.modern)bossDone[k+':v15']=1;
    if(c.expanded)bossDone[k+':extended']=1;
    if(c.grand)bossDone[k+':hall']=1;
    if(c.smallRooms)bossDone[k+':smallRooms']=1;
    if(c.spaced)bossDone[k+':spaced']=1;
    if(c.pockets)bossDone[k+':pockets']=1;
    if(c.dense)bossDone[k+':dense']=1;
    if(c.spur)bossDone[k+':spur']=1;
    if(c.newLock)bossDone[k+':newlock']=1;
    if(!c.ruin&&crand(cxx,cyy,600)<.3)bossDone[k+':plain']=1;
    for(i=0;i<c.walls.length;i++) if(!c.walls[i].dead) walls.push(c.walls[i]);
    for(i=0;i<c.nodes.length;i++) if(!c.nodes[i].dead) nodes.push(c.nodes[i]);
    if(c.chest) chests.push(c.chest);
    if(c.extraChests)chests.push(...c.extraChests);
    if(c.lair) lairs.push(c.lair);
    if(c.altar) altars.push(c.altar);
    for(i=0;i<c.pits.length;i++) pits.push(c.pits[i]);
  }
  for(const n of G.craters||[]){
    if(!n.dead&&want[Math.floor(n.x/CHUNK)+','+Math.floor(n.y/CHUNK)])nodes.push(n);
  }
  for(i=0;i<legacyWalls.length;i++) walls.push(legacyWalls[i]);
  for(i=0;i<legacyPits.length;i++) pits.push(legacyPits[i]);
  rebuildSolids();
  syncSurfaceWind();
  updateBiomeTag();
}

function buildWorld(){
  SEED=((Math.random()*2147483647)|0)||1;
  chunks={}; chg={}; nodeChg={}; activeKeys={}; visitedKeys={}; openedKeys={};
  legacyWalls=[]; legacyPits=[]; decals.length=0;
  actCX=1e9; actCY=1e9; gradCache={};
  START={x:CHUNK*0.5, y:CHUNK*0.5};
  P.x=START.x; P.y=START.y;
  syncNpcPositions();
  syncWorld(true);
}

function hitWall(x,y,r){
  for(const w of localSolids(x,y,r)){
    if(obHit(w,x,y,r)) return true;
  }
  return false;
}

function resolveWalls(o,r){
  for(const w of localSolids(o.x,o.y,r)){
    if(w.shape==='c'){
      var cdx=o.x-w.x, cdy=o.y-w.y, R=w.r+r, cd2=cdx*cdx+cdy*cdy;
      if(cd2>=R*R) continue;
      var cd=Math.sqrt(cd2);
      if(cd<0.0001){ cdx=1; cdy=0; cd=1; }
      o.x=w.x+cdx/cd*R; o.y=w.y+cdy/cd*R;
      continue;
    }
    var nx=clamp(o.x,w.x,w.x+w.w), ny=clamp(o.y,w.y,w.y+w.h);
    var dx=o.x-nx, dy=o.y-ny, d2=dx*dx+dy*dy;
    if(d2 >= r*r) continue;
    if(d2 > 0.0001){
      var d=Math.sqrt(d2);
      o.x = nx + dx/d*r;
      o.y = ny + dy/d*r;
    } else {
      var l=o.x-w.x, rr=w.x+w.w-o.x, t=o.y-w.y, b=w.y+w.h-o.y;
      var m=Math.min(l,rr,t,b);
      if(m===l) o.x=w.x-r;
      else if(m===rr) o.x=w.x+w.w+r;
      else if(m===t) o.y=w.y-r;
      else o.y=w.y+w.h+r;
    }
  }
}

// 妖物撞上障碍：找身边最近的一块往下拆
function damageWall(x,y,r,dmg){
  var best=null, bd=1e9, i;
  for(i=0;i<walls.length;i++){
    var d=obNear(walls[i],x,y).d;
    if(d<r && d<bd){ bd=d; best=walls[i]; }
  }
  if(!best) return false;
  var np=obNear(best,x,y);
  hurtObstacle(best, dmg, np.x, np.y, false);
  return true;
}

// 障碍挨一下：刀或妖都走这里；拆塌后掉料
function hurtObstacle(w, dmg, hx, hy, byPlayer){
  if(w.dead) return;
  if(w.strata)return; // 开掘只走挥击扇面，爆炸、怪物撞击不抹除整片矿层。
  if(w.solidSeal){
    if(byPlayer&&G.t>(G.sealTipAt||0)){toast('封石不可破 · 查看门上的铭文');G.sealTipAt=G.t+3}
    return;
  }
  var od=OBST[w.k];
  if(byPlayer){
    if(SFX.gather) SFX.gather(od?.mat);
    const rate=toolRate(w.woodDoor?'木':workTool(od?.mat)||(['ruinwall','cavewall'].includes(w.k)?'岩':''));
    if(rate<1)dmg=Math.min(2,dmg*rate);
    else{
      dmg*=rate*(currentHero()?.trait==='forge'?1.6:1);
      if(w.k==='ruinwall'||w.k==='cavewall')dmg*=3.5;
      else if(od?.mat==='shi'||w.k==='obsid'||w.k==='iceblk'||w.legacy)dmg*=2.5;
    }
  }
  w.hp-=dmg;
  w.shake=0.22;
  for(var k=0;k<3;k++){
    parts.push(makePart(hx+rand(-9,9), hy+rand(-9,9), rand(-50,50), rand(-70,-8), rand(1.6,3.6), 'ink', 0.45));
  }
  if(w.hp>0) return;
  w.dead=true;
  if(w.cx!==undefined){
    var key=w.cx+','+w.cy;
    if(!chg[key]) chg[key]=[];
    chg[key].push(w.idx);
  }else if(w.legacy){
    var li=legacyWalls.indexOf(w);
    if(li>=0) legacyWalls.splice(li,1);
  }
  var wi=walls.indexOf(w); if(wi>=0) walls.splice(wi,1);
  rebuildSolids();
  var bb=obBox(w), c=obCenter(w);
  for(var b=0;b<16;b++){
    parts.push(makePart(bb.x+rand(0,bb.w), bb.y+rand(0,bb.h), rand(-120,120), rand(-130,-10), rand(2,6.4), 'ink', rand(0.5,1.0)));
  }
  splat(c.x, c.y, 'rgba(25,23,19,0.85)', 1.4);
  pushText(c.x, bb.y-14, 0, (od?od.name:'墙')+(byPlayer?'劈开了':'被拆了'), 13, !byPlayer);
  if(od){
    spawnDrop(c.x, c.y, od.mat, od.n);
    if(od.bonus && (realmId==='cave'||!DEEP_ORES.includes(od.bonus)) && Math.random()<0.5) spawnDrop(c.x, c.y, od.bonus, 1);
  }
  metaDirty=true;
  if(byPlayer){ gainXp(2); if(SFX.kill) SFX.kill(); }
}

// ================= 寻路：以玩家为源的流场 =================
// 活动山块（5×5）铺一张 30px 的格子；被障碍占住（外扩一圈）的格子不能走。
// 从玩家所在格往外 BFS，妖物每帧往距离更小的邻格挪；找不到路就去拆。
var NAV = {cs:30, ox:0, oy:0, cols:0, rows:0, block:null, dist:null, q:null, dirty:true, pc:-2, t:0};
var NAV_INF = 65535, NAV_PAD = 12;
function navRebuild(){
  var cs=NAV.cs;
  NAV.ox=(actCX-2)*CHUNK;
  NAV.oy=(actCY-2)*CHUNK;
  NAV.cols=NAV.rows=Math.ceil(CHUNK*5/cs);
  var n=NAV.cols*NAV.rows;
  if(!NAV.block || NAV.block.length!==n){
    NAV.block=new Uint8Array(n); NAV.dist=new Uint16Array(n); NAV.q=new Int32Array(n);
  } else NAV.block.fill(0);
  fillNavBlocks(NAV.block,NAV_PAD);
  NAV.searches=new Map();
  NAV.clearances=new Map([[NAV_PAD,NAV.block]]);
  NAV.dirty=false; NAV.pc=-2;
}
function fillNavBlocks(block,pad){
  const cs=NAV.cs;
  for(var i=0;i<solids.length;i++){
    var w=solids[i], bb=obBox(w);
    var c0=Math.max(0, Math.floor((bb.x-pad-NAV.ox)/cs)), c1=Math.min(NAV.cols-1, Math.floor((bb.x+bb.w+pad-NAV.ox)/cs));
    var r0=Math.max(0, Math.floor((bb.y-pad-NAV.oy)/cs)), r1=Math.min(NAV.rows-1, Math.floor((bb.y+bb.h+pad-NAV.oy)/cs));
    for(var ry=r0;ry<=r1;ry++) for(var cx=c0;cx<=c1;cx++){
      if(obHit(w, NAV.ox+(cx+0.5)*cs, NAV.oy+(ry+0.5)*cs, pad)) block[ry*NAV.cols+cx]=1;
    }
  }
}
function navCell(x,y){
  var c=Math.floor((x-NAV.ox)/NAV.cs), r=Math.floor((y-NAV.oy)/NAV.cs);
  if(c<0||r<0||c>=NAV.cols||r>=NAV.rows) return -1;
  return r*NAV.cols+c;
}
function navUpdate(dt){
  for(var wi=0;wi<walls.length;wi++){ if(walls[wi].shake>0) walls[wi].shake=Math.max(0, walls[wi].shake-dt); }
  if(NAV.dirty || !NAV.block) navRebuild();
  NAV.t-=dt;
  var pc=navCell(P.x,P.y);
  if(pc===NAV.pc && NAV.t>0) return;
  NAV.pc=pc; NAV.t=0.5;
  navFlood(pc,NAV.dist,NAV.block);
}
function navFlood(pc,dist,block){
  var q=NAV.q, cols=NAV.cols, rows=NAV.rows;
  dist.fill(NAV_INF);
  if(pc<0) return;
  var h=0, tl=0;
  dist[pc]=0; q[tl++]=pc;
  while(h<tl){
    var cur=q[h++], cd=dist[cur]+1, cc=cur%cols, cr=(cur/cols)|0;
    if(cc>0       && !block[cur-1]    && dist[cur-1]===NAV_INF)   { dist[cur-1]=cd; q[tl++]=cur-1; }
    if(cc<cols-1  && !block[cur+1]    && dist[cur+1]===NAV_INF)   { dist[cur+1]=cd; q[tl++]=cur+1; }
    if(cr>0       && !block[cur-cols] && dist[cur-cols]===NAV_INF){ dist[cur-cols]=cd; q[tl++]=cur-cols; }
    if(cr<rows-1  && !block[cur+cols] && dist[cur+cols]===NAV_INF){ dist[cur+cols]=cd; q[tl++]=cur+cols; }
  }
}
// 两点之间格子上有没有遮挡
function navLOS(x0,y0,x1,y1){
  if(!NAV.block) return true;
  var d=hyp(x1-x0,y1-y0), n=Math.ceil(d/(NAV.cs*0.5));
  for(var i=1;i<n;i++){
    var c=navCell(x0+(x1-x0)*i/n, y0+(y1-y0)*i/n);
    if(c>=0 && NAV.block[c]) return false;
  }
  return true;
}
// 下一步往哪走：返回单位向量；'out' = 不在格网里；null = 无路可走
function navStep(x,y,dist=NAV.dist,block=NAV.block){
  var c=navCell(x,y);
  if(c<0 || !NAV.dist) return 'out';
  var cols=NAV.cols, rows=NAV.rows;
  var cc=c%cols, cr=(c/cols)|0, best=-1, bd=dist[c];
  for(var oy=-1;oy<=1;oy++) for(var ox=-1;ox<=1;ox++){
    if(!ox && !oy) continue;
    var nc=cc+ox, nr=cr+oy;
    if(nc<0||nr<0||nc>=cols||nr>=rows) continue;
    var ni=nr*cols+nc;
    if(block[ni]) continue;
    if(ox && oy && (block[cr*cols+nc] || block[nr*cols+cc])) continue;   // 不切墙角
    var dv=dist[ni]+(ox&&oy?0.5:0);
    if(dv<bd){ bd=dv; best=ni; }
  }
  if(best<0 || bd>=NAV_INF) return null;
  var tx=NAV.ox+((best%cols)+0.5)*NAV.cs, ty=NAV.oy+(((best/cols)|0)+0.5)*NAV.cs;
  var dx=tx-x, dy=ty-y, d=hyp(dx,dy)||1;
  return {x:dx/d, y:dy/d};
}

function freeSpot(minD, maxD, awayX, awayY){
  for(var t=0;t<60;t++){
    var cx2=Math.floor(P.x/CHUNK), cy2=Math.floor(P.y/CHUNK);
    var x=(cx2+rand(-2,3))*CHUNK, y=(cy2+rand(-2,3))*CHUNK;
    if(awayX!==undefined && hyp(x-awayX, y-awayY) < minD) continue;
    if(hitWall(x,y,30)) continue;
    return {x:x, y:y};
  }
  var a=rand(0,TAU), d=rand(420,760);
  return {x:P.x+Math.cos(a)*d, y:P.y+Math.sin(a)*d};
}

function pitPoint(pit){
  return {x:pit.x+rand(-16,16), y:pit.y+rand(-12,12)};
}

function choosePit(){
  var best=null, bestD=-1;
  for(var i=0;i<pits.length;i++){
    var d=hyp(pits[i].x-P.x, pits[i].y-P.y);
    if(d>480) return pits[i];
    if(d>bestD){ bestD=d; best=pits[i]; }
  }
  return best;
}

function nearestPit(x,y){
  var best=null, bd=1e9;
  for(var i=0;i<pits.length;i++){
    var d=hyp(pits[i].x-x, pits[i].y-y);
    if(d<bd){ bd=d; best=pits[i]; }
  }
  return best;
}

function updateCam(dt){
  var k = dt>=1 ? 1 : Math.min(1, dt*9);
  var tx=P.x-W/2+P.vx*0.10, ty=P.y-H/2+P.vy*0.10;
  // 开战时缓慢拉开视野，鼠标反投影和画面使用相同缩放。
  cam.battle=lerp(cam.battle||0,hasBoss()?1:0,dt>=1?1:Math.min(1,dt*4));
  cam.x += (tx-cam.x)*k;
  cam.y += (ty-cam.y)*k;
}

function buildPaper(){
  var nz=document.createElement('canvas'); nz.width=nz.height=128;
  var g=nz.getContext('2d');
  var id=g.createImageData(128,128);
  for(var q=0;q<id.data.length;q+=4){
    var v=(Math.random()*255)|0;
    id.data[q]=v; id.data[q+1]=v; id.data[q+2]=v; id.data[q+3]=16;
  }
  g.putImageData(id,0,0);
  paperPat=ctx.createPattern(nz,'repeat');
  gradCache={};
}

function drawChunkDeco(ch){
  var d, i, t, fl=ch.flora;
  if(ch.ruinRect){
    ctx.save();drawRuinFloor(ch);drawTerraces(ch);ctx.restore();
  }
  if(realmId==='surface')return;
  if(fl){
    var bi=BIOMES[ch.biome].detail||ch.biome;
    for(i=0;i<fl.length;i++){
      var f=fl[i];
      if(f.x<cam.x-60||f.x>cam.x+W+60||f.y<cam.y-60||f.y>cam.y+H+60) continue;
      ctx.save();
      if(bi==='pine'){
        // 俯视松：墨心与放射松针
        var pr=9+f.s*7;
        ctx.fillStyle='rgba(46,66,50,0.26)';
        ctx.beginPath(); ctx.arc(f.x, f.y, pr*0.55, 0, TAU); ctx.fill();
        ctx.strokeStyle='rgba(46,66,50,0.34)';
        ctx.lineWidth=1.4; ctx.lineCap='round';
        for(var q=0;q<9;q++){
          var aa=f.a*6+q*TAU/9;
          ctx.beginPath();
          ctx.moveTo(f.x+Math.cos(aa)*pr*0.45, f.y+Math.sin(aa)*pr*0.45);
          ctx.lineTo(f.x+Math.cos(aa)*pr, f.y+Math.sin(aa)*pr);
          ctx.stroke();
        }
        ctx.lineCap='butt';
      } else if(bi==='bamboo'){
        // 竹笋与落叶
        ctx.strokeStyle='rgba(86,120,60,0.32)'; ctx.lineWidth=1.3; ctx.lineCap='round';
        for(var q2=0;q2<4;q2++){
          var la=f.a*6+q2*1.6;
          ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x+Math.cos(la)*(8+f.s*6), f.y+Math.sin(la)*(4+f.s*3)); ctx.stroke();
        }
        ctx.lineCap='butt';
      } else if(bi==='ember'){
        // 地缝透火
        ctx.strokeStyle='rgba(190,80,40,'+(0.18+f.s*0.14).toFixed(3)+')'; ctx.lineWidth=1.4;
        ctx.beginPath(); ctx.moveTo(f.x-14, f.y-3); ctx.lineTo(f.x-3, f.y+2); ctx.lineTo(f.x+5, f.y-4); ctx.lineTo(f.x+15, f.y+1); ctx.stroke();
      } else if(bi==='snow'){
        // 积雪
        ctx.fillStyle='rgba(248,250,252,'+(0.35+f.s*0.25).toFixed(3)+')';
        ctx.beginPath(); ctx.ellipse(f.x, f.y, 20+f.s*18, 10+f.s*8, f.a*0.8, 0, TAU); ctx.fill();
      } else if(bi==='marsh'){
        // 水洼
        var mw=18+f.s*16, mh=mw*0.55;
        ctx.fillStyle='rgba(64,104,110,0.20)';
        ctx.beginPath(); ctx.ellipse(f.x, f.y, mw, mh, f.a*0.6, 0, TAU); ctx.fill();
        ctx.strokeStyle='rgba(64,104,110,0.24)';
        ctx.lineWidth=1;
        ctx.beginPath(); ctx.ellipse(f.x, f.y, mw*0.72, mh*0.66, f.a*0.6, 0.3, 2.6); ctx.stroke();
      } else if(bi==='shoal'){
        // 石簇
        for(var k=0;k<3;k++){
          var sx2=f.x+(k-1)*9+f.a*4, sy2=f.y+((k%2)-0.5)*7;
          ctx.fillStyle='rgba(52,54,56,'+(0.16+f.s*0.10).toFixed(3)+')';
          ctx.beginPath();
          ctx.moveTo(sx2-5, sy2+3);
          ctx.lineTo(sx2-2, sy2-4-f.s*3);
          ctx.lineTo(sx2+2, sy2-2);
          ctx.lineTo(sx2+5, sy2+3);
          ctx.closePath(); ctx.fill();
        }
      } else if(bi==='waste'){
        // 枯枝
        ctx.strokeStyle='rgba(88,68,44,'+(0.20+f.s*0.12).toFixed(3)+')';
        ctx.lineWidth=1.6; ctx.lineCap='round';
        for(var m=0;m<3;m++){
          var ba=f.a*6+m*0.7;
          ctx.beginPath();
          ctx.moveTo(f.x, f.y);
          ctx.lineTo(f.x+Math.cos(ba)*(11+f.s*8), f.y+Math.sin(ba)*(11+f.s*8));
          ctx.stroke();
        }
        ctx.lineCap='butt';
      } else {
        // 草丛
        ctx.strokeStyle='rgba(74,90,54,'+(0.18+f.s*0.12).toFixed(3)+')';
        ctx.lineWidth=1.1; ctx.lineCap='round';
        for(var g2=0;g2<5;g2++){
          var gx2=f.x+(g2-2)*2.6, gh=7+f.s*7;
          ctx.beginPath();
          ctx.moveTo(gx2, f.y);
          ctx.quadraticCurveTo(gx2+(g2-2)*1.6, f.y-gh*0.6, gx2+(g2-2)*3.4, f.y-gh);
          ctx.stroke();
        }
        ctx.lineCap='butt';
      }
      ctx.restore();
    }
  }
  var d, t;
  for(i=0;i<ch.deco.length;i++){
    d=ch.deco[i];
    if(d.x<cam.x-40||d.x>cam.x+W+40||d.y<cam.y-40||d.y>cam.y+H+40) continue;
    ctx.save();
    t=d.t;
    if(t<0.42){
      ctx.strokeStyle='rgba(58,52,42,'+(0.10+d.a*0.13).toFixed(3)+')';
      ctx.lineWidth=1.2; ctx.lineCap='round';
      var n2=3+((d.s*3)|0);
      for(var b2=0;b2<n2;b2++){
        var bx=d.x+b2*1.9-2.6, a2=-Math.PI/2+(d.a-0.5)*1.2;
        ctx.beginPath();
        ctx.moveTo(bx, d.y);
        ctx.quadraticCurveTo(bx+Math.cos(a2)*5, d.y+Math.sin(a2)*7, bx+Math.cos(a2)*10, d.y+Math.sin(a2)*13);
        ctx.stroke();
      }
      ctx.lineCap='butt';
    } else if(t<0.72){
      ctx.fillStyle='rgba(58,52,42,'+(0.08+d.a*0.09).toFixed(3)+')';
      for(var k2=0;k2<3;k2++){
        ctx.beginPath();
        ctx.ellipse(d.x+(k2-1)*7, d.y+((k2%2)-0.5)*4, 1.6+d.a*2.2, 1.2+d.s*1.2, d.a*3, 0, TAU);
        ctx.fill();
      }
    } else if(t<0.92){
      ctx.strokeStyle='rgba(58,52,42,0.045)';
      ctx.lineWidth=1.4; ctx.lineCap='round';
      ctx.beginPath();
      ctx.moveTo(d.x-24, d.y+4);
      ctx.quadraticCurveTo(d.x, d.y-6, d.x+26, d.y+2);
      ctx.stroke();
      ctx.lineCap='butt';
    } else {
      var rr=180+d.a*280;
      if(!d.grad){
        d.grad=ctx.createRadialGradient(d.x,d.y,0,d.x,d.y,rr);
        d.grad.addColorStop(0,'rgba(58,52,42,0.030)');
        d.grad.addColorStop(1,'rgba(58,52,42,0)');
      }
      ctx.fillStyle=d.grad;
      ctx.beginPath(); ctx.arc(d.x,d.y,rr,0,TAU); ctx.fill();
    }
    ctx.restore();
  }
}

function drawGroundWorld(){
  if(realmId==='sky')return drawSkyRealm();
  ctx.fillStyle=REALMS[realmId].ground;
  ctx.fillRect(cam.x-4, cam.y-4, W+8, H+8);

  var c0=Math.floor(cam.x/CHUNK)-1, c1=Math.floor((cam.x+W)/CHUNK)+1;
  var r0=Math.floor(cam.y/CHUNK)-1, r1=Math.floor((cam.y+H)/CHUNK)+1;
  for(var cy=r0;cy<=r1;cy++){
    for(var cx=c0;cx<=c1;cx++){
      var chBiome=pickBiome(cx,cy),b=BIOMES[chBiome];
      var gx=cx*CHUNK+CHUNK*0.5, gy=cy*CHUNK+CHUNK*0.5;
      var gk=cx+','+cy, g=gradCache[gk];
      if(!g){
        g=ctx.createRadialGradient(gx,gy,CHUNK*0.10, gx,gy,CHUNK*0.82);
        var tone=realmId==='surface'&&FIELD_TONES[chBiome];
        if(tone){
          g.addColorStop(0,tone);g.addColorStop(.47,tone+'c9');g.addColorStop(1,tone+'00');
        }else{
          var ta=Math.min(0.30, b.tint[3]*2.6);
          g.addColorStop(0,'rgba('+b.tint[0]+','+b.tint[1]+','+b.tint[2]+','+ta.toFixed(3)+')');
          g.addColorStop(0.62,'rgba('+b.tint[0]+','+b.tint[1]+','+b.tint[2]+','+(ta*0.66).toFixed(3)+')');
          g.addColorStop(1,'rgba('+b.tint[0]+','+b.tint[1]+','+b.tint[2]+',0)');
        }
        gradCache[gk]=g;
      }
      ctx.fillStyle=g;
      ctx.fillRect(gx-CHUNK, gy-CHUNK, CHUNK*2, CHUNK*2);
    }
  }

  if(paperPat){
    ctx.globalAlpha=.31;
    ctx.fillStyle=paperPat;
    ctx.fillRect(cam.x-4, cam.y-4, W+8, H+8);
    ctx.globalAlpha=1;
  }

  for(var k2 in activeKeys){
    var ch=chunks[k2];
    if(ch){drawTerrainInk(ch);drawChunkDeco(ch);}
  }
  drawRealmGround();
}

function drawDecals(){
  for(var i=0;i<decals.length;i++){
    var d=decals[i];
    if(d.x<cam.x-40||d.x>cam.x+W+40||d.y<cam.y-40||d.y>cam.y+H+40) continue;
    ctx.globalAlpha=d.a;
    ctx.fillStyle=d.c;
    ctx.beginPath(); ctx.arc(d.x,d.y,d.r,0,TAU); ctx.fill();
  }
  ctx.globalAlpha=1;
}

function updateBiomeTag(){
  var n=$('biomeTag');
  if(!n) return;
  var bkey=biomeAt(P.x,P.y), b=BIOMES[bkey];
  if(b)setText(n,realmId==='surface'?b.name:(caveFrom==='surface'?REALMS[realmId].name:REALMS[caveFrom].name+'地下')+' · '+b.name);
}

function resize(){
  var r = cv.getBoundingClientRect();
  W = Math.max(1, r.width);
  H = Math.max(1, r.height);
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  cv.width = Math.round(W*DPR);
  cv.height = Math.round(H*DPR);
  ctx.setTransform(DPR,0,0,DPR,0,0);
  PAD = 54;
  if(G.state==='title'){ P.x=START.x; P.y=START.y; }
  layoutTouch();
  updateCam(1);
}

function splat(x,y,color,scale){
  var n=5, sc=scale||1;
  for(var i=0;i<n;i++){
    var a=rand(0,TAU), d=rand(0,10)*sc;
    decals.push({x:x+Math.cos(a)*d, y:y+Math.sin(a)*d, r:Math.max(0.7, rand(1.2,4.2)*sc), c:color, a:rand(0.05,0.13)});
  }
  if(decals.length>520) decals.splice(0, decals.length-520);
}


var builds = [];
// 山石和树木只挡行走。自建防线还在射弹所在的平面上保留遮挡。
const shotWalls = [];

function rebuildSolids(){
  sunCache=null;
  solids.length=0;
  shotWalls.length=0;
  for(var i=0;i<walls.length;i++) solids.push(walls[i]);
  for(var j=0;j<builds.length;j++){
    var b=builds[j], d=BUILDS[b.type];
    if(b.type==='lodge')solids.push({x:b.x-62,y:b.y-58,w:124,h:65});
    if(d && d.block&&!b.open){
      var s2=d.size;
      const wall={window:b.type==='window',x:b.x-s2/2,y:b.y-s2/2,w:s2,h:s2};
      solids.push(wall);
      shotWalls.push(wall);
    }
  }
  indexSolids();
  NAV.dirty=true;
  shotWalls.push(...walls.filter(w=>w.solidSeal));
  syncVines();
}

function buildOkAt(type, x, y){
  if(G.arena||!Number.isFinite(x+y))return false;
  var d=BUILDS[type];
  if(!d) return false;
  if(d.portal&&realmId!=='surface')return false;
  if(type==='skyvine'&&(realmId!=='surface'||!canGrowVine()||hyp(x-P.x,y-P.y)>320))return false;
  var r=(d.size||40)*0.45;
  if(hitWall(x,y,r)||overCloud(x,y,r)) return false;
  if(builds.some(b=>!!d.floor===!!BUILDS[b.type].floor&&Math.max(Math.abs(b.x-x),Math.abs(b.y-y))<(BUILDS[b.type].size+d.size)/2))return false;
  if(buildMode){
    if(!chunks[Math.floor(x/CHUNK)+','+Math.floor(y/CHUNK)])return false;
    // 贴着已建墙角延伸时格心可能被挡住，能看到格子边缘仍可施工。
    if(![[0,0],[r,0],[-r,0],[0,r],[0,-r]].some(([dx,dy])=>clearSight(P.x,P.y,x+dx,y+dy)))return false;
    const overlap=p=>Math.max(Math.abs(p.x-x),Math.abs(p.y-y))<d.size/2+14;
    if((!d.floor&&overlap(P))||[chests,altars,nodes,realmPassages].some(list=>list.some(overlap)))return false;
    if(!d.floor&&(NPCS.some(n=>residentHere(n)&&overlap(n))||talkers().some(overlap)||enemies.some(e=>!e.dead&&overlap(e))))return false;
  }
  if([[r,0],[-r,0],[0,r],[0,-r]].some(([u,v])=>Math.abs(groundZ(x+u,y+v)-groundZ(x,y))>r*.64))return false;
  // 防止隔墙放置传送阵绕过封门，或把机关埋进自建墙中。
  const chunk=chunks[Math.floor(x/CHUNK)+','+Math.floor(y/CHUNK)];
  if(chunk?.vault&&(chunk.chest.seal.inline||sealStage(chunk.chest.seal)<3)&&ptInRect(x,y,chunk.ruinRect,r))return false;
  if(realmPassages.some(function(gate){ return hyp(x-gate.x,y-gate.y)<r+70; })) return false;
  if(!d.floor&&hyp(P.x-x, P.y-y) < r+16) return false;
  if(d.block&&realmId==='surface'&&Math.max(Math.abs(x-START.x),Math.abs(y-START.y))<r+18)return false;
  return true;
}

function placeBuild(type, x, y){
  if(!buildOkAt(type,x,y))return false;
  const plan=buildPlan(type);
  if(!plan.available)return false;
  bagPay(plan.cost);
  if(type==='skyvine')META.craft.skyvine=1;
  builds.push({type, x,y,paid:{...plan.cost},t:0,cd:0,warm:0,fire:0});
  rebuildSolids();
  pushText(x, y-28, 0, BUILDS[type].name+(type==='bench'?' 搭好了':' 立住了'), 13, false);
  if(SFX.pick) SFX.pick();
  finishConstruction();
  return true;
}

var RECLAIM_RANGE=86;
function reclaimWall(b){
  var i=builds.indexOf(b);
  if(G.state!=='playing' || i<0 || !BUILDS[b.type]?.block || hyp(P.x-b.x,P.y-b.y)>=RECLAIM_RANGE) return false;
  if(!bagAdd(b.type,1)){
    toast('行囊已满，腾出一格再拆',true);
    return false;
  }
  builds.splice(i,1);
  checkResidents();rebuildSolids();
  SFX.pick();
  toast('已收回 · '+BUILDS[b.type].name);
  saveMeta(); renderMats(); updateBenchTip(); syncHUD();
  return true;
}

var buildMode=false, buildItem=null;

function updateBuilds(dt){
  tickHouseholds();
  G.auraDmg=0;
  for(var i=0;i<builds.length;i++){
    var b=builds[i], d=BUILDS[b.type];
    b.t+=dt; b.cd-=dt;
    if(b.fire>0) b.fire-=dt;

    if(b.type==='campfire'||b.type==='lodge'){
      if(hyp(P.x-b.x, P.y-b.y) < d.r){
        b.warm=Math.min(1, (b.warm||0)+dt*2.5);
        if(P.hp<P.maxHp) P.hp=Math.min(P.maxHp, P.hp+d.heal*dt);
      } else {
        b.warm=Math.max(0, (b.warm||0)-dt*1.2);
      }

    } else if(b.type==='spike'){
      if(b.cd<=0){
        var any=false;
        for(var j=enemies.length-1;j>=0;j--){
          var e=enemies[j];
          if(!e || e.dead) continue;
          if(hyp(e.x-b.x, e.y-b.y) < d.r){
            hitEnemy(e, d.dmg+G.threat*0.9, {angle:Math.atan2(e.y-b.y, e.x-b.x)});
            any=true;
          }
        }
        if(any) b.cd=d.cd;
      }

    } else if(b.type==='trap'){
      if(b.cd<=0){
        var caught=false;
        for(var j3=enemies.length-1;j3>=0;j3--){
          var e3=enemies[j3];
          if(!e3 || e3.dead) continue;
          if(hyp(e3.x-b.x, e3.y-b.y) < d.r){
            hitEnemy(e3, d.dmg+G.threat*0.7, {angle:Math.atan2(e3.y-b.y, e3.x-b.x)});
            caught=true;
          }
        }
        if(caught) b.cd=d.cd;
      }

    } else if(b.type==='beacon'){
      var litIn = hyp(P.x-b.x, P.y-b.y) < d.r;
      b.lit = Math.min(1, (b.lit||0) + (litIn ? dt*3 : -dt*2));
      if(litIn) G.auraDmg=Math.max(G.auraDmg||0, d.buff);
    }
  }
}

function rollChestLoot(rich,biome,regional=false){
  if(regional)return localLoot({rich,region:biome});
  var pool=['tie','gu','mo','cao','mu','shi','teng','yu','song','shui','han','plank','nail','brick','cord'];
  var out=[], n=2+((Math.random()*3)|0)+(rich?2:0)+((G.mods && G.mods.luck)|0), i;
  if(rich){
    out.push({id:'gem', n:1});
    if(Math.random()<0.6){
      var wp=['axe1','spear1','hammer1','blade1','blade2','guard2','grip2','charm1','charm2'];
      out.push({id:wp[(Math.random()*wp.length)|0], n:1});
    }
  }
  for(i=0;i<n;i++){
    var id=pool[(Math.random()*pool.length)|0];
    out.push({id:id, n:1+((Math.random()*3)|0)});
  }
  if(Math.random()<0.5) out.push({id:'gem', n:1});
  if(Math.random()<0.4){
    var gear=['blade1','guard1','grip1','charm1','blade2','guard2','grip2','charm2'];
    out.push({id:gear[(Math.random()*gear.length)|0], n:1});
  }
  const local=ruinTheme(biome)[2];
  out.push({id:local,n:rich?4:2});
  if(rich&&Math.random()<.32){
    const id=({sky:'relic_feather',ash:'relic_firefan',cave:'precision',tide:'relic_rain'})[realmId]||
      ({snow:'relic_snowstep',bamboo:'relic_thorn',shoal:'relic_rain',ember:'relic_firefan'})[biome]||'relic_bell';
    out.push({id,n:1});
  }
  out.push({id:'plan',n:1});
  if(!META.craft.firstPet||Math.random()<.3){
    out.push({id:Math.random()<.68?'foxcall':'stagcall',n:1});
    META.craft.firstPet=1;
  }
  return out;
}
function openRuinChest(c){
  if(!c || G.state!=='playing') return;
  if(c.seal&&sealStage(c.seal)<3){toast('宝箱未解封 · '+sealHint(c.seal));return}
  if(c.lair && c.lair.state!=='done'){ toast('守卫未除，宝箱封着'); return; }
  // 只在首次查看时生成箱内物品。旧存档把已取空的箱子记为 1。
  var saved=openedKeys[c.ruinKey];
  if(!saved){
    c.items=[];
    earnCoins(c.seal?48:24,c.x,c.y);
    if(c.seal)rescueHerbalist();
    const loot=rollChestLoot(c.rich,c.region||biomeAt(c.x,c.y),!!c.region);
    if(c.seal)loot.push({id:VAULT_RELICS[Math.floor(Math.random()*VAULT_RELICS.length)],n:1});
    if(c.seal&&!c.region)loot.push({id:vaultGear(),n:1});
    if(realmId==='sky'&&canGrowVine())loot.push({id:'skyvine',n:1});
    for(var stack of loot){
      var old=c.items.find(s=>s.id===stack.id);
      if(old) old.n+=stack.n;
      else c.items.push(stack);
    }
  }
  openedKeys[c.ruinKey]=c.items;
  openChest(c);
  if(!saved) saveNow();
}

var chestOpen=false, chestBuild=null;
function nearChest(){
  var best=null, bd=96;
  for(var i=0;i<builds.length;i++){
    var b=builds[i];
    if(b.type!=='chest') continue;
    var d=hyp(b.x-P.x, b.y-P.y);
    if(d<bd){ bd=d; best=b; }
  }
  return best;
}
function nearRuinChest(){
  var best=null, bd=84;
  for(var i=0;i<chests.length;i++){
    var c=chests[i];
    var d=hyp(c.x-P.x, c.y-P.y);
    if(d<bd&&groundZ(c.x,c.y)-groundZ(P.x,P.y)<=6&&clearSight(P.x,P.y,c.x,c.y)){ bd=d; best=c; }
  }
  return best;
}
function chestSlots(){ return chestBuild && chestBuild.ruinKey?16:8; }

function oreCovered(n){return n.buried&&hitWall(n.x,n.y,8)}
function hitNode(n, ang){
  if(n.buried&&(oreCovered(n)||!clearSight(P.x,P.y,n.x,n.y)))return;
  var d=NODEDEF[n.type];
  const before=n.hp,rate=toolRate(workTool(d.mat));
  const resistance=realmId==='cave'?({han:1.9,yu:1.7,jin:1.5,yin:1.3}[d.mat]||1):1;
  n.hp-=rate*(currentHero()?.trait==='forge'?1.35:1)/resistance;
  if(realmId==='cave'&&n.key!==undefined){
    const key=n.key+':ore'+n.nidx;
    if(n.hp>0)G.cuts[key]=n.hp;else delete G.cuts[key];
    metaDirty=true;
  }
  if(n.type==='meteorite')metaDirty=true;
  n.shake=1;
  for(var i=0;i<4;i++){
    parts.push(makePart(n.x+rand(-6,6), n.y+rand(-6,6),
      Math.cos(ang+rand(-1.1,1.1))*rand(60,170),
      Math.sin(ang+rand(-1.1,1.1))*rand(60,170),
      rand(1.6,3.2), 'ink', 0.42));
  }
  var gn=1+((G.mods && G.mods.gather && Math.random()<0.25*G.mods.gather)?1:0);
  gn*=Math.ceil(before)-Math.max(0,Math.ceil(n.hp));
  if(!gn)return;
  if(rate>1)gn++;
  if((d.plant||d.mat==='cao')&&conditions().event==='百草生')gn++;
  if(n.type==='meteorite'||n.smallVein){
    if(n.hp>0)return;
    gn=rate>1?2:1;
  }
  if((d.mat==='song'||d.mat==='mu')&&wearing('pine'))gn++;
  if(n.hp<=0&&(n.buried||DEEP_ORES.includes(n.type))){
    if(wearing('cave'))gn+=3;
    if(wearing('dig')){restoreMana(12);soulHeal(5)}
  }
  spawnDrop(n.x, n.y, d.mat, gn);
  pushText(n.x+rand(-6,6), n.y-22, 0, '+'+gn+' '+MATCH[d.mat], 12, false);
  G.shake=Math.max(G.shake, 1.8);
  if(SFX.gather) SFX.gather(d.mat);
  if(n.hp<=0){
    n.dead=true;
    if(n.key!==undefined && n.nidx!==undefined){
      if(!nodeChg[n.key]) nodeChg[n.key]=[];
      if(nodeChg[n.key].indexOf(n.nidx)<0) nodeChg[n.key].push(n.nidx);
    }
    metaDirty=true;
    if(n.type==='meteorite'){if(Math.random()<.16)spawnDrop(n.x,n.y,'han',1)}
    else if(!n.smallVein)spawnDrop(n.x, n.y, d.mat, 2);
    pushText(n.x, n.y-32, 0, d.label+'散了', 14, false);
    for(var k=0;k<7;k++) parts.push(makePart(n.x, n.y, rand(-150,150), rand(-160,40), rand(2,4.4), 'ink', rand(0.3,0.55)));
    var idx=nodes.indexOf(n);
    if(idx>=0) nodes.splice(idx,1);
    SFX.kill();
  }
}

function updateNodes(dt){
  for(var i=0;i<nodes.length;i++){
    var n=nodes[i];
    n.t+=dt;
    if(n.shake>0) n.shake=Math.max(0, n.shake-dt*3.6);
  }
  G.nodeTimer-=dt;
  if(G.nodeTimer<=0){
    G.nodeTimer=rand(22,34);
    if(nodes.length<20){
      var a=rand(0,TAU), dist=rand(1050, 1450);
      var rx=P.x+Math.cos(a)*dist, ry=P.y+Math.sin(a)*dist;
      var rcx=Math.floor(rx/CHUNK), rcy=Math.floor(ry/CHUNK), rk=rcx+','+rcy;
      var ch=chunks[rk];
      if(ch && !hitWall(rx,ry,40)&&!(ch.vault&&ptInRect(rx,ry,ch.ruinRect,5))){
        var pool=(BIOMES[ch.biome]||BIOMES.plain).nodes;
        var t=pool[Math.floor(Math.random()*pool.length)];
        if(ch.pockets&&DEEP_ORES.includes(t)||ch.smallRooms&&['shi','shui'].includes(t)||overCloud(rx,ry,30))return;
        var nd=makeChunkNode(t, rx, ry);
        nd.key=rk; nd.nidx=ch.nodes.length;
        ch.nodes.push(nd);
        if(activeKeys[rk]) nodes.push(nd);
      }
    }
  }
}

function spawnDrop(x, y, type, n, life, opt){
  opt = opt || {};
  drops.push({
    x: x + (opt.exact ? 0 : rand(-9,9)),
    y: y + (opt.exact ? 0 : rand(-9,9)),
    vx: opt.vx !== undefined ? opt.vx : rand(-80,80),
    vy: opt.vy !== undefined ? opt.vy : rand(-110,20),
    type: type,
    n: n||1,
    t: 0,
    life: life||30,
    trophy: !!opt.trophy,
    home: opt.noHome ? false : (dropHoming || !!opt.home),
    pickupDelay: opt.pickupDelay || 0
  });
}

function matAdd(id, n){
  if(!bagAdd(id, n)) return false;
  // 重新捡起自己丢出的专属物品，不重复统计为新获得的妖材。
  if(!ITEMS[id].source && !ITEMS[id].bossId) G.matsGained+=n;
  metaDirty=true;
  return true;
}

function updateDrops(dt){
  for(var i=drops.length-1;i>=0;i--){
    var d=drops[i];
    d.t+=dt; d.life-=dt;
    if(d.pickupDelay && d.pickupDelay>0) d.pickupDelay-=dt;
    var canPick = !(d.pickupDelay && d.pickupDelay>0);
    var dx=P.x-d.x, dy=P.y-d.y, dist=hyp(dx,dy)||1;
    // 无法叠放时先停在地上。腾出空位后必须走回附近，避免物品从地图另一端追上来。
    if(!ITEMS[d.type]?.soulId&&bagIndex(d.type)<0&&META.bag.length>=bagCap()){
      if(!d.parked){
        d.parked=true;d.home=false;d.vx=d.vy=0;
        d.life=Math.max(d.life,120);
      }
      if(canPick&&d.trophy&&!d.counted){
        pickupTrophy(d.type); // 只登记一次图鉴待领，保留地上的实体。
        d.counted=true;
      }
      if(canPick&&dist<80&&(G.bagFullT==null||G.t-G.bagFullT>4)){
        G.bagFullT=G.t;pushText(P.x,P.y-48,0,'行囊已满 · 物品留在原地',13,false);
      }
      if(d.life<=0)drops.splice(i,1);
      continue;
    }
    if(canPick && G.state==='playing' && (dist<(d.parked?82:190) || (d.home && d.t>0.35))){
      var sp=d.home&&dist>=190 ? 420 : 120+(190-dist)*3.4;
      sp=Math.min(sp,dist/(dt||1));
      d.x+=dx/dist*sp*dt;
      d.y+=dy/dist*sp*dt;
      if(dist<20){
        if(d.trophy || matAdd(d.type, d.n)){
          if(d.trophy) pickupTrophy(d.type,d.counted);
          else {
            pushText(P.x+rand(-10,10), P.y-32, 0, '+'+d.n+' '+(MATCH[d.type]||(ITEMS[d.type]?ITEMS[d.type].name:'')), 12, false);
          }
          drops.splice(i,1);
          SFX.pick();
        } else if(!G.bagFullT || G.t-G.bagFullT>3){
          G.bagFullT=G.t;
          pushText(P.x, P.y-48, 0, '行囊满了', 13, false);
        }
        continue;
      }
    } else {
      var f=Math.pow(0.03,dt);
      d.vx*=f; d.vy*=f;
      d.x+=d.vx*dt; d.y+=d.vy*dt;
    }
    if(d.life<=0) drops.splice(i,1);
  }
}



// 每个洞室有四条通往相邻层段的弯道和一处偏室。用到通道中心线的距离裁掉岩层，
// 同一座山的岩块编号只取决于种子，不因挖掘顺序、建筑或玩家位置改变。
function embedOres(c,r,key){
  const pool=BIOMES[c.biome].nodes.filter(t=>DEEP_ORES.includes(t)||c.smallRooms&&t==='shui');
  if(!pool.length)pool.push('tie','tong');
  const veins=c.walls.filter(w=>w.strata&&w.r>=27);
  // 排序只操作候选列表，岩层编号仍与存档一致。
  veins.sort((a,b)=>r(5200+a.idx)-r(5200+b.idx));
  for(const [i,w] of veins.slice(0,6).entries()){
    const kind=['tie','tong'][i]||pool[Math.floor(r(5350+i)*pool.length)];
    const n=makeChunkNode(kind,w.x,w.y);
    n.key=key;n.nidx=c.nodes.length;n.buried=true;c.nodes.push(n);
    w.vein=n;
  }
}
function carveCavern(c,ox,oy,r){
  const half=CHUNK/2;
  const mx=half+174*(r(4140)-.5),my=half+174*(r(4141)-.5);
  const doors=chunkPassages(c.cx,c.cy);
  if(c.pockets)for(const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0]]){
    doors.push(...chunkPassages(c.cx+dx,c.cy+dy));
  }
  const hall=c.altar?188:104+43*r(4142);
  const turns=[];
  function tunnel(x,y,u,v,width){
    const dx=u-x,dy=v-y;
    turns.push({x,y,dx,dy,len2:dx*dx+dy*dy,width});
  }
  for(let i=0;i<4;i++){
    const horizontal=i<2,edge=(i%2)*CHUNK;
    const ax=c.cx+(i===1?1:0),ay=c.cy+(i===3?1:0);
    if(c.pockets&&crand(ax,ay,horizontal?4680:4681)>(c.smallRooms?.022:.085))continue;
    const bx=ax-(horizontal?1:0),by=ay-(horizontal?0:1);
    // 相邻两块按同一条边计算偏移；绳索和出生点附近保留宽口。
    const fixed=(!ax&&!ay)||(!bx&&!by)||chunkPassages(ax,ay).length||chunkPassages(bx,by).length;
    const middle=half+(fixed?0:312*(crand(ax,ay,horizontal?4610:4611)-.5));
    const ex=horizontal?edge:middle,ey=horizontal?middle:edge;
    const bend=(r(4143+i)-.5)*247;
    const tx=(mx+ex)*.5+(horizontal?0:bend),ty=(my+ey)*.5+(horizontal?bend:0);
    const width=36+10*r(4148+i);
    tunnel(ex,ey,tx,ty,width);tunnel(tx,ty,mx,my,width);
  }
  const px=r(4152)<.5?152:568,py=r(4153)<.5?147:573;
  if(!c.pockets||r(4154)<(c.smallRooms?.035:.16))tunnel(mx,my,px,py,33);
  function hollow(seed,rad){
    const angle=r(seed)*Math.PI,cos=Math.cos(angle),sin=Math.sin(angle);
    const aspect=.58+.66*r(seed+1),power=1.5+2.4*r(seed+2);
    return (x,y)=>{
      const u=(x*cos+y*sin)*aspect,v=(y*cos-x*sin)/aspect;
      const d=(Math.abs(u)**power+Math.abs(v)**power)**(1/power);
      return d-rad*(1+.16*Math.sin(Math.atan2(v,u)*3+angle));
    };
  }
  const main=hollow(4160,c.smallRooms?54+45*r(4164):78+82*r(4164));
  const side=hollow(4170,c.smallRooms?39+42*r(4174):40+68*r(4174));
  const third=hollow(4180,35+37*r(4184));
  const center=c.altar||!c.cx&&!c.cy?203:c.smallRooms?58:97;
  const gap=(x,y)=>{
    let space=c.pockets?Math.min(main(x-mx,y-my),side(x-px,y-py),hyp(x-half,y-half)-center):
      Math.min(hyp(x-mx,y-my)-hall,hyp(x-px,y-py)-83,hyp(x-half,y-half)-97);
    if(c.smallRooms){
      space=Math.min(space,third(x-CHUNK+px,y-CHUNK+py));
      if(c.altar)space=Math.min(space,hyp(x+ox-c.altar.x,y+oy-c.altar.y)-197);
    }
    for(const t of turns){
      const k=clamp(((x-t.x)*t.dx+(y-t.y)*t.dy)/t.len2,0,1);
      space=Math.min(space,hyp(x-t.x-k*t.dx,y-t.y-k*t.dy)-t.width);
    }
    for(const p of doors)space=Math.min(space,hyp(x+ox-p.x,y+oy-p.y)-97);
    if(c.ruinRect){
      const a=c.ruinRect;
      space=Math.min(space,hyp(Math.max(0,Math.abs(x+ox-a.x-a.w/2)-a.w/2),Math.max(0,Math.abs(y+oy-a.y-a.h/2)-a.h/2))-62);
    }
    return space;
  };
  const pitch=CHUNK/10;
  for(let i=0;i<100;i++){
    const n=4200+4*i;
    const x=pitch*(i%10+.5)+25*(r(n)-.5),y=pitch*(Math.floor(i/10)+.5)+25*(r(n+1)-.5);
    const radius=Math.min(gap(x,y),58+19*r(n+2));
    if(radius<17)continue;
    const hp=r(n+3)>.85?6:r(n+3)>.55?4:2;
    c.walls.push({k:'cavewall',shape:'c',strata:true,cx:c.cx,cy:c.cy,idx:c.walls.length,
      x:x+ox,y:y+oy,r:radius,seed:r(n+3),hp,maxHp:hp,dead:false,shake:0});
  }
}

// 密集岩层的局部碰撞索引。跨格子的岩块会登记在所覆盖的每一格。
let rockGrid=null;
function indexSolids(){
  rockGrid=null;
  if(solids.length<300)return;
  rockGrid=new Map();
  for(const w of solids){
    const b=obBox(w),pad=90;
    for(let i=Math.floor((b.x-pad)/180);i<=Math.floor((b.x+b.w+pad)/180);i++)
      for(let j=Math.floor((b.y-pad)/180);j<=Math.floor((b.y+b.h+pad)/180);j++){
        const key=i+','+j;
        if(!rockGrid.has(key))rockGrid.set(key,[]);
        rockGrid.get(key).push(w);
      }
  }
}
function localSolids(x,y,r){
  return !rockGrid||r>90?solids:rockGrid.get(Math.floor(x/180)+','+Math.floor(y/180))||[];
}

// 完整岩面只参与一次碰撞。凿到时才替换为同心错缝的岩片，不改变矿点和旧墙下标。
function splitStrata(w,c,live){
  const key=w.cx+','+w.cy+':'+w.idx;
  const cuts=G.cuts[key]??={};
  const rings=Math.max(1,Math.round((w.r-10)/21)),pitch=w.r/(rings+.6);
  w.dead=true;
  if(live)walls.splice(walls.indexOf(w),1);
  const chips=[];
  for(let layer=0;layer<=rings;layer++){
    const count=layer*6||1;
    for(let j=0;j<count;j++){
      const a=(j/count+w.seed+layer*.137)*TAU,dist=layer*pitch;
      const id=chips.length,hp=cuts[id]??w.maxHp;
      const chip={...w,chip:id,key,cap:null,dead:hp<=0,hp,
        x:w.x+Math.cos(a)*dist,y:w.y+Math.sin(a)*dist,r:pitch*.62};
      c.walls.push(chip);chips.push(chip);
      if(live&&!chip.dead)walls.push(chip);
    }
  }
  return chips;
}
function strikeStrata(s){
  const origin=s.forge?s:P;
  const m=G.mods,hammer=s.forge||m.wtype==='hammer',pick=m.wtype==='pick';
  const aim=(s.a0+s.a1)/2,reach=s.forge?148:m.bladeLen+(hammer?16:0);
  const inArc=w=>{
    const d=hyp(w.x-origin.x,w.y-origin.y);
    return d<reach+w.r*.5&&Math.abs(normAng(shotAngle(origin,w)-aim))<s.half+.08;
  };
  let changed=false,broken=0,hard=0;
  const bonus=!s.forge&&wearing('stone')?1:0;
  const strength=s.forge?3:hammer?bonus+(['hammer2','cindermaul'].includes(META.equip.blade)?3:2):pick?1.5+bonus:.08;
  for(const w of walls.slice()){
    if(!w.strata||w.dead||hyp(w.x-origin.x,w.y-origin.y)>reach+w.r)continue;
    if(w.chip==null&&Math.abs(normAng(shotAngle(origin,w)-aim))>s.half+Math.asin(Math.min(1,w.r/hyp(w.x-origin.x,w.y-origin.y))))continue;
    const group=w.chip==null?splitStrata(w,chunks[w.cx+','+w.cy],true):[w];
    if(w.chip==null)changed=true;
    for(const chip of group){
      if(!inArc(chip))continue;
      if(!pick&&!hammer)toolRate('岩');
      chip.shake=.17;
      chip.hp=G.cuts[chip.key][chip.chip]=Math.max(0,Math.round((chip.hp-strength)*100)/100);
      hard=Math.max(hard,chip.maxHp);metaDirty=true;
      if(chip.hp)continue;
      chip.dead=true;walls.splice(walls.indexOf(chip),1);
      broken++;changed=true;
      if(chip.chip%6===0)spawnDrop(chip.x,chip.y,'shi',1);
      for(let i=0;i<3;i++)parts.push(makePart(chip.x,chip.y,rand(-95,95),rand(-90,15),rand(2,4),'ink',.4));
    }
  }
  if(changed)rebuildSolids();
  if(hard){
    G.shake=Math.max(G.shake,broken?4:2);
    SFX.gather?.('shi');
    if(hard>2&&(hammer||pick))pushText(P.x,P.y-44,0,hard===6?'玄岩':'青钢岩',13,false);
  }
}
