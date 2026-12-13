// 《刃山》HUD 状态同步、行囊背包、快捷栏、锻造/锻器台、大地图/小地图、存档界面

// ================= HUD =================
var el = {
  hud:$('hud'), killNum:$('killNum'), timeNum:$('timeNum'), threatNum:$('threatNum'),
  hpFill:$('hpFill'), hpText:$('hpText'),
  rageFill:$('rageFill'), rageBar:$('rageBar'), mats:$('mats'),
  banner:$('banner'), bestTime:$('bestTime'), matTotal:$('matTotal')
};
var hudCache = {};

function setText(node, v){
  if(!node) return;
  v=String(v);
  if(node.textContent!==v) node.textContent=v;
}

function syncHUD(){
  if(!G.mods) return;
  el.hpFill.style.transform = 'scaleX(' + clamp(P.hp/P.maxHp,0,1).toFixed(3) + ')';
  setText(el.hpText, Math.ceil(Math.max(0,P.hp)));
  el.rageFill.style.transform = 'scaleX(' + clamp(G.rage/100,0,1).toFixed(3) + ')';
  var ready = G.rage>=100;
  if(hudCache.ready!==ready){ hudCache.ready=ready; el.rageBar.classList.toggle('ready', ready); }
  setText(el.killNum, G.kills);
  var PLh=plState(), xf=$('xpFill');
  if(xf) xf.style.transform='scaleX('+clamp(PLh.xp/xpNeed(PLh.lv),0,1).toFixed(3)+')';
  setText($('lvText'), PLh.lv+((PLh.pts||PLh.pp)?' ·':''));
  setText(el.timeNum, fmtTime(G.elapsed));
  setText(el.threatNum, cnNum(clamp(G.threat,1,20)));
  var dh=$('dayHud');
  if(dh){
    var ds=getDayState();
    dh.classList.toggle('is-night', ds.isNight);
    setText($('dayIcon'), ds.icon);
    setText($('dayPhase'), ds.phase);
    setText($('dayNum'), '第'+(G.dayCount||1)+'天');
    var df=$('dayFill'); if(df) df.style.transform='scaleX('+clamp(ds.prog,0,1).toFixed(3)+')';
  }
  renderMats();
  renderQuickbar();
}

var quickCache='';
function renderQuickbar(){
  var qb=$('quickbar');
  if(!qb) return;
  var html='';
  for(var i=0;i<5;i++){
    var s=META.bag[i];
    if(s && ITEMS[s.id]){
      var it=ITEMS[s.id];
      html+='<div class="quick-slot" data-qidx="'+i+'" title="'+it.name+'">'
          +'<span class="qk-num">'+(i+1)+'</span>'
          +it.ch
          +(s.n>1?'<span class="qk-cnt">'+s.n+'</span>':'')
          +'</div>';
    } else {
      html+='<div class="quick-slot empty" data-qidx="'+i+'">'
          +'<span class="qk-num">'+(i+1)+'</span>'
          +'</div>';
    }
  }
  if(html!==quickCache){ quickCache=html; qb.innerHTML=html; }
}

function triggerQuickSlot(idx){
  var s=META.bag[idx];
  if(!s || !ITEMS[s.id]) return;
  var it=ITEMS[s.id];
  if(it.kind==='use'){
    useItem(s.id);
  } else if(it.kind==='gear'){
    equipItem(s.id);
  } else if(it.kind==='place'){
    placeBench(s.id);
  } else if(it.kind==='build'){
    startBuild(s.id);
  }
}

var matCache='';
function renderMats(){
  if(!el.mats) return;
  var html='';
  for(var i=0;i<MATS.length;i++){
    var m=MATS[i], n=bagCount(m.id);
    html+='<span class="mat '+m.id+(n>0?' has':'')+'"><i>'+m.ch+'</i><b>'+n+'</b></span>';
  }
  if(html!==matCache){ matCache=html; el.mats.innerHTML=html; }
}

var bannerTimer=null;
function banner(main, sub){
  el.banner.innerHTML='';
  var a=document.createElement('div'); a.className='b-main'; a.textContent=main;
  el.banner.appendChild(a);
  if(sub){ var b=document.createElement('div'); b.className='b-sub'; b.textContent=sub; el.banner.appendChild(b); }
  el.banner.classList.remove('show');
  void el.banner.offsetWidth;
  el.banner.classList.add('show');
  if(bannerTimer) clearTimeout(bannerTimer);
  bannerTimer=setTimeout(function(){ el.banner.classList.remove('show'); }, 2000);
}

function showOverlay(id){ var n=$(id); if(n) n.classList.remove('is-hidden'); }
function hideOverlay(id){ var n=$(id); if(n) n.classList.add('is-hidden'); }


function metaLv(id){ return (META.lv[id]|0)||0; }
function loadMeta(){
  try{
    var o = JSON.parse(localStorage.getItem(META_KEY)||'null');
    if(o && typeof o==='object'){
      META.soul = Math.max(0, o.soul|0);
      META.lv = (o.lv && typeof o.lv==='object') ? o.lv : {};
      META.craft = (o.craft && typeof o.craft==='object') ? o.craft : {};
      META.equip = (o.equip && typeof o.equip==='object') ? o.equip : {};
      META.pl = (o.pl && typeof o.pl==='object') ? o.pl : null;
      META.pets = (o.pets && o.pets.length) ? o.pets.filter(function(x){ return x && ITEMS[x.item]; }) : [];
      META.tamed = (o.tamed && typeof o.tamed==='object') ? o.tamed : {};
      var raw = (o.bag && o.bag.length) ? o.bag : [];
      // 旧存档：材料并进背包
      if(o.mats && typeof o.mats==='object'){
        for(var mk in o.mats){ var mn=o.mats[mk]|0; if(mn>0) raw.push({id:mk, n:mn}); }
      }
      var merged=[], seen={};
      for(var bi=0;bi<raw.length;bi++){
        var b=raw[bi];
        if(!b || !ITEMS[b.id]) continue;
        var bn=Math.max(0, b.n|0);
        if(bn<=0) continue;
        if(seen[b.id]!=null) merged[seen[b.id]].n+=bn;
        else { seen[b.id]=merged.length; merged.push({id:b.id, n:bn}); }
      }
      META.bag = merged.slice(0, bagCap());
      if(o.eqv!==2) migrateEquip(META.equip, META.bag);
      META.eqv=2;
    }
  }catch(e){}
}
function saveMeta(){
  try{ localStorage.setItem(META_KEY, JSON.stringify(META)); }catch(e){}
}
function upgCost(u){
  var n = metaLv(u.id);
  return Math.round(u.base*(1+0.9*n));
}
function soulReward(){
  return Math.max(1, Math.round(G.kills*0.4 + G.elapsed/40));
}
function updateSoulUI(){
  var a=$('soulNum'), b=$('soulNum2');
  if(a) a.textContent = META.soul;
  if(b) b.textContent = META.soul;
}
function renderForge(){
  var box=$('forgeList');
  if(!box) return;
  var html='';
  for(var i=0;i<UPG.length;i++){
    var u=UPG[i], n=metaLv(u.id), full=n>=u.max, cost=upgCost(u), can=META.soul>=cost;
    var pips='';
    for(var q=0;q<u.max;q++) pips+='<i class="'+(q<n?'on':'')+'"></i>';
    var line = full ? ('已至极限 · '+u.desc(n)) : ('下一级 '+u.desc(n+1)+(n>0?' · 现在 '+u.desc(n):''));
    html+='<button class="frow'+(full?' max':'')+'" type="button" data-upg="'+u.id+'"'+(full?' disabled':'')+'>'
        + '<span class="fch">'+u.ch+'</span>'
        + '<span class="fmeta">'
        +   '<span class="fname">'+u.name+'</span>'
        +   '<span class="fdesc">'+line+'</span>'
        +   '<span class="fpips">'+pips+'</span>'
        + '</span>'
        + '<span class="fcost'+(can&&!full?'':' no')+'">'+(full?'满':cost+' 刃魄')+'</span>'
        + '</button>';
  }
  box.innerHTML=html;
  updateSoulUI();
}
function buyUpg(id){
  var u=null;
  for(var i=0;i<UPG.length;i++) if(UPG[i].id===id) u=UPG[i];
  if(!u) return;
  var n=metaLv(id);
  if(n>=u.max) return;
  var cost=upgCost(u);
  if(META.soul<cost) return;
  META.soul-=cost;
  META.lv[id]=n+1;
  saveMeta();
  SFX.unlock();
  var fn=SFX.upgrade||SFX.pickup||SFX.level||SFX.wave;
  if(fn) fn();
  renderForge();
  if(G.state==='title'||G.state==='dead') computeMods();
}
function openForge(){
  SFX.unlock();
  forgeOpen=true;
  renderForge();
  if(G.state==='title') hideOverlay('title');
  if(G.state==='dead') hideOverlay('dead');
  showOverlay('forge');
}
function closeForge(){
  forgeOpen=false;
  hideOverlay('forge');
  if(G.state==='title') showOverlay('title');
  if(G.state==='dead') showOverlay('dead');
  updateSoulUI();
}


