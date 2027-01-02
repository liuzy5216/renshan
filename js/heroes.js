// 人物携带所有成长与行囊。山图保存世界状态，人物为每张山图分别记下落脚点。
const HERO_TRAITS = {
  storm:{
    name:'听雷', color:'#efc267', desc:'每挥三刀，引雷连击附近两名敌人。',
    path:'M27 3 9 27h13l-3 18 20-26H25z M13 11 9 16m26 16-5 6',
    apply(m){ m.chain++; }
  },
  gale:{
    name:'逐风', color:'#87dac7', desc:'闪身穿敌可造成伤害，冷却缩短三成。',
    path:'M5 20c17 1 30-8 23-12-4-2-7 1-7 4 M8 26c28 0 39-8 31-13-3-2-6 1-6 4 M13 32c19-1 23 7 13 9-3 0-5-2-5-4',
    apply(m){ m.step=1; m.dashCd=Math.max(.3,m.dashCd*.7); }
  },
  flame:{
    name:'红莲', color:'#f28f6a', desc:'击中敌人使其燃烧三秒，斩妖回三点命。',
    path:'M22 43C9 40 4 28 14 15c0 6 1 8 4 9C25 15 18 9 23 4c13 11 4 19 10 21l4-9c8 14 1 24-10 27 5-6 3-11-2-16 1 8-9 9-3 16Z',
    apply(m){ m.burn++; m.drink+=3; }
  },
  frost:{
    name:'霜翎', color:'#abd8f6', desc:'每刀送出一道飞刃，命中的敌人减速。',
    path:'M24 4v40 M7 14l34 20 M7 34l34-20 M19 8l5 5 5-5 M19 40l5-5 5 5 M8 20l6-2-1-7 M40 28l-6 2 1 7 M13 37l1-7-6-2 M35 11l-1 7 6 2',
    apply(m){ m.throwB++; m.freeze++; }
  }
};

const HERO_STORE='renshan.heroes.v1';
const SLOTS=6;
let heroes=[], heroIndex=-1, saveSlots=Array(SLOTS).fill(null), curSlot=-1;
let saveScreen='', editLegacy=null, storageBlocked=false;

function currentHero(){ return heroes[heroIndex]||null; }
function heroTrait(hero=currentHero()){ return hero && HERO_TRAITS[hero.trait]; }
function applyHeroTrait(m){
  const trait=heroTrait();
  if(trait) trait.apply(m);
}
function heroTraitLine(){
  const t=heroTrait();
  if(!t)return '';
  const a=t.power;
  return '<p class="hero-skill"><b>'+heroEscape(currentHero().name)+' · '+t.name+'</b>　'+t.desc+
    '<br><b>F · '+a.name+'</b>　'+a.tip+' · '+a.mana+' 法力 · 冷却 '+a.cd+' 秒<br>专属饰品「'+a.seal+'」 · '+a.extra+'</p>';
}
function upgradeKit(meta){
  if(!meta.reserve)meta.reserve=['pick','hatchet'];
  if(!meta.equip)meta.equip={};
  // 旧器灵归还兵器，即使背包暂时超出容量也不销毁装备。
  for(const p of meta.pets||[]){
    if(!ITEMS[p.item])continue;
    const s=meta.bag.find(o=>o.id===p.item);
    if(s)s.n++;else meta.bag.push({id:p.item,n:1});
  }
  delete meta.pets;delete meta.tamed;
  return meta;
}

// 旧版的独立山图各有自己的行囊。迁移时每张图都保留一位可命名、可选天赋的人物。
function heroMeta(src={}){
  const bag=[], equip=src.equip||{}, raw=(src.bag||[]).slice();
  for(const [id,n] of Object.entries(src.mats||{})) raw.push({id,n});
  for(const b of raw){
    if(!b || !ITEMS[b.id] || !(b.n>0)) continue;
    const prev=bag.find(x=>x.id===b.id);
    if(prev) prev.n+=b.n|0;
    else bag.push({id:b.id,n:b.n|0});
  }
  if(src.eqv!==2) migrateEquip(equip,bag);
  return upgradeKit({coins:Math.max(0,src.coins|0),soul:Math.max(0,src.soul|0), lv:src.lv||{}, pl:src.pl||null,
    craft:src.craft||{},bag,equip,eqv:2,tamed:src.tamed||{},codex:src.codex||{},
    pack:src.pack||[],techVersion:2,helpers:src.helpers||{},tech:src.tech||{},designs:src.designs||{},research:src.research||0,reserve:src.reserve,pets:src.pets});
}

