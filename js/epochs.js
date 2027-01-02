// 首领进度属于山图。新群系只在生成山块时抽取，避免改变已有建筑、岩壁与采集记录。
const REGIONS={
  crag:{name:'岩山',detail:'shoal',tint:[108,115,136,.18],ore:'tie',foes:'boar wolf dog charger brassbug driller'},
  shale:{name:'石岭',detail:'waste',tint:[173,146,109,.16],ore:'tong',foes:'boar fox wolf ink needle coil'},
  thicket:{name:'灵芽林',detail:'pine',tint:[50,156,88,.2],stage:1,plant:'bud',material:'灵芽',foes:'fox wolf briar briar thorn wisp nine_fox'},
  thunderwood:{name:'鸣雷竹海',detail:'bamboo',tint:[116,78,191,.22],boss:['stormbird','sunhart'],plant:'volt',material:'雷穗',foes:'kite wolf volta volta garuda'},
  riverbed:{name:'碧漪泽',detail:'marsh',tint:[27,161,182,.2],boss:['jiao','lotus','whale'],plant:'pearlweed',material:'潮珠草',foes:'fox ray eddy eddy deepone'},
  rime:{name:'霜华原',detail:'snow',tint:[164,223,255,.25],boss:['frost'],plant:'icebud',material:'霜蕊',foes:'wolf fox iceling iceling berserker'},
  cinder:{name:'烬花谷',detail:'ember',tint:[207,73,36,.23],boss:['flame','kiln'],plant:'firebud',material:'烬花',foes:'boar salamander flare flare wick'}
};
const REGION_KEYS=Object.keys(REGIONS);
const RUSH_BEASTS=new Set(['sparkhare','surgeotter','rimewolf','blazeboar']);
const ELEMENTS={
  sparkhare:['奔雷兔','雷须','闪身撞','#cfadff','thunderwood',31,164,14,14,'gold','push',2,.28,329],
  bellbud:['悬铃兰妖','铃瓣','电铃阵','#b78cff','thunderwood',60,65,21,17,'gold','hunt',8,TAU/8,184],
  surgeotter:['踏浪獭','浪尾','破浪扑','#51e6e4','riverbed',43,121,16,15,'water','drain',3,.32,248],
  pearlclam:['镜珠蚌','虹贝','珠潮','#72edc4','riverbed',72,51,22,18,'water','drain',3,.17,301],
  rimewolf:['霜鬃狼','寒鬃','裂冰撕咬','#bdeeff','rime',52,130,19,18,'frost','slow',4,.35,301],
  snowbell:['雪灯水母','雪灯芯','霜幕','#91cafa','rime',39,96,18,15,'frost','slow',7,.21,194],
  blazeboar:['熔背豚','炽牙','熔甲突击','#ff994b','cinder',68,105,21,20,'ember','burn',5,.28,209],
  sunbud:['焚阳葵','日葵籽','日轮散华','#ffb346','cinder',48,66,20,17,'ember','burn',10,TAU/10,192],
  volta:['鸣电隼','电羽','雷翎连射','#c69aff','thunderwood',34,146,14,14,'gold','hunt',3,.13,386],
  eddy:['洄潮灵','潮眼','回潮','#62e7de','riverbed',45,103,17,13,'water','drain',6,TAU/6,213],
  iceling:['霜棱灵','冰棱','碎霜','#98e8ff','rime',49,101,18,16,'frost','slow',5,.28,268],
  flare:['焰心鬼','灼心','流焰','#ff9564','cinder',56,124,18,17,'ember','burn',3,.4,239]
};
function chapterReached(n){
  const stage=huntStage();
  return stage<0||stage>=n;
}
function regionOpen(region){
  return region.boss?region.boss.some(b=>bossKilledCount(b)>0):!region.stage||chapterReached(region.stage);
}
for(const [key,b] of Object.entries(REGIONS)){
  const {name,tint,detail,plant,material}=b;
  BIOMES[key]={name,tint,detail,nodes:BIOMES[detail].nodes,foes:b.foes.split(' ')};
  BIOME_OBST[key]=b.ore?{kinds:['boulder','basalt','shards','pillar'],n:[4,7]}:BIOME_OBST[detail];
  BIOME_BOSS[key]='giant';
  if(plant){
    const color='rgb('+tint.slice(0,3).join(',')+')';
    NODEDEF[plant]={mat:plant,hp:2,r:18,label:material,plant:true};
    frontierItem(plant,material,material.at(-1),{kind:'mat',tint:color,desc:name+'特产，可在工作台加工。'});
  }
}
for(const [id,[name,loot,skill,color,key,hp,speed,r,dmg,col,fx,count,spread,velocity]] of Object.entries(ELEMENTS)){
  const mat=REGIONS[key].plant;
  OUTLAND[id]=[name,loot,skill,color,hp,speed,r,dmg,1,mat,p=>soulShots(p,count+2,spread,1.9,fx,2),'释放强化的'+skill];
  TROPHY_YIELDS[id]=[mat,3];
  BEASTCOL[id]=color;
  ETYPES[id]={hp,speed,r,dmg,tier:1,xp:8};
  FORM_ATTACKS[id]=salvo(skill,.71,count,spread,col,fx,velocity,7);
  if(RUSH_BEASTS.has(id)){
    FORM_ATTACKS[id]=claw(skill,.65,85,fx,128);
    OUTLAND[id][10]=p=>soulLunge(p,225,2.8,fx,true);
  }
  if(!BIOMES[key].foes.includes(id))BIOMES[key].foes.push(id);
  const land={thunderwood:'sky',riverbed:'tide',cinder:'ash'}[key];
  if(land)for(const biome of REALMS[land].biomes)BIOMES[biome].foes.push(id);
}
for(const [id,name,ch,cost,stats,desc] of [
  ['voltring','鸣弧指环','弧',{volt:5,tong:4},{chain:1,spd:.05},'引发连锁雷击，移速 +5%'],
  ['tidalband','回潮结','潮',{pearlweed:5,teng:5},{drink:5,hp:18},'击杀回复 5 生命，生命上限 +18'],
  ['snowpendant','凝霜坠','凝',{icebud:5,yin:2},{freeze:1,dmgRed:.06},'攻击附霜，减伤 6%'],
  ['firependant','烬火印','焰',{firebud:5,jin:2},{burn:1,firefan:1},'攻击引燃，每五次挥击散射火焰']
]){
  frontierItem(id,name,ch,{kind:'gear',slot:'relic',stats,desc},cost,'bench');
  RECIPES.at(-1).grp='元素饰品';
}
frontierItem('budtea','灵芽茶','茶',{kind:'use',heal:52,rage:20,desc:'回复 52 生命和 20 怒气。'},{bud:2,cao:1},'bench');
function surfaceRegion(cx,cy){
  const key=cx+','+cy;
  if(!cx&&!cy)return;
  // 每片候选位置固定；后来开启新分支不会挤掉先前已出现的群系。
  const index=Math.floor(crand(cx,cy,11601)*16),zone=REGION_KEYS[index];
  if(!zone)return;
  if(visitedKeys[key])return bossDone[key+':region']&&regionOpen(REGIONS[zone])?zone:undefined;
  if(regionOpen(REGIONS[zone]))return zone;
}
function addRegionNodes(c,r,key){
  const b=REGIONS[c.biome];
  if(!b||c.ruin)return;
  const type=b.ore||b.plant;
  for(let i=0;i<(b.ore?1:3);i++){
    for(let j=0;j<20;j++){
      const k=11602+i*50+j*2,x=(c.cx+.13+.74*r(k))*CHUNK,y=(c.cy+.13+.74*r(k+1))*CHUNK;
      if(cwallHit(c.walls,x,y,44)||c.nodes.some(n=>hyp(n.x-x,n.y-y)<72)||c.altar&&hyp(c.altar.x-x,c.altar.y-y)<115)continue;
      const n=makeChunkNode(type,x,y);
      if(b.ore){n.smallVein=true;n.hp=n.maxHp=2}
      n.key=key;n.nidx=c.nodes.length;c.nodes.push(n);break;
    }
  }
}
const WILD_BEASTS=new Set('dog fox wolf boar bat moth crane kite salamander ray jelly'.split(' '));
const FIRST_WAVE=new Set('ink charger wisp briar geode thorn scarab'.split(' '));
const LATE_WAVE=new Set('asura xingtian valkyrie anubis cyclops nine_fox tentacle'.split(' '));
function wildUnlocked(id){
  if(!ETYPES[id])return false;
  if(WILD_BEASTS.has(id))return true;
  if(ELEMENTS[id])return regionOpen(REGIONS[ELEMENTS[id][4]]);
  if(id==='wick')return regionOpen(REGIONS.cinder);
  if(MACHINES.includes(id))return bossKilledCount('clocklord')>0||chapterReached(['mortar','prism','harvester','mender'].includes(id)?3:2);
  return chapterReached(FIRST_WAVE.has(id)?1:LATE_WAVE.has(id)?3:2);
}
function wildPool(key){
  const pool=BIOMES[key].foes.filter(wildUnlocked);
  if(pool.length)return pool;
  return {surface:['dog','fox'],sky:['kite','crane'],ash:['salamander'],cave:['bat','moth'],tide:['ray','jelly']}[realmId];
}
function elementAttack(e,dt,d,ux,uy,spd){
  const [, , , , , , , , ,col,,count,spread,speed]=ELEMENTS[e.type];
  kiteMove(e,dt,d,ux,uy,spd);
  e.cd-=dt;
  if(e.los===false||e.cd>0||d>465)return;
  const aim=aimedShot(e,d);
  if(e.type==='bellbud'||e.type==='sunbud'){
    foeVolley(e,e.t,count,spread,speed,col);
    e.cd=e.type==='sunbud'?2.6:2.2;
  }else if(e.type==='pearlclam'){
    foeVolley(e,aim,count,spread,speed,col,{r:9});
    e.burst=!e.burst;e.cd=e.burst?.31:2.75;
  }else if(e.type==='snowbell'){
    foeVolley(e,aim,count,spread,speed,col,{frost:true,r:5});e.cd=2.65;
  }else if(e.type==='volta'){
    foeVolley(e,aim,1,0,speed,col);
    e.burst=((e.burst||0)+1)%count;e.cd=e.burst ? .15 : 2.2;
  }else{
    const opts=e.type==='iceling'?{frost:true}:e.type==='flare'?{r:10}:{homing:.35};
    foeVolley(e,aim,count,spread,speed,col,opts);
    e.cd=e.type==='eddy'?2.1:2.55;
  }
}
function drawElement(g,id,t,color,poly,oval){
  const dark='#1a2c42';
  const light='#f9f4d3';
  if(id==='pearlclam'){
    for(let i=-3;i<=3;i++){
      const a=i*.42;
      g.save();g.rotate(a);
      poly('#16343e',.59,0,-.58,-.51,-1.38,-.18,-1.16,.33,-.4,.47);
      poly('#427977',.23,.09,-1.36,-.18,-.96,.21);
      poly('#91b6a7',-.36,.11,-1.36,-.18,-1.19,.02);g.restore();
    }
    poly(dark,1.13,0,-.12,-.9,-.51,0,-.18,.9);
    oval(.19,0,.34,.34,pigment(g,.19,0,.36,'#ffffff','#bee4db','#3a656c'));
    for(const s of [-1,1])poly('#8bad9b',.55,.42*s,1.29,.25*s,.78,.66*s,-.66,1.04*s);
    return;
  }else if(id==='bellbud'||id==='sunbud'){
    const sun=id==='sunbud',n=sun?10:8;
    g.save();g.rotate(t*(sun?.42:-.52));
    for(let i=0;i<n;i++){
      g.rotate(TAU/n);
      const end=1.29+.19*Math.sin(t*3+i*2);
      poly(sun?'#60211e':'#282043',.1,-.22,.98,-.4,end+.16,-.17,1.19,-.13,end,.31,.59,.22);
      poly(sun?'#c44e29':'#685085',.33,-.17,.91,-.31,end,-.23,.68,.18);
      poly(color,.51,-.16,end,-.23,.86,-.05);
      leaf(g,light,.42,.12,.41,.03,.046);
    }
    g.restore();
  }else if(id==='snowbell'){
    for(let i=-4;i<=4;i++){
      const v=i*.19,u=-1.76+.38*Math.sin(t*3+i);
      mass(g,i%2?'#5586ab':'#c6ebe9',.04,v,[u*.6,v+.51,u,v-.21],[u*.6,v+.23,.04,v-.12]);
    }
    mass(g,'#254260',-.34,-1.13,[1.94,-.57,.98,.48],[.67,1.12,-.34,1.22],-.04,.37,-.36,0,-.1,-.56);
    for(const s of [-1,1])mass(g,'#a3c6d6',-.26,s*1.06,[.94,s*.68,1.07,0],.63,s*.34);
  }else if(id==='volta'){
    for(const s of [-1,1]){
      const k=s*(1.3+.47*Math.sin(t*10));
      for(let j=0;j<5;j++)leaf(g,j%2?'#8d74a2':dark,.42-j*.18,0,-.78-j*.26,k*(1-j*.13),.39);
      poly(color,.42,0,-.67,k*.85,-.11,s*.24,-1.13,s*.44,-.45,0);
    }
    poly('#cba06e',.5,-.11,1.22,0,.52,.2);
  }else if(id==='eddy'){
    for(let i=0;i<3;i++){
      g.rotate(TAU/3);g.save();g.rotate(t*1.8);
      mass(g,'#226364',.32,-.54,[1.43,-.68,1.25,.71],.46,1.24,.76,.22);
      leaf(g,color,.6,-.45,.43,1.24,.29);
      oval(1.22,.5,.09,.09,'#cfffff');g.restore();
    }
  }else if(id==='iceling'){
    for(let i=0;i<6;i++){
      g.rotate(TAU/6);
      poly(dark,0,0,.7,-.31,1.42,0,.7,.31);
      poly(color,.39,0,.71,-.21,1.27,0,.71,.19);
      poly('#efffff',.5,0,.73,-.18,1.27,0);
    }
  }else{
    for(let i=-2;i<=2;i++)leaf(g,i%2?'#b93919':'#f09236',.55,i*.13,-1.97+.33*Math.sin(t*8+i*2),i*.4,.38);
  }
  poly(dark,.91,0,.38,-.56,-.29,-.64,-.63,0,-.29,.64,.38,.56);
  for(const s of [-1,1]){
    poly(color,.66,0,.07,s*.45,-.45,s*.37,-.16,s*.25,.35,s*.17);
    poly(light,.52,s*.14,-.12,s*.32,.15,s*.15);
  }
  poly(color,.44,0,-.08,-.07,-.5,0,-.08,.07);
}

