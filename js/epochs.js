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
const ELEMENTS={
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
  const land={volta:'sky',eddy:'tide',flare:'ash'}[id];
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
  if(!e.los||e.cd>0||d>465)return;
  const aim=aimedShot(e,d);
  if(e.type==='volta'){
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
  if(id==='volta'){
    for(const s of [-1,1]){
      const k=s*(1.4+.32*Math.sin(t*10));
      poly(dark,.7,0,-.83,k,-.55,.5*s,-1.5,.65*s,-.3,0);
      poly(color,.42,0,-.67,k*.85,-.11,s*.24,-1.13,s*.44,-.45,0);
    }
  }else if(id==='eddy'){
    for(let i=0;i<3;i++){
      g.rotate(TAU/3);g.save();g.rotate(t*1.8);
      poly(color,.5,-.4,.88,-.52,1.19,.13,.83,.88,.76,.22);
      oval(1.22,.5,.12,.12,'#cfffff');g.restore();
    }
  }else if(id==='iceling'){
    for(let i=0;i<6;i++){
      g.rotate(TAU/6);
      poly(dark,0,0,.7,-.31,1.42,0,.7,.31);
      poly(color,.39,0,.71,-.21,1.27,0,.71,.19);
      poly('#efffff',.5,0,.73,-.18,1.27,0);
    }
  }else{
    for(let i=-1;i<=1;i++)poly('#df4b26',.6,i*.27,-1.42+.31*Math.sin(t*8+i*2),i*.7,-.37,i*.23-.45);
  }
  oval(0,0,.65,.62,dark);oval(.04,0,.51,.48,color);
  oval(.18,0,.29,.33,'#fffbd0');oval(.29,0,.1,.19,dark);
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
  for(const [type,row] of Object.entries(ELEMENTS)){
    const region=REGIONS[row[4]];
    if(region.boss.includes(id))additions.push(region.name+'、'+row[0]+'、'+region.material);
  }
  for(const [name,rule] of Object.entries(OMENS))if(rule.boss===id)additions.push('异象「'+name+'」');
  for(const [name,rule] of Object.entries(RAIDS))if(rule.boss===id)additions.push(rule.name+'召唤「'+name+'」');
  if(!additions.length)return '';
  return '<p class="hunt-unlock">'+(bossKilledCount(id)?'已开启':'首胜开启')+' · '+additions.join(' / ')+'</p>';
}