function renderSkill(){
  var box=$('skillPane');
  if(!box) return;
  var p=plState(), need=xpNeed(p.lv), i, html='';
  html+='<div class="lvl-head"><span class="lvl-big">境 '+cnNum(p.lv)+'</span>'
      + '<div class="bar xp"><i style="transform:scaleX('+clamp(p.xp/need,0,1).toFixed(3)+')"></i></div>'
      + '<span class="lvl-xp">'+Math.floor(p.xp)+' / '+need+'</span></div>';
  html+='<p class="lvl-pts">属性点<b>'+p.pts+'</b>　·　特长点<b>'+p.pp+'</b>　<span style="opacity:.6">斩妖、劈障碍得经验；每升一境 +3 属性点，逢双境 +1 特长点</span></p>';
  html+='<div class="bag-sub" style="margin-top:6px">属性</div><div class="attr-grid">';
  for(i=0;i<ATTRS.length;i++){
    var a=ATTRS[i], v=p.attr[a.id]|0;
    html+='<div class="attr"><span class="ac">'+a.ch+'</span><span><span class="an">'+a.name+'<b>'+v+'</b></span><span class="ad">每点 '+a.desc+'</span></span>'
        + '<button class="plus-btn" type="button" data-attr="'+a.id+'"'+(p.pts>0?'':' disabled')+' aria-label="加一点'+a.name+'">+</button></div>';
  }
  var bu=p.bagUp|0, bfull=bu>=BAG_UP_MAX, bc=bagUpCost();
  html+='<div class="attr attr-wide"><span class="ac">囊</span><span><span class="an">扩行囊<b>'+bagCap()+' 格</b></span>'
      + '<span class="ad">'+(bfull?'已扩到头':('花 '+bc+' 属性点，多 '+BAG_STEP+' 格（递增，封顶 8 点）'))+'</span></span>'
      + '<button class="plus-btn wide" type="button" data-bagup="1"'+(!bfull && p.pts>=bc?'':' disabled')+'>'+(bfull?'满':('−'+bc))+'</button></div>';
  html+='</div>';

  // 技能树
  html+='<div class="bag-sub">特长 · 技能树</div><div class="tree">';
  var ROWH=106;
  for(var b=0;b<PERK_BRANCH.length;b++){
    var rows=0;
    for(i=0;i<PERKS.length;i++) if(PERKS[i].br===b) rows=Math.max(rows, PERKS[i].row+1);
    var H=rows*ROWH, lines='', nodes='';
    for(i=0;i<PERKS.length;i++){
      var pk=PERKS[i];
      if(pk.br!==b) continue;
      var st=perkState(pk);
      if(pk.parent){
        var pp=perkById(pk.parent), lit=(p.perks[pk.parent]|0)>0;
        lines+='<line x1="'+(pp.x*100)+'" y1="'+(pp.row*ROWH+76)+'" x2="'+(pk.x*100)+'" y2="'+(pk.row*ROWH-3)+'" class="'+(lit?'lit':'')+'"/>';
      }
      var cls='tnode'+(st.full?' full':st.n>0?' some':'')+(st.can?' can':'')+(!st.parentOk||!st.lvOk?' locked':'')+(perkSel===pk.id?' sel':'');
      var pips=''; for(var q=0;q<pk.max;q++) pips+='<i class="'+(q<st.n?'on':'')+'"></i>';
      nodes+='<button type="button" class="'+cls+'" data-perk="'+pk.id+'" style="left:'+(pk.x*100)+'%;top:'+(pk.row*ROWH)+'px">'
           + '<span class="tch">'+pk.ch+'</span><span class="tpips">'+pips+'</span><span class="tname">'+pk.name+'</span></button>';
    }
    html+='<div class="tbranch"><div class="tbr-name">'+PERK_BRANCH[b].name+'<small>'+PERK_BRANCH[b].sub+'</small></div>'
        + '<div class="tcanvas" style="height:'+H+'px"><svg class="tlines" viewBox="0 0 100 '+H+'" preserveAspectRatio="none">'+lines+'</svg>'+nodes+'</div></div>';
  }
  html+='</div>';

  // 选中特长的说明
  var sp=perkSel?perkById(perkSel):null;
  html+='<div class="tdetail">';
  if(!sp){
    html+='<span style="opacity:.6">点一个特长看说明。连线亮起表示前一个已学会，下一层就能学。</span>';
  } else {
    var s2=perkState(sp), why='';
    if(!s2.parentOk) why='先学「'+perkById(sp.parent).name+'」';
    else if(!s2.lvOk) why='境 '+cnNum(sp.req)+' 才能学';
    else if(s2.full) why='已学满';
    else if(p.pp<=0) why='特长点不够';
    html+='<span class="dn">'+sp.name+'</span>'
        + (s2.n>0 ? '现在：'+sp.desc(s2.n)+(s2.full?'':'　→　下一级：'+sp.desc(s2.n+1)) : sp.desc(1))
        + '<br><button class="mini-btn" type="button" data-learn="'+sp.id+'"'+(s2.can?'':' disabled')+'>'+(s2.n>0?'再学一级':'学会')+'（1 特长点）</button>'
        + (why?'<span class="twhy">'+why+'</span>':'');
  }
  html+='</div>';
  box.innerHTML=html;
}

// ================= 行囊：装备栏、页签、拖放 =================
function bagNote(msg){
  var n=$('bagNote'); if(n) n.textContent=msg||'';
  var a=$('anvilNote'); if(a && anvilOpen) a.textContent=msg||'';
  clearTimeout(bagNote.t);
  bagNote.t=setTimeout(function(){ if(n) n.textContent=''; if(a) a.textContent=''; }, 2600);
}
function renderEquip(){
  var box=$('eqGrid');
  if(!box) return;
  var slots=['blade','guard','grip','charm','armor','relic'], html='';
  for(var i=0;i<slots.length;i++){
    var sl=slots[i], id=META.equip[sl], it=ITEMS[id];
    html+='<div class="eqslot eq-'+sl+(eqSel===sl?' sel':'')+(it?'':' empty')+'" data-eq="'+sl+'">'
        + '<span class="eql">'+SLOTFULL[sl]+'</span>';
    if(it) html+='<span class="eqc">'+it.ch+'</span><span class="eqn">'+it.name+'</span>';
    else html+='<span class="eqc ghost">'+(sl==='blade'?'刀':SLOTNAME[sl])+'</span><span class="eqn">'+(sl==='blade'?'本命刀':'空')+'</span>';
    html+='</div>';
  }
  var m=computeMods();
  html+='<div class="eq-wt"><b>'+WTYPE[m.wtype].name+'</b>'+({blade:'均衡',axe:'宽·重·开山',spear:'长·快·一线',hammer:'慢·沉·震地'})[m.wtype]+'</div>';
  box.innerHTML=html;
  var st=$('eqStats');
  if(st){
    st.innerHTML='<span>刃伤<b>'+Math.round(m.dmg)+'</b></span><span>刃长<b>'+Math.round(m.bladeLen)+'</b></span>'
      + '<span>出手<b>'+(1/m.swingCd).toFixed(1)+'</b>/秒</span><span>生命<b>'+Math.round(m.maxHp)+'</b></span>'
      + '<span>走位<b>'+Math.round(m.speed)+'</b></span><span>减伤<b>'+Math.round((m.dmgRed||0)*100)+'%</b></span>'
      + '<span>暴击<b>'+Math.round((m.crit||0)*100)+'%</b></span><span>扫角<b>'+Math.round(m.arc*57.3)+'°</b></span>';
  }
}
function updateBagTabs(){
  var tabs=$('bagTabs');
  if(!tabs) return;
  var bs=tabs.querySelectorAll('button'), p=plState();
  for(var i=0;i<bs.length;i++){
    var t=bs[i].getAttribute('data-tab');
    bs[i].classList.toggle('on', t===bagTab);
    var label={inv:'行囊', skill:'修行', pets:'器灵'}[t];
    if(t==='skill' && (p.pts>0||p.pp>0)) label+='<span class="dot"></span>';
    if(t==='pets') label+=' '+(META.pets||[]).length+'/'+petCap();
    if(bs[i].innerHTML!==label) bs[i].innerHTML=label;
  }
  var panes=document.querySelectorAll('#bag .bag-pane');
  for(var j=0;j<panes.length;j++) panes[j].classList.toggle('is-hidden', panes[j].getAttribute('data-pane')!==bagTab);
}
function setBagTab(t){
  bagTab=t;
  if(t==='skill') renderSkill();
  if(t==='pets') renderPets();
  updateBagTabs();
}

