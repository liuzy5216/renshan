// 遗迹沿用每层山图的事件记录。已经探索过的旧山块保留原墙体布局及箱子位置。
const SEAL_CODES=['日月星','日星月','月日星','月星日','星日月','星月日'];
function planHall(c,r){
  const key=c.cx+','+c.cy;
  if((visitedKeys[key]||openedKeys[key])&&!bossDone[key+':hall'])return;
  c.grand=true;
  // 祭坛留在开放院落，避免主线献祭被宝库机关阻断。
  c.vault=r(620)<.42||r(620)>=.64;
}
// 先用和地形生成相同的种子查找入口，不渲染整圈山块，也不把未去过的地方记入地图。
const VAULT_LOCKS=['','','','斩野猪','破狼王','携玉髓','灭枢主','斩花母','入地宫','入地宫'];
function vaultLock(x,y){
  const key=x+','+y;
  const count=visitedKeys[key]&&!bossDone[key+':newlock']?6:VAULT_LOCKS.length;
  return bossDone[key+':sigil0']?'':VAULT_LOCKS[Math.floor(crand(x,y,712)*count)];
}
function sealReady(lock){
  if(lock==='斩野猪')return (codex().hunts.boar?.kills||0)>0;
  if(lock==='破狼王')return bossKilledCount('wolfking')>0;
  if(lock==='灭枢主')return bossKilledCount('clocklord')>0;
  if(lock==='斩花母')return bossKilledCount('lotus')>0;
  if(lock==='携玉髓')return bagCount('gem')>0;
  return false;
}
function vaultLanding(want=''){
  const cx=Math.floor(P.x/CHUNK),cy=Math.floor(P.y/CHUNK);
  for(let ring=1;ring<=18;ring++){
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
  seal.traps=[-1,1].map((side,i)=>({x:mx+side*R.w*.15,y:R.y+R.h*.74,offset:r(713)*3.6+i*1.8}));
  c.chest.seal=seal;
  c.chest.y=R.y+R.h*.235;
  if(c.lair){c.lair.x=mx;c.lair.y=R.y+R.h*.81}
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
  if(seal.lock){seal.plates.push({x:mx,y:R.y+R.h*.66,ch:seal.lock==='入地宫'?'下':'验'});return}
  for(const [i,ch] of [...'日月星'].entries()){
    seal.plates.push({x:mx+(i-1)*R.w*.29,y:R.y+R.h*.72,ch});
  }
}
function sealHint(seal){
  if(seal.lock==='入地宫')return '入地宫 · 寻找三枚机关钮';
  if(seal.lock)return ({灭枢主:'击败千机枢主',斩花母:'击败镜湖花母'}[seal.lock]||seal.lock)+' · '+(sealReady(seal.lock)?'已满足，可开门':'条件未满足');
  return seal.order.split('').join(' → ')+'　'+sealStage(seal)+'/3';
}
function activatePlate(seal,plate){
  if(G.state!=='playing'||!seal.plates.includes(plate)||hyp(P.x-plate.x,P.y-plate.y)>=62)return;
  let stage=sealStage(seal);
  if(stage===3)return;
  if(seal.lock==='入地宫')return enterAnnex(seal);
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
function enterAnnex(seal){
  if(G.annex||G.state!=='playing')return;
  if(enemies.some(e=>e.type==='boss'&&!e.dead))return toast('首领在场，无法进入地宫');
  const k=HALL_ORIGIN;
  const room=G.annex={seal,key:seal.key+':btn',x:P.x,y:P.y,paused:[],traps:[],buttons:[]};
  for(const list of [enemies,drops,reviveQ,hazards,bullets,rings,bolts,slashes]){
    room.paused.push([list,list.splice(0)]);
  }
  for(const list of [walls,nodes,pits,chests,lairs,altars,realmPassages])list.length=0;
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
  P.x=x;P.y=y;P.vx=P.vy=P.dashT=P.ultT=P.echoPending=0;
  P.swing=P.dashHits=P.focus=G.companion=G.skyStrike=null;
  P.invuln=1.2;G.bombs=[];input.mouseDown=input.attack=false;
  if(G.annex)rebuildSolids();else syncWorld(true);
  updateCam(1);saveNow();
}
function annexCount(){
  return G.annex.buttons.filter(p=>bossDone[p.id]).length;
}
function annexTarget(){
  const room=G.annex;
  const o=[...room.buttons,room.exit].find(p=>!bossDone[p.id]&&hyp(p.x-P.x,p.y-P.y)<66);
  return o?{kind:'annex',o}:null;
}
function activateAnnex(t){
  if(G.state!=='playing'||!t||annexTarget()?.o!==t.o)return;
  const room=G.annex;
  if(t.o.exit){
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
  ctx.fillStyle='#273d47';ctx.fillRect(k-400,k-335,800,670);
  for(const p of room.buttons){
    ctx.strokeStyle=bossDone[p.id]?'#5ebaa1':'#60594a';ctx.lineWidth=4;
    ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x,k+181);ctx.lineTo(k,k+181);ctx.stroke();
  }
  if(annexCount()<3)for(const t of room.traps)drawTrap(t);
  for(const p of [...room.buttons,room.exit]){
    const c=bossDone[p.id]?'#75ebca':p.exit?'#89d1ff':'#ffcf80';
    ctx.save();uprightAt(p.x,p.y);bloom(0,0,80,c);
    inkOval(0,4,33,20,'#0c1f26');inkOval(0,0,31,18,c);inkOval(0,0,28,16,'#18373c');
    ctx.fillStyle=c;ctx.textAlign='center';ctx.font='bold 20px serif';ctx.fillText(p.ch,0,6);ctx.restore();
  }
}
function annexMap(big){
  const k=HALL_ORIGIN,s=big?Math.min(W-30,H-130,620):Math.min(W*.23,150);
  ctx.save();ctx.translate(big?W/2:W-15-s/2,big?H/2:118+s/2);ctx.scale(s/930,s/930);
  ctx.fillStyle='#10212af2';ctx.fillRect(-465,-401,930,802);
  ctx.fillStyle='#ac9b77';for(const w of walls)ctx.fillRect(w.x-k,w.y-k,w.w,w.h);
  for(const p of [...G.annex.buttons,G.annex.exit])inkOval(p.x-k,p.y-k,26,26,p.exit?'#78caff':bossDone[p.id]?'#6ae7bb':'#ffb64b');
  inkOval(P.x-k,P.y-k,23,23,'#fff');ctx.restore();
  if(big){ctx.save();ctx.fillStyle='#fff';ctx.font='16px serif';ctx.textAlign='center';ctx.fillText('三才地宫 · '+annexCount()+'/3 · 南侧蓝印返回',W/2,H/2-s*.46);ctx.restore()}
}
