// 机关兽与荒野生物。专属妖材、栖息地、招式与图鉴共用这些定义。
const OUTLAND={
  driller:['穿岩铠','钻芯','贯山','#eb8652',54,76,20,13,1,'cog',p=>soulLunge(p,235,2.9,'push',true),'凿开岩壁，撞击沿途目标'],
  mortar:['重炮龟','火控盘','焚壳','#e27848',64,57,24,16,2,'precision',p=>{soulBlast(p,220,2.7,'burn');soulGuard(.7)},'燃烧周围敌人并护体'],
  prism:['棱镜鸢','透镜','折光','#ab99f2',32,129,17,12,1,'precision',p=>soulShots(p,7,.17,1.55,'slow',2),'散射七枚减速棱光'],
  harvester:['收割机','刃轮','回旋镰','#8dc7c2',48,108,19,14,1,'cog',p=>soulShots(p,10,TAU/10,1.6,'bleed',2),'环形发射割裂飞刃'],
  brassbug:['铜甲螯','螯轮','锯轮冲锋','#f4aa55',36,84,17,10,0,'cog',p=>soulLunge(p,190,2.4,'push',true),'冲锋破障，击退沿途敌人'],
  needle:['蜂弩机','蜂针','连珠弩','#ffdd78',25,117,14,9,0,'cog',p=>soulShots(p,5,.12,1.3,null,3),'射出五枚贯穿针'],
  coil:['磁轨哨兵','磁轨环','极磁','#64f8ff',44,83,20,14,1,'cog',p=>{soulBlast(p,260,2,'pull');soulGuard(.7)},'牵引四周敌人，短暂护身'],
  mender:['织补蛛','纺芯','补天丝','#80f4ad',33,100,15,9,1,'cog',p=>{soulHeal(25);soulBlast(p,155,1,'slow')},'回复 25 生命，减速近敌'],
  briar:['刺尾貂','棘尾','蒺藜散','#cbdb69',29,128,14,12,0,'teng',p=>soulShots(p,8,TAU/8,1.15,'venom'),'八面散射毒刺'],
  wisp:['雾灯灵','雾珠','引灯','#cab0ff',24,110,13,11,0,'shui',p=>soulShots(p,4,.4,1.7,'hunt'),'四团游火追击'],
  clocklord:['千机枢主','天衡轴','天衡阵','#ffc466',0,0,0,0,0,'cog',p=>{soulShots(p,12,TAU/12,1.8,null,3);soulGuard(1)},'十二轮刃穿透，护体一秒'],
  lotus:['镜湖花母','镜心莲','返照','#ff98c5',0,0,0,0,0,'gem',p=>{soulBlast(p,300,2.6,'drain');soulShots(p,6,.27,1.3,'slow')},'汲取生命并散射霜瓣']
};
const MACHINES=['brassbug','needle','coil','mender','driller','mortar','prism','harvester'];
const CARRIED={needle:'woodbow',driller:'pick',harvester:'moonfork',prism:'glacier',mortar:'bomb',brassbug:'hatchet'};
for(const [id,[,,,color,hp,speed,r,dmg,tier,mat]] of Object.entries(OUTLAND)){
  TROPHY_YIELDS[id]=[mat,2];
  if(hp){ETYPES[id]={hp,speed,r,dmg,tier,xp:4+tier*2};BEASTCOL[id]=color}
}
for(const [key,b] of Object.entries(BIOMES)){
  const land=b.realm||'surface';
  if(land==='cave'||land==='ash'||key==='waste')b.foes.push(...MACHINES);
  if(land==='sky')b.foes.push('needle','coil');
  if(land==='surface'||land==='tide')b.foes.push('briar','wisp');
}
Object.assign(BOSSDEF,{
  clocklord:{name:'千机枢主',tier:3,hp:940,speed:48,r:42,dmg:24,xp:112,look:'clocklord',col:'#99602f'},
  lotus:{name:'镜湖花母',tier:2,hp:610,speed:68,r:34,dmg:19,xp:76,look:'lotus',col:'#842b60'}
});
Object.assign(BOSS_SHOTS,{
  clocklord:{name:'棘轮',color:'#68ebfc',turn:t=>-.62*Math.sin(t*2.4),speed:t=>.52+Math.min(t,1)},
  lotus:{name:'镜瓣',color:'#ff98c5',turn:t=>.52*Math.sin(t*5),speed:t=>1-.32*Math.cos(t*6)}
});
Object.assign(BOSS_MATERIALS,{clocklord:{gem:3,cog:8,han:4},lotus:{gem:2,shui:5,teng:6}});
BOSS_WEAPONS.clocklord=bossWeapon('天衡破军锤','衡','hammer','#ffc466',{dmgMul:2.12,lenAdd:22,chain:2,shock:1},'震地引雷');
BOSS_WEAPONS.lotus=bossWeapon('镜湖双锋','镜','blade','#ff98c5',{dmgMul:1.6,lenAdd:18,back:1,freeze:1},'回身斩与霜冻');
HUNTS[1].ids.push('lotus');HUNTS[2].ids.push('clocklord');
ENCOUNTERS.clocklord={realm:'cave',token:'token_clock',tip:'避开交替转动的齿轮射线，趁枢心回收时近身。'};
ENCOUNTERS.lotus={realm:'tide',token:'token_lotus',tip:'镜瓣沿弧线返回，向花阵侧面闪避。'};
function frontierItem(id,name,ch,props,cost,where='anvil'){
  ITEMS[id]={name,ch,...props};MATCH[id]=ch;
  if(cost)RECIPES.push({id,out:id,ch,name,cost,where,grp:props.summon?'召唤':where==='bench'?'机巧加工':'山海锻造'});
}
frontierItem('cog','齿轮','齿',{kind:'mat',desc:'机械怪掉落。也可用铜铁在工作台制作。'},{tong:3,tie:2},'bench');
frontierItem('alloy','星纹钢','钢',{kind:'mat',desc:'星纹兵器和重铠的核心材料。'},{han:2,yin:2,cog:2},'bench');
frontierItem('silk','韧藤丝','丝',{kind:'mat',desc:'制作护身饰物与轻甲。'},{cord:2,song:2,cao:4},'bench');
frontierItem('token_clock','枢心钥','枢',{kind:'use',summon:'clocklord',desc:'在洞口唤醒千机枢主，计入冰火双印。'},{cog:7,alloy:1,gem:1},'bench');
frontierItem('token_lotus','镜莲灯','莲',{kind:'use',summon:'lotus',desc:'在溟渊唤醒镜湖花母，计入第二章。'},{shui:5,yu:3,teng:6},'bench');
const FORGE_GEAR=[
  ['wheel','鸣轮钺','钺','axe',{dmgMul:1.65,shock:1,lenAdd:14},'伤害 +65%，刃长 +14，挥斩震地',{tie:9,cog:4,nail:3}],
  ['lance','穿星铳枪','铳','spear',{dmgMul:1.69,throwB:2,lenAdd:17},'伤害 +69%，刃长 +17，双飞刃',{alloy:2,mu:8,gem:1}],
  ['sabre','柳影刀','柳','blade',{dmgMul:1.58,back:1,swingMul:.88},'伤害 +58%，回斩，间隔 −12%',{yin:6,silk:1,gu:5}],
  ['maul','地脉大锤','脉','hammer',{dmgMul:1.97,chain:1,lenAdd:16},'伤害 +97%，刃长 +16，震地引雷',{alloy:3,cog:6,shi:14}],
  ['torch','焚风刃','焚','blade',{dmgMul:1.81,burn:2,firefan:1},'伤害 +81%，引燃，每五刀散射火焰',{jin:8,song:7,alloy:1}],
  ['fang','荆蛇矛','棘','spear',{dmgMul:1.48,venom:1,crit:.08},'伤害 +48%，暴击 +8%，近战施毒',{gu:9,tie:8,teng:7}],
  ['mail','星钢战甲','铠','armor',{hp:132,dmgRed:.28,thorns:1,spd:-.12},'生命 +132，减伤 28%，反震，移速 −12%',{alloy:4,brick:6,gem:2}],
  ['veil','青绡衣','绡','armor',{hp:70,dmgRed:.14,spd:.13},'生命 +70，减伤 14%，移速 +13%',{silk:3,shui:5,yu:3}],
  ['bracer','簧臂','臂','guard',{hp:33,chain:1},'生命 +33，连锁雷击',{cog:5,tong:6,cord:2}],
  ['braid','银绞柄','绞','grip',{swingMul:.86,crit:.07},'间隔 −14%，暴击 +7%',{silk:2,yin:5}],
  ['spark','星火坠','坠','relic',{burn:1,wrath:1},'灼烧，击杀积怒提升',{jin:4,cog:5,song:5}],
  ['clock','逆时环','逆','relic',{echo:1},'挥斩后追加一次残影斩',{alloy:3,gem:3}],
  ['dew','朝露珠','露','relic',{drink:4,freeze:1},'斩妖回复 4 生命，攻击减速',{shui:8,silk:2,gem:1}],
  ['knot','苍藤结','结','relic',{hp:35,soar:1},'生命 +35，飞行消耗降低三分之一',{silk:2,teng:10}],
  ['compass','寻宝罗盘','寻','relic',{crit:.07,luck:1},'暴击 +7%，宝箱额外一组材料'],
  ['warden','镇门符','封','relic',{trapWard:1,dmgRed:.05},'陷阱伤害减半，减伤 5%'],
  ['dawn','晓星玉','晓','relic',{stormseal:1,ult:.14},'怒斩落雷，怒斩伤害 +14%'],
  ['pinion','飞轮芯','轮','relic',{throwB:1,dashDist:.12},'多一枚飞刃，闪身距离 +12%'],
  ['heart','机心灯','灯','relic',{lifesteal:.035,hp:24},'近战吸血 3.5%，生命 +24'],
  ['mire','雾貂牙','貂','relic',{venom:1,spd:.08},'近战施毒，移速 +8%']
];
const VAULT_RELICS=['compass','warden','dawn'];
for(const [id,name,ch,type,stats,desc,cost] of FORGE_GEAR){
  const weapon=!!WTYPE[type];
  frontierItem(id,name,ch,{kind:'gear',slot:weapon?'blade':type,wtype:weapon?type:undefined,stats,
    desc:desc+(cost?'':VAULT_RELICS.includes(id)?' · 遗迹宝箱专属':' · 野外掉落')},cost);
}
// 原有进阶配方增加材料需求，随身急救和开局召唤保留。
for(const r of RECIPES){
  if(!r.out||r.where==='bag'||r.lv||ITEMS[r.out]?.summon||FORGE_GEAR.some(g=>g[0]===r.out))continue;
  if(ITEMS[r.out]?.kind==='gear'&&!ITEMS[r.out].bossId){
    for(const k in r.cost)if(!k.startsWith('trace_')&&r.cost[k]>=3)r.cost[k]=Math.ceil(r.cost[k]*1.25);
  }
}
function frontierDrop(e){
  if(e.type==='boss')return;
  if(ELEMENTS[e.type])spawnDrop(e.x,e.y,REGIONS[ELEMENTS[e.type][4]].plant,1,100);
  const machine=MACHINES.includes(e.type);
  if(e.carried&&Math.random()<.16)spawnDrop(e.x,e.y,e.carried,1,120);
  if(machine&&Math.random()<.23)spawnDrop(e.x,e.y,'precision',1,120);
  if(machine&&Math.random()<.08)spawnDrop(e.x,e.y,'plan',1,120);
  if(machine)spawnDrop(e.x,e.y,'cog',1,90);
  const charm=machine?(e.type==='mender'||e.type==='coil'?'heart':'pinion'):['briar','wisp'].includes(e.type)?'mire':null;
  if(charm&&Math.random()<.12)spawnDrop(e.x,e.y,charm,1,120,{home:true});
}
function frontierSouls(){
  for(const [id,[name,loot,skill,,,,,,,,cast,desc]] of Object.entries(OUTLAND)){
    SOULS[id]=soul(name,loot,BOSSDEF[id]?1:3,skill,8,desc,cast);
  }
}
function kiteMove(e,dt,d,ux,uy,speed,minRange=235){
  const side=Math.sin(e.t*1.8+e.seed)>0?1:-1;
  const away=d<minRange?-1:d>minRange*1.37?1:0;
  const turn=Math.atan2(uy,ux)+(away<0?Math.PI:away===0?side*Math.PI/2:0);
  for(const delta of [side*(away ? .44 : 0),-side*.44,side*.95,-side*.95,side*1.55,-side*1.55,0]){
    const x=Math.cos(turn+delta),y=Math.sin(turn+delta);
    if(hitWall(e.x+x*44,e.y+y*44,e.r))continue;
    const stride=speed*dt*(away<0?1.32:away?1:.75);
    e.x+=x*stride;e.y+=y*stride;return;
  }
}
function frontierAI(e,dt,d,ux,uy,mx,my,spd){
  const t=e.type;
  if(ELEMENTS[t])return elementAttack(e,dt,d,ux,uy,spd);
  if(t==='mortar'){
    resolveStrikes(e,dt);
    if((e.cd-=dt)<=0&&d<480){
      markStrike(e,P.x+P.vx*.24,P.y+P.vy*.24,78,1.19,1.23);e.cd=3.4;e.recoil=.23;
    }
    if(d>315){e.x+=mx*spd*dt;e.y+=my*spd*dt}
    return;
  }
  if(t==='harvester'){
    e.x+=(mx*.9-uy*.7)*spd*dt;e.y+=(my*.9+ux*.7)*spd*dt;
    if((e.cd-=dt)<=0&&d<213){foeVolley(e,e.t,9,TAU/9,192,'water');e.cd=2.3}
    return;
  }
  if(t==='briar'){
    e.x+=(mx-uy*Math.sin(e.t*5)*.6)*spd*dt;e.y+=(my+ux*Math.sin(e.t*5)*.6)*spd*dt;
    if((e.cd-=dt)<=0&&d<165){foeVolley(e,shotAngle(e,P),5,.46,160,'poison');e.cd=2.2}
    return;
  }
  if(!e.los&&d>250){e.x+=mx*spd*dt;e.y+=my*spd*dt}
  else kiteMove(e,dt,d,ux,uy,spd);
  if((e.cd-=dt)>0||d>500)return;
  if(t==='mender'){
    const ally=enemies.find(o=>o!==e&&!o.dead&&MACHINES.includes(o.type)&&o.hp<o.maxHp&&hyp(o.x-e.x,o.y-e.y)<300);
    if(ally){
      ally.hp=Math.min(ally.maxHp,ally.hp+ally.maxHp*.12);
      spawnBolt(e,ally,.32);pushText(ally.x,ally.y-40,0,'修复',12,false);e.cd=3;return;
    }
  }
  const aim=aimedShot(e,d);
  if(t==='prism')foeVolley(e,aim,5,.22,246,'eldritch',{frost:true});
  if(t==='needle')foeVolley(e,aim,3,.135,320,'gold');
  if(t==='coil')foeVolley(e,aim,2,.38,224,'frost',{frost:true,r:10});
  if(t==='wisp')foeVolley(e,aim,3,.6,164,'eldritch',{homing:.9});
  if(t==='mender')foeVolley(e,aim,1,0,195,'poison');
  e.cd=t==='needle'?1.65:2.15;
}
function frontierBoss(e,dt,d,angle,mx,my,speed){
  const gears=e.bk==='clocklord',fast=e.enraged;
  const orbit=gears?.36:Math.sin(e.t*1.42),advance=d>240?1:d<160?-.5:0;
  e.x+=(mx*advance-my*orbit)*speed*dt;e.y+=(my*advance+mx*orbit)*speed*dt;
  if(e.cd<=0){
    e.salvo=(e.salvo||0)+1;
    if(gears){
      if(e.salvo%2)foeVolley(e,angle,fast?7:5,.23,242,'gold',{r:9});
      else foeVolley(e,e.t,12,TAU/12,174,'gold');
    }else{
      for(const a of [-1,1])foeVolley(e,angle+a*.48,fast?5:3,.2,178,'eldritch');
    }
    e.cd=fast?1.35:1.9;
  }
  if(e.cd2<=0){
    e.cd2=fast?4.1:5.6;
    if(gears){
      for(let n=-1;n<=1;n++)markStrike(e,P.x+n*85,P.y,52,1+.18*n,.82);
      if(countAlive()<MAX_FOES)spawnEnemy('needle',e.x-40,e.y);
    }else{
      markStrike(e,P.x,P.y,96,1.04,.87);
      for(let i=0;i<5;i++)markStrike(e,P.x+Math.cos(i*TAU/5)*150,P.y+Math.sin(i*TAU/5)*150,67,1.64,.77);
    }
  }
}
function drawOutlander(g,e,id,r){
  if(id==='clocklord')return drawClocklord(g,e,r);
  const color=OUTLAND[id][3],t=e.t||0,boss=!!BOSSDEF[id],flower=id==='lotus'||id==='wisp';
  const stroke='#101d2c';
  const oval=(x,y,a,b,c)=>{g.beginPath();g.ellipse(x,y,a,b,0,0,TAU);g.fillStyle=c;g.fill()};
  function poly(c,...p){g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();g.fillStyle=c;g.fill()}
  g.save();g.scale(r,r);
  if(ELEMENTS[id]){drawElement(g,id,t,color,poly,oval);g.restore();return}
  if(flower){
    if(boss){
      g.save();g.rotate(-t*.38);
      for(let j=0;j<8;j++){
        g.rotate(TAU/8);
        const d=1.56+(e.enraged?.27:0)+Math.sin(t*3+j)*.08;
        poly('#192741',.27,0,1,-.36,d,0,1,.36);
        poly(e.enraged?'#f78d77':'#69daca',.46,0,1,-.29,d-.08,0,1,.26);
        poly('#f7edc2',.92,0,1.12,-.09,d-.14,0,1.12,.09);
        oval(d+.09,0,.07,.07,'#f0fffa');
      }
      g.restore();
    }
    const petals=boss?10:5;
    for(let i=0;i<petals;i++){
      g.save();g.rotate(i*TAU/petals+t*(boss?.42:1));
      const spread=(e.pattern?1.6:1.22)+Math.sin(t*4+i)*.12;
      poly('#442451',0,-.32,spread,-.22,spread+.27,0,spread,.23,.22,.4);
      poly(i%2?color:'#f8deec',.24,-.12,spread,-.18,spread+.19,0,.45,.22);
      poly('#af427e',.3,-.12,spread,0,.38,.13);
      g.restore();
    }
  }else if(id==='briar'){
    for(let j=0;j<6;j++)oval(-.65-j*.19,.34*Math.sin(t*6-j*.56),.34,.26,j%2?color:'#324b45');
    poly('#435341',-.9,-.8,.14,-.46,.34,-.91,1.3,0,.22,.85,.02,.46,-.9,.76);
  }else{
    const legs=id==='mender'?4:id==='brassbug'?3:2;
    for(let j=0;j<legs;j++)for(let side of [-1,1]){
      const x=-.83+j*1.41/(legs-1),y=side*(1.2+.13*Math.cos(7*t+j));
      poly(stroke,x-.16,0,x-.22,y*.73,x+.27,y,x+.48,y,x+.1,y*.57,x+.16,0);
      oval(x,y*.61,.13,.13,color);
    }
    if(id==='coil'){
      g.save();g.rotate(t*(e.pattern?3:.8));
      for(let j=0;j<12;j++){g.rotate(TAU/12);poly('#c68848',.76,-.26,1.35,-.15,1.4,.15,.94,.26)}
      g.restore();
    }
    oval(0,0,1.09,.95,stroke);oval(-.06,-.09,.92,.8,'#596777');
    for(let side of [-1,1]){
      if(id==='needle')poly(color,.05,side*.18,1.87,side*.4,.09,side*.45);
      else poly(color,.23,side*.55,.76,side*.97,1.44,side*.65,.92,side*.66);
    }
    oval(-.32,-.22,.51,.45,'#d1a366');
  }
  oval(.19,0,.72,.55,stroke);oval(.3,0,.44,.36,e.flash>0?'white':color);
  oval(.42,0,.14,.29,stroke);oval(.52,-.12,.09,.09,'white');
  if(id==='driller')poly('#db9852',.7,-.47,2.17,0,.7,.47,1.28,0);
  if(id==='mortar'){oval(0,0,.87,.85,'#572f31');poly('#36394d',-.1,-.33,1.5,-.27,1.5,.27,-.1,.33);oval(1.5,0,.18,.32,color)}
  if(id==='prism')for(const side of [-1,1])poly(color,-.9,0,-1.52,side*1.8,.36,side*1.05,.6,0);
  if(id==='harvester')for(const side of [-1,1])poly('#aeede7',-.42,side*.8,.42,side*1.63,1.65,side*.76,.54,side*1.03);
  g.restore();
}