function selectHero(i){
  heroIndex=heroes[i]?i:-1;
  selectedTech=null;
  const hero=currentHero();
  META=hero?hero.meta:heroMeta();
  selectedTech=null;
  curSlot=hero && saveSlots[hero.last]?hero.last:-1;
  bagSel=0; eqSel=null; bagTab='inv';
  updateSoulUI();
  computeMods();
  updateTitleStats();
  updateSaveLine();
  updateStartBtn();
}

function saveWarning(message){
  let warning=$('saveWarning');
  if(!warning){
    warning=document.createElement('div');
    warning.id='saveWarning';
    warning.setAttribute('role','alert');
    $('stage').appendChild(warning);
  }
  warning.textContent=message;
}

function loadMeta(){
  try{
    const saved=JSON.parse(localStorage.getItem(HERO_STORE)||'null');
    if(saved){
      if(!Array.isArray(saved.heroes)||!Array.isArray(saved.slots)) throw Error('存档格式异常');
      heroes=saved.heroes;
      for(const hero of heroes){
        upgradeKit(hero.meta);
        migrateResearch(hero);
        if(hero.trait&&!heroTrait(hero)){
          // 被移除的路线退还所花的特长点。清除旧标记后重复读档不会再退。
          const p=hero.meta.pl;
          for(const key of Object.keys(p?.perks||{})){
            if(!key.startsWith('path_'+hero.trait))continue;
            p.pp=(p.pp|0)+(p.perks[key]|0);
            delete p.perks[key];
          }
          hero.trait=null;
        }
      }
      saveSlots=saved.slots;
      selectHero(saved.current);
      return;
    }
    const legacy=JSON.parse(localStorage.getItem('renshan.slots.v1')||'{}')||{};
    const globalMeta=JSON.parse(localStorage.getItem(META_KEY)||'null');
    let selected=0;
    for(let i=0;i<SLOTS;i++){
      const sv=legacy.slots && legacy.slots[i];
      if(!sv) continue;
      if(i===legacy.cur) selected=heroes.length;
      const meta=heroMeta(sv);
      if(globalMeta){
        meta.soul=globalMeta.soul|0;
        meta.lv={...globalMeta.lv};
      }
      heroes.push({name:'山客'+cnNum(i+1),trait:null,meta,last:i,visits:{[i]:{p:sv.p,realm:'surface'}}});
      for(const key of ['bag','equip','craft','eqv','pl','pets','tamed','codex']) delete sv[key];
      sv.name='山'+cnNum(i+1);
      saveSlots[i]=sv;
    }
    if(!heroes.length && globalMeta){
      heroes.push({name:'故人',trait:null,meta:heroMeta(globalMeta),last:-1,visits:{}});
    }
    selectHero(selected);
    if(heroes.length) writeSlots();
  }catch(err){
    storageBlocked=true;
    saveWarning('无法读取本地存档，本次进度仅在当前页面保留。');
  }
}

// 一次写入人物与山图，避免木箱和背包只保存到其中一端。
function writeSlots(){
  if(storageBlocked) return;
  try{
    const data={heroes,slots:saveSlots,current:heroIndex};
    const json=JSON.stringify(data);
    localStorage.setItem(HERO_STORE,json);
    if($('saveWarning')) $('saveWarning').remove();
  }catch(err){
    saveWarning('存档写入失败，请检查浏览器的本地存储权限与剩余空间。');
  }
}
function saveNow(){
  const hero=currentHero();
  if(curSlot<0 || !hero || G.state==='title') return;
  const sv=snapshot();
  sv.name=saveSlots[curSlot].name;
  hero.visits[curSlot]={atlas:G.atlas,arena:arenaRecord(),p:sv.p,realm:sv.realm,caveFrom:sv.caveFrom,returnGate:sv.g.returnGate,flight:realmId==='sky'?P.flight:undefined};
  saveSlots[curSlot]=sv;
  writeSlots();
}
function saveMeta(){
  if(G.state==='title') writeSlots();
  else saveNow();
}