// 指针拖放（鼠标与触屏通用）
var drag=null;
function dragTargets(on){
  var i, list;
  if(!drag) return;
  if(drag.from==='bag'){
    var it=ITEMS[drag.id];
    if(it && it.kind==='gear'){ var t=document.querySelector('#eqGrid [data-eq="'+it.slot+'"]'); if(t) t.classList.toggle('can', on); }
  } else {
    var g=$('bagGrid'); if(g) g.classList.toggle('can', on);
  }
  if(!on){ list=document.querySelectorAll('#bag .hov'); for(i=0;i<list.length;i++) list[i].classList.remove('hov'); }
}
function dragDown(ev){
  if(ev.button!==undefined && ev.button!==0) return;
  var t=ev.target.closest ? ev.target.closest('[data-slot],[data-eq]') : null;
  if(!t) return;
  if(t.hasAttribute('data-slot')){
    var i=parseInt(t.getAttribute('data-slot'),10), s=META.bag[i];
    if(!s) return;
    drag={from:'bag', i:i, id:s.id, x0:ev.clientX, y0:ev.clientY, el:null};
  } else {
    var sl=t.getAttribute('data-eq'), id=META.equip[sl];
    if(!id) return;
    drag={from:'eq', slot:sl, id:id, x0:ev.clientX, y0:ev.clientY, el:null};
  }
}
function dragMove(ev){
  if(!drag) return;
  if(!drag.el){
    if(hyp(ev.clientX-drag.x0, ev.clientY-drag.y0)<6) return;
    var g=document.createElement('div');
    g.className='drag-ghost';
    g.textContent=ITEMS[drag.id].ch;
    document.body.appendChild(g);
    drag.el=g;
    dragTargets(true);
  }
  drag.el.style.transform='translate('+(ev.clientX-26)+'px,'+(ev.clientY-26)+'px)';
  var list=document.querySelectorAll('#bag .hov'), i;
  for(i=0;i<list.length;i++) list[i].classList.remove('hov');
  var over=document.elementFromPoint(ev.clientX, ev.clientY);
  var h=over && over.closest ? over.closest('[data-eq],[data-slot],.slot') : null;
  if(h) h.classList.add('hov');
  ev.preventDefault();
}
function dragUp(ev){
  if(!drag) return;
  var d=drag; drag=null;
  if(!d.el) return;
  dragJust=true; setTimeout(function(){ dragJust=false; }, 0);
  d.el.parentNode.removeChild(d.el);
  drag=d; dragTargets(false); drag=null;
  var over=document.elementFromPoint(ev.clientX, ev.clientY);
  if(!over || !over.closest) return;
  var eqT=over.closest('[data-eq]'), slT=over.closest('.slot'), inGrid=over.closest('#bagGrid');
  if(d.from==='bag'){
    if(eqT){
      var it=ITEMS[d.id], want=eqT.getAttribute('data-eq');
      if(it.kind==='gear' && it.slot===want){ equipItem(d.id); eqSel=want; renderBag(); }
      else bagNote(it.name+' 放不进「'+SLOTFULL[want]+'」');
    } else if(slT && inGrid){
      // 行囊里换位置
      var j=slT.hasAttribute('data-slot') ? parseInt(slT.getAttribute('data-slot'),10) : META.bag.length-1;
      var all=inGrid.querySelectorAll('.slot'), idx=Array.prototype.indexOf.call(all, slT);
      if(!slT.hasAttribute('data-slot')) j=Math.min(idx, META.bag.length-1);
      if(j>=0 && j!==d.i && META.bag[d.i]){
        var tmp=META.bag[d.i]; META.bag[d.i]=META.bag[j]; META.bag[j]=tmp;
        bagSel=j; saveMeta(); renderBag();
      }
    }
  } else {
    if(inGrid) unequip(d.slot);
    else if(eqT && eqT.getAttribute('data-eq')!==d.slot) bagNote('那一格不放这个');
  }
}

// ================= 锻器台 =================
var AWAKEN_COST = {mo:4, cao:3};
function nearAnvil(){
  for(var i=0;i<builds.length;i++){
    if(builds[i].type!=='anvil') continue;
    if(hyp(builds[i].x-P.x, builds[i].y-P.y)<96) return builds[i];
  }
  return null;
}
function renderAnvil(){
  renderRecipeList($('anvilList'), 'anvil');
  var w=$('anvilWear');
  if(w){
    var id=META.equip.blade;
    w.textContent='手上　'+(id?ITEMS[id].name+'（'+WTYPE[ITEMS[id].wtype||'blade'].name+'）':'本命刀')
      +'　·　器灵 '+(META.pets||[]).length+'/'+petCap()+(chestPool().length?'　·　已连通 '+chestPool().length+' 个木箱':'');
  }
  var box=$('awakenList');
  if(!box) return;
  var html='', any=false, chips='';
  for(var k in AWAKEN_COST) chips+='<span class="ck'+(stockCount(k)<AWAKEN_COST[k]?' lack':'')+'">'+MATCH[k]+AWAKEN_COST[k]+'</span>';
  var full=(META.pets||[]).length>=petCap();
  var rows=[];
  if(META.equip.blade && ITEMS[META.equip.blade]) rows.push({id:META.equip.blade, hand:true});
  for(var i=0;i<META.bag.length;i++) rows.push({id:META.bag[i].id, hand:false});
  for(var r=0;r<rows.length;r++){
    var it=ITEMS[rows[r].id];
    if(!it || it.kind!=='gear' || it.slot!=='blade') continue;
    any=true;
    var wt=it.wtype||'blade', pd=PETDEF[wt], free=isTamed(rows[r].id);
    html+='<button class="frow" type="button" data-awaken="'+rows[r].id+'"'+(rows[r].hand?' data-hand="1"':'')+(full?' disabled':'')+'>'
        + '<span class="fch">'+it.ch+'</span>'
        + '<span class="fmeta"><span class="fname">'+(free?'化回 ':'唤醒 ')+it.name+(rows[r].hand?'（手上这把）':'')+'</span><span class="fdesc">'+pd.desc+'</span></span>'
        + '<span class="fcost">'+(full?'器灵已满':(free?'免费 · 曾是器灵':chips))+'</span></button>';
  }
  if(!any) html='<p class="pet-empty">没有能唤的兵器。先在上面锻一把斧、枪或锤。</p>';
  box.innerHTML=html;
}
function openAnvil(){
  if(!nearAnvil()) return;
  SFX.unlock();
  anvilOpen=true;
  renderAnvil();
  showOverlay('anvil');
  if(G.state==='playing'){ G.state='anvil'; input.attack=false; }
}
function closeAnvil(){
  anvilOpen=false;
  hideOverlay('anvil');
  if(G.state==='anvil'){ G.state='playing'; input.attack=input.mouseDown; }
}


function bagIndex(id){
  for(var i=0;i<META.bag.length;i++) if(META.bag[i].id===id) return i;
  return -1;
}
function bagCount(id){
  var i=bagIndex(id);
  return i<0?0:META.bag[i].n;
}
function bagAdd(id, n){
  if(!ITEMS[id]) return false;
  var i=bagIndex(id);
  if(i>=0){ META.bag[i].n+=n; return true; }
  if(META.bag.length>=bagCap()) return false;
  META.bag.push({id:id, n:n});
  return true;
}
function bagTake(id, n){
  var i=bagIndex(id);
  if(i<0 || META.bag[i].n<n) return false;
  META.bag[i].n-=n;
  if(META.bag[i].n<=0) META.bag.splice(i,1);
  return true;
}
// 工作台、锻器台：行囊不够就去所有木箱里取
function chestPool(){
  var out=[];
  for(var i=0;i<builds.length;i++) if(builds[i].type==='chest' && builds[i].items && builds[i].items.length) out.push(builds[i]);
  return out;
}
function chestCount(id){
  var n=0, cs=chestPool();
  for(var i=0;i<cs.length;i++) for(var j=0;j<cs[i].items.length;j++) if(cs[i].items[j].id===id) n+=cs[i].items[j].n;
  return n;
}
function stockCount(id){ return bagCount(id)+chestCount(id); }
function stockHas(cost){ for(var k in cost) if(stockCount(k)<cost[k]) return false; return true; }
function stockPay(cost){
  for(var k in cost){
    var need=cost[k], fb=Math.min(need, bagCount(k));
    if(fb>0){ bagTake(k, fb); need-=fb; }
    var cs=chestPool();
    for(var i=0;i<cs.length && need>0;i++){
      var arr=cs[i].items;
      for(var j=arr.length-1;j>=0 && need>0;j--){
        if(arr[j].id!==k) continue;
        var t=Math.min(need, arr[j].n);
        arr[j].n-=t; need-=t;
        if(arr[j].n<=0) arr.splice(j,1);
      }
    }
  }
  metaDirty=true;
}
function bagHas(cost){
  for(var k in cost) if(bagCount(k)<cost[k]) return false;
  return true;
}
function bagPay(cost){
  for(var k in cost) bagTake(k, cost[k]);
}
function toast(msg, hurt){
  if(G.state==='playing' || G.state==='bag') pushText(P.x, P.y-48, 0, msg, 13, !!hurt);
  var bn=$('bagNote');
  if(bn && bagOpen){
    bn.textContent=msg;
    bn.style.color=hurt?'var(--verm)':'';
  }
}

function recipeCost(r){
  var out={};
  if(r.lv){
    var n=META.craft[r.lv]|0;
    for(var k in r.cost) out[k]=Math.ceil(r.cost[k]*(1+0.8*n));
  } else {
    for(var k2 in r.cost) out[k2]=r.cost[k2];
  }
  return out;
}

function craft(id){
  var r=null, i, k;
  for(i=0;i<RECIPES.length;i++) if(RECIPES[i].id===id) r=RECIPES[i];
  if(!r) return;
  var lv = r.lv ? (META.craft[r.lv]|0) : 0;
  if(r.lv && lv>=(r.max||5)) return;
  var cost = recipeCost(r);
  var useStock=(r.where!=='bag');
  if(useStock ? !stockHas(cost) : !bagHas(cost)) return;
  if(!r.lv && bagIndex(r.out)<0 && META.bag.length>=bagCap()){ toast('行囊满了'); return; }
  if(useStock) stockPay(cost); else bagPay(cost);
  if(r.lv){
    META.craft[r.lv]=lv+1;
    computeMods();
    var before=P.maxHp;
    P.maxHp=G.mods.maxHp;
    if(P.maxHp>before) P.hp=Math.min(P.maxHp, P.hp+(P.maxHp-before));
  } else {
    bagAdd(r.out, r.n||1);
  }
  saveMeta(); metaDirty=false;
  if(SFX.pick) SFX.pick();
  renderBag(); renderBench(); renderMats(); updateTitleStats();
  if(anvilOpen) renderAnvil();
  syncHUD();
}

