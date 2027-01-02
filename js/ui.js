// 《刃山》HUD 状态同步、行囊背包、锻造/锻器台、大地图/小地图、存档界面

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

// 同场遇见多位首领时显示最近的一位，击败、走远或换境后立即切换。
function syncBossHUD(){
  const panel=$('bossHud');
  let boss=null, distance=1000;
  for(const e of enemies){
    if(e.type!=='boss'||e.dead||e.hp<=0)continue;
    const d=hyp(e.x-P.x,e.y-P.y);
    if(d<distance){distance=d;boss=e}
  }
  const hidden=!boss;
  if(panel.hidden!==hidden)panel.hidden=hidden;
  if(!boss)return;
  const ratio=clamp(boss.hp/boss.maxHp,0,1);
  const phase=bossStage(boss);
  panel.classList.toggle('enraged',phase>=2);
  panel.classList.toggle('final-phase',phase===3);
  const ticks=$('bossTicks');
  if(ticks.dataset.id!==boss.bk){
    ticks.dataset.id=boss.bk;
    ticks.innerHTML=bossThresholds(boss.bk).map(t=>'<i style="left:'+Math.round(100*t)+'%"></i>').join('');
  }
  const cast=boss.pattern;
  $('bossCast').hidden=!cast;
  if(cast){
    const finished=cast.time>=cast.end;
    setText($('castName'),cast.move.name);
    setText($('castHint'),finished?'收招 · 可反击':cast.move.hint);
    let last=0,next=cast.end;
    for(const z of cast.move.zones){
      if(z.at<=cast.time)last=Math.max(last,z.at);
      else next=Math.min(next,z.at);
    }
    const progress=finished?0:(cast.time-last)/(next-last);
    $('castFill').style.transform='scaleX('+progress+')';
  }
  setText($('bossRank'),BOSSDEF[boss.bk].tier===4?'神话':cnNum(BOSSDEF[boss.bk].tier)+'阶');
  setText($('bossName'),boss.name);
  setText($('bossPhase'),phase===3?'终式':phase===2?'狂暴':'');
  setText($('bossHealth'),Math.ceil(boss.hp)+' / '+Math.ceil(boss.maxHp));
  $('bossFill').style.transform='scaleX('+ratio.toFixed(4)+')';
}
function syncHUD(){
  if(!G.mods) return;
  syncBossHUD();
  syncFlightHUD();
  syncPowerHUD();
  $('manaFill').style.transform='scaleX('+clamp(P.mp/G.mods.maxMp,0,1)+')';
  setText($('manaNum'),Math.floor(P.mp||0));
  const form=activeForm();
  setText($('wheelBtn'),isTouch?(form?'还原':'换武'):form?FORM_ATTACKS[form].name+' · '+prettyKey('r')+' 还原':prettyKey('r')+' · '+handName(META.equip.blade));
  syncHuntButton();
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
    const sky=conditions();
    setText($('dayPhase'),ds.phase+' · '+sky.weather);
    setText($('omen'),omenText(sky));
    setText($('dayNum'), '第'+(G.dayCount||1)+'天');
    var df=$('dayFill'); if(df) df.style.transform='scaleX('+clamp(ds.prog,0,1).toFixed(3)+')';
  }
  renderMats();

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

function showOverlay(id){ if(G.state==='playing')cancelHand();var n=$(id); if(n) n.classList.remove('is-hidden'); }
function hideOverlay(id){ var n=$(id); if(n) n.classList.add('is-hidden'); }


function metaLv(id){ return (META.lv[id]|0)||0; }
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
  var p=plState(), need=xpNeed(p.lv), i, html=heroTraitLine();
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

  html+=lineagePanel();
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
  var slots=EQUIP_SLOTS, html='';
  for(var i=0;i<slots.length;i++){
    var sl=slots[i], id=META.equip[sl], it=ITEMS[id];
    html+='<div class="eqslot eq-'+sl+(ACCESSORY_SLOTS.includes(sl)?' accessory':'')+(eqSel===sl?' sel':'')+(it?'':' empty')+'" data-eq="'+sl+'">'
        + '<span class="eql">'+SLOTFULL[sl]+'</span>';
    if(it) html+='<span class="eqc">'+itemArt(META.equip[sl])+'</span><span class="eqn">'+it.name+'</span>';
    else html+='<span class="eqc ghost">'+(sl==='blade'?'刀':SLOTNAME[sl])+'</span><span class="eqn">'+(sl==='blade'?'本命刀':'空')+'</span>';
    html+='</div>';
  }
  var m=computeMods();
  html+='<div class="eq-wt"><b>'+WTYPE[m.wtype].name+'</b>'+({form:'化形中 · 兵器已收起',blade:'均衡',axe:'宽·重·开山',spear:'长·快·一线',hammer:'慢·沉·震地',bow:'长按瞄准',tome:'耗法施术',blink:'瞬移',glaive:'长柄横扫',pick:'凿岩'})[m.wtype]+'</div>';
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
    var label={inv:'行囊', skill:'修行', pets:'宠物',tech:'科技树',finds:'饰品'}[t];
    if(t==='tech'&&canResearchAny())label+='<span class="dot"></span>';
    if(t==='skill' && (p.pts>0||p.pp>0)) label+='<span class="dot"></span>';
    if(bs[i].innerHTML!==label) bs[i].innerHTML=label;
  }
  var panes=document.querySelectorAll('#bag .bag-pane');
  for(var j=0;j<panes.length;j++) panes[j].classList.toggle('is-hidden', panes[j].getAttribute('data-pane')!==bagTab);
}
function setBagTab(t){
  bagTab=t;
  if(t==='skill') renderSkill();
  if(t==='pets') renderPets();
  if(t==='tech')renderTech();
  if(t==='finds')renderFinds();
  updateBagTabs();
}

