// 地形、守卫和工匠各有独立的饰品来源。只在装备栏中检查，备武不占饰品位。
const FINDS={
  crag:['山隼扣','隼','#abbbd0','暴击率提高 6%。',{crit:.06}],
  shale:['砾甲扣','砾','#b9a678','减伤 5%。',{dmgRed:.05}],
  thicket:['芽环','芽','#82d49a','生命上限增加 25。',{hp:25}],
  riverbed:['碧涟珮','涟','#52d4cc','击杀时回复 4 生命。',{drink:4}],
  thunderwood:['雷纹结','雷','#ba94fc','攻击触发连锁雷击。',{chain:1}],
  rime:['晶蝶扣','蝶','#b3eeff','攻击附带霜冻。',{freeze:1}],
  cinder:['余火环','火','#ec7f46','攻击附带灼烧。',{burn:1}],
  lens:['隼眼片','隼','#92d3dc','弓弩和术书的瞄准收束速度提升 35%。',{}, {tong:3,gu:3,mo:2}],
  stone:['石髓环','髓','#bfc5de','用镐或锤开凿岩层时，每击额外削减 1 点硬度。',{}, {brick:3,tie:3,gu:2}],
  scale:['回生鳞','鳞','#82e1ab','施放主动天赋时回复 6 生命。',{}, {cao:6,teng:4,tong:3}],
  spring:['棘轮扣','轮','#ebbd71','击杀敌人缩短闪身冷却 0.4 秒。',{}, {cog:2,cord:1,mu:3}],
  plain:['苇叶履','苇','#a0cb7a','行走不再惊动墙后的敌人，攻击与闪身仍会发声。',{}],
  pine:['松脂琥珀','珀','#e5ab5b','伐木和采松脂时，每次收获额外获得 1 份。',{}],
  bamboo:['竹节哨','竹','#6bcf9c','同伴与同行猎手造成的伤害提高 35%。',{}],
  snow:['霜心石','霜','#99e6ff','受伤时释放寒潮，减速周围敌人。冷却 6 秒。',{}],
  waste:['拾荒钱串','钱','#e5c679','击杀敌人额外获得 2 山钱。',{}],
  ember:['余烬盏','烬','#ea7751','每五次攻击，向前散射一扇火焰。',{firefan:1}],
  marsh:['沼萤囊','萤','#a6e692','每次击杀恢复 6 法力。',{}],
  shoal:['潮音螺','螺','#80d7cc','闪身时恢复 5 法力。',{}],
  sky:['浮云穗','云','#b1d3fa','飞行体力消耗降低三分之一，移速提高 6%。',{soar:1,spd:.06}],
  cave:['探脉石','脉','#b893f3','采集每处矿脉的最后一击额外产出 3 份矿物。',{}],
  ash:['玄烬符','玄','#f68d61','免疫焚界熔池伤害，生命上限增加 16。',{hp:16}],
  tide:['深海珠','海','#6ab0d3','法力上限增加 18，使用主动天赋后返还 5 法力。',{mana:18}],
  fangSeal:['赤牙扣','赤','#dd6257','击杀恢复 4 生命，生命低于三成时改为恢复 10。',{}],
  kingSeal:['狩王骨戒','王','#e2ae65','对首领的攻击伤害提高 12%。',{}],
  moonSeal:['影月钩','影','#bbabe6','暴击缩短主动天赋冷却 0.6 秒，每秒最多触发一次。',{}],
  bellSeal:['回响铃','响','#87c5b6','每三次攻击引发一次连锁闪电。',{chain:1}],
  thread:['护心绦','绦','#cd7d75','生命不足三成时，受到的伤害降低 20%。',{}, {cord:2,cao:5,teng:4}],
  bolt:['铜羽簪','簪','#dfa371','每次攻击追加一枚飞刃。',{throwB:1},{tong:5,gu:3,song:3}],
  dial:['避险盘','盘','#68b9b4','遗迹陷阱伤害减半，宝箱多一组材料。',{trapWard:1,luck:1},{cog:3,gem:1,shi:6}]
};
for(const [key,[name,ch,tint,desc,stats,cost]] of Object.entries(FINDS)){
  frontierItem('find_'+key,name,ch,{kind:'gear',slot:'relic',find:key,tint,desc,stats},cost,'bench');
}
// 配方只接受基础饰品。继承数值由部件自动合计，事件型效果沿用部件原本的判定。
const FUSIONS={
  arrow:['鸣羽轮','鸣','#e4b765',['find_bolt','relic_bell'],'每第四次攻击向前发出三支贯穿冰箭。'],
  shadow:['踏雾履','雾','#7ed3b6',['find_plain','find_spring'],'闪身时不发出声响，无敌时间额外增加 0.12 秒。'],
  dig:['地心镜','地','#aea5ea',['find_stone','find_cave'],'击碎矿脉时回复 12 法力和 5 生命。'],
  dawn:['朝生结','生','#92d589',['find_scale','find_thread'],'生命不足一半时使用天赋，获得 0.8 秒护体。'],
  skywing:['逐云翼','翼','#a5daf6',['find_sky','find_shoal'],'飞行中闪身恢复 12 体力，每次着陆后可再次触发。'],
  winter:['玄冰炉','炉','#f99a73',['find_snow','find_ember','find_ash'],'受伤触发寒潮时再发射八枚环形火弹。'],
  wake:['潮汐星盘','汐','#86cedf',['find_marsh','find_tide','find_dial'],'击杀敌人额外缩短主动天赋冷却 0.5 秒。'],
  king:['猎王冕','冕','#e57979',['find_fangSeal','find_kingSeal','find_moonSeal'],'首领生命低于四分之一时，攻击必定暴击。']
};
for(const [key,[name,ch,tint,parts,extra]] of Object.entries(FUSIONS)){
  const stats={},cost={};
  for(const id of parts){
    cost[id]=1;
    for(const [k,n] of Object.entries(ITEMS[id].stats))stats[k]=(stats[k]||0)+n;
  }
  const desc=parts.map(id=>ITEMS[id].desc).join(' ')+'  合成技 · '+extra;
  const where=parts.length===2?'bench':'anvil';
  frontierItem('find_'+key,name,ch,{kind:'gear',slot:'relic',find:key,parts,tint,stats,desc},cost,where);
  const recipe=RECIPES.at(-1);
  recipe.grp='饰品合成';
  recipe.desc=parts.map(id=>ITEMS[id].name).join(' ＋ ')+'。保留部件效果，新增'+extra;
}
function wearing(key){
  const id='find_'+key;
  return ACCESSORY_SLOTS.some(slot=>{
    const equipped=META.equip[slot];
    return equipped===id||ITEMS[equipped]?.parts?.includes(id);
  });
}
function conflictSlot(id,replace){
  const parts=ITEMS[id].parts||[id];
  return ACCESSORY_SLOTS.find(s=>{
    const other=META.equip[s];
    return s!==replace&&other&&(ITEMS[other].parts||[other]).some(k=>parts.includes(k));
  });
}
function restoreMana(n){P.mp=Math.min(G.mods.maxMp,(P.mp||0)+n)}
const HALL_WARDS={
  携狼牙:['brassbug','fangSeal'],
  携狼王遗物:['mortar','kingSeal'],
  月隐:['prism','moonSeal'],
  佩引魄铃:['needle','bellSeal']
};
for(const [guard,id] of Object.values(HALL_WARDS))ITEMS['find_'+id].guardId=guard;
function localLoot(c){
  const mats=BIOMES[c.region].nodes.map(id=>NODEDEF[id]?.mat||id).filter(id=>ITEMS[id]);
  const loot=[{id:'plan',n:1}];
  for(let i=0;i<(c.rich?4:2)+(G.mods.luck||0);i++){
    loot.push({id:mats[Math.floor(Math.random()*mats.length)],n:1+Math.floor(Math.random()*3)});
  }
  if(c.rich)loot.push({id:'gem',n:1});
  if(Math.random()<(c.rich?.75:.38))loot.push({id:'find_'+(BIOMES[c.region].realm||c.region),n:1});
  if(!META.craft.firstPet||Math.random()<.22){
    loot.push({id:Math.random()<.68?'foxcall':'stagcall',n:1});
    META.craft.firstPet=1;
  }
  return loot;
}