// 主线页按实际解锁条件列出新去处，不在行走时弹出整屏提示。
function chapterChanges(i){
  const note=[
    '通关后，远方会出现灵芽林，可采灵芽。野外开始出现墨妖、刺尾貂和雾灯灵。',
    '通关后，地下与荒野出现初级机械兽，神话怪物开始出没。',
    '集齐双印后，重炮龟、织补蛛等精锐机械兽与高阶妖物加入野外。'
  ][i];
  return note?'<p class="hunt-unlock">'+(chapterReached(i+1)?'已开启 · ':'')+note+'</p>':'';
}
function bossChanges(id){
  const additions=[];
  for(const [key,region] of Object.entries(REGIONS)){
    if(!region.boss?.includes(id))continue;
    const foes=Object.values(ELEMENTS).filter(row=>row[4]===key).map(row=>row[0]);
    additions.push([region.name,...foes,region.material].join('、'));
  }
  for(const [name,rule] of Object.entries(OMENS))if(rule.boss===id)additions.push('异象「'+name+'」');
  for(const [name,rule] of Object.entries(RAIDS))if(rule.boss===id)additions.push(rule.name+'召唤「'+name+'」');
  if(!additions.length)return '';
  return '<p class="hunt-unlock">'+(bossKilledCount(id)?'已开启':'首胜开启')+' · '+additions.join(' / ')+'</p>';
}