function useItem(id){
  var it=ITEMS[id];
  if(!it || it.kind!=='use') return;
  if(it.summon){
    var lockMsg = bossUnlockMsg(it.summon);
    if(lockMsg){
      toast(lockMsg);
      banner('境界封印未破', lockMsg);
      return;
    }
  }
  if(!bagTake(id, 1)) return;
  if(it.placeCamp){
    builds.push({type:'campfire', x:P.x, y:P.y, t:0, cd:0, warm:1, fire:1});
    pushText(P.x, P.y-34, 0, '营火燃起', 13, false);
    banner('便携营火', '火光摇曳，伤势缓缓愈合');
  } else if(it.secretTp){
    var angS=rand(0,TAU), distS=rand(1400,2400);
    var tx=P.x+Math.cos(angS)*distS, ty=P.y+Math.sin(angS)*distS;
    P.x=tx; P.y=ty; P.vx=0; P.vy=0; P.invuln=Math.max(P.invuln||0, 2.0);
    syncWorld(true); updateCam(1);
    for(var si=0;si<24;si++) parts.push(makePart(P.x+rand(-30,30), P.y+rand(-30,30), rand(-60,60), rand(-100,-10), rand(2,5), 'ink', rand(0.4,0.8)));
    pushText(P.x, P.y-46, 0, '秘境传送', 16, false);
    banner('破空而至', '已传送至未知秘境深处');
  } else if(it.blueprint){
    if(!META.craft) META.craft={};
    META.craft.blueprint = (META.craft.blueprint|0)+1;
    computeMods();
    pushText(P.x, P.y-42, 0, '悟得古图 · 全伤 +8%', 15, false);
    banner('研习神兵古图', '全兵器伤害永久提升 +8%');
  } else if(it.summon){
    var ang=P.aim+rand(-0.4,0.4), dist=180;
    var bx=P.x+Math.cos(ang)*dist, by=P.y+Math.sin(ang)*dist;
    spawnBoss(it.summon, bx, by);
    banner(it.name+' 生效！', (BOSSDEF[it.summon]?BOSSDEF[it.summon].name:'妖王')+'已踏入战场');
    pushText(P.x, P.y-34, 0, '召唤 · '+(BOSSDEF[it.summon]?BOSSDEF[it.summon].name:'妖'), 14, true);
    G.shake=Math.max(G.shake, 12);
    rings.push({x:bx, y:by, r:15, maxR:220, life:0.6, max:0.6, dmg:0, hit:new Set(), ink:true});
  } else {
    P.hp=Math.min(P.maxHp, P.hp+(it.heal||0));
    if(it.rage) G.rage=Math.min(100, (G.rage||0)+it.rage);
    pushText(P.x, P.y-34, 0, '+'+(it.heal||0)+(it.rage?(' · 怒+'+it.rage):''), 13, false);
  }
  if(SFX.pick) SFX.pick();
  saveMeta(); renderBag(); renderMats(); syncHUD();
}

function equipItem(id){
  var it=ITEMS[id];
  if(!it || it.kind!=='gear') return false;
  if(!bagTake(id,1)) return false;
  var old=META.equip[it.slot];
  if(old && !bagAdd(old,1)){ bagAdd(id,1); bagNote('行囊满了，换下来的没处放'); renderBag(); return false; }
  META.equip[it.slot]=id;
  afterEquip();
  bagNote('换上了 '+it.name);
  return true;
}
function unequip(slot){
  var old=META.equip[slot];
  if(!old) return false;
  if(!bagAdd(old,1)){ bagNote('行囊满了，卸不下来'); return false; }
  META.equip[slot]=null;
  if(eqSel===slot) eqSel=null;
  afterEquip();
  bagNote('卸下了 '+ITEMS[old].name);
  return true;
}
function afterEquip(){
  computeMods();
  var before=P.maxHp;
  P.maxHp=G.mods.maxHp;
  P.hp=Math.min(P.maxHp, P.hp+Math.max(0, P.maxHp-before));
  if(SFX.pick) SFX.pick();
  saveMeta(); metaDirty=true;
  renderBag(); renderBench(); renderMats(); syncHUD();
}
// 旧档：装备原先只是「标记」，东西还在行囊里——挪出来
function migrateEquip(eq, bag){
  var slots=['blade','guard','grip','charm'];
  for(var i=0;i<slots.length;i++){
    var id=eq[slots[i]];
    if(!id) continue;
    for(var j=0;j<bag.length;j++){
      if(bag[j].id===id){ bag[j].n--; if(bag[j].n<=0) bag.splice(j,1); break; }
    }
  }
}

function placeBench(id){
  if(bagCount(id)<=0) return;
  var p={x:P.x+Math.cos(P.aim)*72, y:P.y+Math.sin(P.aim)*72};
  for(var i=0;i<builds.length;i++){
    if(builds[i].type===id && hyp(builds[i].x-p.x, builds[i].y-p.y)<108){ toast('已经有一张了'); return; }
  }
  if(!placeBuild(id, p.x, p.y)) toast('这里放不下');
}

function renderBagDetail(){
  var box=$('bagDetail');
  if(!box) return;
  if(eqSel){
    var eid=META.equip[eqSel], eit=ITEMS[eid];
    if(!eit){ box.innerHTML='<span class="dn">'+SLOTFULL[eqSel]+'</span><span style="opacity:.6">空着。把行囊里的'+SLOTFULL[eqSel]+'拖过来。</span>'; return; }
    var eb='<button class="mini-btn" type="button" data-act="unequip">卸下</button>';
    if(eqSel==='blade' && isTamed(eid)) eb+='<button class="mini-btn" type="button" data-act="respirit">化回器灵</button>';
    box.innerHTML='<span class="dn">'+eit.name+'</span>'+(eit.desc||'')+'<br>'+eb;
    return;
  }
  var s=META.bag[bagSel];
  if(!s){ box.innerHTML='<span style="opacity:.55">空着的地方。</span>'; return; }
  var it=ITEMS[s.id], btns='';
  if(it.kind==='use') btns+='<button class="mini-btn" type="button" data-act="use">用掉</button>';
  if(it.kind==='gear'){
    btns+='<button class="mini-btn" type="button" data-act="equip">装上</button>';
    if(it.slot==='blade' && isTamed(s.id)) btns+='<button class="mini-btn" type="button" data-act="respirit">化回器灵</button>';
  }
  if(it.kind==='place') btns+='<button class="mini-btn" type="button" data-act="place">放下</button>';
  if(it.kind==='build') btns+='<button class="mini-btn" type="button" data-act="build">落成</button>';
  btns+='<button class="mini-btn" type="button" data-act="drop">丢出</button>';
  btns+='<button class="mini-btn danger" type="button" data-act="destroy" style="color:var(--verm);border-color:rgba(168,51,42,.45)">销毁</button>';
  box.innerHTML='<span class="dn">'+it.name+'</span>'+(it.desc||'')+(btns?('<br>'+btns):'');
}

function renderRecipeList(box, where){
  if(!box) return;
  var html='', lastGrp='';
  for(var i=0;i<RECIPES.length;i++){
    var r=RECIPES[i];
    if(r.where!==where) continue;
    if(where!=='bag' && r.grp && r.grp!==lastGrp){
      lastGrp=r.grp;
      html+='<div class="fgrp">'+r.grp+'</div>';
    }
    var lv=r.lv?(META.craft[r.lv]|0):0;
    var max=r.max||5;
    var full=!!(r.lv && lv>=max);
    var cost=recipeCost(r), chips='';
    for(var k in cost){
      var have=(where!=='bag')?stockCount(k):bagCount(k), inC=(where!=='bag')?chestCount(k):0;
      chips+='<span class="ck'+(have<cost[k]?' lack':'')+'" title="行囊 '+bagCount(k)+(inC?' · 箱中 '+inC:'')+'">'+MATCH[k]+cost[k]+'</span>';
    }
    var sub = r.lv ? ('已 '+lv+'/'+max+' · '+r.desc) : (r.desc||ITEMS[r.out].desc||'');
    html+='<button class="frow'+(full?' max':'')+'" type="button" data-recipe="'+r.id+'"'+(full?' disabled':'')+'>'
        + '<span class="fch">'+r.ch+'</span>'
        + '<span class="fmeta">'
        +   '<span class="fname">'+r.name+'</span>'
        +   '<span class="fdesc">'+sub+'</span>'
        + '</span>'
        + '<span class="fcost">'+(full?'满':chips)+'</span>'
        + '</button>';
  }
  box.innerHTML=html;
}

function renderBag(){
  var grid=$('bagGrid');
  if(!grid) return;
  if(bagSel>META.bag.length-1) bagSel=Math.max(0, META.bag.length-1);
  var html='';
  for(var i=0;i<bagCap();i++){
    var s=META.bag[i];
    if(!s){ html+='<div class="slot empty"></div>'; continue; }
    var it=ITEMS[s.id];
    var wtag=(it.kind==='gear')?'<span class="wt">'+(it.slot==='blade'?WTYPE[it.wtype||'blade'].name:SLOTNAME[it.slot])+'</span>':'';
    html+='<div class="slot'+(i===bagSel&&!eqSel?' sel':'')+'" data-slot="'+i+'">'+wtag+it.ch+(s.n>1?'<b>'+s.n+'</b>':'')+'</div>';
  }
  grid.innerHTML=html;
  renderEquip();
  renderBagDetail();
  if(bagTab==='skill') renderSkill();
  if(bagTab==='pets') renderPets();
  updateBagTabs();
  renderRecipeList($('bagRecipes'), 'bag');
}

