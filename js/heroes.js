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
  return t?'<p class="hero-skill"><b>'+heroEscape(currentHero().name)+' · '+t.name+'</b>　'+t.desc+'</p>':'';
}
function heroPetRecord(p){
  return {item:p.item,mode:p.mode||'follow',ax:Math.round(p.ax||0),ay:Math.round(p.ay||0)};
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
  return {soul:Math.max(0,src.soul|0), lv:src.lv||{}, pl:src.pl||null,
    craft:src.craft||{},bag,equip,eqv:2,tamed:src.tamed||{},codex:src.codex||{},
    pets:(src.pets||[]).filter(p=>p&&ITEMS[p.item]).map(heroPetRecord)};
}

function selectHero(i){
  heroIndex=heroes[i]?i:-1;
  const hero=currentHero();
  META=hero?hero.meta:heroMeta();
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
    // 器灵寻路时持有实体引用，存档只记录可移植的状态。
    const json=JSON.stringify(data,(k,v)=>k==='pets' && Array.isArray(v)?v.map(heroPetRecord):v);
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
  hero.visits[curSlot]={p:sv.p,realm:sv.realm};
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
  if(hero.last!==i) for(const pet of META.pets) if(pet.mode==='guard') pet.mode='follow';
  curSlot=hero.last=i;
  if(sv){
    const visit=hero.visits[i];
    const world=selectRealmSave(sv,visit?.realm);
    startRun({load:{...world,p:visit?.p}});
  }else{
    saveSlots[i]={name:newName};
    startRun({});
  }
  banner(hero.name+' · '+heroTrait().name, heroTrait().desc);
}
function heroPrimaryAction(){
  if(bagOpen || forgeOpen || saveScreen) return;
  if(!heroTrait()) openSaves();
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
  return names.find(s=>!taken(s))||'无名'+n;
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
    tip=legacy?'保留旧山图里的行囊与修行，为这位故人选一门天赋。':'选一门与生俱来的天赋，随人物踏入每一座山。';
    if(heroes.length) back='返回人物';
    name=legacy?legacy.name:suggestedName(heroes,['归鹤','听澜','知秋','怀朔','白榆','寒川']);
    html='<form id="heroForm"><label class="hero-field">姓名<input type="text" id="heroName" maxlength="10" autocomplete="off" spellcheck="false"></label>'+
      '<div class="trait-options" role="group" aria-label="天赋">';
    for(const [key,t] of Object.entries(HERO_TRAITS)){
      html+='<button type="button" data-trait="'+key+'" aria-pressed="'+(key==='storm')+'">'+traitEmblem(t)+
        '<span><b>'+t.name+'</b><small>'+t.desc+'</small></span></button>';
    }
    html+='</div><button class="hero-submit" type="submit">'+(legacy?'传承':'创建')+'并选择山图</button></form>';
  }else if(mode==='heroes'){
    title='选择人物';
    kicker='壹　/　人物';
    tip='行囊、修行、器灵与图鉴都跟随人物。';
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
      name=suggestedName(saveSlots,['暮雪山','烟雨峰','霜河谷','朱霞岭','鹤鸣涧','浮云川']);
      html+='<form id="worldForm"><label class="hero-field">新山图<input type="text" id="worldName" maxlength="10" autocomplete="off" spellcheck="false"></label>'+
        '<button class="hero-submit" type="submit">开山入境</button></form>';
    }else tip+=' 山图已满（6/6）。';
  }
  screen.querySelector('.lv-title').textContent=title;
  screen.querySelector('.lv-kicker').textContent=kicker;
  screen.querySelector('.saves-tip').textContent=tip;
  setText($('savesBack'),back);
  box.innerHTML=html;
  const field=$('heroName')||$('worldName');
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
