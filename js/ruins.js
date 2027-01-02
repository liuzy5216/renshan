// 遗迹沿用每层山图的事件记录。已经探索过的旧山块保留原墙体布局及箱子位置。
const SEAL_CODES=['日月星','日星月','月日星','月星日','星日月','星月日'];
function planHall(c,r){
  const key=c.cx+','+c.cy;
  if((visitedKeys[key]||openedKeys[key])&&!bossDone[key+':hall'])return;
  c.grand=true;
  c.expanded=!visitedKeys[key]||!!bossDone[key+':extended'];
  c.modern=!visitedKeys[key]&&!openedKeys[key]||!!bossDone[key+':v15'];
  c.cottage=c.modern?r(620)<.68:c.expanded&&r(620)>=.42&&r(620)<.56;
  // 旧山图保留原来的开放院落和祭坛。
  c.vault=c.expanded?!c.cottage:r(620)<.42||r(620)>=.64;
}
// 先用和地形生成相同的种子查找入口，不渲染整圈山块，也不把未去过的地方记入地图。
const VAULT_LOCKS=['','','','斩野猪','破狼王','携玉髓','灭枢主','斩花母','入地宫','入地宫'];
function vaultLock(x,y){
  const key=x+','+y;
  if(!visitedKeys[key]||bossDone[key+':extended']){
    const roll=crand(x,y,776);
    if(roll<.17)return '封王殿';
    if(roll<.34)return '千扉宫';
    if(roll<.60&&(!visitedKeys[key]||bossDone[key+':v15'])){
      return Object.keys(HALL_WARDS)[Math.floor(crand(x,y,778)*4)];
    }
  }
  const count=visitedKeys[key]&&!bossDone[key+':newlock']?6:VAULT_LOCKS.length;
  return bossDone[key+':sigil0']?'':VAULT_LOCKS[Math.floor(crand(x,y,712)*count)];
}
function sealReady(lock){
  if(lock==='携狼牙')return bagCount('trace_wolf')>0;
  if(lock==='携狼王遗物')return bagCount('trace_wolfking')>0;
  if(lock==='月隐')return currentHero()?.trait==='moon';
  if(lock==='佩引魄铃')return bagCount('catcher')>0||ACCESSORY_SLOTS.some(s=>META.equip[s]==='catcher');
  if(lock==='斩野猪')return (codex().hunts.boar?.kills||0)>0;
  if(lock==='破狼王')return bossKilledCount('wolfking')>0;
  if(lock==='灭枢主')return bossKilledCount('clocklord')>0;
  if(lock==='斩花母')return bossKilledCount('lotus')>0;
  if(lock==='携玉髓')return bagCount('gem')>0;
  return false;
}
function vaultLanding(want=''){
  const cx=Math.floor(P.x/CHUNK),cy=Math.floor(P.y/CHUNK);
  for(let ring=1;ring<=60;ring++){
    const options=[];
    for(let i=-ring;i<=ring;i++)for(let j=-ring;j<=ring;j++){
      if(Math.max(Math.abs(i),Math.abs(j))!==ring)continue;
      const x=cx+i,y=cy+j,key=x+','+y;
      if(openedKeys[key]||realmDenIndex(x,y)!==-1)continue;
      const c={cx:x,cy:y};
      planRuin(c,x,y,pickBiome(x,y),k=>crand(x,y,k),x*CHUNK,y*CHUNK);
      if(!c.vault||vaultLock(x,y)!==want)continue;
      const R=c.ruinRect,tx=R.x+R.w/2,ty=R.y+R.h+28;
      if(!builds.some(b=>hyp(b.x-tx,b.y-ty)<60))options.push({x:tx,y:ty});
    }
    if(options.length)return options[Math.floor(Math.random()*options.length)];
  }
}
function sealStage(seal){
  let step=0;
  while(step<3&&bossDone[seal.key+step])step++;
  return step;
}
function buildVault(c,r){
  const R=c.ruinRect,mx=R.x+R.w/2,split=R.y+R.h*.45;
  const seal={key:c.chest.ruinKey+':sigil',order:SEAL_CODES[Math.floor(r(711)*6)],plates:[]};
  c.newLock=!visitedKeys[c.chest.ruinKey]||!!bossDone[c.chest.ruinKey+':newlock'];
  seal.lock=vaultLock(c.cx,c.cy);
  seal.biome=c.biome;
  seal.hiddenKing=seal.lock==='千扉宫'&&r(780)<.5;
  if(seal.lock==='封王殿'){
    seal.boss={surface:'giant',cave:'clocklord',sky:'sunhart',ash:'kiln',tide:'lotus'}[realmId];
  }
  seal.traps=[-1,1].map((side,i)=>({x:mx+side*R.w*.15,y:R.y+R.h*.74,offset:r(713)*3.6+i*1.8}));
  c.chest.seal=seal;
  c.chest.y=R.y+R.h*.235;
  if(c.lair){
    c.lair.x=mx;c.lair.y=R.y+R.h*(c.lair.relic?.33:.81);
    if(c.lair.relic)c.lair.seal=seal;
  }
  function add(x,w,door=false){
    const block={k:'sealwall',shape:'r',x,y:split,w,h:22,solidSeal:true,door,seed:r(715),
      idx:c.walls.length,cx:c.cx,cy:c.cy,hp:1,maxHp:1,dead:door&&sealStage(seal)===3};
    c.walls.push(block);
    return block;
  }
  add(R.x+20,R.w/2-76);
  seal.door=add(mx-56,112,true);
  seal.door.inscription={key:seal.key,order:seal.lock||seal.order,lock:seal.lock};
  add(mx+56,R.w/2-76);
  if(seal.lock){seal.plates.push({x:mx,y:R.y+R.h*.66,ch:seal.boss?'战':seal.lock==='千扉宫'?'迷':seal.lock==='入地宫'?'下':'验'});return}
  for(const [i,ch] of [...'日月星'].entries()){
    seal.plates.push({x:mx+(i-1)*R.w*.29,y:R.y+R.h*.72,ch});
  }
}
function sealHint(seal){
  if(seal.boss)return '封王殿 · '+BOSSDEF[seal.boss].name+' · 召唤后胜利或死亡解封';
  if(seal.lock==='千扉宫')return '千扉宫 · 迷墙不可破，寻三印和十二宝箱';
  if(seal.lock==='入地宫')return '入地宫 · 寻找三枚机关钮';
  if(seal.lock)return ({携狼牙:'携带'+ITEMS.trace_wolf.name,携狼王遗物:'携带'+ITEMS.trace_wolfking.name,月隐:'使用月隐',佩引魄铃:'携带或装备引魄铃',灭枢主:'击败千机枢主',斩花母:'击败镜湖花母'}[seal.lock]||seal.lock)+' · '+(sealReady(seal.lock)?'已满足，可开门':'条件未满足');
  return seal.order.split('').join(' → ')+'　'+sealStage(seal)+'/3';
}
function activatePlate(seal,plate){
  if(G.state!=='playing'||!seal.plates.includes(plate)||hyp(P.x-plate.x,P.y-plate.y)>=62)return;
  let stage=sealStage(seal);
  if(seal.lock==='千扉宫')return enterAnnex(seal);
  if(stage===3)return;
  if(seal.boss||seal.lock==='入地宫')return enterAnnex(seal);
  if(seal.lock){
    if(!sealReady(seal.lock)){toast(sealHint(seal));return}
    bossDone[seal.key+0]=bossDone[seal.key+1]=1;
    stage=2;
  }
  if(seal.lock||plate.ch===seal.order[stage]){
    bossDone[seal.key+stage]=1;
    if(stage===2){
      seal.door.dead=true;
      const i=walls.indexOf(seal.door);
      if(i>=0)walls.splice(i,1);
      rebuildSolids();
      banner('石门已开','进入北侧宝室，按 E 查看宝箱');
      G.shake=Math.max(G.shake,5);SFX.wave();
    }else{toast('石印点亮 · '+sealHint(seal));SFX.pick()}
  }else{
    for(let i=0;i<3;i++)delete bossDone[seal.key+i];
    toast('次序不对 · '+sealHint(seal));
  }
  saveNow();
}
function drawSealWall(w){
  const {x,y,w:width,h}=w;
  const base=y+h,top=y-44;
  ctx.fillStyle='#162630';ctx.fillRect(x,top,width,base-top);
  for(let j=0;j<3;j++){
    const yy=top+j*21;
    for(let i=j%2?-18:0;i<width;i+=38){
      const x1=x+Math.max(0,i),x2=x+Math.min(width,i+37);
      if(x2<=x1)continue;
      ctx.fillStyle=w.door?'#604029':j%2?'#354a51':'#293c44';
      ctx.fillRect(x1,yy,x2-x1,19);
      ctx.fillStyle='#78918d';ctx.fillRect(x1,yy,x2-x1,2);
    }
  }
  ctx.fillStyle='#7f9e9c';ctx.fillRect(x,top-5,width,6);
  ctx.fillStyle='#c4a670';ctx.fillRect(x,top+6,width,2);
  if(width<h){
    for(let y1=top+64;y1<base-12;y1+=34){
      ctx.fillStyle='#3c5058';ctx.fillRect(x+2,y1,width-4,31);
      ctx.fillStyle='#688a8a';ctx.fillRect(x+2,y1,width-4,2);
    }
  }
  if(w.latch)drawLatch(w.latch);
  if(w.door){
    const s=w.inscription, step=sealStage(s);
    ctx.save();uprightAt(x+width*.5,top+34);
    inkShape('#c39b55',-84,0,-73,-16,73,-16,84,0,73,16,-73,16);
    inkShape('#10232c',-81,0,-72,-14,72,-14,81,0,72,14,-72,14);
    ctx.font='bold 17px "Songti SC",serif';ctx.textAlign='center';
    for(let i=0;i<3;i++){
      const cx=(i-1)*46,on=i<step;
      if(on){
        ctx.save();ctx.globalAlpha=.38;bloom(cx,0,21,'#48efba');ctx.restore();
      }
      ctx.fillStyle=on?'#98ffdb':'#ffda95';ctx.fillText(s.order[i],cx,6);
      if(!s.lock&&i<2)inkShape('#b18d58',cx+19,-5,cx+27,0,cx+19,5,cx+22,0);
    }
    ctx.restore();
  }
}
function drawSeals(c){
  const s=c.seal,step=sealStage(s);
  if(step===3&&s.lock!=='千扉宫')return;
  if(step<3)for(const trap of s.traps)drawTrap(trap);
  for(const p of s.plates){
    const on=s.lock?step===3||sealReady(s.lock):s.order.slice(0,step).includes(p.ch);
    const color=on?'#92ffdc':'#ffcf80';
    ctx.save();uprightAt(p.x,p.y);
    if(on)bloom(0,0,55,'#63cbb4');
    inkOval(0,4,31,16,'#12202c');
    inkOval(0,0,30,15,color);
    inkOval(0,0,27,13,'#1d393a');
    ctx.fillStyle=color;ctx.font='bold 19px "Songti SC",serif';ctx.textAlign='center';
    ctx.fillText(p.ch,0,6);ctx.restore();
  }
}
// 踏过灰色孔洞安全，橙圈预警，红刺伸出时命中。石门打开后机关停转。
function trapPhase(t){
  const time=(G.elapsed+t.offset)%3.6;
  return time<2?0:time<3?1:2;
}
function updateTraps(){
  for(const {seal} of G.annex?[{seal:G.annex}]:chests){
    if(!seal||sealStage(seal)===3)continue;
    for(const t of seal.traps){
      if(trapPhase(t)===2&&hyp(P.x-t.x,P.y-t.y)<39){
        hurtPlayer(G.mods.trapWard?12:24,t.x,t.y);
      }
    }
  }
}
function drawTrap(t){
  const phase=trapPhase(t);
  ctx.save();ctx.translate(t.x,t.y);
  inkOval(0,0,39,39,['#0e212883','#e77c1385','#bb2308bd'][phase]);
  ctx.lineWidth=2;ctx.strokeStyle=['#82988a','#ffd880','#ff8254'][phase];
  ctx.beginPath();ctx.arc(0,0,39,0,TAU);ctx.stroke();
  for(let i=0;i<7;i++){
    const x=i?Math.cos(i*TAU/6)*23:0,y=i?Math.sin(i*TAU/6)*23:0;
    inkOval(x,y,7,6,'#13202b');
    if(phase===2)inkShape('#ffdec2',x-5,y,x,y-40,x+6,y);
  }
  ctx.restore();
}

