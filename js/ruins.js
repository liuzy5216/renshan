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
  return bossDone[key+':sigil0']&&!bossDone[key+':sigil:btn0']?'':VAULT_LOCKS[Math.floor(crand(x,y,712)*count)];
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
  if(['入地宫','封王殿','千扉宫'].includes(seal.lock))return buildWalkIn(c,seal,r);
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
  if(seal.lock){seal.plates.push({x:mx,y:R.y+R.h*.66,ch:'验'});return}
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
  if(groundZ(plate.x,plate.y)-groundZ(P.x,P.y)>6)return;
  if(seal.inline)return activateWalkIn(seal,plate);
  if(stage===3)return;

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
  if(w.partition){
    ctx.fillStyle='#162630';ctx.fillRect(x,y-16,width,h+16);
    ctx.fillStyle=w.gate?'#923d32':'#486162';ctx.fillRect(x,y-17,width,h);
    ctx.fillStyle=w.gate?'#ffae61':'#92b5a7';ctx.fillRect(x,y-18,width,2);
    if(w.latch)drawLatch(w.latch);
    return;
  }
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
  if(step===3&&!s.inline)return;
  if(step<3)for(const trap of s.traps)if(canSee(trap.x,trap.y))drawTrap(trap);
  for(const p of s.plates){
    if(s.inline&&(p.latch||!canSee(p.x,p.y)||p.summon&&(s.arena.won||G.arena)))continue;
    const on=s.inline?p.pad||bossDone[p.id]:s.lock?step===3||sealReady(s.lock):s.order.slice(0,step).includes(p.ch);
    const color=p.summon?'#ff8761':on?'#92ffdc':'#ffcf80';
    ctx.save();uprightAt(p.x,p.y-groundZ(p.x,p.y));
    if(s.inline)ctx.scale(.72,.72);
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
  for(const {seal} of chests){
    if(!seal||sealStage(seal)===3)continue;
    for(const t of seal.traps){
      if(trapPhase(t)===2&&hyp(P.x-t.x,P.y-t.y)<(t.radius||39)&&clearSight(P.x,P.y,t.x,t.y)){
        hurtPlayer(G.mods.trapWard?12:24,t.x,t.y);
      }
    }
  }
}
function drawTrap(t){
  const phase=trapPhase(t);
  ctx.save();ctx.translate(t.x,t.y-groundZ(t.x,t.y));
  if(t.radius)ctx.scale(t.radius/39,t.radius/39);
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
function drawLatch(door){
  const {x,y,nx,ny}=door;
  ctx.save();ctx.translate(x,y-17);ctx.scale(.54,.54);ctx.rotate(Math.atan2(ny,nx));
  ctx.fillStyle='#412f25';ctx.fillRect(-17,-54,34,108);
  ctx.fillStyle='#b06940';ctx.fillRect(-12,-50,24,100);
  ctx.fillStyle='#f8c865';ctx.fillRect(8,-44,5,88);
  inkShape('#ffdf8b',19,0,37,-13,30,0,37,13);
  inkOval(16,0,8,8,'#fff2aa');ctx.restore();
}

// 大遗迹与周围地形共用同一批墙、宝箱和坐标。布局由山图种子决定。
function buildWalkIn(c,s,r){
  const R=c.ruinRect,x=R.x+20,y=R.y+20,w=R.w-40,h=R.h-40;
  s.inline=true;s.traps=[];s.buttons=[];
  s.entry={x:x+w/2,y:y+h-32};
  delete c.lair;delete c.chest.lair;
  for(const n of c.nodes)if(ptInRect(n.x,n.y,R,0))n.dead=true;
  function wall(x,y,w,h){
    const block={x,y,w,h,k:'sealwall',shape:'r',solidSeal:true,partition:true,idx:c.walls.length,
      cx:c.cx,cy:c.cy,hp:1,maxHp:1,seed:r(715)};
    c.walls.push(block);return block;
  }
  function arena(rect,gate){
    const key=s.key+':btn'+(s.hiddenKing?':inner':'');
    const boss=s.boss||({surface:'mandrill',sky:'sunhart',cave:'clocklord',ash:'kiln',tide:'lotus'})[realmId];
    gate.dead=gate.gate=true;
    const summon={x:rect.x+rect.w/2,y:rect.y+rect.h/2,summon:true,ch:'召'};
    s.arena={key,sealKey:s.key,rect,gate,boss,summon,hidden:s.hiddenKing,won:!!bossDone[key+':won']};
    s.plates.push(summon);
  }
  if(s.boss){
    arena({x,y,w,h},wall(x+w/2-56,y+h,112,20));
    c.chest.y=y+55;return;
  }
  let next;
  if(s.lock==='入地宫'){
    for(const i of [1,2])wall(x+w*i/3-7,y,14,h*.74);
    const order=[0,1,2];if(r(804)<.5)order.reverse();
    next=()=>({x:x+w*(order.shift()+.5)/3,y:y+80});
    c.chest.y=y+h*.80;
    for(let i=0;i<6;i++)s.traps.push({x:x+w*((i%3)+.5)/3,y:y+h*(i<3?.36:.62),offset:i*.72});
  }else{
    // 先打通厅室，再用随机生成树接通余下的廊道。所有门闩都只是捷径。
    const N=9,pitch=w/N,cells=Array.from({length:N*N},(_,i)=>i),parent=cells.slice();
    const tile=i=>({x:x+(i%N+.5)*pitch,y:y+(Math.floor(i/N)+.5)*pitch});
    const owner=Array(N*N).fill(0),edges=[];
    let salt=900;
    function shuffle(a){
      for(let i=a.length-1;i>0;i--){
        const j=Math.floor(r(salt++)*(i+1));[a[i],a[j]]=[a[j],a[i]];
      }
      return a;
    }
    function room(id,col,row,size){
      for(let i=0;i<size;i++)for(let j=0;j<size;j++)owner[(row+i)*N+col+j]=id;
    }
    room(1,0,0,s.hiddenKing?5:3);room(2,6,0,3);room(3,1,6,2);room(4,6,5,2);
    const king=i=>s.hiddenKing&&owner[i]===1;
    const root=i=>parent[i]===i?i:parent[i]=root(parent[i]);
    function join(i,j){
      const a=root(i),b=root(j);
      if(a===b)return false;
      parent[a]=b;return true;
    }
    for(const i of cells)for(const j of [i+1,i+N]){
      if(j>=cells.length||j===i+1&&j%N===0)continue;
      if(owner[i]&&owner[i]===owner[j]||i===75&&j===76)join(i,j);
      else edges.push([i,j]);
    }
    s.latches=[];const latched=new Set();
    for(const [i,j] of shuffle(edges)){
      const royal=king(i)!==king(j),passage=royal&&i===38&&j===47;
      if(passage||!royal&&join(i,j))continue;
      const a=tile(i),b=tile(j),mx=(a.x+b.x)/2,my=(a.y+b.y)/2;
      const side=j===i+1,dx=side?5:pitch/2+5,dy=side?pitch/2+5:5;
      const block=wall(mx-dx,my-dy,2*dx,2*dy);
      const id=owner[i]||owner[j];
      if(!royal&&id&&!latched.has(id)){
        latched.add(id);
        const dir=owner[i]?-1:1,nx=side?dir:0,ny=side?0:dir;
        const key=s.key+':latch'+id;
        if(bossDone[key]){block.dead=true;continue}
        const latch=block.latch={x:mx,y:my,nx,ny};
        s.latches.push(latch);
        for(const face of [-1,1])s.plates.push({x:mx+nx*face*19,y:my+ny*face*19,latch,id:key,wall:block});
      }
    }
    if(s.hiddenKing)arena({x,y,w:5*pitch,h:5*pitch},wall(x+2*pitch,y+5*pitch-5,pitch,10));
    const pool=shuffle(cells.filter(i=>!king(i)&&i!==75&&i!==76));
    next=()=>tile(pool.pop());
    const north=pool.splice(pool.findIndex(i=>i<N*2),1)[0];
    s.pads=[{...tile(75),pad:'A',ch:'A'},{...tile(north),pad:'B',ch:'B'}];
    s.plates.push(...s.pads);
    Object.assign(c.chest,next(),{compact:true});
    c.extraChests=Array.from({length:12},(_,i)=>{
      const ruinKey=s.key+':btn:box'+i,saved=openedKeys[ruinKey];
      return {...next(),ruinKey,compact:true,region:s.biome,rich:i<4,items:Array.isArray(saved)?saved:[],open:!!saved&&!saved.length};
    });
    for(let i=0;i<10;i++)s.traps.push({...next(),radius:27,offset:i*.51});
  }
  s.buttons=[...'天地人'].map((ch,i)=>({...next(),id:s.key+':btn'+i,ch}));
  s.plates.push(...s.buttons);
}
function litButtons(s){return s.buttons.filter(p=>bossDone[p.id]).length}
function latchInside(d){return (P.x-d.x)*d.nx+(P.y-d.y)*d.ny>0}
function walkInLabel(s,p){
  const action=isTouch?'轻触':'按 E';
  if(p.summon)return action+' · 召唤'+BOSSDEF[s.arena.boss].name+' · 胜利或死亡解封';
  if(p.pad)return action+' · 青印 '+p.pad+' → '+(p.pad==='A'?'B':'A');
  if(p.latch)return latchInside(p.latch)?action+' · 开闩':'门闩在另一侧';
  return action+' · 点亮「'+p.ch+'」 · '+litButtons(s)+'/3';
}
function setSealWall(w,closed){
  w.dead=!closed;
  const index=walls.indexOf(w);
  if(index>=0&&!closed)walls.splice(index,1);
  if(index<0&&closed)walls.push(w);
  rebuildSolids();navUpdate(0);
}
function activateWalkIn(s,p){
  if(G.arena||p.id&&bossDone[p.id]||!clearSight(P.x,P.y,p.x,p.y))return;
  if(p.latch){
    if(!latchInside(p.latch))return toast('从厅内开闩');
    setSealWall(p.wall,false);bossDone[p.id]=1;
    emitNoise(270,p);SFX.pick();toast('门闩已开 · 可双向通行');
  }else if(p.pad){
    if(s.padUntil>G.t)return;
    const dest=s.pads.find(q=>q!==p);s.padUntil=G.t+.6;
    P.x=dest.x;P.y=dest.y;P.vx=P.vy=P.dashT=0;
    recordSteps();updateCam(1);navUpdate(0);SFX.wave();toast(p.pad+' → '+dest.pad);
  }else if(p.summon){
    if(s.arena.won)return;
    const lock=huntLock(s.arena.boss);
    if(lock||bossBusy())return toast(lock||'请先结束当前首领战');
    sealArena(s.arena);
  }else{
    bossDone[p.id]=1;SFX.pick();
    if(litButtons(s)===3){
      for(let i=0;i<3;i++)bossDone[s.key+i]=1;
      banner('三才归位','机关停转 · 宝箱已解封');
    }else toast('点亮'+p.ch+'钮 · '+litButtons(s)+'/3');
  }
  saveNow();
}
function tickWalkIn(){
  for(const {seal} of chests){
    const a=seal?.arena;
    if(!a||a.won||!ptInRect(P.x,P.y,a.rect,0))continue;
    const guards={surface:['boar','wolf','dog'],sky:['kite','crane','wisp'],cave:['needle','bat','geode'],ash:['wick','salamander','brassbug'],tide:['ray','jelly','coil']}[realmId];
    for(let i=0;i<9;i++){
      const t=i*TAU/9,key=a.key+':guard'+i;
      if(bossDone[key]||enemies.some(e=>e.guardKey===key))continue;
      spawnEnemy(guards[i%3],a.summon.x+Math.cos(t)*a.rect.w*.34,a.summon.y+Math.sin(t)*a.rect.h*.34).guardKey=key;
    }
  }
}
function confineArena(e){
  const {x,y,w,h}=G.arena.rect,r=e.r+6;
  e.x=clamp(e.x,x+r,x+w-r);e.y=clamp(e.y,y+r,y+h-r);
}
function sealArena(a){
  G.arena=a;setSealWall(a.gate,true);confineArena(P);tickWalkIn();
  const e=spawnBoss(a.boss,a.summon.x,a.summon.y-a.rect.h*.25);
  e.sealedKing=true;e.hp=e.maxHp=Math.ceil(e.maxHp*1.2);
  banner('殿门已封','击败'+e.name+'，或死亡后回到出生点');
}
function unsealArena(){
  setSealWall(G.arena.gate,false);G.arena=null;
}
function winArena(){
  const a=G.arena;
  if(!a)return;
  a.won=true;bossDone[a.key+':won']=1;
  if(!a.hidden)for(let i=0;i<3;i++)bossDone[a.sealKey+i]=1;
  unsealArena();toast('殿门已开 · 可直接离开');
}
function arenaRecord(){return G.arena?{key:G.arena.sealKey}:undefined}
function restoreArena(save){
  const a=chests.find(c=>c.seal?.key===save.key)?.seal.arena;
  if(!a||a.won)return;
  if(!ptInRect(P.x,P.y,a.rect,0)){P.x=a.summon.x;P.y=a.summon.y}
  sealArena(a);
}