// 猎手的契约和订单随人物保存，所在位置只在本次场景有效。
const HELPERS={
  surface:{name:'山猎·阿棠',ch:'棠',col:'#b06940',cost:{band:2},supply:{mu:3},out:'plank',n:4},
  cave:{name:'矿猎·寒川',ch:'川',col:'#547f98',cost:{salve:1},supply:{cao:2,teng:1},out:'salve',n:4}
};
function travelers(){
  const list=[];
  for(const c of chests){
    if(!c.visitor||bossDone[c.ruinKey+':hired']||c.seal&&sealStage(c.seal)<3)continue;
    const pos={x:c.x-76,y:c.y+25,key:c.ruinKey};
    if(c.visitor==='peddler'){
      const stock=[['band',9],['plan',45],[realmId==='cave'?'find_cave':'find_'+c.region,125]];
      list.push({...pos,id:'peddler',ch:'商',name:'行商·云栈',role:'遗迹行商',col:'#94613b',
        greet:'此处有些当地的珍物。你带了 '+(META.coins||0)+' 山钱。',
        trades:stock.map(([id,price])=>({id,out:id,price,cost:{},name:ITEMS[id].name,ch:ITEMS[id].ch,desc:ITEMS[id].desc}))});
    }else if(!META.helpers?.[realmId]){
      const h=HELPERS[realmId];
      list.push({...pos,...h,id:'hunter',role:'受伤的猎手',greet:'帮我处理伤口，我就跟你走。回到松梁小筑，我也能帮你做'+ITEMS[h.out].name+'。',
        trades:[{id:'hire',ch:'援',name:'救治并招募',cost:h.cost,desc:'随行射击，回家后按 E 委托加工'}]});
    }
  }
  return list;
}
function helperHome(){
  return realmId==='surface'&&builds.find(b=>b.type==='lodge'&&hyp(b.x-P.x,b.y-P.y)<155);
}
function workConversation(n){
  const h=HELPERS[n.origin],job=META.helpers[n.origin];
  const product=ITEMS[h.out].name+' ×'+h.n;
  const trade=job.left==null?{id:'work',name:'委托加工',cost:h.supply,desc:'25 秒后领取'+product}:
    {id:'collect',name:'领取'+product,cost:{},desc:job.left>0?'还需 '+Math.ceil(job.left)+' 秒':'取走后继续随行'};
  return {...n,role:'同行猎手',greet:'把材料交给我，我在小筑等你回来。',trades:[{...trade,ch:h.ch}]};
}
function talkers(){
  const list=travelers();
  if(helperHome())for(const n of G.escorts||[])list.push(workConversation(n));
  return list;
}
function travelTrade(n,tr){
  if(G.state!=='npc')return;
  if(tr.price){
    if((META.coins||0)<tr.price)return toast('山钱不足');
    if(!bagAdd(tr.out,1))return toast('行囊满了');
    META.coins-=tr.price;
    toast('买下了'+tr.name);
  }else if(tr.id==='hire'){
    if(META.helpers?.[realmId]||bossDone[n.key+':hired'])return;
    if(!stockHas(tr.cost))return toast('还需要 '+costText(tr.cost));
    stockPay(tr.cost);
    (META.helpers??={})[realmId]={};
    bossDone[n.key+':hired']=1;
    toast(n.name+' 已加入 · 回到松梁小筑可委托加工');
  }else{
    if(!helperHome())return;
    const h=HELPERS[n.origin],job=META.helpers[n.origin];
    if(tr.id==='work'){
      if(job.left!=null||!stockHas(tr.cost))return toast('需要 '+costText(tr.cost));
      stockPay(tr.cost);job.left=25;
      toast('已开工 · 25 秒后回小筑领取');
    }else{
      if(job.left!==0)return toast('还在加工中');
      if(!bagAdd(h.out,h.n))return toast('行囊满了，成品暂留小筑');
      delete job.left;toast('获得'+ITEMS[h.out].name+' ×'+h.n);
    }
  }
  closeNpcModal();saveMeta();renderBag();renderMats();syncHUD();
}
function tickFollowers(dt){
  const previous=G.escorts||[];
  G.escorts=[];
  for(const [origin,job] of Object.entries(META.helpers||{})){
    const h=HELPERS[origin],working=job.left!=null;
    if(working&&job.left>0){
      job.left=Math.max(0,job.left-dt);
      if(!job.left){metaDirty=true;toast(h.name+' 已完工，回松梁小筑领取')}
    }
    const house=working&&helperHome();
    if(working&&!house)continue;
    const n=previous.find(p=>p.origin===origin)||{...h,id:'escort',origin,x:P.x,y:P.y,cd:.6,stepT:0};
    G.escorts.push(n);
    const sign=origin==='surface'?1:-1;
    if(house){
      n.x=house.x+sign*45;n.y=house.y+36;n.walking=false;continue;
    }
    let d=hyp(P.x-n.x,P.y-n.y);
    if(d>560||hitWall(n.x,n.y,10)){n.x=P.x;n.y=P.y;d=0}
    const direct=clearSight(n.x,n.y,P.x,P.y);
    const dest=direct?{x:P.x+sign*37,y:P.y+29}:P;
    const len=hyp(dest.x-n.x,dest.y-n.y)||1;
    const dir=direct?{x:(dest.x-n.x)/len,y:(dest.y-n.y)/len}:navStep(n.x,n.y);
    n.walking=false;
    if(dir&&dir!=='out'&&len>6){
      const step=Math.min(len,dt*Math.max(225,d*4));
      const x=n.x+dir.x*step,y=n.y+dir.y*step;
      if(!hitWall(x,y,11)){n.x=x;n.y=y;n.walking=true;n.stepT+=dt*10;n.face=Math.sign(dir.x)}
    }
    if((n.cd-=dt)>0)continue;
    const foe=powerTargets(n,338)[0];
    if(!foe){n.cd=.2;continue}
    n.face=Math.sign(foe.x-n.x);
    fireProjectile(n,shotAngle(n,foe),438,{gearShot:'bow',r:5,life:1,dmg:(8+plState().lv*.65)*(wearing('bamboo')?1.35:1),
      hit:new Set(),pierce:1},8);
    n.cd=1.4;
  }
}

