Object.assign(WTYPE,{
  form:{name:'魄',dmg:1,len:1,cd:1},
  pick:{name:'镐',dmg:.84,len:1.03,cd:.92,arc:1.62},
  glaive:{name:'戟',dmg:1.33,len:1.45,cd:1.25,arc:2.76},
  bow:{name:'弩',dmg:1.52,len:.88,cd:1.17,arc:.24,ranged:true},
  tome:{name:'书',dmg:1.2,len:.69,cd:1.22,arc:.47,ranged:true,mana:14},
  blink:{name:'杖',dmg:0,len:.97,cd:2.2,arc:0,ranged:true,mana:26}
});
const ARMORY=[
 ['pick','凿山镐','镐','pick',0,{mu:2,shi:1},'破岩采矿，矿脉产量提高'],
 ['hatchet','松脂斧','斧','axe',0,{mu:2,shi:1},'砍伐树木与藤蔓'],
 ['woodbow','竹簧弩','弩','bow',4,{mu:6,cord:2,tong:3},'按住收束准线，满蓄力可贯穿四个目标'],
 ['volley','连星匣弩','匣','bow',10,{cog:5,tie:6,precision:1},'五度追踪，三箭齐发，同一目标受到递减伤害'],
 ['glacier','霜简','霜','tome',10,{shui:4,mo:4,silk:1},'消耗 14 法力，霜弹贯穿减速'],
 ['thunderbook','鸣雷录','雷','tome',10,{gem:1,cog:3,mo:5},'消耗 14 法力，闪电跃向附近目标'],
 ['moonfork','断潮戟','戟','glaive',10,{tie:6,teng:4,yin:3},'长柄横扫，回身补斩'],
 ['sandbook','流沙卷','沙','tome',4,{mo:3,teng:5,tong:3},'消耗 22 法力，在准星处卷起沙暴，持续牵引和减速。蓄力扩大范围并增伤'],
 ['cometbook','陨火经','陨','tome',10,{jin:4,mo:6,gem:1},'消耗 28 法力，在目标处落下火球，引燃范围内的敌人。蓄力扩大范围并增伤'],
 ['reedbow','穿芦弩','芦','bow',4,{tong:4,song:3,teng:4},'蓄满后射出贯穿六个目标的锯齿箭，造成 3 秒流血。'],
 ['hookaxe','牵山斧','牵','axe',4,{tie:5,mu:6,cord:2},'斧钩将敌人拉向自己并减速，连击可牵制远程敌人。'],
 ['tidespear','惊潮枪','惊','spear',10,{yin:5,shui:3,silk:1},'枪尖命中时，从敌人脚下激起一圈冰浪。'],
 ['springbook','回春录','春','tome',10,{cao:10,shui:4,gem:1},'消耗 32 法力，在准星处降下三轮灵雨，减速敌人。站在雨里每轮恢复 5 生命。'],
 ['cindermaul','熔星锤','熔','hammer',10,{jin:4,alloy:2,shi:9},'重击引燃目标，蓄力震裂地面。开凿岩石与玄铁锤同级。'],
 ['duskblade','暮雷剑','暮','blade',18,{alloy:3,yu:8,precision:2},'每刀首个目标为你恢复 4 法力，完整三叠斩的最后一击再引落雷。'],
 ['fold','折径杖','折','blink',18,{gem:2,precision:2,alloy:1},'消耗 26 法力，沿准星瞬移至可通行的位置，无伤害']
];
for(const [id,name,ch,wtype,level,cost,desc] of ARMORY){
  frontierItem(id,name,ch,{kind:'gear',slot:'blade',wtype,stats:{dmgMul:id==='duskblade'?1.92:level===10?1.53:1,back:wtype==='glaive'?1:0},desc},cost,level===0?'bag':level===4?'bench':'anvil');
}
frontierItem('precision','精密仪器','仪',{kind:'mat',desc:'精密机械掉落，也能在工作台组装。'},{cog:4,yin:2,tie:3},'bench');
frontierItem('plan','机巧残图','图',{kind:'use',desc:'研读增加 3 点智慧。遗迹、机械兽和图师处可得。'});
frontierItem('catcher','引魄铃','铃',{kind:'gear',slot:'relic',stats:{mana:8},desc:'法力 +8。佩戴时击杀妖物才有机会获得化形魄。'},{mo:3,gu:5,tong:2},'bench');
frontierItem('echoeye','照壁镜','镜',{kind:'gear',slot:'relic',stats:{wallSight:1},desc:'装备时能看穿墙壁，无法穿过实体墙。'},{yu:3,yin:3,gem:1},'bench');
frontierItem('sight_scroll','洞明符','明',{kind:'use',desc:'施法后 25 秒内看穿墙壁，可隔墙瞄准落点。'},{mo:1,cao:2},'bag');
frontierItem('flask','蓝露饮','露',{kind:'use',desc:'恢复 55 点法力。'},{cao:2,shui:1},'bag');
frontierItem('bomb','破阵罐','爆',{kind:'use',desc:'朝准星投掷，爆破岩壁和敌人，无法炸开封门。'},{shi:3,song:1,mo:1},'bench');
for(const [id,name,ch,mat] of [['ash','烬火门','焚','tong'],['tide','听潮门','溟','teng']]){
  const key='portal_'+id;
  frontierItem(key,name,ch,{kind:'build',desc:'在刃山建造，按 E 前往'+REALMS[id].name+'。'}, {brick:4,cog:2,mo:4,[mat]:5},'bench');
  BUILDS[key]={name,ch,size:68,portal:id};
}
const COMPANIONS={
  mothcall:['月绢蝶','蝶','多宝出售','观赏 · 绕身翻飞，拖出月光','#bbacff'],
  kitcall:['墨团猫','猫','多宝出售','观赏 · 跟随脚步，摇动尾巴','#6c8399'],
  sparkcall:['赤尾雀','雀','牧人处','战斗 · 连射三枚火羽，引燃敌人','#f08448'],
  lynxcall:['霜耳猞猁','猞','牧人处','战斗 · 扑咬并冻结普通敌人','#92dce6'],
  magpiecall:['拾宝鹊','鹊','工作台制作','采集 · 飞去拾取视野内的普通掉落物','#7fa5df',{mu:4,cord:2,cog:2}],
  packcall:['背篓狸','狸','工作台制作','收纳 · 自动捡取材料，存入独立的六格背篓','#daa261',{teng:8,cord:3,gu:4}],
  foxcall:['踏雪狐','狐','遗迹宝箱','追咬近敌，裂爪减速','#ef9c60'],
  birdcall:['青翎','羽','多宝出售','在身边飞翔，远距离发射风刃','#80dbc3'],
  botcall:['星轮蜂','蜂','工作台组装','机械连射，能够穿透敌人','#edc075',{precision:1,cog:5,tong:4}],
  stagcall:['云角鹿','鹿','遗迹宝箱或牧人处','坐骑 · 移速 +32%，奔跑时撞击近敌','#dcbb84'],
  steedcall:['铁蹄驹','驹','锻器台组装','坐骑 · 移速 +42%，自动发射贯穿弹','#82c6e0',{precision:3,cog:8,alloy:2}]
};
for(const [id,[name,ch,source,desc,,cost]] of Object.entries(COMPANIONS)){
  frontierItem(id,name+'契',ch,{kind:'gear',slot:'pet',stats:{},desc:source+' · '+desc},cost,id==='steedcall'?'anvil':'bench');
}
SLOTNAME.pet='宠';SLOTFULL.pet='宠物';
frontierItem('mazeMap','千扉图','迷',{kind:'use',secretTp:true,vault:'千扉宫',desc:'抵达本境一座未开箱的迷宫南门。'},{plank:3,mo:3,tong:4},'bench');
frontierItem('courtMap','封王图','殿',{kind:'use',secretTp:true,vault:'封王殿',desc:'寻访封王殿，殿内召唤首领后胜利或死亡才能离开。'},{plank:3,mo:3,tie:4},'bench');
function techCost(r){
  if(r.trace)return 0;
  if(ITEMS[r.out]?.owner)return 6;
  if(r.out==='mazeMap'||r.out==='courtMap')return 4;
  const arm=ARMORY.find(row=>row[0]===r.out);
  if(arm)return arm[4];
  if(['sword_tong','axe1','hammer1','spear1'].includes(r.out))return 0;
  if(['blade1','catcher','bomb','precision','cog'].includes(r.out))return 4;
  if(['blade2','sword_han','sword_mo'].includes(r.out))return 10;
  if(['blade3','sword_yu'].includes(r.out))return 18;
  if(r.out==='steedcall'||r.out?.startsWith('relicMyth_'))return 18;
  if(BUILDS[r.out]?.portal||r.out==='botcall')return 10;
  if(r.where==='anvil')return 10;
  if(r.where==='bench'&&ITEMS[r.out]?.kind==='gear')return 4;
  return 0;
}
function wisdom(){
  return (META.research||0)+(heroTrait()?.mind||0);
}
function kit(){return [META.equip.blade||null,...META.reserve]}
function handName(id){return ITEMS[id]?.name||'本命刀'}
function switchHand(i){
  if(G.state==='playing'&&activeForm()&&[0,1,2].includes(i)){
    changeForm(null);
    if(!i){toast('恢复人形 · '+handName(META.equip.blade));return}
  }
  if(![1,2].includes(i)||G.state==='playing'&&(P.swing||P.dashT>0))return;
  const id=META.reserve[i-1];
  eqSel=null;
  META.reserve[i-1]=META.equip.blade||null;META.equip.blade=id;
  input.mouseDown=input.attack=false;P.focus=null;P.swingCd=Math.max(.16,P.swingCd||0);
  afterEquip();toast('换用 · '+handName(id));
}
function stowWeapon(id,i){
  if(![1,2].includes(i)||ITEMS[id]?.slot!=='blade'||!bagTake(id,1))return;
  const prior=META.reserve[i-1];
  if(prior&&!bagAdd(prior,1)){bagAdd(id,1);return bagNote('行囊满了，无法换下备武')}
  META.reserve[i-1]=id;afterEquip();
}
function weaponWheel(show){
  if(show&&G.state==='playing'){
    if(P.swing||P.dashT>0){toast('收招后再切换');return}
    G.state='wheel';cancelHand();input.attack=input.mouseDown=false;
    $('armWheel').innerHTML=kit().map((id,i)=>'<button data-hand="'+i+'"><span>'+itemArt(id||'starter')+'</span>'+handName(id)+'<small>'+(activeForm()?'还原人形 '+(i+1):i?'切换 '+(i+1):'当前 · 关闭')+'</small></button>').join('');
    $('armWheel').hidden=false;
  }else if(G.state==='wheel'){
    $('armWheel').hidden=true;G.state='playing';
  }
}
function workTool(material){
  if(['meteorite','tie','tong','shi','jin','yu','yin','han','shui','mo','brick'].includes(material))return '岩';
  if(['mu','song','teng'].includes(material))return '木';
  return '';
}
function toolRate(kind){
  const wt=G.mods.wtype;
  if(!kind)return 1;
  if(kind==='岩'&&['hammer','pick'].includes(wt)||kind==='木'&&wt==='axe')return 2;
  if(G.t>=(G.toolTip||0)){G.toolTip=G.t+18;toast(kind==='岩'?'岩石坚硬 · 按 R 换镐或锤':'砍伐缓慢 · 按 R 换斧')}
  return .12;
}
function resetArmory(){
  clearArts();G.powerReady=G.frostReady=G.moonReady=0;G.escorts=[];P.stepLeft=0;G.visionUntil=0;G.shells=[];P.formMotion=null;
  P.mp=G.mods.maxMp;P.focus=null;P.recovery=0;G.companion=null;G.bombs=[];
  $('armWheel').hidden=true;
}
function shotSpread(focus){
  return (1-clamp(focus/1.05,0,1))*.21+.006;
}
function drawAimLines(){
  if(GROUND_ARTS[META.equip.blade]||!['bow','tome'].includes(G.mods.wtype)||(!input.hasMouse&&P.focus==null))return;
  const z=sceneZoom(),x=W/2+(P.x-cam.x-W/2)*z;
  const y=H/2+((P.y-cam.y-H/2)*PITCH-ATTACK_HEIGHT)*z;
  const span=shotSpread(P.focus||0),length=(G.mods.wtype==='bow'?1016:652)*z;
  ctx.save();ctx.translate(x,y);ctx.beginPath();
  for(const sign of [-1,1]){
    const a=P.aim+sign*span,dx=Math.cos(a),dy=Math.sin(a)*PITCH;
    ctx.moveTo(24*dx,24*dy);ctx.lineTo(length*dx,length*dy);
  }
  ctx.lineWidth=2.6;ctx.strokeStyle='#07152480';ctx.stroke();
  ctx.lineWidth=1;ctx.strokeStyle=span<.026?'#8dffda':'#fff0bdde';ctx.stroke();ctx.restore();
}
function shootHand(){
  if(activeForm())return;
  const m=G.mods,t=m.wtype,def=WTYPE[t],id=META.equip.blade;
  const focus=P.focus||0;
  P.focus=null;
  if(!def.ranged||G.state!=='playing'||P.swingCd>0||P.swing||P.dashT>0)return;
  if(GROUND_ARTS[id])return castField(id,focus);
  if(def.mana>P.mp){toast('法力不足 · 蓝露饮可补充');return}
  if(t==='blink'){
    const target=terrainPoint(input.mx,input.my);
    const dist=input.hasMouse?clamp(hyp(target.x-P.x,target.y-P.y),24,298):250;
    let travelled=0;
    for(let i=0;i<dist;i+=5){
      const dx=Math.cos(P.aim)*5,dy=Math.sin(P.aim)*5;
      if(hitWall(P.x+dx,P.y+dy,P.r)||groundZ(P.x+dx,P.y+dy)-groundZ(P.x,P.y)>3.4)break;
      P.x+=dx;P.y+=dy;travelled+=5;
    }
    if(!travelled)return;
    P.invuln=Math.max(.28,P.invuln);spawnBolt({x:P.x-travelled*Math.cos(P.aim),y:P.y-travelled*Math.sin(P.aim)},P,.25);
  }else{
    const bow=t==='bow',triple=id==='volley',barbed=id==='reedbow'&&focus>=1.04,spread=shotSpread(focus);
    const spacing=triple?spread*.6:0;
    const base=P.aim+rand(-spread+spacing,spread-spacing),volley=new Map();
    for(const i of triple?[-1,0,1]:[0]){
      const a=base+i*spacing;
      fireProjectile(P,a,bow?635:408,{gearShot:t,r:bow?5:11,life:1.6,dmg:m.dmg*(triple?1.12:bow?1.8:2.45),
        hit:new Set(),barbed,pierce:barbed?6:triple?1:bow?(focus>=1.04?4:2):3,volley,homing:triple?3:0,arrowAim:triple?a:undefined,
        starShot:id==='starbow'&&focus>=1.04,chainShot:id==='thunderbook',soulEffect:barbed?'bleed':id==='glacier'?'slow':null},16);
    }
  }
  emitNoise(t==='bow'?315:425);
  P.mp-=def.mana||0;P.recovery=.8;P.swingCd=m.swingCd;P.swings++;
  if(t!=='blink')triggerHandRelics(G.mods);
  SFX.swing();
}
function tickHand(dt,want){
  P.recovery=Math.max(0,(P.recovery||0)-dt);
  if(!P.recovery)P.mp=Math.min(G.mods.maxMp,(P.mp??G.mods.maxMp)+dt*8);
  const id=activeForm();
  if(id)return tickForm(dt,id,want);
  if(P.combo)return tickCombo(dt);
  if(chargeArt()){
    if(want)holdStrike(dt);else releaseStrike();
    return;
  }
  if(!WTYPE[G.mods.wtype].ranged){
    P.focus=null;
    if(want&&P.swingCd<=0&&P.swing===null)startSwing(1);
  }else if(want)P.focus=Math.min(1.05,(P.focus||0)+dt*(1+(G.mods.focus||0))*(wearing('lens')?1.35:1));
  else if(P.focus!=null)shootHand();
}
function tossBomb(){
  const a=P.aim;
  (G.bombs??=[]).push({x:P.x,y:P.y,vx:Math.cos(a)*270,vy:Math.sin(a)*270,life:.94});
}
function tickBombs(dt){
  for(const b of G.bombs||[]){
    if((b.life-=dt)>.35&&!hitWall(b.x+b.vx*dt,b.y+b.vy*dt,6)){b.x+=b.vx*dt;b.y+=b.vy*dt}
    if(b.life>0)continue;
    emitNoise(780,b);
    for(const e of enemies)if(!e.dead&&hyp(e.x-b.x,e.y-b.y)<119+e.r)hitEnemy(e,82,{quiet:true});
    for(const w of walls.slice())if(!w.solidSeal&&obHit(w,b.x,b.y,116))hurtObstacle(w,190,b.x,b.y,false);
    rings.push({x:b.x,y:b.y,r:25,maxR:120,max:.35,life:.35,dmg:0,hit:new Set()});
    G.shake=9;SFX.wave();
  }
  G.bombs=(G.bombs||[]).filter(b=>b.life>0);
}
function drawBombs(){
  for(const b of G.bombs||[]){
    if(!canSee(b.x,b.y))continue;
    ctx.save();ctx.translate(b.x,b.y-groundZ(b.x,b.y));
    inkOval(0,0,116,116,'#b73a1c3a');inkOval(0,-28*Math.sin(Math.PI*b.life),12,13,'#332534');
    inkOval(6,-28*Math.sin(Math.PI*b.life)-9,5,5,'#ffb453');ctx.restore();
  }
}
function rotateHands(forward){
  if(activeForm())return;
  if(G.state!=='playing'||P.swing||P.dashT>0)return;
  switchHand(forward?1:2);META.reserve.reverse();saveMeta();
}
function inSight(e){
  const dx=e.x-P.x,dy=(e.y-P.y-groundZ(e.x,e.y)+groundZ(P.x,P.y))*PITCH;
  return Math.abs(normAng(Math.atan2(dy,dx)-Math.atan2(Math.sin(P.aim)*PITCH,Math.cos(P.aim))))<=Math.PI*2/9;
}
function drawSight(){
  const z=sceneZoom(),x=W/2+(P.x-cam.x-W/2)*z;
  const y=H/2+((P.y-cam.y-H/2)*PITCH-ATTACK_HEIGHT)*z;
  const a=Math.atan2(Math.sin(P.aim)*PITCH,Math.cos(P.aim)),r=hyp(W,H);
  ctx.save();ctx.translate(x,y);
  // 以视线为中心平滑衰减，保留 80 度的识破范围。
  const cone=ctx.createConicGradient?.(a+Math.PI,0,0);
  if(cone){
    for(const [offset,tint] of [[0,'#0816273d'],[.34,'#08162737'],[.39,'#08162716'],[.43,'#fff1a610'],
        [.5,'#fff1a619'],[.57,'#fff1a610'],[.61,'#08162716'],[.66,'#08162737'],[1,'#0816273d']])cone.addColorStop(offset,tint);
    ctx.fillStyle=cone;ctx.fillRect(-x,-y,W,H);
  }else{
    ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,r,a+Math.PI*2/9,a+TAU-Math.PI*2/9);
    ctx.fillStyle='#08162738';ctx.fill();
  }
  ctx.restore();
}
function drawReticle(){
  if(!input.hasMouse)return;
  const focus=(P.focus||0)/1.05,r=P.focus==null?12:9+16*(1-focus);
  ctx.save();ctx.translate(input.mx,input.my);
  for(const [col,width] of [['#172733',4.6],['#ffefbb',2]]){
    ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.strokeStyle=col;ctx.lineWidth=width;ctx.stroke();
    for(let i=0;i<4;i++){
      ctx.rotate(Math.PI/2);ctx.beginPath();ctx.moveTo(0,r-5);ctx.lineTo(0,r+8);ctx.stroke();
    }
  }
  if(focus){
    ctx.strokeStyle='#55f2db';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,r+4,-Math.PI/2,TAU*focus-Math.PI/2);ctx.stroke();
  }
  inkOval(0,0,3,3,'#ef492a');ctx.restore();
}
function drawHandShot(b){
  ctx.save();ctx.translate(b.x,b.y);ctx.rotate(Math.atan2(b.vy,b.vx));
  if(b.gearShot==='bow'){
    inkShape('#1b2934',-20,-2,6,-2,6,-6,15,0,6,6,6,2,-20,2);
    inkShape('#ffeeb1',-20,-1,9,-1,9,-3,14,0,9,3,-20,1);
    inkShape('#d95133',-9,0,-24,5,-19,0,-24,-5);
    if(b.barbed)for(let j=0;j<3;j++)inkShape('#ee8557',12-j*5,0,3-j*5,-6,5-j*5,0,3-j*5,6);
  }else{
    const c=b.chainShot?'#f2c374':'#77ede5';
    bloom(0,0,23,c);inkShape(c,-22,0,-5,-9,9,0,-5,9);inkOval(0,0,5,5,'#fff9d5');
  }
  ctx.restore();
}
function drawOddWeapon(t,L,id){
  if(!['bow','tome','blink','pick','glaive'].includes(t))return false;
  const dark='#22303c',gold='#efbc66',edge='#d8efea';
  if(t==='tome'){
    const c=GROUND_ARTS[id]?.color||(id==='glacier'?'#398990':'#94452f');
    inkShape(dark,6,-20,40,-18,37,18,4,17);
    for(const side of [-1,1]){
      inkShape(c,7,0,11,side*18,38,side*16,36,0);
      inkShape('#f9df9e',10,0,14,side*15,35,side*12,33,0);
      inkShape(c,15,side*7,23,side*3,31,side*7,24,side*10);
    }
    bloom(26,0,17,GROUND_ARTS[id]?.color||(id==='glacier'?'#72f5fa':gold));
  }else{
    inkShape(dark,-8,-4,L,-3,L,4,-8,4);inkShape('#b87240',-8,-2,L,0,-8,2);
    ctx.save();ctx.translate(L*.77,0);
    if(t==='bow'){
      for(const s of [-1,1]){
        inkShape(dark,-7,0,-2,s*19,-20,s*31,-9,s*29,5,s*16,6,0);
        inkShape(gold,0,0,1,s*15,-14,s*28,5,s*16);
        inkShape(edge,-16,s*30,-L*.52-(P.focus||0)*4,0,-L*.52-1,0);
      }
      inkShape(edge,-15,-1,12,-1,12,-4,22,0,12,4,12,1,-15,1);
    }else if(t==='pick'){
      inkShape(dark,-14,-26,6,-10,8,9,-11,26,-1,7,-2,-8);
      inkShape(edge,-13,-25,4,-10,6,6,-1,-6);
    }else if(t==='glaive'){
      inkShape(edge,-5,-4,L*.28,0,-5,4,10,16,-18,11,-21,0);
      inkShape('#b5342b',-15,0,-30,16,-26,5,-42,4);
    }else{
      inkShape(gold,0,0,13,-16,26,0,13,16);inkOval(13,0,8,9,'#784aba');bloom(13,0,19,'#bf94ff');
    }
    ctx.restore();
  }
  return true;
}