// 指针拖放（鼠标与触屏通用）
var drag=null;
function dragTargets(on){
  var i, list;
  if(!drag) return;
  if(drag.from==='bag'){
    var it=ITEMS[drag.id];
    if(it && it.kind==='gear'){
      for(const slot of gearSlots(it)){
        const t=document.querySelector('#eqGrid [data-eq="'+slot+'"]');
        if(t)t.classList.toggle('can',on);
      }
    }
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
      if(it.kind==='gear' && gearSlots(it).includes(want)){ equipItem(d.id,want); }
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
    w.textContent='手上　'+handName(id)+' · 智慧 '+wisdom()+' · 在行囊的科技树查看设计';
  }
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
  if(WORKSHOPS[r.where]&&(!benchOpen||benchType!==r.where||nearBench()?.type!==r.where))return false;
  if(!recipeKnown(r)){
    toast('请在行囊的科技树研发「'+TECH_TREE[recipeNode(r)].name+'」');return false;
  }
  var lv = r.lv ? (META.craft[r.lv]|0) : 0;
  if(r.lv && lv>=(r.max||5)) return;
  var cost = recipeCost(r);
  var useStock=(r.where!=='bag');
  if(useStock ? !stockHas(cost) : !bagHas(cost)) return;
  if(!r.lv && bagIndex(r.out)<0 && META.bag.length>=bagCap()){
    // 先核算本次消耗腾出的格子，能装下成品才扣材料。
    const freed=META.bag.filter(s=>s.n<=cost[s.id]).length;
    if(META.bag.length-freed>=bagCap()){ toast('行囊满了'); return; }
  }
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
  const known=META.designs??={};
  if(!known[id])gainXp(12+techCost(r),true);
  study(known[id]?1:2);known[id]=true;
  saveMeta(); metaDirty=false;
  if(SFX.pick) SFX.pick();
  renderBag(); renderBench(); renderMats(); updateTitleStats();
  if(anvilOpen) renderAnvil();
  syncHUD();
}