// 回廊只挂载本室的碰撞体。存档留在室外入口，机关记录随所属山层保存。
const HALL_ORIGIN=720360;
function enterAnnex(seal,resume){
  if(G.annex||G.state!=='playing')return;
  if(!resume&&bossBusy())return toast('首领在场，无法进入地宫');
  const k=HALL_ORIGIN;
  const room=G.annex={seal,key:seal.key+':btn',x:P.x,y:P.y,paused:[],traps:[],buttons:[]};
  for(const list of [enemies,drops,reviveQ,hazards,bullets,rings,bolts,slashes]){
    room.paused.push([list,list.splice(0)]);
  }
  for(const list of [walls,nodes,pits,chests,lairs,altars,realmPassages])list.length=0;
  room.rx=400;room.ry=335;room.name='三才地宫';
  if(seal.lock==='千扉宫')return buildMaze(room,resume);
  if(seal.boss)return buildArena(room,resume);
  for(const [x,y,w,h] of [[-440,-375,880,40],[-440,335,880,40],[-440,-335,40,670],[400,-335,40,670],
    [-202,-335,31,440],[171,-335,31,440],[-400,1,102,30],[298,1,102,30],[-70,-32,140,36]]){
    walls.push({x:k+x,y:k+y,w,h,shape:'r',solidSeal:true,k:'sealwall',seed:.42});
  }
  for(let i=0;i<3;i++){
    const x=(i-1)*291;
    room.buttons.push({x:k+x,y:k-234,ch:'天地人'[i],id:room.key+i});
    room.traps.push({x:k+x,y:k-108,offset:i*1.2},{x:k+x,y:k+85,offset:i*1.2+1.8});
  }
  room.exit={x:k,y:k+257,exit:true,ch:'返'};
  changeHallPosition(k,k+209);
  banner('三才地宫','在三条回廊深处按 E 启动机关 · 南门返回');
}
function changeHallPosition(x,y){
  clearArts();P.stepLeft=0;
  P.x=x;P.y=y;P.vx=P.vy=P.dashT=P.ultT=P.echoPending=0;
  P.swing=P.dashHits=P.focus=G.companion=G.skyStrike=null;
  P.invuln=1.2;G.bombs=[];G.shells=[];P.formMotion=null;input.mouseDown=input.attack=false;
  if(G.annex){
    exploreMaze();
    rebuildSolids();navUpdate(0);setText($('biomeTag'),G.annex.name);
  }else syncWorld(true);
  updateCam(1);saveNow();
}
function annexCount(){
  return G.annex.buttons.filter(p=>!p.portal&&!p.summon&&bossDone[p.id]).length;
}
function annexTarget(){
  const room=G.annex;
  if(room.maze){
    const door=room.latches.find(p=>hyp(p.x-P.x,p.y-P.y)<78);
    if(door)return {kind:'annex',o:door};
    const pad=room.pads.find(p=>hyp(p.x-P.x,p.y-P.y)<60);
    if(pad)return {kind:'annex',o:pad};
  }
  for(const c of chests)if(hyp(c.x-P.x,c.y-P.y)<66&&clearSight(P.x,P.y,c.x,c.y))return {kind:'ruin',o:c};
  const o=[...room.buttons,room.exit].find(p=>!bossDone[p.id]&&hyp(p.x-P.x,p.y-P.y)<66);
  return o?{kind:'annex',o}:null;
}
function activateAnnex(t){
  if(G.state!=='playing'||!t||annexTarget()?.o!==t.o)return;
  const room=G.annex;
  if(t.kind!=='annex')return;
  exploreMaze();
  if(t.o.latch)return useLatch(room,t.o);
  if(t.o.pad){
    const dest=room.pads.find(p=>p!==t.o);
    if(room.padUntil>G.t)return;
    room.padUntil=G.t+.6;changeHallPosition(dest.x,dest.y);SFX.wave();
    toast(t.o.pad+' → '+dest.pad+' · 已抵达');return;
  }
  if(t.o.portal)return buildArena(room);
  if(t.o.summon){
    if(room.locked||room.won)return;
    const lock=huntLock(room.boss);
    if(lock)return toast(lock);
    return sealArena(room);
  }
  if(t.o.exit){
    if(room.locked)return toast('殿门已封 · 击败'+BOSSDEF[room.boss].name+'后离开');
    if(room.parent){
      const parent=G.annex=room.parent;
      for(const list of [walls,chests,enemies,drops,hazards,bullets,rings,bolts,slashes])list.length=0;
      walls.push(...parent.walls);chests.push(...parent.chests);drops.push(...parent.drops);
      changeHallPosition(parent.gate.x,parent.gate.y);
      return;
    }
    for(const [list,prior] of room.paused){list.length=0;list.push(...prior)}
    G.annex=null;
    changeHallPosition(room.x,room.y);
    return;
  }
  bossDone[t.o.id]=1;SFX.pick();
  if(annexCount()===3){
    for(let i=0;i<3;i++)bossDone[room.seal.key+i]=1;
    room.seal.door.dead=true;
    banner('三才归位','北侧宝室已开 · 从南门返回遗迹');
  }else toast('点亮'+t.o.ch+'钮 · '+annexCount()+'/3');
  saveNow();
}
function drawAnnex(){
  const room=G.annex,k=HALL_ORIGIN;
  ctx.fillStyle='#080f1b';ctx.fillRect(cam.x,cam.y,W,H);
  const theme=ruinTheme(room.seal.biome);
  ctx.fillStyle=theme[0];ctx.fillRect(k-room.rx,k-room.ry,room.rx*2,room.ry*2);
  ctx.save();ctx.translate(k,k);
  ctx.strokeStyle=theme[1];ctx.lineWidth=2;ctx.globalAlpha=.17;
  for(let i=0;i<3;i++)ctx.strokeRect(-room.rx+16+i*8,-room.ry+16+i*8,room.rx*2-32-i*16,room.ry*2-32-i*16);
  if(room.maze)drawMazeFloor(room,theme);
  if(room.boss){
    for(let i=0;i<12;i++){
      ctx.rotate(TAU/12);
      inkShape(theme[1],0,-348,22,-223,0,-118,-22,-223);
      ctx.strokeRect(-166,-166,332,332);
    }
    for(const r of [110,116,260,350]){ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.stroke()}
  }
  ctx.restore();
  if(!room.maze&&!room.boss)for(const p of room.buttons){
    ctx.strokeStyle=bossDone[p.id]?'#5ebaa1':'#60594a';ctx.lineWidth=4;
    ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x,k+181);ctx.lineTo(k,k+181);ctx.stroke();
  }
  if(annexCount()<3)for(const t of room.traps)drawTrap(t);
  for(const p of [...room.buttons,room.exit,...(room.pads||[])]){
    if(!canSee(p.x,p.y))continue;
    const c=p.pad?'#57f5e6':room.locked||p.portal?'#ff8064':bossDone[p.id]?'#75ebca':p.exit?'#89d1ff':'#ffcf80';
    ctx.save();uprightAt(p.x,p.y);bloom(0,0,80,c);
    inkOval(0,4,33,20,'#0c1f26');inkOval(0,0,31,18,c);inkOval(0,0,28,16,'#18373c');
    ctx.fillStyle=c;ctx.textAlign='center';ctx.font='bold 20px serif';ctx.fillText(p.ch,0,6);ctx.restore();
  }
}
// 脚下的格子才会落笔。传送只记录两端，不补画中间穿过的格子。
function mazeCell(room,x,y){
  const col=Math.floor((x-HALL_ORIGIN+room.rx)/room.pitch);
  const row=Math.floor((y-HALL_ORIGIN+room.ry)/room.pitch);
  return col<0||row<0||col>=room.N||row>=room.N?-1:row*room.N+col;
}
function exploreMaze(){
  const room=G.annex;
  if(!room?.maze)return;
  const i=mazeCell(room,P.x,P.y);
  if(i>=0)room.explored.add(i);
}
function onMazeMap(room,p){
  if(!room.maze)return true;
  if(p.latch){
    // 门闩位于两格之间，从任一侧走到门前即可记下。
    return [-1,1].some(s=>room.explored.has(mazeCell(room,p.x+s*p.nx,p.y+s*p.ny)));
  }
  return room.explored.has(mazeCell(room,p.x,p.y));
}
function annexMap(big){
  const room=G.annex,k=HALL_ORIGIN,s=big?Math.min(W-30,H-130,680):Math.min(W*.23,156);
  const size=2*Math.max(room.rx,room.ry)+130,scale=s/size;
  ctx.save();ctx.translate(big?W/2:W-15-s/2,big?H/2:118+s/2);ctx.scale(scale,scale);
  ctx.fillStyle=room.maze?'#000':'#10212af2';ctx.fillRect(-size/2,-size/2,size,size);
  ctx.save();
  if(room.maze){
    ctx.beginPath();
    for(const i of room.explored){
      const x=(i%room.N)*room.pitch-room.rx,y=Math.floor(i/room.N)*room.pitch-room.ry;
      ctx.rect(x,y,room.pitch,room.pitch);
    }
    ctx.clip();
    ctx.fillStyle='#365260';ctx.fillRect(-room.rx,-room.ry,room.rx*2,room.ry*2);
    ctx.strokeStyle='#ac9b77';ctx.lineWidth=30;
    ctx.strokeRect(-room.rx,-room.ry,room.rx*2,room.ry*2);
  }
  ctx.fillStyle='#ac9b77';for(const w of walls)ctx.fillRect(w.x-k,w.y-k,w.w,w.h);
  ctx.restore();
  const r=(big?5:2.6)/scale;
  for(const p of [...room.buttons,room.exit])if(onMazeMap(room,p))inkOval(p.x-k,p.y-k,r,r,room.locked||p.portal?'#ff6350':p.exit?'#78caff':bossDone[p.id]?'#6ae7bb':'#ffb64b');
  if(room.maze){
    for(const door of room.latches)if(onMazeMap(room,door))inkOval(door.x-k,door.y-k,r*.63,r*.63,'#e3895b');
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+(big?13:8)/scale+'px sans-serif';
    for(const p of room.pads){
      if(!onMazeMap(room,p))continue;
      inkOval(p.x-k,p.y-k,r*2,r*2,'#61eee0');
      ctx.fillStyle='#153540';ctx.fillText(p.pad,p.x-k,p.y-k);
    }
  }
  if(big)for(const c of chests)if(!c.open&&onMazeMap(room,c)){
    ctx.fillStyle='#ffe19c';ctx.fillRect(c.x-k-r,c.y-k-r,r*2,r*2);
  }
  inkOval(P.x-k,P.y-k,r*1.2,r*1.2,'#fff');ctx.restore();
  if(big){ctx.save();ctx.fillStyle='#fff';ctx.font='16px serif';ctx.textAlign='center';ctx.fillText(room.name+' · '+(room.boss?(room.locked?'击败首领解封':'南侧蓝印返回'):annexCount()+'/3 · 南侧蓝印返回'),W/2,H/2-s*.52);ctx.restore()}
}