function renderBench(){
  var box=$('benchList');
  if(!box) return;
  renderRecipeList(box, 'bench');
  var w=$('benchWear');
  if(w){
    var parts=[], slots=['blade','guard','grip','charm','armor','relic'];
    for(var i=0;i<slots.length;i++){
      var id=META.equip[slots[i]];
      parts.push(SLOTNAME[slots[i]]+' '+(id?ITEMS[id].name:'空'));
    }
    var nc=chestPool().length;
    w.textContent='刀上　'+parts.join('　·　')+(nc?'　·　已连通 '+nc+' 个木箱，箱里的料直接能用':'');
  }
}

function openBag(){
  SFX.unlock();
  bagOpen=true;
  renderBag();
  if(G.state==='title') hideOverlay('title');
  if(G.state==='dead') hideOverlay('dead');
  showOverlay('bag');
  if(G.state==='playing'){ G.state='bag'; input.attack=false; }
}
function closeBag(){
  bagOpen=false;
  hideOverlay('bag');
  if(G.state==='title') showOverlay('title');
  if(G.state==='dead') showOverlay('dead');
  if(G.state==='bag'){ G.state='playing'; input.attack=input.mouseDown; }
  updateTitleStats(); syncHUD();
}

function dropOne(){
  var s=META.bag[bagSel];
  if(!s) return;
  var id=s.id, nm=ITEMS[id]?ITEMS[id].name:'东西';
  s.n=(s.n|0)-1;
  if(s.n<=0) META.bag.splice(bagSel,1);
  if(bagSel>META.bag.length-1) bagSel=Math.max(0,META.bag.length-1);
  if(G.state==='playing'||G.state==='bag'){
    var a=P.aim+rand(-0.5,0.5), r=120+rand(0,60);
    var tx=P.x+Math.cos(a)*r, ty=P.y+Math.sin(a)*r;
    spawnDrop(tx, ty, id, 1, 240, {
      exact: true,
      vx: Math.cos(a)*160,
      vy: Math.sin(a)*160 - 40,
      pickupDelay: 2.5
    });
  }
  toast('已丢出 · '+nm);
  saveMeta(); renderBag(); renderMats(); syncHUD();
}

function destroyOne(){
  var s=META.bag[bagSel];
  if(!s) return;
  var id=s.id, nm=ITEMS[id]?ITEMS[id].name:'东西';
  s.n=(s.n|0)-1;
  if(s.n<=0) META.bag.splice(bagSel,1);
  if(bagSel>META.bag.length-1) bagSel=Math.max(0,META.bag.length-1);
  toast('已彻底丢弃销毁 · '+nm, true);
  saveMeta(); renderBag(); renderMats(); syncHUD();
}


function renderChest(){
  var st=$('chestStore'), bg=$('chestBag');
  if(!st||!bg) return;
  var items=(chestBuild&&chestBuild.items)||[];
  var html='', i;
  for(i=0;i<chestSlots();i++){
    var s2=items[i];
    if(!s2){ html+='<div class="slot empty"></div>'; continue; }
    var it=ITEMS[s2.id];
    html+='<div class="slot" data-store="'+i+'">'+it.ch+(s2.n>1?'<b>'+s2.n+'</b>':'')+'</div>';
  }
  st.innerHTML=html;
  var h2='';
  for(i=0;i<bagCap();i++){
    var t=META.bag[i];
    if(!t){ h2+='<div class="slot empty"></div>'; continue; }
    var it2=ITEMS[t.id];
    h2+='<div class="slot" data-put="'+i+'">'+it2.ch+(t.n>1?'<b>'+t.n+'</b>':'')+'</div>';
  }
  bg.innerHTML=h2;
}
function chestStore(i){
  var s=META.bag[i];
  if(!s || !chestBuild) return;
  var arr=chestBuild.items||(chestBuild.items=[]);
  var idx=-1, k;
  for(k=0;k<arr.length;k++) if(arr[k].id===s.id){ idx=k; break; }
  if(idx<0){
    if(arr.length>=chestSlots()){ toast('箱子满了'); return; }
    arr.push({id:s.id, n:s.n});
  } else arr[idx].n+=s.n;
  META.bag.splice(i,1);
  if(SFX.pick) SFX.pick();
  saveMeta(); renderChest(); renderBag(); renderMats(); syncHUD();
}
function chestTake(i){
  var arr=chestBuild&&chestBuild.items;
  if(!arr || !arr[i]) return;
  var s=arr[i];
  if(!bagAdd(s.id, s.n)){ toast('行囊放不下'); return; }
  arr.splice(i,1);
  if(SFX.pick) SFX.pick();
  renderChest(); renderBag(); renderMats(); syncHUD();
}
function openChest(b){
  chestBuild=b; chestOpen=true;
  if(b) b.open=true;
  renderChest();
  showOverlay('chest');
  if(G.state==='playing'){ G.state='chest'; input.attack=false; }
}
function closeChest(){
  if(chestBuild) chestBuild.open=false;
  chestOpen=false; chestBuild=null;
  hideOverlay('chest');
  if(G.state==='chest'){ G.state='playing'; input.attack=input.mouseDown; }
}

function nearBench(){
  for(var i=0;i<builds.length;i++){
    if(builds[i].type!=='bench') continue;
    if(hyp(builds[i].x-P.x, builds[i].y-P.y)<96) return builds[i];
  }
  return null;
}
function openBench(){
  if(!nearBench()) return;
  SFX.unlock();
  benchOpen=true;
  renderBench();
  showOverlay('bench');
  if(G.state==='playing'){ G.state='bench'; input.attack=false; }
}
function closeBench(){
  benchOpen=false;
  hideOverlay('bench');
  if(G.state==='bench'){ G.state='playing'; input.attack=input.mouseDown; }
}

var tipShown=false;
function updateBenchTip(){
  var b=$('benchTip');
  if(!b) return;
  var it=(G.state==='playing') ? interactTarget() : null;
  var near=!!it;
  if(near){ var lb=interactLabel(it); if(b.textContent!==lb) b.textContent=lb; }
  if(near!==tipShown){
    tipShown=near;
    b.classList.toggle('is-hidden', !near);
  }
}

function updateTitleStats(){
  setText(el.bestTime, G.best>0?fmtTime(G.best):'—');
  var tot=0;
  for(var i=0;i<MATS.length;i++) tot+=bagCount(MATS[i].id);
  setText(el.matTotal, tot);
}

// ================= 卷宗（存档） =================
var SLOT_KEY='renshan.slots.v1';
var SLOTS=6, CN3=['一','二','三','四','五','六'];
var saveSlots=[null,null,null,null,null,null];
var curSlot=-1;