// 枢主的内环与外环反向转动。准备攻击时两翼的导轨张开，核心随攻击计时增亮。
function drawClocklord(g,e,r){
  const t=e.t||0,hot=e.enraged||e.hp<=e.maxHp*.42;
  const cast=e.pattern?Math.sin(Math.PI*clamp(e.pattern.time/e.pattern.end,0,1)):0;
  const open=Math.max(cast,(e.recoil||0)*4,e.mode==='wind'?.85:0);
  const light=hot?'#ff7341':'#50efff',dark='#0b1426',steel='#486587',trim='#c1e2e8';
  const poly=(fill,...points)=>{
    g.fillStyle=fill;g.beginPath();
    for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
    g.closePath();g.fill();
  };
  const arc=(radius,width,color,start=0,end=TAU)=>{
    g.lineWidth=width;g.strokeStyle=color;g.beginPath();g.arc(0,0,radius,start,end);g.stroke();
  };
  g.save();g.scale(r,r);
  const glow=g.createRadialGradient(0,0,.06,0,0,1.75);
  glow.addColorStop(0,light+'eb');glow.addColorStop(.55,light+'58');glow.addColorStop(1,light+'00');
  g.fillStyle=glow;g.fillRect(-1.75,-1.75,3.5,3.5);
  g.save();g.rotate(-t*(hot?1.35:.67));
  for(let i=0;i<12;i++){
    g.rotate(TAU/12);
    arc(1.23,.036,light,-.17,.17);
    if(i%2)continue;
    poly(dark,1.02,-.17,1.39,-.13,1.55,0,1.39,.13,1.02,.17);
    poly(steel,1.14,-.11,1.36,-.08,1.48,0,1.18,.02);
    poly(light,1.29,-.04,1.43,0,1.29,.04);
  }
  g.restore();
  for(const side of [-1,1]){
    g.save();g.scale(1,side);g.translate(0,open*.24);
    poly(dark,-1.44,.53,-.54,.43,.12,.58,.85,.52,1.37,.84,.48,1.09,-.31,1.27,-1.12,1.14);
    poly(steel,-1.3,.62,-.47,.52,.25,.77,-.38,1.19,-1.06,1.03);
    poly(trim,-1.27,.62,-.55,.57,-.36,.69,-.95,.78);
    for(let i=0;i<3;i++){
      g.fillStyle=light;g.fillRect(-1+i*.14,.83,.07,.16);
    }
    g.translate(-open*.18,.68);
    poly(dark,-.34,-.29,.96,-.22,1.44,-.07,1.44,.18,.02,.29);
    poly('#96b1c8',-.13,-.2,.9,-.16,1.35,-.04,.37,-.04);
    poly(steel,.08,.19,.38,.04,1.32,.03,1.3,.1);
    g.fillStyle=light;g.fillRect(.41,-.04,1,.07);
    g.fillStyle='#ffcf79';g.fillRect(1.29,-.1,.08,.29);
    g.restore();
  }
  arc(.59,.82,dark);arc(.85,.12,steel);arc(.74,.04,trim);
  g.rotate(t*(hot?2.4:1.2));
  for(let i=0;i<8;i++){
    g.rotate(TAU/8);arc(.64,.09,light,-.28,.25);
    poly('#334b69',.76,-.21,.91,-.2,1.07,0,.97,.22,.75,.15);
    poly(trim,.79,-.17,.9,-.15,1.04,0,.9,-.06);
    arc(.9,.045,'#ffcb76',-.01,.15);
  }
  g.fillStyle=glow;g.fillRect(-1.2,-1.2,2.4,2.4);
  arc(.42,.1,dark);arc(.35,.06,light);
  const k=.23+.09*open+.025*Math.sin(t*6);
  poly(e.flash>0?'#fff':light,-k,0,0,-k*1.2,k,0,0,k*1.2);
  poly('#fffde2',-k*.5,0,0,-k,k*.7,0,0,k*.53);
  g.restore();
}