function ruinTheme(b){
  if(realmId==='surface'){
    if(b==='snow')return ['#324e63','#ace2ff','han'];
    if(b==='ember'||b==='waste')return ['#503733','#ffb678','tong'];
    if(b==='pine')return ['#2c4341','#a5ce93','song'];
    if(b==='marsh')return ['#293e40','#9effd1','cao'];
    if(b==='bamboo')return ['#27423c','#94edb8','teng'];
    if(b==='shoal')return ['#234151','#7ddae0','shui'];
  }
  return ({surface:['#313c40','#fbd48a','gu'],sky:['#395069','#fff3ae','yu'],
    ash:['#532c2d','#ff9061','jin'],tide:['#133d54','#6bdedb','shui'],cave:['#222941','#caa2ff','yin']})[realmId];
}
function drawCottage(R,b){
  const [ink,accent]=ruinTheme(b);
  ctx.save();ctx.translate(R.x+R.w*.5,R.y+77);
  ctx.fillStyle='#503727';ctx.fillRect(-53,-38,106,66);
  ctx.fillStyle='#dfc696';ctx.fillRect(-48,-34,96,57);
  inkOval(19,-14,10,10,'#ba5133');
  inkShape(ink,-48,18,-30,-13,-18,-3,-6,-24,27,11,48,-5,48,23,-48,23);
  for(const side of [-1,1]){
    ctx.save();ctx.translate(side*86,91);
    inkOval(0,20,24,10,'#16191d63');
    for(const x of [-16,11]){
      ctx.fillStyle='#623922';ctx.fillRect(x,-32,5,56);
    }
    ctx.fillStyle='#a26031';ctx.fillRect(-17,-30,34,19);
    ctx.fillStyle=accent;ctx.fillRect(-14,-26,28,3);
    inkShape('#553921',-20,1,20,1,23,14,-23,14);
    inkShape('#b87942',-19,-2,19,-2,22,8,-22,8);ctx.restore();
  }
  ctx.restore();
}
function hallWall(x,y,w,h){
  const wall={x:x+HALL_ORIGIN,y:y+HALL_ORIGIN,w,h,k:'sealwall',solidSeal:true,shape:'r',seed:.46};
  walls.push(wall);return wall;
}
function hallFrame(room,x,y){
  room.rx=x;room.ry=y;
  hallWall(-x-40,-y-40,2*x+80,40);hallWall(-x-40,y,2*x+80,40);
  hallWall(-x-40,-y,40,2*y);hallWall(x,-y,40,2*y);
}
function confineHall(e){
  const {rx,ry}=G.annex,k=HALL_ORIGIN;
  e.x=clamp(e.x,k-rx+e.r,k+rx-e.r);e.y=clamp(e.y,k-ry+e.r,k+ry-e.r);
}
function annexLabel(p){
  const room=G.annex,action=isTouch?'轻触':'按 E';
  if(p.latch)return latchInside(p)?action+' · 从内侧开闩':'门从里面闩住了';
  if(p.pad)return action+' · '+p.pad+' → '+(p.pad==='A'?'B':'A')+' 双向传送';
  if(p.portal)return action+' · 进入隐藏的封王殿';
  if(p.summon)return (huntLock(room.boss)||action+' · 召唤'+BOSSDEF[room.boss].name+' · 胜利或死亡解封');
  if(p.exit&&room.locked)return '殿门已封 · 击败首领解封';
  if(p.exit)return action+' · 返回'+(room.parent?'千扉宫':'遗迹');
  return action+' · 按下'+p.ch+'钮 · '+annexCount()+'/3';
}
// 先在相互分隔的厅室外铺设能走通的廊道，再给每厅留入口与内闩捷径。
// 只有新进入时抽取布局。箱子及机关沿用遗迹编号，反复出入不能刷新奖励。
function buildMaze(room,resume){
  const k=HALL_ORIGIN;
  room.seed=resume?.seed??Math.floor(Math.random()*4294967296);
  let state=room.seed>>>0;
  function pick(n){
    state=(Math.imul(1664525,state)+1013904223)>>>0;
    return Math.floor(n*state/4294967296);
  }
  function shuffle(list){
    for(let i=list.length-1;i>0;i--){
      const j=pick(i+1);[list[i],list[j]]=[list[j],list[i]];
    }
    return list;
  }
  const N=11+pick(3)*2,pitch=180+pick(4)*10,half=N*pitch/2,start=N*N-Math.ceil(N/2);
  const point=i=>({x:k-half+((i%N)+.5)*pitch,y:k-half+(Math.floor(i/N)+.5)*pitch});
  const adj=i=>[i-N,i+N,i-1,i+1].filter(j=>j>=0&&j<N*N&&Math.abs(i%N-j%N)<=1);
  const edge=(a,b)=>Math.min(a,b)*N*N+Math.max(a,b);
  Object.assign(room,{maze:true,name:'千扉宫',N,pitch,chambers:[],latches:[],pads:[]});
  room.explored=new Set((resume?.explored||[]).filter(i=>Number.isInteger(i)&&i>=0&&i<N*N));
  hallFrame(room,half,half);
  const halls=new Map(),paths=new Set(),shortcuts=new Map();
  const columns=N===11?2:3,rows=2+pick(2);
  for(let row=0;row<rows;row++)for(let col=0;col<columns;col++){
    const sector=(n,size)=>1+Math.floor(n*(N-1)/size);
    const left=sector(col,columns),top=sector(row,rows);
    const width=sector(col+1,columns)-left-1,height=sector(row+1,rows)-top-1;
    const w=2+pick(width-1),h=2+pick(height-1);
    const x=left+pick(width-w+1),y=top+pick(height-h+1);
    const hall={x:k-half+x*pitch,y:k-half+y*pitch,w:w*pitch,h:h*pitch,tiles:[]};
    room.chambers.push(hall);
    for(let u=x;u<x+w;u++)for(let v=y;v<y+h;v++){
      const i=u+N*v;halls.set(i,hall);hall.tiles.push(i);
    }
  }
  // 随机深搜只走走廊，少量回路给迷宫保留岔路。
  const stack=[start],visited=new Set(stack);
  while(stack.length){
    const i=stack.at(-1),choices=adj(i).filter(j=>!halls.has(j)&&!visited.has(j));
    if(!choices.length){stack.pop();continue}
    const j=choices[pick(choices.length)];
    paths.add(edge(i,j));visited.add(j);stack.push(j);
  }
  for(const hall of room.chambers){
    const sides=[];
    for(const i of hall.tiles)for(const j of adj(i)){
      if(halls.has(j))paths.add(edge(i,j));
      else sides.push([i,j]);
    }
    shuffle(sides);
    const [inside,outside]=sides.pop();
    paths.add(edge(inside,outside));
    const [i,j]=sides.find(([a,b])=>Math.abs(outside-b)>1&&inside!==a)||sides[0];
    shortcuts.set(edge(i,j),point(i));
  }
  // A 点与南门之间始终留一条通路，避免两者仅隔一墙却要绕完整座迷宫。
  const padA=start+(pick(2)?-1:1);
  paths.add(edge(start,padA));
  const ends=[],tiles=[];
  for(let i=0;i<N*N;i++){
    const a=point(i);
    for(const j of adj(i)){
      if(j<i||paths.has(edge(i,j)))continue;
      if(!halls.has(i)&&!halls.has(j)&&pick(13)===0){paths.add(edge(i,j));continue}
      const b=point(j),x=(a.x+b.x)/2,y=(a.y+b.y)/2,vertical=j===i+1;
      const wide=vertical?32:pitch+32,tall=vertical?pitch+32:32;
      const wall=hallWall(x-k-wide/2,y-k-tall/2,wide,tall);
      const inner=shortcuts.get(edge(i,j));
      if(inner){
        const door={x,y,nx:Math.sign(inner.x-x),ny:Math.sign(inner.y-y),wall,latch:true};
        wall.latch=door;room.latches.push(door);
      }
    }
    if(i!==start&&!halls.has(i))tiles.push(i);
  }
  const used=new Set([start]);
  const take=i=>{used.add(i);return point(i)};
  // 一端在入口附近，另一端放到北侧大厅，双向可用。
  const north=room.chambers[pick(columns)];
  room.pads=[{...take(padA),pad:'A',ch:'A'},
    {...take(north.tiles[pick(north.tiles.length)]),pad:'B',ch:'B'}];
  for(const h of shuffle(room.chambers)){
    const i=shuffle(h.tiles).find(i=>!used.has(i));
    ends.push(i);
  }
  const loose=shuffle(tiles.filter(i=>!used.has(i)));
  loose.sort((i,j)=>adj(i).filter(n=>paths.has(edge(i,n))).length-adj(j).filter(n=>paths.has(edge(j,n))).length);
  ends.push(...loose);
  const next=()=>take(ends.shift());
  room.exit={...point(start),exit:true,ch:'返'};
  room.buttons=[...'天地人'].map((ch,i)=>({...next(),id:room.key+i,ch}));
  if(room.seal.hiddenKing){
    room.gate={...next(),portal:true,ch:'战'};room.buttons.push(room.gate);
  }
  for(let i=0;i<12;i++){
    const ruinKey=room.key+':box'+i,saved=openedKeys[ruinKey];
    chests.push({...next(),ruinKey,rich:i<4,items:Array.isArray(saved)?saved:[],open:!!saved&&!saved.length});
  }
  for(let i=0;i<14;i++)room.traps.push({...next(),offset:i*.51});
  if(resume&&room.gate)return buildArena(room,resume);
  changeHallPosition(room.exit.x,room.exit.y-16);
  banner('千扉宫','M 查看已走过的路 · 青印 A / B 双向传送 · 金色一侧开闩');
}
function latchInside(door){
  return (P.x-door.x)*door.nx+(P.y-door.y)*door.ny>0;
}
function useLatch(room,door){
  if(!latchInside(door))return toast('门闩在内侧 · 绕路进入厅室');
  const index=walls.indexOf(door.wall);
  if(index<0)return;
  walls.splice(index,1);room.latches.splice(room.latches.indexOf(door),1);
  rebuildSolids();navUpdate(0);emitNoise(270,door);SFX.pick();toast('门闩已开 · 可双向通行');
}
function drawMazeFloor(room,theme){
  for(const hall of room.chambers){
    const x=hall.x-HALL_ORIGIN,y=hall.y-HALL_ORIGIN;
    ctx.fillStyle=theme[1];ctx.globalAlpha=.09;ctx.fillRect(x,y,hall.w,hall.h);
    ctx.globalAlpha=.47;ctx.strokeRect(x+28,y+28,hall.w-56,hall.h-56);
    ctx.strokeRect(x+35,y+35,hall.w-70,hall.h-70);
    ctx.save();ctx.translate(x+hall.w/2,y+hall.h/2);
    const r=Math.min(hall.w,hall.h)*.24;
    ctx.globalAlpha=.2;
    for(let i=0;i<8;i++){
      ctx.rotate(TAU/8);
      inkShape(theme[1],0,-r,12,-r*.5,0,-10,-12,-r*.5);
    }
    ctx.restore();
  }
}
function drawLatch(door){
  const {x,y,nx,ny}=door;
  ctx.save();ctx.translate(x,y-17);ctx.rotate(Math.atan2(ny,nx));
  ctx.fillStyle='#412f25';ctx.fillRect(-17,-54,34,108);
  ctx.fillStyle='#b06940';ctx.fillRect(-12,-50,24,100);
  ctx.fillStyle='#f8c865';ctx.fillRect(8,-44,5,88);
  inkShape('#ffdf8b',19,0,37,-13,30,0,37,13);
  inkOval(16,0,8,8,'#fff2aa');ctx.restore();
}
function buildArena(room,resume){
  const k=HALL_ORIGIN;
  if(room.maze){
    const parent=room;
    parent.walls=walls.splice(0);parent.chests=chests.splice(0);parent.drops=drops.splice(0);
    room=G.annex={parent,seal:parent.seal,x:parent.x,y:parent.y,buttons:[],traps:[],key:parent.key+':inner'};
    for(const list of [hazards,bullets,rings,bolts,slashes])list.length=0;
  }
  room.name='封王殿';room.boss=room.seal.boss||({surface:'mandrill',sky:'sunhart',cave:'clocklord',ash:'kiln',tide:'lotus'})[realmId];
  hallFrame(room,805,620);
  room.exit={x:k,y:k+538,exit:true,ch:'返'};
  room.won=!!bossDone[room.key+':won'];
  if(!room.won){
    room.buttons.push({x:k,y:k,summon:true,ch:'召'});
    const guards={surface:['boar','wolf','dog'],sky:['kite','crane','wisp'],cave:['needle','bat','geode'],ash:['wick','salamander','brassbug'],tide:['ray','jelly','coil']}[realmId];
    for(let i=0;i<9;i++){
      const a=i*TAU/9,d=room.key+':guard'+i;
      if(!bossDone[d])spawnEnemy(guards[i%3],k+Math.cos(a)*580,k+Math.sin(a)*393).guardKey=d;
    }
    if(resume)sealArena(room);
  }
  changeHallPosition(k,k+435);
  banner(room.name,room.won?'王座已空 · 南侧蓝印可离开':'中央召唤'+BOSSDEF[room.boss].name+' · 胜利或死亡解封');
}
function sealArena(room){
  room.locked=true;room.exit.ch='封';room.buttons=[];
  const e=spawnBoss(room.boss,HALL_ORIGIN,HALL_ORIGIN-312);
  e.sealedKing=true;e.hp=e.maxHp=Math.ceil(e.maxHp*1.2);
  banner('殿门已封','击败'+e.name+'，或死亡后回到出生点');saveNow();
}
function winArena(){
  const room=G.annex;
  if(!room?.locked)return;
  room.locked=false;room.won=true;room.exit.ch='返';bossDone[room.key+':won']=1;
  if(!room.parent){
    for(let i=0;i<3;i++)bossDone[room.seal.key+i]=1;
    room.seal.door.dead=true;
  }
  toast('殿门已开 · 拾取战利品后从南侧蓝印离开');
}
function arenaRecord(){
  const r=G.annex;
  return r?.locked?{key:r.seal.key,seed:r.parent?.seed,explored:r.parent?[...r.parent.explored]:undefined}:undefined;
}
function restoreArena(save){
  const seal=chests.find(c=>c.seal?.key===save.key)?.seal;
  if(seal?.boss||seal?.hiddenKing)enterAnnex(seal,save);
}
