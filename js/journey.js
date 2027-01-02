// 从契约召唤一只随从。移动、冷却与战斗目标仅存在于当前场景。
function isMount(id){return id==='stagcall'||id==='steedcall'}
function renderPets(){
  const cargo=META.pack||[];
  $('petPane').innerHTML=packMenu(cargo)+'<p class="lvl-pts">一份契约召唤一位同伴 · 坐骑会自动骑乘</p>'+Object.entries(COMPANIONS).map(([id,[name,ch,source,desc]])=>{
    const active=META.equip.pet===id;
    return '<button class="frow" data-contract="'+(active?'':id)+'" '+(!active&&!bagCount(id)?'disabled':'')+'>'+itemArt(id)+'<span class="fmeta"><b>'+name+'</b><small class="fdesc">'+desc+' · '+source+'</small></span><span>'+(active?'收回':bagCount(id)?'召唤':'未获得')+'</span></button>';
  }).join('');
}
function tickCompanion(dt){
  const id=META.equip.pet;
  if(!COMPANIONS[id]){G.companion=null;return}
  if(G.companion?.id!==id)G.companion={id,x:P.x,y:P.y,cd:.25,mount:isMount(id)};
  const p=G.companion;
  if(['packcall','magpiecall','mothcall','kitcall'].includes(id))return tickHelperPet(p,dt);
  const foe=nearestEnemyTo(P.x,P.y,380);
  const bite=id==='foxcall'||id==='lynxcall',dart=id==='botcall',stag=id==='stagcall';
  const target=bite&&foe?foe:{x:P.x+46*Math.cos(G.t*1.8),y:P.y+43*Math.sin(G.t*1.8)};
  p.x=p.mount?P.x:lerp(p.x,target.x,Math.min(1,dt*8));
  p.y=p.mount?P.y:lerp(p.y,target.y,Math.min(1,dt*8));
  if((p.cd-=dt)>0||!foe)return;
  const d=hyp(foe.x-p.x,foe.y-p.y);
  const power=(9+plState().lv*.8)*(1+.25*G.mods.tame)*(wearing('bamboo')?1.35:1);
  if(id==='sparkcall'){
    for(const a of [-.15,0,.15])fireProjectile(p,shotAngle(p,foe)+a,390,{r:5,gearShot:'orb',life:1.1,dmg:power*.58,soulEffect:'burn',hit:new Set(),pierce:1},7);
  }else if(stag||bite){
    if(d>foe.r+(stag?47:26)||stag&&hyp(P.vx,P.vy)<50)return;
    hitEnemy(foe,power*(stag?2.6:1.6),{quiet:true,angle:shotAngle(p,foe)});
    foe.slowT=Math.max(foe.slowT,.6);
    if(id==='lynxcall'&&foe.type!=='boss')foe.frozen=.42;
  }else{
    fireProjectile(p,shotAngle(p,foe),432,{r:6,gearShot:dart?'bow':'orb',life:1.25,dmg:power*(dart?.8:1.4),
      hit:new Set(),pierce:dart||p.mount?2:1},7);
  }
  if(Math.random()<.15*G.mods.spirit_sync)soulShots(G.mods.dmg,1,0,.72);
  p.cd=(id==='lynxcall'?1.65:dart?.53:1.04)*(1-.15*G.mods.bond);
}
function drawCompanion(p){
  const [name,,source,,tint]=COMPANIONS[p.id];
  const ground=['foxcall','lynxcall','kitcall','packcall'].includes(p.id);
  ctx.save();uprightAt(p.x,p.y,(ground?10:37)+Math.sin(G.t*6)*3);
  ctx.scale(.94,.94);
  if(ground){
    if(p.id==='packcall'){
      inkShape('#774727',-21,-8,-23,-24,3,-23,0,-5);
      for(let y=-22;y<-9;y+=5)inkShape('#ffcf72',-23,y,3,y+1,2,y+3,-23,y+2);
    }
    if(p.id==='kitcall'||p.id==='lynxcall'){
      inkOval(-15,-4,8,8,tint);
      inkShape(tint,-18,-1,-30,-9,-32,-19+Math.sin(G.t*4)*5,-27,-13,-15,-8);
    }else{
    inkShape(tint,-6,2,-21,-4,-26,-16,-10,-11,5,0);
    inkShape('#fff8df',-26,-16,-14,-12,-20,-8);
    }
    inkShape(tint,-12,-15,-3,-9,10,-15,12,2,0,9,-11,3);
    inkShape('#fff8df',-11,1,0,4,12,0,0,10);
  }else{
    for(const s of [-1,1]){
      const y=Math.sin(G.t*24)*9-6;
      if(p.id==='mothcall'){inkOval(15*s,6,8,7,tint);inkOval(24*s,10+y,2,2,'#fff4ca')}
      if(p.id==='magpiecall')inkShape('#222f4c',s*3,4,s*10,23,s*2,18);
      inkShape(tint,s*4,0,s*24,y-10,s*20,y+1,s*3,6);
      inkShape('#fff6ca',s*8,0,s*21,y-5,s*12,3);
    }
    inkOval(0,0,11,10,'#1e333b');inkOval(0,-2,9,8,tint);
    inkShape('#b5622d',-3,3,4,3,0,9);
  }
  for(const s of [-1,1])inkOval(s*5,-2,1.8,2.2,'#152636');
  ctx.restore();
}
function drawMount(p,face,step){
  const c=COMPANIONS[p.id][4],dark='#233342';
  ctx.save();ctx.scale(face,1);
  for(const s of [-1,1])for(const j of [-1,1]){
    const x=s*13+j*4,y=j*s*Math.sin(G.t*14)*8*step;
    inkShape(dark,x-3,-16,x+3,-14,x+y+3,2,x+y-2,2);
  }
  inkOval(0,-16,24,10,dark);inkOval(-1,-18,22,9,c);
  inkShape(c,8,-18,17,-38,29,-40,38,-27,32,-24,23,-27,21,-12);
  inkShape(dark,18,-39,12,-46,21,-41,27,-47,27,-40);
  if(p.id==='stagcall')for(const x of [18,26])inkShape('#ffe094',x,-37,x-8,-56,x-4,-52,x,-47,x+4,-53,x+1,-41);
  inkOval(27,-34,2,2,dark);ctx.restore();
}
function drawForm(id){
  const boss=BOSSDEF[id],r=boss?.r||ETYPES[id]?.r||17;
  const move=P.formMotion;
  const pulse=move?Math.sin(move.age/move.duration*Math.PI):0;
  const kick=move?(FORM_ATTACKS[id].reach?11:-7)*pulse:0;
  ctx.save();ctx.translate(kick*Math.cos(P.aim),-19+kick*Math.sin(P.aim)*PITCH-4*pulse);
  const scale=(boss?30:22)/r;ctx.scale(scale,scale);
  drawMonster({x:0,y:0,face:P.aim,type:boss?'boss':id,bk:boss?id:null,r,t:G.t,appear:1,mode:P.dashT?'dash':'walk',seed:.5},ctx);
  ctx.restore();
}
function trySoulDrop(e,id){
  if(!ACCESSORY_SLOTS.some(s=>META.equip[s]==='catcher'))return;
  const item='spirit_'+id,book=codex();
  if(soulHunt(id).earned||book.pending[item]||Math.random()>=(BOSSDEF[id] ? .14 : .04))return;
  dropTrophy(e,item);book.unread=id;
}
function ownSoul(id){
  const book=codex();
  soulHunt(id).earned=true;book.unread=id;delete book.pending['spirit_'+id];
  banner('获得化形魄 · '+SOULS[id].name,'按 B 装备化形，怒气满按 Q 施放'+SOULS[id].skill);
  metaDirty=true;return true;
}