function enterMountain(i, newName){
  const hero=currentHero(), sv=saveSlots[i];
  if(!heroTrait(hero) || G.state!=='title' || (!sv && !newName)) return;
  saveScreen='';
  curSlot=hero.last=i;
  if(sv){
    const visit=hero.visits[i];
    const world=selectRealmSave(sv,visit?.realm,visit?.caveFrom);
    const arena=visit?.arena;
    startRun({load:{...world,atlas:visit?.atlas,arena,g:{...world.g,returnGate:visit?.returnGate},p:visit?.p,flight:visit?.flight}});
  }else{
    saveSlots[i]={name:newName};
    startRun({});
  }
  const power=heroTrait().power;
  banner(hero.name+' · '+heroTrait().name,'F · '+power.name+'　'+power.tip);
}
function heroPrimaryAction(){
  if(bagOpen || forgeOpen || saveScreen) return;
  if(currentHero()&&!heroTrait()){
    openSaves('heroes');renderSaves('create',currentHero());
  }else if(!heroTrait()) openSaves();
  else if(curSlot<0) openSaves('worlds');
  else enterMountain(curSlot);
}

function updateSaveLine(){
  const hero=currentHero(), t=heroTrait(), sv=saveSlots[curSlot];
  let line='初入山中，先选一门天赋。';
  if(hero){
    line=hero.name+' · '+(t?t.name:'待选天赋')+' · 境 '+plState().lv;
    if(sv) line+='　/　'+sv.name+' · 第 '+(sv.g?.dc||1)+' 天';
  }
  setText($('saveLine'),line);
}
function updateStartBtn(){
  $('bagBtn').hidden=!currentHero();
  setText($('startBtn'),heroTrait() && curSlot>=0?'继续入山':'入山');
}