function loadSlots(){
  try{
    var o=JSON.parse(localStorage.getItem(SLOT_KEY)||'null');
    if(o && o.slots){
      saveSlots=[null,null,null,null,null,null];
      for(var i=0;i<SLOTS;i++) saveSlots[i]=o.slots[i]||null;
      curSlot=(typeof o.cur==='number' && o.cur>=0 && o.cur<SLOTS)?o.cur:-1;
    }
  }catch(e){}
}
function writeSlots(){
  try{ localStorage.setItem(SLOT_KEY, JSON.stringify({slots:saveSlots, cur:curSlot})); }catch(e){}
}
function snapshot(){
  var bv=[], i, k, dead={};
  for(i=0;i<builds.length;i++){
    var b=builds[i];
    bv.push([b.type, Math.round(b.x), Math.round(b.y), Math.round((b.ang||0)*100)/100,
             (b.items && b.items.length)?b.items:{0:0}]);
  }
  for(k in chg){
    if(chg[k] && chg[k].length) dead[k]=chg[k].slice(0,64);
  }
  var ndead={};
  for(k in nodeChg){
    if(nodeChg[k] && nodeChg[k].length) ndead[k]=nodeChg[k].slice(0,64);
  }
  var vis=[];
  for(k in visitedKeys) vis.push(k);
  if(vis.length>400) vis=vis.slice(0,400);
  return {
    v:2, ob:3, seed:SEED, at:Date.now(),
    p:[Math.round(P.x), Math.round(P.y)],
    builds:bv, dead:dead, ndead:ndead, vis:vis, opened:Object.keys(openedKeys),
    g:{elapsed:Math.round(G.elapsed*10)/10, kills:G.kills, threat:G.threat,
       matsGained:G.matsGained, deaths:G.deaths||0,
       dt:Math.round((G.dayTime||0)*10)/10, dc:G.dayCount||1,
       bk:G.bossKills|0, kb:G.killedBosses||{}, bd:Object.keys(bossDone), sb:Object.keys(G.seenB||{})},
    bag:(META.bag||[]).map(function(x){ return {id:x.id, n:x.n}; }),
    equip:JSON.parse(JSON.stringify(META.equip||{})),
    craft:JSON.parse(JSON.stringify(META.craft||{})),
    eqv:2,
    pl:JSON.parse(JSON.stringify(plState())),
    pets:(META.pets||[]).map(function(x){ return {item:x.item, mode:x.mode||'follow', ax:Math.round(x.ax||0), ay:Math.round(x.ay||0)}; }),
    tamed:JSON.parse(JSON.stringify(META.tamed||{}))
  };
}
function saveNow(){
  if(curSlot<0 || G.state==='title') return;
  saveSlots[curSlot]=snapshot();
  writeSlots();
}
function applySave(sv){
  var i, k;
  walls.length=0; pits.length=0; nodes.length=0; builds.length=0; decals.length=0;
  START={x:CHUNK*0.5, y:CHUNK*0.5};
  legacyWalls=[]; legacyPits=[]; chg={}; nodeChg={}; chunks={}; activeKeys={}; visitedKeys={}; gradCache={};
  openedKeys={};
  actCX=1e9; actCY=1e9;
  bossDone={}; G.seenB={};
  var gsv=sv.g||{};
  G.bossKills=gsv.bk|0;
  G.killedBosses=(gsv.kb && typeof gsv.kb==='object')?gsv.kb:{};
  G.dayTime=(typeof gsv.dt==='number')?gsv.dt:0;
  G.dayCount=(gsv.dc>=1)?(gsv.dc|0):1;
  for(i=0;i<(gsv.bd||[]).length;i++) bossDone[gsv.bd[i]]=1;
  for(i=0;i<(gsv.sb||[]).length;i++) G.seenB[gsv.sb[i]]=1;

  if(sv.v===2 && sv.seed){
    // 新档只存种子与改动，山按种子重新铺开
    SEED=sv.seed|0;
    // 障碍物换过一版（ob:2），旧档记的拆墙下标对不上新障碍，丢掉
    if(sv.dead && sv.ob===3){ for(k in sv.dead) chg[k]=sv.dead[k].slice(0); }
    if(sv.ndead){ for(k in sv.ndead) nodeChg[k]=sv.ndead[k].slice(0); }
    if(sv.vis){ for(i=0;i<sv.vis.length;i++) visitedKeys[sv.vis[i]]=1; }
    if(sv.opened){ for(i=0;i<sv.opened.length;i++) openedKeys[sv.opened[i]]=1; }
  } else {
    // 旧档：把原来的墙与穴固定在山里，山继续往外长
    SEED=(Math.random()*2147483647)|0;
    var wl=sv.walls||[], pl=sv.pits||[];
    for(i=0;i<wl.length;i++) legacyWalls.push({x:wl[i][0], y:wl[i][1], w:wl[i][2], h:wl[i][3], hp:260, maxHp:260, dead:false, legacy:true});
    for(i=0;i<pl.length;i++) legacyPits.push({x:pl[i][0], y:pl[i][1], r:pl[i][2], t:rand(0,6), glow:0, pulse:rand(0.6,1.2)});
  }

  P.x=(sv.p&&sv.p[0])||START.x;
  P.y=(sv.p&&sv.p[1])||START.y;
  syncWorld(true);

  var bl=sv.builds||[];
  for(i=0;i<bl.length;i++){
    if(!BUILDS[bl[i][0]]) continue;
    var bit=bl[i][4];
    builds.push({type:bl[i][0], x:bl[i][1], y:bl[i][2], ang:bl[i][3]||0, t:0, cd:0, warm:0, fire:0, lit:0,
                 items:(bit && bit.length)?bit.map(function(x){ return {id:x.id, n:x.n}; }):null});
  }
  rebuildSolids();

  var bag=[], seen={};
  for(i=0;i<(sv.bag||[]).length;i++){
    var b=sv.bag[i];
    if(!b || !ITEMS[b.id]) continue;
    var n=Math.max(0, b.n|0);
    if(n<=0) continue;
    if(seen[b.id]!=null) bag[seen[b.id]].n+=n;
    else { seen[b.id]=bag.length; bag.push({id:b.id, n:n}); }
  }
  META.bag=bag.slice(0, BAG_BASE+BAG_STEP*Math.min(BAG_UP_MAX, ((sv.pl&&sv.pl.bagUp)|0)));
  META.equip=sv.equip||{};
  if(sv.eqv!==2) migrateEquip(META.equip, META.bag);
  META.eqv=2;
  META.craft=sv.craft||{};
  META.pl=sv.pl||null;
  META.pets=(sv.pets||[]).filter(function(x){ return x && ITEMS[x.item]; });
  META.tamed=(sv.tamed && typeof sv.tamed==='object') ? sv.tamed : {};
  saveMeta();

  var g=sv.g||{};
  G.state='playing'; G.t=0;
  G.elapsed=g.elapsed||0; G.kills=g.kills||0; G.matsGained=g.matsGained||0;
  G.threat=g.threat||1; G.deaths=g.deaths||0;
  G.rage=0; G.shake=0; G.hitstop=0; G.flash=0;
  G.spawnTimer=2.4; G.bossTimer=150; G.nodeTimer=9;

  computeMods();
  P.x=(sv.p&&sv.p[0])||START.x; P.y=(sv.p&&sv.p[1])||START.y;
  P.vx=0; P.vy=0; P.maxHp=G.mods.maxHp; P.hp=P.maxHp;
  P.aim=-Math.PI/2; P.swing=null; P.swingCd=0; P.swings=0;
  P.dashT=0; P.dashCd=0; P.dvx=0; P.dvy=0; P.dashHits=null;
  P.invuln=1.6; P.flash=0; P.ultT=0; P.ultA=0; P.ultTick=0;
  P.echoPending=0; P.echoAim=0;
  bagSel=0;
}
function resumeSlot(i){
  if(!saveSlots[i]) return false;
  curSlot=i;
  startRun({load:saveSlots[i]});
  writeSlots();
  return true;
}
function newGame(clearBag){
  if(clearBag){ META.bag=[]; META.equip={}; META.pl=null; META.pets=[]; META.tamed={}; saveMeta(); }
  startRun({});
  saveNow();
}
function respawn(){
  hideOverlay('dead');
  enemies.length=0; bullets.length=0; drops.length=0; reviveQ.length=0;
  // 每次都回同一处：这座山的出生点
  P.x=START.x; P.y=START.y;
  P.vx=0; P.vy=0;
  P.maxHp=G.mods.maxHp; P.hp=P.maxHp;
  P.swing=null; P.swingCd=0; P.dashT=0; P.dashCd=0; P.ultT=0; P.invuln=2.4;
  input.attack=false;
  G.state='playing';
  document.body.classList.add('running');
  el.hud.classList.remove('is-hidden');
  syncWorld(true);
  updateCam(1);
  tipShown=false; updateBenchTip();
  syncHUD();
  banner('还魂','山没变，你回到了入山的地方');
  saveNow();
}
function toTitle(){
  saveNow();
  tipShown=false; updateBenchTip();
  G.state='title';
  document.body.classList.remove('running');
  el.hud.classList.add('is-hidden');
  hideOverlay('paused'); hideOverlay('dead'); hideOverlay('bag'); hideOverlay('bench'); hideOverlay('anvil');
  showOverlay('title');
  updateTitleStats();
  updateSaveLine();
  updateStartBtn();
}
function slotLine(sv){
  var g=(sv&&sv.g)||{};
  return '斩 '+(g.kills||0)+' · 折 '+(g.deaths||0)+' · 建 '+((sv.builds||[]).length)+' 件 · 料 '+((sv.bag||[]).length)+' 格';
}
function renderSaves(){
  var box=$('saveList'); if(!box) return;
  var html='', i, sv;
  for(i=0;i<SLOTS;i++){
    sv=saveSlots[i];
    html+='<div class="save-card'+(i===curSlot&&sv?' cur':'')+'">';
    html+='<div class="save-no">'+CN3[i]+'</div>';
    html+='<div class="save-main">';
    if(sv){
      html+='<div class="save-name">山'+CN3[i]+' · '+fmtTime((sv.g&&sv.g.elapsed)||0)+'<span class="save-tag">在此</span></div>';
      html+='<div class="save-meta">'+slotLine(sv)+'</div>';
    }else{
      html+='<div class="save-name">山'+CN3[i]+' · 未开<span class="save-tag blank">空白</span></div>';
      html+='<div class="save-meta">开这一座，便掷出一处新山场</div>';
    }
    html+='</div><div class="save-acts">';
    if(sv) html+='<button class="mini-btn" type="button" data-save="enter" data-i="'+i+'">入山</button>';
    else html+='<button class="mini-btn" type="button" data-save="new" data-i="'+i+'">开山</button>';
    html+='<button class="mini-btn" type="button" data-save="del" data-i="'+i+'"'+(sv?'':' disabled')+'>抹去</button>';
    html+='</div></div>';
  }
  box.innerHTML=html;
}
function openSaves(){
  if(G.state!=='title') saveNow();
  renderSaves();
  updateSaveLine();
  updateStartBtn();
  if(G.state==='title') hideOverlay('title');
  showOverlay('saves');
}
function closeSaves(){
  hideOverlay('saves');
  if(G.state==='title') showOverlay('title');
  updateSaveLine(); updateStartBtn();
}
function updateSaveLine(){
  var n=0, use=-1, i;
  for(i=0;i<SLOTS;i++){ if(saveSlots[i]){ n++; if(use<0) use=i; } }
  if(curSlot>=0 && saveSlots[curSlot]) use=curSlot;
  var line=$('saveLine'); if(!line) return;
  if(!n){ line.textContent='尚无山图 · 入山即掷第一座'; return; }
  var sv=saveSlots[use];
  line.innerHTML='山'+CN3[use]+' 在此 · <b>'+fmtTime((sv.g&&sv.g.elapsed)||0)+'</b> · 斩 <b>'+((sv.g&&sv.g.kills)||0)+'</b> · 折 <b>'+((sv.g&&sv.g.deaths)||0)+'</b> · 建 <b>'+((sv.builds||[]).length)+'</b>';
}
function updateStartBtn(){
  var n=0;
  for(var i=0;i<SLOTS;i++) if(saveSlots[i]) n++;
  setText($('startBtn'), n>0?'续行':'入山');
}