BUILDS.lodge={name:'松梁小筑',size:122,r:116,heal:5,ch:'舍'};
const TOWNSFOLK=[
  {id:'builder',name:'筑师·鲁七',ch:'工',role:'山居木匠',ox:-185,oy:82,col:'#995c39',
    greet:'「斧子伐木，镐子凿岩。备好材料，我就在山口旁替你起座能休养的屋子。」',
    trades:[{id:'build_lodge',name:'建造松梁小筑',ch:'舍',desc:'在山口附近自动选址。靠近每秒恢复 5 点生命。',cost:{mu:16,shi:12,teng:6}}]},
  {id:'scribe',name:'图师·墨衡',ch:'图',role:'藏图人',ox:-208,oy:-177,col:'#44568b',
    greet:'「见过机关的活络劲儿，就能看懂我这卷图了。」',
    trades:[{id:'learn_map',name:'机巧残图',ch:'图',out:'plan',cost:{mo:3,cog:2},desc:'在行囊研读，智慧 +3'},
      {id:'buy_catcher',name:'引魄铃',ch:'铃',out:'catcher',cost:{gem:1,cog:3,gu:4},desc:'装备后斩妖才有机会掉化形魄'}]},
  {id:'keeper',name:'牧人·铃音',ch:'牧',role:'驯兽师',ox:216,oy:-180,col:'#487d5a',
    greet:'「鹿能驮你走远路，狐狸替你拦敌。契约收进宠物栏就能同行。」',
    trades:[...['sparkcall','lynxcall'].map(id=>({id,out:id,ch:ITEMS[id].ch,name:ITEMS[id].name,cost:{gu:10,cao:8,teng:4},desc:ITEMS[id].desc})),{id:'deer',ch:'鹿',name:'云角鹿契',out:'stagcall',cost:{cao:15,teng:8,gu:12},desc:'自动骑乘，移动速度提升 32%'},
      {id:'foxpet',ch:'狐',name:'踏雪狐契',out:'foxcall',cost:{gu:9,cao:6},desc:'追咬和减速'}]},
  {id:'engineer',name:'机师·公输翎',ch:'机',role:'机关师',ox:211,oy:149,col:'#896445',
    greet:'「余下的齿轮不要卖。配上精密仪器，能做帮手和脚力。」',
    trades:[{id:'parts',ch:'仪',name:'精密仪器',out:'precision',cost:{cog:5,tie:4},desc:'星轮蜂和铁蹄驹的核心'},
      {id:'powder',ch:'爆',name:'破阵罐 ×3',out:'bomb',n:3,cost:{song:2,cog:2},desc:'投向准星，炸碎一般岩壁'}]}
];
for(const n of TOWNSFOLK)realmNpcs.push({...n,x:0,y:0});
for(const [id,price] of [['kitcall',24],['mothcall',32],['birdcall',88],['plan',54],['flask',12],['bomb',18]]){
  const {name,desc,ch}=ITEMS[id];merchant.trades.push({id:'buy_'+id,name,desc,ch,out:id,n:1,price});
}
function orderLodge(cost){
  if(realmId!=='surface'||G.arena||curNpc?.id!=='builder'||G.state!=='npc')return false;
  if(builds.some(b=>b.type==='lodge')){toast('松梁小筑已经落成');return false}
  for(let r=278;r<=566;r+=48)for(let j=0;j<24;j++){
    const a=2.84+j*TAU/24,x=Math.round(START.x+r*Math.cos(a)),y=Math.round(START.y+r*Math.sin(a));
    if(!buildOkAt('lodge',x,y)||builds.some(b=>hyp(b.x-x,b.y-y)<130)||nodes.some(b=>hyp(b.x-x,b.y-y)<91)||
      chests.some(b=>hyp(b.x-x,b.y-y)<240)||realmNpcs.some(b=>hyp(START.x+b.ox-x,START.y+b.oy-y)<115))continue;
    if(!stockHas(cost))return false;
    stockPay(cost);
    builds.push({x,y,type:'lodge',t:0,cd:0,fire:0,warm:0});rebuildSolids();
    closeNpcModal();saveNow();renderBag();
    banner('松梁小筑落成',huntBearing({x,y})+' · 靠近休养');return true;
  }
  toast('山口附近没有空地，未扣材料');return false;
}
function drawLodge(b){
  ctx.save();uprightAt(b.x,b.y);
  inkOval(0,0,84,24,'#101c2870');
  inkShape('#462d25',-66,-56,66,-56,66,0,0,9,-66,0);
  inkShape('#ddbf88',-61,-54,61,-54,61,-2,-61,-2);
  for(const s of [-1,1]){
    ctx.fillStyle='#734433';ctx.fillRect(s*40-14,-44,28,30);
    ctx.fillStyle='#ffdc91';for(let j=0;j<3;j++)ctx.fillRect(s*40-11+j*8,-41,6,23);
    bloom(s*40,-26,32,'#ffbf52');
  }
  inkShape('#522c27',-16,3,-16,-48,16,-48,16,3);
  for(const y of [-5,0,5])inkShape('#203742',-84,-55+y,-46,-91+y,48,-91+y,84,-55+y,0,-51+y);
  for(let i=-7;i<=7;i++){
    inkShape('#4c7076',i*10,-54,i*6,-87,i*6+4,-87,i*10+4,-54);
  }
  inkShape('#18262b',-87,-54,0,-49,87,-54,81,-47,0,-41,-81,-47);
  ctx.textAlign='center';ctx.fillStyle='#ffedc6';ctx.font='bold 14px serif';ctx.fillText('松梁小筑',0,-64);
  ctx.restore();
}
function drawPortal(b){
  const c=b.type==='portal_tide'?'#6deafa':'#ff8957';
  ctx.save();uprightAt(b.x,b.y);bloom(0,-32,62,c);
  inkOval(0,-34,31,44,'#172838');
  for(let i=0;i<3;i++){
    ctx.beginPath();ctx.ellipse(0,-34,20+i*5,32+i*6,0,G.t+i*2,G.t+i*2+4.9);
    ctx.strokeStyle=i===1?'#ecd39d':c;ctx.lineWidth=3;ctx.stroke();
  }
  ctx.restore();
}