// 展示所有本命印和适用人物。获取条件与奖励表共用物品编号。
function renderFinds(){
  const sections=[
    ['元素饰品', ['voltring','tidalband','snowpendant','firependant'].map(id=>[id,'灵术 · 符印 / 工作台 · '+costText(RECIPES.find(r=>r.out===id).cost)])],
    ['合成饰品',Object.entries(FUSIONS).map(([key,[,,,parts]])=>['find_'+key,
      (parts.length===2?'灵术 · 符印 / 工作台':'御灵秘法 / 锻器台')+'　'+parts.map(k=>ITEMS[k].name).join(' ＋ ')])],
    ['本命印',Object.keys(POWERS).map(id=>['seal_'+id,HERO_TRAITS[id].name+' · 科技树研习本命印后在工作台制作'])],
    ['工作台',Object.entries(FINDS).filter(([,row])=>row[5]).map(([key,row])=>['find_'+key,'研习灵术 · 符印，备齐 '+costText(row[5])])],
    ['守卫遗珍',Object.entries(HALL_WARDS).map(([lock,[,id]])=>['find_'+id,sealHint({lock}).split(' · ')[0]+'，解封后击败守卫'])],
    ['山野与异境', [...BIOME_KEYS,...REGION_KEYS,'cave','sky','ash','tide'].map(key=>['find_'+key,(REALMS[key]||BIOMES[key]).name+' · 民居或遗迹宝箱'])]
  ];
  const equipped=ACCESSORY_SLOTS.map(s=>META.equip[s]).filter(Boolean);
  const row=([id,hint])=>{
    const it=ITEMS[id],worn=equipped.includes(id);
    const state=worn?'已佩戴':bagCount(id)?'行囊中':'';
    return '<article class="find-row'+(worn?' worn':'')+'">'+itemArt(id)+'<div><b>'+it.name+'</b><em>'+state+'</em><p>'+it.desc+'</p><small>'+hint+'</small></div></article>';
  };
  const total=sections.reduce((n,[,rows])=>n+rows.length,0);
  $('findPane').innerHTML='<header>已佩戴 '+equipped.length+' / 4　·　切换武器保留饰品</header>'+
    (equipped.length?equipped.map(id=>row([id,'在行囊中点选装备位可以卸下'])).join(''):'')+
    '<h3>饰品手册 · '+total+' 件</h3><p>两件在工作台合成，三件在锻器台合成。先卸下材料饰品，合成会消耗每件各一个，成品只占一格，不能与原部件同戴。</p>'+sections.map(([title,rows],i)=>
      '<details'+(title==='本命印'?'':' open')+'><summary>'+title+' · '+rows.length+'</summary>'+rows.map(row).join('')+'</details>').join('');
}