// 人物与世界选择
function heroEscape(value){
  const el=document.createElement('span');
  el.textContent=value;
  return el.innerHTML;
}
function traitEmblem(t){
  return '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="color:'+t.color+'"><path d="'+t.path+'"/></svg>';
}
function heroKeydown(e){
  if(!saveScreen) return false;
  if(e.key==='Escape' && !e.isComposing){ e.preventDefault(); closeSaves(); }
  return true;
}
function openSaves(mode){
  if(G.state!=='title') return;
  hideOverlay('title');
  showOverlay('saves');
  renderSaves(mode || (heroes.length?'heroes':'create'));
}
function closeSaves(){
  if(saveScreen==='worlds' || (saveScreen==='create' && heroes.length)){
    renderSaves('heroes');
    return;
  }
  saveScreen='';
  hideOverlay('saves');
  showOverlay('title');
  updateSaveLine(); updateStartBtn();
}
function saveRow(action,i,emblem,name,desc,label,selected){
  return '<div class="hero-row'+(selected?' is-current':'')+'">'+
    '<button type="button" class="hero-pick" data-'+action+'="'+i+'">'+emblem+
    '<span><b>'+heroEscape(name)+'</b><small>'+heroEscape(desc)+'</small></span><em>'+label+' ›</em></button>'+
    '<button type="button" class="hero-delete" data-del-'+action+'="'+i+'">删除</button></div>';
}
function suggestedName(list,names){
  const taken=name=>list.some(x=>x && x.name===name);
  let n=1;
  while(taken('无名'+n)) n++;
  const available=names.filter(s=>!taken(s));
  return available[Math.floor(Math.random()*available.length)]||'无名'+n;
}
function renderSaves(mode,legacy=null){
  armKey=null;
  saveScreen=mode;
  editLegacy=legacy;
  const screen=$('saves'), box=$('saveList'), h=currentHero();
  let html='',title,kicker,tip,back='返回标题',name='';
  if(mode==='create'){
    title=legacy?'传承人物':'创建人物';
    kicker='壹　/　人物';
    tip=legacy?'山图、行囊和等级保留，旧路线的独门特长点已退回。请重新选择出身。':'选一门与生俱来的天赋，随人物踏入每一座山。';
    if(heroes.length) back='返回人物';
    name=legacy?legacy.name:suggestedName(heroes,[...'林楚白江柳宋谢方'].flatMap(s=>['归鹤','听澜','知秋','怀朔','若竹','寒川','观月','云岫'].map(t=>s+t)));
    html='<form id="heroForm"><label class="hero-field">姓名<input type="text" id="heroName" maxlength="10" autocomplete="off" spellcheck="false"></label>'+
      '<div class="trait-options" role="group" aria-label="天赋">';
    for(const [key,t] of Object.entries(HERO_TRAITS)){
      html+='<button type="button" data-trait="'+key+'" aria-pressed="'+(key==='storm')+'">'+traitEmblem(t)+
        '<span><b>'+t.name+' · '+t.power.name+'</b><small>'+t.power.tip+'</small><small>专属制作 · '+t.power.seal+'</small></span></button>';
    }
    html+='</div><button class="hero-submit" type="submit">'+(legacy?'传承':'创建')+'并选择山图</button></form>';
  }else if(mode==='heroes'){
    title='选择人物';
    kicker='壹　/　人物';
    tip='行囊、修行、科技、宠物与图鉴都跟随人物。';
    heroes.forEach((hero,i)=>{
      const t=heroTrait(hero), level=hero.meta.pl?.lv||1;
      html+=saveRow('hero',i,t?traitEmblem(t):'<i>旧</i>',hero.name,
        (t?t.name:'旧档 · 待选天赋')+'　·　境 '+level+'　·　已入 '+Object.keys(hero.visits).length+' 座山',t?'选择':'传承',i===heroIndex);
    });
    html+='<button type="button" class="hero-add" data-create>＋　创建人物</button>';
  }else{
    title='选择山图';
    kicker='贰　/　山图';
    tip=h.name+' · '+heroTrait().name+'　/　所有人物共享山图中的建筑、宝箱和探索进度。';
    back='切换人物';
    saveSlots.forEach((sv,i)=>{
      if(!sv) return;
      const g=sv.g||{}, v=h.visits[i];
      html+=saveRow('world',i,'<i>'+cnNum(i+1)+'</i>',sv.name,
        '第 '+(g.dc||1)+' 天　·　斩妖 '+(g.kills||0)+'　·　'+(v?REALMS[v.realm].name:'初入'),v?'继续':'入山',i===curSlot);
    });
    if(saveSlots.includes(null)){
      name=suggestedName(saveSlots,['暮雪','烟雨','霜河','朱霞','鹤鸣','浮云','松风','清泉','沉星','落梅'].flatMap(s=>[...'山峰谷岭涧川'].map(t=>s+t)));
      html+='<form id="worldForm"><label class="hero-field">新山图<input type="text" id="worldName" maxlength="10" autocomplete="off" spellcheck="false"></label>'+
        '<button class="hero-submit" type="submit">开山入境</button></form>';
    }else tip+=' 山图已满（6/6）。';
  }
  screen.querySelector('.lv-title').textContent=title;
  screen.querySelector('.lv-kicker').textContent=kicker;
  screen.querySelector('.saves-tip').textContent=tip;
  setText($('savesBack'),back);
  box.innerHTML=html;
  const field=mode==='create'?$('heroName'):mode==='worlds'?$('worldName'):null;
  if(field){
    field.value=name;
    field.addEventListener('focus',()=>field.select());
    field.addEventListener('input',()=>field.setCustomValidity(''));
  }
  screen.scrollTop=0;
}