// 化形以物种为单位定义普通攻击。招式共用命中、元素和首领弹道，不经过兵器出手流程。
function activeForm(){
  const id=META.codex?.equipped;
  return id&&META.codex.hunts?.[id]?.earned&&FORM_ATTACKS[id]?id:null;
}
function changeForm(id){
  if(id&&(!FORM_ATTACKS[id]||!soulHunt(id).earned))return;
  cancelHand();G.power=null;codex().equipped=id||null;
  P.focus=P.swing=P.formMotion=null;
  P.ultT=P.echoPending=0;P.swingCd=Math.max(.12,P.swingCd||0);
  slashes.length=0;input.mouseDown=input.attack=false;
  computeMods();P.maxHp=G.mods.maxHp;P.hp=Math.min(P.hp,P.maxHp);
  syncHUD();saveMeta();
}
function claw(name,cd,reach,fx,travel=0){
  return {name,cd,reach,fx,travel};
}
function salvo(name,cd,count,spread,col,fx,speed=400,size=7,pierce=1){
  return {name,cd,count,spread,col,fx,speed,size,pierce};
}
const FORM_ATTACKS={
  dog:claw('撕咬',.34,76,'push'),fox:claw('掠爪',.39,70,'bleed',28),
  wolf:claw('扑咬',.55,85,'bleed',63),boar:claw('獠牙冲撞',.78,68,'push',145),
  ink:salvo('墨滴',.37,1,0,'eldritch'),charger:claw('破阵冲撞',.81,74,'push',166),
  spitter:salvo('吐墨',.51,1,0,'eldritch',null,360,10),
  splitter:salvo('裂墨',.53,3,.26,'eldritch'),mini:claw('弹跳撞击',.31,60,'push',25),
  deepone:claw('潮爪',.52,103,'slow'),color:salvo('异彩',.54,3,.27,'charm','hunt',305),
  tentacle:salvo('触手喷吐',.38,1,0,'eldritch','pull',350,8),
  rakshasa:claw('突袭',.56,94,'burn',96),garuda:salvo('三翎',.54,3,.2,'gold',null,510,5),
  asura:salvo('四方业火',.6,4,Math.PI/2,'ember','burn'),
  minotaur:claw('蛮牛冲顶',.87,89,'push',174),medusa:salvo('石化毒珠',.56,1,0,'poison','slow'),
  cyclops:salvo('掷石',.75,1,0,'gold','push',315,13,2),
  anubis:salvo('金砂穿刺',.47,1,0,'gold',null,539,6,3),scarab:claw('甲壳撞击',.55,88,'push',55),
  berserker:claw('狂烈爪击',.3,98,'bleed'),valkyrie:claw('翼突',.56,118,'push',76),
  xingtian:claw('盾震',.72,114,'push'),nine_fox:salvo('狐火扇',.68,5,.22,'charm','hunt',307),
  bat:claw('汲血扑咬',.58,68,'drain',85),geode:salvo('晶甲裂片',.7,6,TAU/6,'frost','slow',296,6),
  crane:salvo('三重纸羽',.5,3,.22,'gold',null,478,5),kite:salvo('破风羽',.6,3,.4,'gold','push'),
  wick:salvo('双焰',.54,2,.27,'ember','burn'),salamander:salvo('吐火',.54,4,.17,'ember','burn',295),
  ray:salvo('寒潮',.47,1,0,'water','slow',355,10,2),jelly:salvo('追潮',.67,2,.7,'water','hunt',282),
  moth:salvo('月粉',.49,1,0,'charm','slow',308,10),thorn:salvo('八方刺',.78,8,TAU/8,'poison','venom',310,5),
  driller:claw('钻岩',.76,85,'push',124),mortar:{name:'定点轰击',cd:1.03,shell:true},
  prism:salvo('五棱折光',.72,5,.22,'eldritch','slow'),harvester:salvo('刃轮旋切',.84,9,TAU/9,'water','bleed',325,6),
  brassbug:claw('螯轮冲击',.65,81,'push',113),needle:salvo('蜂针三连',.45,3,.135,'gold',null,515,5),
  coil:salvo('双轨寒磁',.66,2,.38,'frost','slow',411,10,2),mender:salvo('织补丝',.52,1,0,'poison','slow'),
  briar:salvo('飞棘',.67,5,.46,'poison','venom',341,6),wisp:salvo('游火',.69,3,.6,'eldritch','hunt',294),
  wolfking:claw('狼王扑杀',.53,114,'bleed',83),giant:claw('巨拳裂地',.76,154,'push'),
  mandrill:claw('山魈飞扑',.65,114,'push',106),
  stonebell:salvo('钟鸣',.77,8,TAU/8,'gold','push'),stormbird:salvo('雷羽',.49,3,.25,'gold',null,480),
  jiao:salvo('潮息',.62,3,.24,'water','slow'),sunhart:salvo('日轮',.65,5,.22,'gold','burn'),
  bloodbat:salvo('血翼',.55,3,.34,'charm','bleed'),lotus:salvo('回旋镜瓣',.59,5,.21,'charm','slow'),
  flame:salvo('炎息',.54,5,.19,'ember','burn'),frost:salvo('冰棱',.58,3,.23,'frost','slow',454,8,2),
  kiln:salvo('炉渣爆射',.79,6,.19,'ember','burn',318,11),
  whale:salvo('巨浪',.75,5,.24,'water','push',361,12,2),
  clocklord:salvo('交错棘轮',.64,6,TAU/6,'gold',null,390,9,2),
  asura_king:salvo('六臂火轮',.68,6,.24,'ember','burn'),
  jormungandr:salvo('环世毒息',.59,3,.24,'poison','venom',441,9,3),
  cthulhu:salvo('深空灵弹',.64,5,.2,'eldritch','pull',382,9,2)
};
function tickForm(dt,id,want){
  P.focus=null;
  const a=FORM_ATTACKS[id],m=P.formMotion;
  if(m){
    m.age+=dt;
    if(m.id!==id||m.age>=m.duration)P.formMotion=null;
    if(m.id===id&&m.travel>0){
      const step=Math.min(m.travel,dt*a.travel/.16);
      m.travel-=step;
      for(let i=0;i<step;i+=6){
        const d=Math.min(6,step-i),dx=d*Math.cos(m.angle),dy=d*Math.sin(m.angle);
        if(hitWall(P.x+dx,P.y+dy,P.r)||groundZ(P.x+dx,P.y+dy)-groundZ(P.x,P.y)>d*.68){m.travel=0;break}
        P.x+=dx;P.y+=dy;
      }
      hitFormArc(m,a);
    }
  }
  if(!want||P.swingCd>0||P.dashT>0||P.ultT>0)return;
  const angle=P.aim, boss=BOSSDEF[id];
  const power=G.mods.dmg*(boss?1.63+.14*boss.tier:1.41+ETYPES[id].tier*.11);
  const native=(boss||ETYPES[id]).dmg*(boss?1+.075*bossPressure():1.36*(1+Math.min(12,G.threat)*.04)*(1+.07*bossPressure()));
  const damage=Math.max(power*a.cd*2.45,native*1.2/(a.count>1&&a.count*a.spread<TAU-.01?.69:1));
  const motion=P.formMotion={id,angle,age:0,duration:Math.min(a.cd,.28),travel:a.travel,damage,hits:new Set()};
  emitNoise(435);P.swings++;P.swingCd=a.cd*clamp(G.mods.swingCd/.44,.6,1.3);
  if(a.reach){
    hitFormArc(motion,a);
    if(a.travel)soulGuard(.14);
    SFX.swing();
  }else if(a.shell){
    const q=terrainPoint(input.mx,input.my);
    const range=input.hasMouse?clamp(hyp(q.x-P.x,q.y-P.y),40,445):208;
    G.shells.push({x:P.x+range*Math.cos(angle),y:P.y+range*Math.sin(angle),life:.42,damage:damage*1.25});
    SFX.wave();
  }else{
    const volley=new Map();
    const ring=a.count*a.spread>=TAU-.01;
    for(let i=0;i<a.count;i++){
      const heading=angle+(ring?i:i-(a.count-1)/2)*a.spread;
      const shot={form:id,foe:false,col:a.col,dmg:damage*(ring?1:a.count>1?.69:1),
        r:a.size,life:ring?1:1.45,hit:new Set(),pierce:a.pierce,volley,soulEffect:a.fx,homing:a.fx==='hunt'?2.5:0};
      if(boss)Object.assign(shot,{bossId:id,age:0,heading,speed:a.speed});
      fireProjectile(P,heading,a.speed,shot,16);
    }
    SFX.swing();
  }
}
function hitFormArc(m,a){
  for(const e of enemies){
    if(e.dead||m.hits.has(e.id)||hyp(e.x-P.x,e.y-P.y)>a.reach+e.r)continue;
    if(hyp(e.x-P.x,e.y-P.y)>e.r+P.r&&Math.abs(normAng(shotAngle(P,e)-m.angle))>1.12)continue;
    m.hits.add(e.id);hitEnemy(e,m.damage,{angle:m.angle,quiet:true});
    if(a.fx==='drain'){if(m.hits.size===1)soulHeal(2)}
    else applySoulEffect(e,a.fx);
  }
  if(m.id==='driller'||m.id==='brassbug'||m.id==='giant'){
    const w=walls.find(w=>!m.hits.has(w)&&obHit(w,P.x+Math.cos(m.angle)*49,P.y+Math.sin(m.angle)*49,34));
    if(w){m.hits.add(w);hurtObstacle(w,m.id==='driller'?195:92,w.x,w.y,false)}
  }
}
function updateShells(dt){
  const list=G.shells||[];
  for(let i=list.length-1;i>=0;i--){
    const s=list[i];
    if((s.life-=dt)>0)continue;
    list.splice(i,1);emitNoise(620,s);soulBlast(s.damage,86,1,'push',s.x,s.y);G.shake=6;SFX.wave();
  }
}
function drawFormEffects(){
  for(const s of G.shells||[]){
    if(!canSee(s.x,s.y))continue;
    ctx.save();ctx.translate(s.x,s.y-groundZ(s.x,s.y));
    inkOval(0,0,86,86,'#e1803a60');
    ctx.strokeStyle='#ffd984';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,86*(1-s.life/.42),0,TAU);ctx.stroke();
    inkOval(0,-s.life*456,11,13,'#fff4b7');ctx.restore();
  }
  const m=P.formMotion;
  if(!m||!FORM_ATTACKS[m.id].reach)return;
  const f=m.age/m.duration,l=FORM_ATTACKS[m.id].reach;
  ctx.save();ctx.translate(P.x,P.y-groundZ(P.x,P.y)-17);ctx.rotate(m.angle);
  ctx.globalAlpha=1-f;
  for(const side of [-1,0,1]){
    const y=side*14;inkShape('#ffdfa1',l*.36,y-9,l*.80,y-6,l*(.85+f*.29),y+6,l*.7,y);
  }
  ctx.restore();
}