// ================= 流程 =================
function startRun(opts){
  opts=opts||{};
  SFX.unlock();
  enemies.length=0; bullets.length=0; parts.length=0; texts.length=0;
  rings.length=0; slashes.length=0; bolts.length=0;
  decals.length=0;

  G.state='playing';
  G.t=0;
  G.rage=0; G.shake=0; G.hitstop=0; G.flash=0;
  drops.length=0; reviveQ.length=0; nodes.length=0;

  bagOpen=false; benchOpen=false; buildMode=false; buildItem=null;
  hideOverlay('bag'); hideOverlay('bench'); hideOverlay('saves'); hideOverlay('anvil'); anvilOpen=false;
  for(var pi0=0;pi0<(META.pets||[]).length;pi0++) META.pets[pi0].x=undefined;
  updateBuildBar();
  hideOverlay('title'); hideOverlay('dead'); hideOverlay('paused');
  input.attack=false;
  document.body.classList.add('running');
  el.hud.classList.remove('is-hidden');

  if(opts.load){
    // 续卷：山、物、进度都照原样端回来
    applySave(opts.load);
  }else{
    // 开新卷：重掷一座山
    G.elapsed=0; G.kills=0; G.matsGained=0; G.deaths=0;
    G.dayTime=0; G.dayCount=1; G.killedBosses={}; hazards.length=0;
    G.threat=1; G.spawnTimer=2.4; G.bossTimer=150; G.nodeTimer=9;
    G.bossKills=0; bossDone={}; G.seenB={plain:1};
    for(var bi=0;bi<builds.length;bi++){
      if(builds[bi].type==='bench') bagAdd('bench',1);
    }
    builds.length=0;
    computeMods();
    buildWorld();
    rebuildSolids();
    P.x=START.x; P.y=START.y; P.vx=0; P.vy=0;
    P.maxHp=G.mods.maxHp; P.hp=P.maxHp;
    P.aim=-Math.PI/2; P.swing=null; P.swingCd=0; P.swings=0;
    P.dashT=0; P.dashCd=0; P.dvx=0; P.dvy=0; P.dashHits=null;
    P.invuln=1.4; P.flash=0; P.ultT=0; P.ultA=0; P.ultTick=0;
    P.echoPending=0; P.echoAim=0;
    syncWorld(true);
    seedWanderers();
  }
  updateCam(1);
  syncHUD();
  if(curSlot>=0) saveNow();
}

function die(){
  if(G.state==='dead') return;
  G.state='dead';
  input.attack=false;
  document.body.classList.remove('running');
  G.deaths=(G.deaths||0)+1;
  var dd=$('deadDeaths'); if(dd) dd.textContent=G.deaths;
  saveNow();
  $('deadKills').textContent=G.kills;
  $('deadMats').textContent=G.matsGained;
  $('deadTime').textContent=fmtTime(G.elapsed);
  var secs=Math.floor(G.elapsed);
  if(secs>G.best){
    G.best=secs;
    try{ localStorage.setItem('renshan.best.time', String(G.best)); }catch(e){}
  }
  setText(el.bestTime, G.best>0?fmtTime(G.best):'—');
  saveMeta();
  if(el.banner){ el.banner.classList.remove('show'); el.banner.textContent=''; }
  var earn=soulReward();
  META.soul+=earn;
  saveMeta();
  var dse=$('deadSoul');
  if(dse) dse.textContent='+'+earn;
  updateSoulUI();
  showOverlay('dead');
  SFX.hurt();
}

function togglePause(){
  if(G.state==='playing'){ G.state='paused'; input.attack=false; showOverlay('paused'); }
  else if(G.state==='paused'){ G.state='playing'; input.attack=input.mouseDown; hideOverlay('paused'); }
}


var mapGeom = {x:0,y:0,sc:1,ox:0,oy:0,on:false};
// 山图视角：cx/cy 为图框中心对着的世界坐标（null = 居中全图），zoom 为相对“全图”的放大倍数
var mapView = {cx:null, cy:null, zoom:1, drag:null};

function mapBounds(){
  var minx=1e9, miny=1e9, maxx=-1e9, maxy=-1e9, k;
  for(k in visitedKeys){
    var pp=k.split(','), cx=+pp[0], cy=+pp[1];
    if(cx*CHUNK<minx) minx=cx*CHUNK;
    if(cy*CHUNK<miny) miny=cy*CHUNK;
    if(cx*CHUNK+CHUNK>maxx) maxx=cx*CHUNK+CHUNK;
    if(cy*CHUNK+CHUNK>maxy) maxy=cy*CHUNK+CHUNK;
  }
  if(minx>maxx){ minx=P.x-1200; maxx=P.x+1200; miny=P.y-1200; maxy=P.y+1200; }
  minx=Math.min(minx, P.x-900); maxx=Math.max(maxx, P.x+900);
  miny=Math.min(miny, P.y-900); maxy=Math.max(maxy, P.y+900);
  return {x:minx, y:miny, w:maxx-minx, h:maxy-miny};
}

function gateList(){
  var out=[];
  for(var i=0;i<builds.length;i++) if(builds[i].type==='gate') out.push(builds[i]);
  return out;
}

function openMap(){
  if(G.state!=='playing') return;
  G.state='map';
  mapView.cx=null; mapView.cy=null; mapView.zoom=1; mapView.drag=null;
  tipShown=false; var bt0=$('benchTip'); if(bt0) bt0.classList.add('is-hidden');
  input.attack=false; input.mouseDown=false;
  P.swing=null;
  el.hud.classList.add('is-hidden');
}
function closeMap(){
  if(G.state!=='map') return;
  G.state='playing';
  el.hud.classList.remove('is-hidden');
}
function teleportTo(b){
  P.x=b.x; P.y=b.y-26;
  P.vx=0; P.vy=0; P.invuln=Math.max(P.invuln||0, 1.0);
  syncWorld(true);
  updateCam(1);
  G.state='playing';
  for(var i=0;i<24;i++){
    parts.push(makePart(b.x+rand(-34,34), b.y+rand(-26,26), rand(-70,70), rand(-110,-10), rand(2,5.2), 'ink', rand(0.45,0.85)));
  }
  pushText(b.x, b.y-58, 0, '一瞬千里', 14, false);
  toast('阵起，人已在别处');
}