$('saveList').addEventListener('submit',function(e){
  e.preventDefault();
  const creating=e.target.id==='heroForm';
  const field=$(creating?'heroName':'worldName'), name=field.value.trim();
  const list=creating?heroes:saveSlots;
  if(!name || list.some(x=>x && x!==editLegacy && x.name===name)){
    field.setCustomValidity(!name?'请填写名字。':'名字重复，请换一个。');
    field.reportValidity();
    return;
  }
  if(!creating){
    const i=saveSlots.indexOf(null);
    if(i>=0) enterMountain(i,name);
    return;
  }
  const trait=e.target.querySelector('[aria-pressed="true"]').dataset.trait;
  if(!Object.hasOwn(HERO_TRAITS,trait))return;
  const hero=editLegacy||{meta:heroMeta(),last:-1,visits:{}};
  hero.name=name; hero.trait=trait;
  if(!editLegacy) heroes.push(hero);
  selectHero(heroes.indexOf(hero));
  writeSlots();
  renderSaves('worlds');
});

$('saveList').addEventListener('click',function(e){
  const btn=e.target.closest('button');
  if(!btn || btn.type==='submit') return;
  const d=btn.dataset;
  if(d.trait){
    this.querySelectorAll('[data-trait]').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
  }else if('create' in d) renderSaves('create');
  else if('hero' in d){
    const i=Number(d.hero);
    if(!heroTrait(heroes[i])) return renderSaves('create',heroes[i]);
    selectHero(i); writeSlots(); renderSaves('worlds');
  }else if('world' in d) enterMountain(Number(d.world));
  else if('delHero' in d){
    const i=Number(d.delHero);
    if(!armConfirm('hero'+i,btn,'确认删人物')) return;
    const prev=currentHero();
    heroes.splice(i,1);
    selectHero(Math.max(0,heroes.indexOf(prev)));
    writeSlots(); renderSaves(heroes.length?'heroes':'create');
  }else if('delWorld' in d){
    const i=Number(d.delWorld);
    if(!armConfirm('world'+i,btn,'确认删山图')) return;
    saveSlots[i]=null;
    for(const hero of heroes){
      delete hero.visits[i];
      if(hero.last===i) hero.last=-1;
    }
    if(curSlot===i) curSlot=-1;
    writeSlots(); renderSaves('worlds');
  }
});