// 背篓与角色绑定。收回宠物后可以取出旧物，只有召唤时才收集新材料。
function packMenu(cargo){
  if(!cargo.length&&META.equip.pet!=='packcall')return '';
  return '<section class="pet-pack"><b>背篓狸 · '+cargo.length+' / 6</b><small>点击物品取出整组</small><div>'+
    cargo.map((s,i)=>'<button type="button" data-cargo="'+i+'">'+itemArt(s.id)+ITEMS[s.id].name+' ×'+s.n+'</button>').join('')+'</div></section>';
}
function unpackPet(i){
  const s=META.pack?.[i];
  if(!s)return;
  if(!bagAdd(s.id,s.n))return toast('行囊满了，物品仍在背篓中');
  META.pack.splice(i,1);saveMeta();renderBag();renderMats();syncHUD();
}
function tickHelperPet(p,dt){
  const pack=p.id==='packcall',loot=pack||p.id==='magpiecall';
  const cargo=META.pack??=[];
  let target=null,near=pack?310:450;
  if(loot)for(const d of drops){
    const item=ITEMS[d.type],r=hyp(P.x-d.x,P.y-d.y);
    if(r>near||d.trophy||d.pickupDelay>0||!item||item.soulId||!clearSight(P.x,P.y,d.x,d.y))continue;
    if(pack?(item.kind!=='mat'||cargo.length>=6&&!cargo.some(s=>s.id===d.type)):
      (!bagCount(d.type)&&META.bag.length>=bagCap()))continue;
    target=d;near=r;
  }
  const a=G.t*2.5,x=target?.x??(P.x+(p.id==='mothcall'?Math.cos(a)*55:-39)),y=target?.y??(P.y+15+Math.sin(a)*17);
  const k=Math.min(1,dt*(loot?9:5));
  p.x=lerp(p.x,x,k);p.y=lerp(p.y,y,k);
  if(!target||hyp(target.x-p.x,target.y-p.y)>26)return;
  if(pack){
    const s=cargo.find(s=>s.id===target.type);
    if(s)s.n+=target.n;else cargo.push({id:target.type,n:target.n});
    G.matsGained+=target.n;metaDirty=true;
  }else if(!matAdd(target.type,target.n))return;
  drops.splice(drops.indexOf(target),1);
  SFX.pick();toast((pack?'背篓':'拾宝鹊')+' · '+ITEMS[target.type].name+' ×'+target.n);
}