function drawBigMap(){
  var bw=mapBounds();
  var mw=Math.min(W-96, 940), mh=Math.min(H-186, 588);
  var sc=Math.min(mw/bw.w, mh/bw.h);
  // 图框按可用空间铺满，内容可拖、可缩
  var fitSc=sc;
  var vw=Math.max(bw.w*sc, Math.min(mw, 520)), vh=Math.max(bw.h*sc, Math.min(mh, 340));
  var x=(W-vw)/2, y=(H-vh)/2+16;
  if(mapView.cx===null){ mapView.cx=bw.x+bw.w/2; mapView.cy=bw.y+bw.h/2; }
  sc=fitSc*mapView.zoom;
  var fcx=x+vw/2, fcy=y+vh/2, mcx=mapView.cx, mcy=mapView.cy;
  mapGeom={x:fcx, y:fcy, sc:sc, ox:mcx, oy:mcy, on:true, fx:x, fy:y, fw:vw, fh:vh, fit:fitSc};
  function SX(wx){ return fcx+(wx-mcx)*sc; }
  function SY(wy){ return fcy+(wy-mcy)*sc; }

  ctx.save();
  ctx.fillStyle='rgba(233,225,206,0.975)';
  ctx.fillRect(0,0,W,H);

  // 题头
  ctx.textAlign='center';
  ctx.fillStyle='rgba(168,51,42,0.9)';
  ctx.font='600 10px "PingFang SC",sans-serif';
  ctx.fillText('山　图　全　卷', W/2, y-34);
  ctx.fillStyle='rgba(25,23,19,0.9)';
  ctx.font='600 26px "Songti SC","STSong",serif';
  ctx.fillText('刃山地图', W/2, y-10);

  // 图框
  ctx.fillStyle='rgba(255,253,245,0.5)';
  ctx.fillRect(x,y,vw,vh);
  ctx.strokeStyle='rgba(25,23,19,0.22)';
  ctx.lineWidth=1;
  ctx.strokeRect(x+0.5,y+0.5,vw-1,vh-1);

  ctx.beginPath(); ctx.rect(x,y,vw,vh); ctx.clip();

  // 未至处的空格
  ctx.strokeStyle='rgba(58,52,42,0.045)';
  ctx.lineWidth=1;
  var gstep=44;
  for(var gx2=x;gx2<x+vw;gx2+=gstep){
    ctx.beginPath(); ctx.moveTo(gx2+0.5,y); ctx.lineTo(gx2+0.5,y+vh); ctx.stroke();
  }
  for(var gy2=y;gy2<y+vh;gy2+=gstep){
    ctx.beginPath(); ctx.moveTo(x,gy2+0.5); ctx.lineTo(x+vw,gy2+0.5); ctx.stroke();
  }

  // 群系
  for(var k in visitedKeys){
    var pp=k.split(','), cx0=+pp[0], cy0=+pp[1];
    var b=BIOMES[(cx0===0&&cy0===0)?'plain':pickBiome(cx0,cy0)];
    ctx.fillStyle='rgba('+b.tint[0]+','+b.tint[1]+','+b.tint[2]+','+(b.tint[3]*2.2).toFixed(3)+')';
    ctx.fillRect(SX(cx0*CHUNK), SY(cy0*CHUNK), CHUNK*sc, CHUNK*sc);
  }

  // 墙
  ctx.fillStyle='rgba(25,23,19,0.55)';
  for(var i=0;i<walls.length;i++){
    var w=walls[i];
    if(w.shape==='c'){ ctx.beginPath(); ctx.arc(SX(w.x), SY(w.y), Math.max(0.8,w.r*sc), 0, TAU); ctx.fill(); }
    else ctx.fillRect(SX(w.x), SY(w.y), Math.max(1.6,w.w*sc), Math.max(1.6,w.h*sc));
  }

  // 妖穴
  for(var q=0;q<pits.length;q++){
    var pq=pits[q];
    ctx.beginPath(); ctx.arc(SX(pq.x), SY(pq.y), 5, 0, TAU);
    ctx.fillStyle='rgba(168,51,42,0.85)'; ctx.fill();
    ctx.strokeStyle='rgba(168,51,42,0.35)'; ctx.lineWidth=1;
    ctx.beginPath(); ctx.arc(SX(pq.x), SY(pq.y), 10, 0, TAU); ctx.stroke();
  }

  // 料场
  ctx.fillStyle='rgba(44,70,82,0.42)';
  for(var nd=0;nd<nodes.length;nd++){
    ctx.beginPath(); ctx.arc(SX(nodes[nd].x), SY(nodes[nd].y), 1.8, 0, TAU); ctx.fill();
  }
  drawMapMarks(SX, SY, sc, 1);

  // 建造
  for(var bb=0;bb<builds.length;bb++){
    var bd=builds[bb];
    if(bd.type==='gate'){
      ctx.strokeStyle='rgba(74,150,140,0.95)'; ctx.lineWidth=1.8;
      ctx.beginPath(); ctx.arc(SX(bd.x), SY(bd.y), 9, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.arc(SX(bd.x), SY(bd.y), 3.4, 0, TAU);
      ctx.fillStyle='rgba(74,150,140,0.95)'; ctx.fill();
    } else {
      ctx.fillStyle=(bd.type==='campfire')?'rgba(198,120,52,0.95)':'rgba(25,23,19,0.75)';
      ctx.fillRect(SX(bd.x)-2.2, SY(bd.y)-2.2, 4.4, 4.4);
    }
  }

  // 玩家
  var px2=SX(P.x), py2=SY(P.y);
  ctx.beginPath(); ctx.arc(px2, py2, 4.2, 0, TAU);
  ctx.fillStyle='#A8332A'; ctx.fill();
  ctx.strokeStyle='rgba(168,51,42,0.8)'; ctx.lineWidth=1.4;
  ctx.beginPath(); ctx.moveTo(px2, py2);
  ctx.lineTo(px2+Math.cos(P.aim)*15, py2+Math.sin(P.aim)*15);
  ctx.stroke();
  ctx.strokeStyle='rgba(168,51,42,0.28)'; ctx.lineWidth=1;
  ctx.beginPath(); ctx.arc(px2, py2, 13, 0, TAU); ctx.stroke();

  ctx.restore();

  // 图例
  ctx.textAlign='left';
  ctx.font='10px "Songti SC","STSong",serif';
  var lx=x+12, ly=y+vh+18;
  ctx.fillStyle='rgba(168,51,42,0.9)';
  ctx.beginPath(); ctx.arc(lx+3, ly-3, 3.4, 0, TAU); ctx.fill();
  ctx.fillStyle='rgba(25,23,19,0.62)';
  ctx.fillText('你', lx+11, ly);
  ctx.fillStyle='rgba(168,51,42,0.85)';
  ctx.beginPath(); ctx.arc(lx+48, ly-3, 3.4, 0, TAU); ctx.fill();
  ctx.fillStyle='rgba(25,23,19,0.62)';
  ctx.fillText('妖穴', lx+56, ly);
  ctx.strokeStyle='rgba(74,150,140,0.95)'; ctx.lineWidth=1.5;
  ctx.beginPath(); ctx.arc(lx+100, ly-3, 4.2, 0, TAU); ctx.stroke();
  ctx.fillStyle='rgba(25,23,19,0.62)';
  ctx.fillText('传送阵 · 点它可跳过去', lx+110, ly);
  ctx.fillStyle='rgba(25,23,19,0.28)';


  // 第二行：群系色
  var ly2=ly+17, bx=lx;
  ctx.fillStyle='rgba(25,23,19,0.34)';
  ctx.fillText('群系', bx, ly2);
  bx+=30;
  for(var bi2=0;bi2<BIOME_KEYS.length;bi2++){
    var bk=BIOME_KEYS[bi2], bb2=BIOMES[bk];
    ctx.fillStyle='rgba('+bb2.tint[0]+','+bb2.tint[1]+','+bb2.tint[2]+','+(bb2.tint[3]*4).toFixed(3)+')';
    ctx.fillRect(bx, ly2-8, 12, 9);
    ctx.strokeStyle='rgba(25,23,19,0.18)'; ctx.lineWidth=1;
    ctx.strokeRect(bx+0.5, ly2-7.5, 11, 8);
    ctx.fillStyle='rgba(25,23,19,0.5)';
    ctx.fillText(bb2.name, bx+16, ly2);
    bx+=58;
  }
  ctx.fillStyle='rgba(25,23,19,0.28)';
  ctx.fillText('留白处尚未踏足', bx+2, ly2);

  // 第三行：各群系特产
  var ly3=ly2+17;
  ctx.fillStyle='rgba(25,23,19,0.34)';
  ctx.fillText('特产', lx, ly3);
  ctx.fillStyle='rgba(25,23,19,0.5)';
  ctx.fillText('松林·松脂　枯谷·墨核　水泽·水精　石滩·寒铁　原野·玉屑', lx+32, ly3);
  ctx.fillStyle='rgba(25,23,19,0.4)';
  ctx.fillText('拖动平移 · 滚轮缩放 · 点图框外或按 M 合上', lx, ly3+17);
  ctx.fillText('红菱 Boss 巢　金三角 祭坛　方框 遗迹（灰 = 已清）', lx, ly3+34);
}

function drawMinimap(){
  var mm=Math.min(152, W*0.17);
  var x=W-mm-18, y=64;
  var half=2100, sc=mm/(half*2);
  ctx.save();
  ctx.fillStyle='rgba(233,225,206,0.88)';
  ctx.fillRect(x,y,mm,mm);
  ctx.strokeStyle='rgba(25,23,19,0.24)';
  ctx.lineWidth=1;
  ctx.strokeRect(x+0.5,y+0.5,mm-1,mm-1);
  ctx.beginPath(); ctx.rect(x,y,mm,mm); ctx.clip();

  function MX(wx){ return x+mm/2+(wx-P.x)*sc; }
  function MY(wy){ return y+mm/2+(wy-P.y)*sc; }

  // 群系底色
  for(var k in visitedKeys){
    var pp=k.split(','), cx0=+pp[0], cy0=+pp[1];
    var b=BIOMES[(cx0===0&&cy0===0)?'plain':pickBiome(cx0,cy0)];
    ctx.fillStyle='rgba('+b.tint[0]+','+b.tint[1]+','+b.tint[2]+','+(b.tint[3]*2.9).toFixed(3)+')';
    ctx.fillRect(MX(cx0*CHUNK), MY(cy0*CHUNK), CHUNK*sc+0.6, CHUNK*sc+0.6);
  }

  // 墙
  ctx.fillStyle='rgba(25,23,19,0.62)';
  for(var i=0;i<walls.length;i++){
    var w=walls[i];
    if(w.shape==='c'){ ctx.beginPath(); ctx.arc(MX(w.x), MY(w.y), Math.max(0.6,w.r*sc), 0, TAU); ctx.fill(); }
    else ctx.fillRect(MX(w.x), MY(w.y), Math.max(1.2,w.w*sc), Math.max(1.2,w.h*sc));
  }

  // 妖穴
  for(var q=0;q<pits.length;q++){
    ctx.beginPath(); ctx.arc(MX(pits[q].x), MY(pits[q].y), 2.2, 0, TAU);
    ctx.fillStyle='rgba(168,51,42,0.9)'; ctx.fill();
  }
  drawMapMarks(MX, MY, sc, 0.7);

  // 料场（窄屏略去，免得糊成一片）
  if(mm>=100){
    ctx.fillStyle='rgba(44,70,82,0.55)';
    for(var nd=0;nd<nodes.length;nd++){
      ctx.beginPath(); ctx.arc(MX(nodes[nd].x), MY(nodes[nd].y), 1.5, 0, TAU); ctx.fill();
    }
  }

  // 建造与传送阵
  for(var bb=0;bb<builds.length;bb++){
    var bd=builds[bb];
    if(bd.type==='gate'){
      ctx.strokeStyle='rgba(74,150,140,0.95)'; ctx.lineWidth=1.4;
      ctx.beginPath(); ctx.arc(MX(bd.x), MY(bd.y), 3.6, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.arc(MX(bd.x), MY(bd.y), 1.5, 0, TAU);
      ctx.fillStyle='rgba(74,150,140,0.95)'; ctx.fill();
    } else {
      ctx.fillStyle=(bd.type==='campfire')?'rgba(198,120,52,0.95)':'rgba(25,23,19,0.8)';
      ctx.fillRect(MX(bd.x)-1.8, MY(bd.y)-1.8, 3.6, 3.6);
    }
  }

  // 玩家与朝向
  ctx.beginPath(); ctx.arc(x+mm/2, y+mm/2, 3, 0, TAU);
  ctx.fillStyle='#A8332A'; ctx.fill();
  ctx.strokeStyle='rgba(168,51,42,0.55)'; ctx.lineWidth=1;
  ctx.beginPath(); ctx.moveTo(x+mm/2, y+mm/2);
  ctx.lineTo(x+mm/2+Math.cos(P.aim)*10, y+mm/2+Math.sin(P.aim)*10); ctx.stroke();

  ctx.restore();
}