// 独门修行与通用修行共享特长点。每位山客有一条起点、两条分支和各自的终招。
Object.assign(HERO_TRAITS,{
  forge:{name:'铸星',color:'#ffb66a',desc:'开局多 26 点生命，采矿破岩更快。',path:'M6 12L30 4 40 16 26 22 32 41 25 44 18 24 8 26Z',apply(m){m.maxHp+=26;m.chop*=1.6}},
  moon:{name:'月隐',color:'#afa6ff',desc:'暴击率提高 14%，闪身冷却缩短 15%。',path:'M35 4A21 21 0 1 0 44 33Q12 42 35 4',apply(m){m.crit+=.14;m.dashCd*=.85}},
  grove:{name:'青萝',color:'#a0e58b',desc:'每次击杀恢复 5 点生命，近战附毒。',path:'M6 40Q2 6 42 4Q45 39 14 38L33 14Z',apply(m){m.drink+=5;m.venom=1}},
});
const LINEAGES={
  storm:['鸣雷','电弧','雷狱','引电','劫光','crit','chain','ult','shock','throwB'],
  gale:['疾行','凌空','踏云','分影','风切','speed','soar','dashDist','back','echo'],
  flame:['余烬','烬甲','焚心','火雨','燎原','dmg','maxHp','drink','burn','firefan'],
  frost:['霜锋','凝雪','冰心','碎晶','万箭','bladeLen','freeze','guard','crit','throwB'],
  forge:['锻骨','玄甲','回震','重击','崩岳','maxHp','guard','thorns','dmg','quake'],
  moon:['轻步','藏锋','断影','星芒','逐月','speed','crit','echo','dashDist','back'],
  grove:['春生','根须','长青','荆棘','千藤','maxHp','drink','lifesteal','thorns','bladeLen'],
};
const ARTS={
  speed:[12,'移速 +12'],crit:[.08,'暴击率 +8%'],chain:[1,'增加连锁雷击'],ult:[.16,'怒斩 +16%'],
  shock:[1,'挥斩带震波'],throwB:[1,'多一道飞刃'],soar:[1,'飞行消耗降低三分之一'],dashDist:[.22,'闪身距离 +22%'],
  back:[1,'挥刀时追加背斩'],echo:[1,'挥斩追加残影'],dmg:[.09,'兵器伤害 +9%'],maxHp:[25,'生命 +25'],
  drink:[4,'每次击杀恢复 4 生命'],burn:[1,'增强灼烧'],firefan:[1,'挥斩附带火扇'],bladeLen:[14,'刃长 +14'],
  freeze:[1,'加强霜冻'],guard:[1,'减伤 6%'],thorns:[1,'受击震退敌人'],quake:[1.2,'落刃震地'],lifesteal:[.055,'近战吸血 5.5%'],wrath:[1,'击杀怒气 +45%']
};
function personalSkills(){
  const key=currentHero()?.trait,t=LINEAGES[key];
  if(!t)return [];
  const id=i=>'path_'+key+i;
  return t.slice(0,5).map((name,i)=>({id:id(i),name,ch:name[0],stat:t[i+5],max:1,req:[2,4,8,4,8][i],
    parent:i?id([0,0,1,0,3][i]):null,desc:()=>ARTS[t[i+5]][1]}));
}
function trainHero(m){
  const learned=plState().perks;
  for(const p of personalSkills()){
    if(!learned[p.id])continue;
    const k=p.stat,v=ARTS[k][0];
    if(k==='dmg')m.dmg*=1+v;
    else if(k==='rangePower'){if(WTYPE[m.wtype].ranged)m.dmg*=1+v}
    else if(k==='quake')m.quake=Math.max(m.quake,v);
    else m[k]=(m[k]||0)+v;
  }
  m.crit=Math.min(m.crit,.62);m.dmgRed=Math.min(.54,m.dmgRed);
  m.lifesteal=Math.min(m.lifesteal,.12);m.speed=Math.min(348,m.speed);
}
function lineagePanel(){
  const list=personalSkills();
  if(!list.length)return '';
  return '<div class="bag-sub">'+heroTrait().name+' · 独门修行</div><div class="lineage">'+list.map(pk=>{
    const st=perkState(pk),hint=st.n?'已掌握':!st.parentOk?'先学'+perkById(pk.parent).name:'境 '+pk.req+' · 1 特长点';
    return '<button class="'+(st.n?'learnt':'')+'" type="button" data-learn="'+pk.id+'" '+(st.can?'':'disabled')+'><b>'+pk.name+'</b><span>'+pk.desc()+'</span><small>'+hint+'</small></button>';
  }).join('')+'</div>';
}

// 每种出身的两条修行路线用同一套前置和特长点结算。
Object.assign(HERO_TRAITS,{
  horus:{name:'荷鲁斯',color:'#449a93',desc:'闪身更远，暴击率 +8%。',path:'M3 21Q24 2 45 21Q24 39 3 21M24 13V29L17 41M30 28L38 37',apply(m){m.crit+=.08;m.dashDist+=.2}},
  gearborn:{name:'铜芯人',color:'#bd7952',mind:6,desc:'初始智慧 6，减伤 7%，移速降低 5%。',path:'M5 12H43V36H5Z M10 4V12M38 4V12M15 20V26M33 20V26M19 31H29',apply(m){m.dmgRed+=.07;m.speed*=.95}},
  porcelain:{name:'琉璃机偶',color:'#56bbca',mind:10,mana:24,desc:'初始智慧 10，法力 +24，生命上限降低 15。',path:'M24 2L41 21L24 46L7 21Z M7 21H41M24 2V46M15 21L24 34L33 21',apply(m){m.maxHp-=15}}
});
Object.assign(ARTS,{mana:[20,'法力上限 +20'],focus:[.25,'瞄准加速 25%'],rangePower:[.18,'远程伤害 +18%']});
Object.assign(LINEAGES,{
  horus:['鹰视','流沙','天穹','审判','金翼','crit','dashDist','soar','dmg','chain'],
  gearborn:['铁甲','重轴','碾压','电枢','震雷','guard','maxHp','quake','shock','chain'],
  porcelain:['蓄流','凝镜','幻影','流火','飞光','mana','freeze','echo','rangePower','focus']
});