function useItem(id){
  var it=ITEMS[id];
  if(!it || it.kind!=='use') return;
  if(it.omen)return startRaid(id);
  if(G.arena&&(it.secretTp||it.summon||it.placeCamp)){toast('殿门已封，击败首领后再使用');return}
  if(it.summon){
    const lockMsg=summonBlock(it.summon);
    if(lockMsg){
      toast(lockMsg);
      return;
    }
    const route=ENCOUNTERS[it.summon];
    if(route.altar&&!route.cost){
      const altar=altars.find(a=>a.bk===it.summon&&hyp(a.x-P.x,a.y-P.y)<92);
      if(!altar){toast('请在'+route.altar+'附近献令');return}
      useAltar(altar);
      if(altar.ritT>0&&bagOpen)closeBag();
      return;
    }
    var arrival=bossArrival(it.summon,225);
    if(!arrival){toast('附近没有足够空地，召唤令已保留');return}
  }
  let landing;
  if(it.secretTp){
    if(!bagCount(id))return;
    landing=vaultLanding(it.vault);
    if(!landing){toast('附近没有未开启的机关遗迹，传送符已保留');return}
  }
  if(it.blueprint&&META.craft.blueprint>=3){toast('已研习三次，可将多余古图卖出');return}
  if(id==='flask'&&P.mp>=G.mods.maxMp){toast('法力已满');return}
  if(!bagTake(id, 1)) return;
  if(id==='sight_scroll'){
    G.visionUntil=G.t+25;
    if(bagOpen)closeBag();
    toast('洞明 · 25 秒内看穿墙壁');
  }else if(id==='plan')study(3);
  else if(id==='flask')P.mp=Math.min(G.mods.maxMp,P.mp+55);
  else if(id==='bomb'){if(bagOpen)closeBag();tossBomb()}
  else if(it.placeCamp){
    builds.push({type:'campfire', x:P.x, y:P.y, t:0, cd:0, warm:1, fire:1});
    pushText(P.x, P.y-34, 0, '营火燃起', 13, false);
    banner('便携营火', '火光摇曳，伤势缓缓愈合');
  } else if(it.secretTp){
    if(bagOpen)closeBag();
    P.x=landing.x;P.y=landing.y;P.vx=P.vy=P.dashT=0;
    P.invuln=Math.max(P.invuln||0,2);
    syncWorld(true); resolveWalls(P,P.r); updateCam(1);
    for(var si=0;si<24;si++) parts.push(makePart(P.x+rand(-30,30), P.y+rand(-30,30), rand(-60,60), rand(-100,-10), rand(2,5), 'ink', rand(0.4,0.8)));
    pushText(P.x, P.y-46, 0, '秘境传送', 16, false);
    banner(it.vault||'机关遗迹',it.vault?'从南门进入，靠近地印按 E':'从南门进入，按门上的次序点亮三印');
  } else if(it.blueprint){
    if(!META.craft) META.craft={};
    study(3);
    META.craft.blueprint = (META.craft.blueprint|0)+1;
    computeMods();
    pushText(P.x, P.y-42, 0, '悟得古图 · 全伤 +8%', 15, false);
    banner('研习神兵古图', '全兵器伤害永久提升 +8%');
  } else if(it.summon){
    var bx=arrival.x,by=arrival.y;
    if(bagOpen)closeBag();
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

function gearSlots(it){
  return ACCESSORY_SLOTS.includes(it.slot)?ACCESSORY_SLOTS:[it.slot];
}
function equipItem(id,slot){
  var it=ITEMS[id];
  if(!it || it.kind!=='gear') return false;
  if(it.owner&&currentHero()?.trait!==it.owner){bagNote('仅限'+HERO_TRAITS[it.owner].name+'佩戴');return false}
  const slots=gearSlots(it);
  if(slot&&!slots.includes(slot))return false;
  if(slots.length>1){
    const conflict=conflictSlot(id,slot);
    if(conflict&&META.equip[conflict]!==id){
      bagNote('与'+ITEMS[META.equip[conflict]].name+'共用部件，请先卸下或直接替换');return false;
    }
    if(slots.some(s=>META.equip[s]===id)){
      toast('已佩戴'+it.name+'，同名饰品限戴一件');
      return false;
    }
    if(!slot)slot=!META.equip[it.slot]?it.slot:slots.find(s=>!META.equip[s]);
    if(!slot){toast('饰品位已满，请在行囊里选一件替换');return false}
  }else slot=it.slot;
  if(!bagTake(id,1)) return false;
  var old=META.equip[slot];
  if(old && !bagAdd(old,1)){ bagAdd(id,1); bagNote('行囊满了，换下来的没处放'); renderBag(); return false; }
  META.equip[slot]=id;
  eqSel=slot;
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
  cancelHand();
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

function renderBagDetail(){
  var box=$('bagDetail');
  if(!box) return;
  if(eqSel){
    var eid=META.equip[eqSel], eit=ITEMS[eid];
    if(!eit){
      const what=ACCESSORY_SLOTS.includes(eqSel)?'铭或法宝':SLOTFULL[eqSel];
      box.innerHTML='<span class="dn">'+SLOTFULL[eqSel]+'</span><span style="opacity:.6">空着。把行囊里的'+what+'拖过来。</span>';
      return;
    }
    var eb='<button class="mini-btn" type="button" data-act="unequip">卸下</button>';
    box.innerHTML='<span class="dn">'+eit.name+'</span>'+(eit.desc||'')+'<br>'+eb;
    return;
  }
  var s=META.bag[bagSel];
  if(!s){ box.innerHTML='<span style="opacity:.55">空着的地方。</span>'; return; }
  var it=ITEMS[s.id], btns='';
  var inWorld=G.state!=='title';
  if(inWorld && it.kind==='use') btns+='<button class="mini-btn" type="button" data-act="use">用掉</button>';
  if(it.kind==='gear'){
    if(it.slot==='blade')for(let j=1;j<=2;j++)btns+='<button class="mini-btn" data-act="stow" data-stow="'+j+'">放入备武 '+j+'</button>';
    if(ACCESSORY_SLOTS.includes(it.slot)&&ACCESSORY_SLOTS.every(slot=>META.equip[slot])){
      for(const slot of ACCESSORY_SLOTS){
        btns+='<button class="mini-btn" type="button" data-act="equip" data-replace="'+slot+'">换下'+ITEMS[META.equip[slot]].name+'</button>';
      }
    }else btns+='<button class="mini-btn" type="button" data-act="equip">装上</button>';
  }
  if(inWorld && it.kind==='place') btns+='<button class="mini-btn" type="button" data-act="place">放下</button>';
  if(inWorld && it.kind==='build') btns+='<button class="mini-btn" type="button" data-act="build">'+(s.id==='skyvine'?'种下':'落成')+'</button>';
  if(inWorld) btns+='<button class="mini-btn" type="button" data-act="drop">丢出</button>';
  btns+='<button class="mini-btn danger" type="button" data-act="destroy" style="color:var(--verm);border-color:rgba(168,51,42,.45)">销毁</button>';
  box.innerHTML='<span class="dn">'+it.name+'</span>'+(it.desc||'')+(btns?('<br>'+btns):'');
}

function renderRecipeList(box, where){
  if(!box) return;
  var html='', lastGrp='';
  if(where!=='bag'&&RECIPES.some(r=>r.where===where&&recipeForHero(r)&&!recipeKnown(r))){
    html+='<p class="tech-hint">更多配方可在行囊的「科技树」页研发</p>';
  }
  for(var i=0;i<RECIPES.length;i++){
    var r=RECIPES[i];
    if(r.where!==where||!recipeKnown(r)) continue;
    if(r.trace && !bagCount(r.trace)) continue;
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
    if(ITEMS[r.out]?.parts){
      const need=ITEMS[r.out].parts.filter(id=>!stockCount(id));
      chips=need.length?'<span class="ck lack">'+(need.some(id=>ACCESSORY_SLOTS.some(s=>META.equip[s]===id))?'请卸下部件':'缺 '+need.length+' 件')+'</span>':'<span class="ck">可合成</span>';
    }
    var sub = r.lv ? ('已 '+lv+'/'+max+' · '+r.desc) : (r.desc||ITEMS[r.out].desc||'');
    html+='<button class="frow'+(full?' max':'')+'" type="button" data-recipe="'+r.id+'"'+(full?' disabled':'')+'>'
        + '<span class="fch">'+(r.out?itemArt(r.out):r.ch)+'</span>'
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
  setText($('purse'),'山钱 '+(META.coins||0));
  var grid=$('bagGrid');
  if(!grid) return;
  if(bagSel>META.bag.length-1) bagSel=Math.max(0, META.bag.length-1);
  var html='';
  for(var i=0;i<Math.max(bagCap(),META.bag.length);i++){
    var s=META.bag[i];
    if(!s){ html+='<div class="slot empty"></div>'; continue; }
    var it=ITEMS[s.id];
    var wtag=(it.kind==='gear')?'<span class="wt">'+(it.slot==='blade'?WTYPE[it.wtype||'blade'].name:SLOTNAME[it.slot])+'</span>':'';
    html+='<div class="slot'+(i===bagSel&&!eqSel?' sel':'')+'" data-slot="'+i+'">'+wtag+itemArt(s.id)+(s.n>1?'<b>'+s.n+'</b>':'')+'</div>';
  }
  grid.innerHTML=html;
  $('loadout').innerHTML=kit().map((id,i)=>'<button type="button" data-hand="'+i+'">'+itemArt(id||'starter')+(i?'备武 '+i:'手持')+' · '+handName(id)+'</button>').join('');
  renderEquip();
  renderBagDetail();
  if(bagTab==='skill') renderSkill();
  if(bagTab==='pets') renderPets();
  if(bagTab==='tech')renderTech();
  if(bagTab==='finds')renderFinds();
  updateBagTabs();
  renderRecipeList($('bagRecipes'), 'bag');
}

function renderBench(){
  var box=$('benchList');
  if(!box) return;
  setText($('stationTitle'),WORKSHOPS[benchType]||'工作台');
  renderRecipeList(box,benchType);
  var w=$('benchWear');
  if(w){
    var parts=[], slots=EQUIP_SLOTS;
    for(var i=0;i<slots.length;i++){
      var id=META.equip[slots[i]];
      parts.push(SLOTFULL[slots[i]]+' '+(id?ITEMS[id].name:'空'));
    }
    var nc=chestPool().length;
    w.textContent=parts.join('　·　')+(nc?'　·　已连通 '+nc+' 个木箱，箱里的料直接能用':'');
  }
}

function openBag(){
  if(buildMode)endBuild();
  if(!heroTrait()){openSaves();return}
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
  if(G.state==='title'){ showOverlay('title'); updateSaveLine(); }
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


// 遗迹和自建木箱共用双栏界面。用物品栈本身记录选择，取空后不会误选下一格。
var chestSelection=null;
function chestGrid(stacks,cap,source){
  var html='';
  for(var i=0;i<Math.max(stacks.length,cap);i++){
    var stack=stacks[i];
    if(!stack){ html+='<span aria-hidden="true"></span>'; continue; }
    var it=ITEMS[stack.id];
    html+='<button type="button" data-action="'+source+'" data-index="'+i+'" aria-pressed="'+(stack===chestSelection)+'">'
      +'<i class="'+it.kind+'">'+itemArt(stack.id)+'</i><span>'+it.name+'</span><b>×'+stack.n+'</b></button>';
  }
  return html;
}
function renderChest(){
  var items=chestBuild.items;
  $('chestStore').innerHTML=chestGrid(items,chestSlots(),'take');
  $('chestBag').innerHTML=chestGrid(META.bag,bagCap(),'store');
  setText($('chestUsed'),items.length+' / '+chestSlots());
  setText($('chestBagUsed'),META.bag.length+' / '+bagCap());
  $('chestAll').disabled=!items.length;
  renderChestSelection();
}
function renderChestSelection(){
  var stack=chestSelection, fromBag=META.bag.includes(stack), it=stack && ITEMS[stack.id];
  setText($('chestName'),stack?(fromBag?'行囊':'箱内')+' · '+it.name+' ×'+stack.n:
    (chestBuild.items.length?'选择物品':'箱子已空'));
  setText($('chestDesc'),stack?it.desc:'点选箱内物品取出，点选行囊物品存入。');
  setText($('chestMove'),fromBag?'存入':'取出');
  setText($('chestStack'),fromBag?'存整组':'取整组');
  $('chestQty').value=1;
  $('chestQty').max=stack?stack.n:1;
  $('chestControls').disabled=!stack;
}
function finishChestMove(msg){
  if(chestSelection && !chestSelection.n) chestSelection=null;
  SFX.pick();
  saveMeta(); renderChest(); renderMats(); syncHUD();
  setText($('chestStatus'),msg);
}
function moveChestStack(fromBag,i,n){
  if(!chestBuild) return false;
  var items=chestBuild.items, from=fromBag?META.bag:items, stack=from[i];
  if(!stack) return false;
  if(n===undefined) n=stack.n;
  if(!Number.isInteger(n) || n<1 || n>stack.n){
    setText($('chestStatus'),'请输入 1 到 '+stack.n+' 之间的整数');
    return false;
  }
  if(fromBag){
    var old=items.find(s=>s.id===stack.id);
    if(old) old.n+=n;
    else if(items.length<chestSlots()) items.push({id:stack.id,n:n});
    else { setText($('chestStatus'),'箱子已满，请先取出一组物品'); return false; }
  } else if(!bagAdd(stack.id,n)){
    setText($('chestStatus'),'行囊已满，物品仍在箱中');
    return false;
  }
  stack.n-=n;
  if(!stack.n) from.splice(i,1);
  finishChestMove((fromBag?'已存入':'已取出')+' · '+ITEMS[stack.id].name+' ×'+n);
  return true;
}
function chestTakeAll(){
  if(!chestBuild) return;
  var items=chestBuild.items, before=items.length;
  // 行囊满格后仍要尝试合并后面的同类物品。原地移除，保持和山图存档的引用。
  for(var i=0;i<items.length;){
    if(bagAdd(items[i].id,items[i].n)) items.splice(i,1);
    else i++;
  }
  if(before===items.length){ setText($('chestStatus'),'行囊已满，物品仍在箱中'); return; }
  if(!items.includes(chestSelection)) chestSelection=null;
  finishChestMove(items.length?'已取出 '+(before-items.length)+' 组，行囊已满，余下的留在箱中':'已全部取出');
}
function chestClick(e){
  var button=e.target.closest('[data-action]');
  if(!button || !chestBuild) return;
  var action=button.dataset.action;
  if(action==='all'){ chestTakeAll(); return; }
  if(action==='take' || action==='store'){
    chestSelection=(action==='take'?chestBuild.items:META.bag)[button.dataset.index];
    $('chest').querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed','false');
    button.setAttribute('aria-pressed','true');
    setText($('chestStatus'),'');
    renderChestSelection();
    return;
  }
  if(!chestSelection) return;
  var qty=$('chestQty'), n=Number(qty.value);
  if(action==='less' || action==='more'){
    qty.value=clamp(Math.floor(n)+(action==='more'?1:-1),1,chestSelection.n);
    return;
  }
  var fromBag=META.bag.includes(chestSelection);
  var index=(fromBag?META.bag:chestBuild.items).indexOf(chestSelection);
  moveChestStack(fromBag,index,action==='stack'?chestSelection.n:n);
}
function openChest(b){
  if(!b || G.state!=='playing') return;
  chestBuild=b; chestOpen=true; b.open=true;
  b.items=b.items||[];
  chestSelection=b.items[0]||null;
  G.state='chest'; input.attack=input.mouseDown=false; input.keys={};
  stickL.active=stickR.active=false; stickL.id=stickR.id=null;
  updateBenchTip();
  setText($('chestTitle'),b.ruinKey?'遗迹宝箱':'木箱');
  setText($('chestHint'),b.ruinKey?'留在箱中的物品，随时可以回来取。':'工作台和锻器台可直接取用箱中材料。');
  setText($('chestStatus'),'');
  renderChest();
  $('chestStore').scrollTop=$('chestBag').scrollTop=0;
  showOverlay('chest');
  SFX.gather?.('mu');
  ($('chest').querySelector('[aria-pressed="true"]')||$('chestBack')).focus();
}
function closeChest(){
  if(!chestBuild) return;
  chestBuild.open=!!chestBuild.ruinKey && !chestBuild.items.length;
  chestOpen=false; chestBuild=null; chestSelection=null;
  hideOverlay('chest');
  G.state='playing'; input.attack=input.mouseDown=false; input.keys={};
  SFX.gather?.('mu');
  updateBenchTip();
}

let benchType='bench';
function nearBench(){
  let best=null,dist=96;
  for(const b of builds){
    if(b.type!=='bench'&&!WORKSHOPS[b.type])continue;
    const d=hyp(b.x-P.x,b.y-P.y);
    if(d<dist&&clearSight(P.x,P.y,b.x,b.y)){best=b;dist=d}
  }
  return best;
}
function openBench(){
  const station=nearBench();
  if(!station)return;
  benchType=station.type;
  SFX.unlock();
  benchOpen=true;
  renderBench();
  showOverlay('bench');
  if(G.state==='playing'){ G.state='bench'; input.attack=false; }
}
function closeBench(){
  benchOpen=false;benchType='bench';
  hideOverlay('bench');
  if(G.state==='bench'){ G.state='playing'; input.attack=input.mouseDown; }
}

var tipShown=false;
function updateBenchTip(){
  var b=$('benchTip');
  if(!b) return;
  var it=(G.state==='playing'&&!buildMode) ? interactTarget() : null;
  var near=!!it;
  if(near){ var lb=interactLabel(it).replace('按 E',isTouch?'轻触':'按 '+prettyKey('e')); if(b.textContent!==lb) b.textContent=lb; }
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

// ================= 山图快照（人物另存） =================
function copyChestItems(items){
  return items.map(s=>({id:s.id,n:s.n}));
}
function snapshot(){
  var bv=[], i, k, dead={};
  for(i=0;i<builds.length;i++){
    var b=builds[i];
    bv.push([b.type, Math.round(b.x), Math.round(b.y), Math.round((b.ang||0)*100)/100,
             (b.items && b.items.length)?copyChestItems(b.items):[],b.paid,b.resident,b.open,b.job,b.since,b.turn]);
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
  // 没有物品时沿用旧档的区块键，其余箱子额外保存内容。
  var opened=Object.keys(openedKeys).map(key=>{
    var items=openedKeys[key];
    return items.length?[key,copyChestItems(items)]:key;
  });
  return {
    v:2, ob:3, seed:SEED, caverns:G.caverns, at:Date.now(), realm:realmId, caveFrom, craters:(G.craters||[]).filter(n=>!n.dead).map(n=>[n.x,n.y,n.hp]), cuts:G.cuts, layers:realmLayers, wind:surfaceWind,
    p:[Math.round(P.x), Math.round(P.y)],
    builds:bv, dead:dead, ndead:ndead, vis:vis, opened:opened,
    g:{elapsed:Math.round(G.elapsed*10)/10, kills:G.kills, foundVault:!!G.foundVault, returnGate:G.returnGate, threat:G.threat,
       matsGained:G.matsGained, deaths:G.deaths||0,
       dt:Math.round((G.dayTime||0)*10)/10, dc:G.dayCount||1,
       raid:G.raid?{...G.raid}:undefined,nextHunt:G.nextHunt,bk:G.bossKills|0, kb:G.killedBosses||{}, bd:Object.keys(bossDone)}
  };
}
function loadRealmTerrain(sv){
  var i, k;
  walls.length=0; pits.length=0; nodes.length=0; builds.length=0; decals.length=0;
  START={x:CHUNK*0.5, y:CHUNK*0.5};
  legacyWalls=[]; legacyPits=[]; chg={}; nodeChg={}; chunks={}; activeKeys={}; visitedKeys={}; gradCache={};
  openedKeys={};
  actCX=1e9; actCY=1e9;
  bossDone={};
  var gsv=sv.g||{};
  restoreCraters(sv.craters);G.starReady=0;G.cuts=sv.cuts||{};G.caverns=!!sv.caverns;
  G.raid=gsv.raid&&RAIDS[gsv.raid.name]?{...gsv.raid}:null;
  G.returnGate=gsv.returnGate;G.foundVault=!!gsv.foundVault;G.skyStrike=null;G.meteors=[];
  G.bossKills=gsv.bk|0; G.nextHunt=gsv.nextHunt??G.elapsed+20;
  G.killedBosses=(gsv.kb && typeof gsv.kb==='object')?gsv.kb:{};
  G.dayTime=(typeof gsv.dt==='number')?gsv.dt:0;
  G.dayCount=(gsv.dc>=1)?(gsv.dc|0):1;
  for(i=0;i<(gsv.bd||[]).length;i++) bossDone[gsv.bd[i]]=1;

  if(sv.v===2 && sv.seed){
    // 新档只存种子与改动，山按种子重新铺开
    SEED=sv.seed|0;
    // 障碍物换过一版（ob:2），旧档记的拆墙下标对不上新障碍，丢掉
    if(sv.dead && sv.ob===3){ for(k in sv.dead) chg[k]=sv.dead[k].slice(0); }
    if(sv.ndead){ for(k in sv.ndead) nodeChg[k]=sv.ndead[k].slice(0); }
    if(sv.vis){ for(i=0;i<sv.vis.length;i++) visitedKeys[sv.vis[i]]=1; }
    for(var entry of sv.opened||[]){
      if(typeof entry==='string') openedKeys[entry]=1;
      else if(Array.isArray(entry) && Array.isArray(entry[1])) openedKeys[entry[0]]=copyChestItems(entry[1]);
    }
  } else {
    // 旧档：把原来的墙与穴固定在山里，山继续往外长
    SEED=(Math.random()*2147483647)|0;
    var wl=sv.walls||[], pl=sv.pits||[];
    for(i=0;i<wl.length;i++) legacyWalls.push({x:wl[i][0], y:wl[i][1], w:wl[i][2], h:wl[i][3], hp:260, maxHp:260, dead:false, legacy:true});
    for(i=0;i<pl.length;i++) legacyPits.push({x:pl[i][0], y:pl[i][1], r:pl[i][2], t:rand(0,6), glow:0, pulse:rand(0.6,1.2)});
  }

  P.x=sv.p?sv.p[0]:START.x;
  P.y=sv.p?sv.p[1]:START.y;

  var bl=sv.builds||[];
  for(i=0;i<bl.length;i++){
    if(bl[i][0]==='ballista'){
      builds.push({type:'chest',x:bl[i][1],y:bl[i][2],t:0,cd:0,items:['plank','nail','tie'].map(id=>({id,n:2}))});
      continue;
    }
    if(!BUILDS[bl[i][0]]) continue;
    var bit=bl[i][4];
    builds.push({type:bl[i][0], x:bl[i][1], y:bl[i][2], ang:bl[i][3]||0, t:0, cd:0, warm:0, fire:0, lit:0,
                 paid:bl[i][5],resident:bl[i][6],open:bl[i][7],job:bl[i][8],since:bl[i][9],turn:bl[i][10],items:(bit && bit.length)?copyChestItems(bit):null});
  }
  // 先还原建筑，再生成周围地形和气流，避开已有的营地。
  syncWorld(true);
  syncNpcPositions();
  if(realmId==='surface'){houses();tickHouseholds(true)}
  resetFlight(sv.flight);
}
function respawn(){
  G.arena=null;
  G.skyStrike=null;G.meteors=[];
  hideOverlay('dead');
  enemies.length=0; bullets.length=0; drops.length=0; reviveQ.length=0; hazards.length=0;
  if(realmId!=='surface'){
    const surface=selectRealmSave(snapshot(),'surface');
    surface.p=null;surface.g.returnGate=null;
    initRealms(surface);loadRealmTerrain(surface);
  }
  G.returnGate=null;G.escorts=[];G.companion=null;G.bombs=[];G.shells=[];
  input.keys={};input.mouseDown=false;
  // 每次都回同一处：这座山的出生点
  P.x=START.x; P.y=START.y;
  resetFlight();
  P.vx=0; P.vy=0;
  P.maxHp=G.mods.maxHp; P.hp=P.maxHp;
  P.swing=null; P.swingCd=0; P.dashT=0; P.dashCd=0; P.ultT=0; P.invuln=2.4;
  input.attack=false;
  resetArmory();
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
  G.state='title';
  updateBenchTip();
  document.body.classList.remove('running');
  el.hud.classList.add('is-hidden');
  hideOverlay('paused'); hideOverlay('dead'); hideOverlay('bag'); hideOverlay('bench'); hideOverlay('anvil');
  showOverlay('title');
  updateTitleStats();
  updateSaveLine();
  updateStartBtn();
}
// ================= 流程 =================
function startRun(opts){
  G.arena=null;
  opts=opts||{};
  G.raid=null;G.workAt=0;G.atlas=opts.load?.atlas||{};
  initRealms(opts.load);
  SFX.unlock();
  P.slowT=0; hazards.length=0; G.revived=0; G.auraDmg=0;
  input.keys={}; input.mouseDown=false; bagSel=0; eqSel=null; bagTab='inv';
  enemies.length=0; bullets.length=0; parts.length=0; texts.length=0;
  rings.length=0; slashes.length=0; bolts.length=0;
  decals.length=0;

  G.state='playing';
  G.t=0; G.passageAt=null;
  setText($('hudHero'), currentHero()?.name+' · '+heroTrait()?.name);
  G.rage=0; G.shake=0; G.hitstop=0; G.flash=0;
  drops.length=0; reviveQ.length=0; nodes.length=0;

  bagOpen=false; benchOpen=false; buildMode=false; buildItem=null;
  $('handActions').hidden=false;$('buildBar').classList.add('is-hidden');
  hideOverlay('bag'); hideOverlay('bench'); hideOverlay('saves'); hideOverlay('anvil'); anvilOpen=false;
  updateBuildBar();
  hideOverlay('title'); hideOverlay('dead'); hideOverlay('paused');
  input.attack=false;
  document.body.classList.add('running');
  el.hud.classList.remove('is-hidden');

  var g=(opts.load && opts.load.g)||{};
  G.notices=[];G.craters=[];G.starReady=0;G.cuts={};G.caverns=false;G.returnGate=null;G.foundVault=false;G.skyStrike=null;G.meteors=[];
  G.elapsed=g.elapsed||0; G.kills=g.kills||0; G.matsGained=g.matsGained||0;
  G.threat=g.threat||1; G.deaths=g.deaths||0;
  G.spawnTimer=4; G.nextHunt=20; G.nodeTimer=9;
  computeMods();
  if(opts.load){
    loadRealmTerrain(opts.load);
  }else{
    G.dayTime=0; G.dayCount=1; G.killedBosses={};
    G.bossKills=0; bossDone={};
    builds.length=0;
    buildWorld();
    resetFlight();
  }
  resetArmory();
  P.vx=0; P.vy=0; P.maxHp=G.mods.maxHp; P.hp=P.maxHp;
  G.campGrace=!opts.load;
  P.aim=.35; input.hasMouse=false; P.swing=null; P.swingCd=0; P.swings=0;
  P.dashT=0; P.dashCd=0; P.dvx=0; P.dvy=0; P.dashHits=null;
  P.invuln=1.6; P.flash=0; P.ultT=0; P.ultA=0; P.ultTick=0;
  P.echoPending=0; P.echoAim=0;
  seedWanderers();
  updateCam(1);
  syncHUD();
  syncSoulButton();
  if(opts.load?.arena)restoreArena(opts.load.arena);
  const site=chunks[Math.floor(P.x/CHUNK)+','+Math.floor(P.y/CHUNK)];
  if(site?.chest?.seal?.inline&&hitWall(P.x,P.y,P.r)){
    resolveWalls(P,P.r);
    if(hitWall(P.x,P.y,P.r))Object.assign(P,G.arena?.summon||site.chest.seal.entry);
    recordSteps();updateCam(1);
  }
  if(curSlot>=0) saveNow();
}

function die(){
  if(buildMode)endBuild();
  if(G.state==='dead') return;
  G.state='dead';G.towers=[];
  if(G.arena)unsealArena();
  for(let j=enemies.length-1;j>=0;j--){
    const e=enemies[j];
    if(e.type==='boss'){e.dead=true;enemies.splice(j,1)}
  }
  bullets.length=hazards.length=0;G.skyStrike=null;G.meteors=[];syncBossHUD();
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
  if(buildMode)endBuild();
  if(G.state==='playing'){
    cancelHand();
    G.state='paused'; input.attack=input.mouseDown=false; input.keys={};
    stickL.active=stickR.active=false;stickL.id=stickR.id=null;
    updateBenchTip(); showOverlay('paused');
  }
  else if(G.state==='paused'){ G.state='playing'; input.attack=input.mouseDown; hideOverlay('paused'); }
}


var mapGeom = {x:0,y:0,sc:1,ox:0,oy:0,on:false};
// 山图视角：cx/cy 为图框中心对着的世界坐标（null = 居中全图），zoom 为相对“全图”的放大倍数
var mapView = {cx:null, cy:null, zoom:1, drag:null};

// 生成过的山块用于稳定地形。足迹另外按人物、山图、维度记录，每行十二位。
const FOOT_STEP=60;
function exploredChunks(){
  return (G.atlas??={})[terrainKey(realmId,caveFrom)]??={};
}
function footCell(p){
  const x=Math.floor(p.x/CHUNK),y=Math.floor(p.y/CHUNK);
  return {key:x+','+y,row:Math.floor((p.y-y*CHUNK)/FOOT_STEP),bit:1<<Math.floor((p.x-x*CHUNK)/FOOT_STEP)};
}
function recordSteps(){
  if(!['playing','map','bag','paused','chest'].includes(G.state))return;
  const {key,row,bit}=footCell(P);
  const lines=exploredChunks()[key]??=Array(12).fill(0);
  lines[row]|=bit;
}
function mapped(p){
  const {key,row,bit}=footCell(p);
  return !!(exploredChunks()[key]?.[row]&bit);
}
function clipExplored(fx,fy,sc,x,y,w,h){
  ctx.save();
  ctx.fillStyle='#000';ctx.fillRect(x,y,w,h);
  ctx.beginPath();
  const atlas=exploredChunks(),s=FOOT_STEP*sc;
  for(const key in atlas){
    const [cx,cy]=key.split(',').map(Number),u=fx(cx*CHUNK),v=fy(cy*CHUNK);
    if(u>x+w||v>y+h||u+sc*CHUNK<x||v+sc*CHUNK<y)continue;
    atlas[key].forEach((mask,row)=>{
      for(let i=0;mask;i++,mask>>>=1)if(mask&1)ctx.rect(u+i*s,v+row*s,s+.1,s+.1);
    });
  }
  ctx.clip();ctx.fillStyle='#e7dfc9';ctx.fillRect(x,y,w,h);
}
function mapBounds(){
  var minx=1e9, miny=1e9, maxx=-1e9, maxy=-1e9, k;
  for(k in exploredChunks()){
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
  for(var i=0;i<builds.length;i++) if(builds[i].type==='gate'&&mapped(builds[i])) out.push(builds[i]);
  return out;
}

function openMap(){
  if(buildMode)endBuild();
  if(G.state!=='playing') return;
  cancelHand();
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
  if(G.arena)return;
  P.x=b.x; P.y=b.y-26;
  P.vx=0; P.vy=0; P.invuln=Math.max(P.invuln||0, 1.0);
  syncWorld(true);
  updateCam(1);
  closeMap();
  for(var i=0;i<24;i++){
    parts.push(makePart(b.x+rand(-34,34), b.y+rand(-26,26), rand(-70,70), rand(-110,-10), rand(2,5.2), 'ink', rand(0.45,0.85)));
  }
  pushText(b.x, b.y-58, 0, '一瞬千里', 14, false);
  toast('阵起，人已在别处');
}

function drawBigMap(){
  recordSteps();
  var bw=mapBounds();
  var mw=Math.min(W-36, 940), mh=Math.min(H-168, 588);
  var sc=Math.min(mw/bw.w, mh/bw.h);
  // 图框按可用空间铺满，内容可拖、可缩
  var fitSc=sc;
  var vw=Math.max(bw.w*sc, Math.min(mw, 520)), vh=Math.max(bw.h*sc, Math.min(mh, 340));
  var x=(W-vw)/2, y=(H-vh)/2-23;
  if(mapView.cx===null){
    mapView.cx=P.x;mapView.cy=P.y;
    // 远距离攀藤后仍能辨认脚边走过的格子，缩小可看全景。
    mapView.zoom=Math.max(1,.18/fitSc);
  }
  sc=fitSc*mapView.zoom;
  var fcx=x+vw/2, fcy=y+vh/2, mcx=mapView.cx, mcy=mapView.cy;
  mapGeom={x:fcx, y:fcy, sc:sc, ox:mcx, oy:mcy, on:true, fx:x, fy:y, fw:vw, fh:vh, fit:fitSc};
  function SX(wx){ return fcx+(wx-mcx)*sc; }
  function SY(wy){ return fcy+(wy-mcy)*sc; }

  ctx.save();
  ctx.fillStyle='rgba(6,24,31,0.95)';
  ctx.fillRect(0,0,W,H);

  // 题头
  ctx.textAlign='center';
  ctx.fillStyle='#e3b177';
  ctx.font='600 10px "PingFang SC",sans-serif';
  ctx.fillText('山　图　全　卷', W/2, y-41);
  ctx.fillStyle='#fff0d2';
  ctx.font='600 26px "Songti SC","STSong",serif';
  ctx.fillText(REALMS[realmId].name+' · '+BIOMES[biomeAt(P.x,P.y)].name, W/2, y-11);

  // 图框
  ctx.fillStyle='#e7dfc9';
  ctx.fillRect(x,y,vw,vh);
  ctx.strokeStyle='#b39366';
  ctx.lineWidth=1;
  ctx.strokeRect(x-3.5,y-3.5,vw+7,vh+7);

  ctx.beginPath(); ctx.rect(x,y,vw,vh); ctx.clip();

  clipExplored(SX,SY,sc,x,y,vw,vh);
  // 群系
  for(var k in exploredChunks()){
    var pp=k.split(','), cx0=+pp[0], cy0=+pp[1];
    var b=BIOMES[pickBiome(cx0,cy0)];
    mapWash(SX((cx0+.5)*CHUNK),SY((cy0+.5)*CHUNK),CHUNK*sc*.94,b);
  }

  drawRealmMapEdges(SX,SY,sc);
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
    if(!mapped(nodes[nd])||oreCovered(nodes[nd]))continue;
    ctx.beginPath(); ctx.arc(SX(nodes[nd].x), SY(nodes[nd].y), 1.8, 0, TAU); ctx.fill();
  }
  drawMapMarks(SX, SY, sc, 1);

  // 建造
  for(var bb=0;bb<builds.length;bb++){
    var bd=builds[bb];if(!mapped(bd))continue;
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

  drawPassageMarks(SX,SY,sc,false);ctx.restore();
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

  ctx.save();
  ctx.textAlign='center';
  ctx.font='600 13px "Songti SC",serif';
  ctx.fillStyle='#f0c88d';
  var ly=y+vh+19;
  ctx.fillText(realmId==='surface'?'洞 · 洞口　焚 / 溟 · 建门　'+windStatus():'归 · 返回'+REALMS[caveExit()].name+'　　'+(SUBSOILS[realmId]?'洞 · '+SUBSOILS[realmId]+'　':'')+REALMS[realmId].hint,W/2,ly,W-22);
  ctx.fillStyle='#d8e5df';
  ctx.font='12px "Songti SC",serif';
  ctx.fillText('黑色区域尚未走过 · 红菱为守卫，金三角为祭坛',W/2,ly+18,W-26);
  var keys=REALMS[realmId].biomes, columns=W<534?4:8;
  if(realmId==='surface'&&REGIONS[biomeAt(P.x,P.y)])keys=[biomeAt(P.x,P.y),...keys.slice(0,7)];
  var step=Math.min((W-20)/columns,75);
  ctx.textAlign='left';
  for(var i2=0;i2<keys.length;i2++){
    var bb2=BIOMES[keys[i2]], bx=W/2-step*columns/2+step*(i2%columns)+6,by=ly+40+Math.floor(i2/columns)*17;
    ctx.fillStyle='rgb('+bb2.tint.slice(0,3).join(',')+')';
    ctx.fillRect(bx,by-9,10,9);
    ctx.fillStyle='#d8e5df';
    ctx.fillText(bb2.name,bx+14,by);
  }
  ctx.textAlign='center'; ctx.fillStyle='#c9bdac';
  ctx.fillText('拖动平移 · 滚轮缩放 · 点青环传送 · 点图外或按 M 合上',W/2,ly+82,W-26);
  ctx.restore();
}

function drawMinimap(){
  recordSteps();
  var mm=clamp(W*0.17,82,152);
  var x=W-mm-18, y=W<=460?110:(W<=850?72:64);
  // 窄屏下首领条占用第二行，地图紧跟在血条下方。
  if(W<=700&&!$('bossHud').hidden)y=(H<=550&&W>460?110:190)+($('bossCast').hidden?0:34);
  var half=mm*2.5, sc=mm/(half*2);
  ctx.save();
  ctx.fillStyle='rgba(233,225,206,0.88)';
  ctx.fillRect(x,y,mm,mm);
  ctx.strokeStyle='#b39366';
  ctx.lineWidth=1;
  ctx.strokeRect(x-2.5,y-2.5,mm+5,mm+5);
  ctx.strokeStyle='#24363e';
  ctx.strokeRect(x+0.5,y+0.5,mm-1,mm-1);
  ctx.beginPath(); ctx.rect(x,y,mm,mm); ctx.clip();

  function MX(wx){ return x+mm/2+(wx-P.x)*sc; }
  function MY(wy){ return y+mm/2+(wy-P.y)*sc; }

  clipExplored(MX,MY,sc,x,y,mm,mm);
  // 群系底色
  for(var k in exploredChunks()){
    var pp=k.split(','), cx0=+pp[0], cy0=+pp[1];
    if(Math.abs(cx0-actCX)>3 || Math.abs(cy0-actCY)>3) continue;
    var b=BIOMES[pickBiome(cx0,cy0)];
    mapWash(MX((cx0+.5)*CHUNK),MY((cy0+.5)*CHUNK),CHUNK*sc*.94,b);
  }

  drawRealmMapEdges(MX,MY,sc,true);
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
      if(!mapped(nodes[nd])||oreCovered(nodes[nd])||!canSee(nodes[nd].x,nodes[nd].y))continue;
      ctx.beginPath(); ctx.arc(MX(nodes[nd].x), MY(nodes[nd].y), 1.5, 0, TAU); ctx.fill();
    }
  }

  // 建造与传送阵
  for(var bb=0;bb<builds.length;bb++){
    var bd=builds[bb];if(!mapped(bd))continue;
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

  drawPassageMarks(MX,MY,sc,true);ctx.restore();
  // 玩家与朝向
  ctx.beginPath(); ctx.arc(x+mm/2, y+mm/2, 3, 0, TAU);
  ctx.fillStyle='#A8332A'; ctx.fill();
  ctx.strokeStyle='rgba(168,51,42,0.55)'; ctx.lineWidth=1;
  ctx.beginPath(); ctx.moveTo(x+mm/2, y+mm/2);
  ctx.lineTo(x+mm/2+Math.cos(P.aim)*10, y+mm/2+Math.sin(P.aim)*10); ctx.stroke();

  ctx.restore();
}


