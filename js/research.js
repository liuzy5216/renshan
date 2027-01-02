// 智慧决定研发门槛，研究点决定先走哪条路，两者都跟随人物。
const TECH_TREE={
  arms0:{name:'刀斧入门',need:0},craft0:{name:'山居营造',need:0},spirit0:{name:'草药初识',need:0},
  arms4:{name:'兵造 · 打铁',need:4,parent:'arms0',sample:'铁剑、牵山斧'},
  arms10:{name:'百炼重兵',need:10,parent:'arms4',sample:'玄铁锤、断潮戟'},
  arms18:{name:'神玉锻造',need:18,parent:'arms10',sample:'神玉刀、玉锋'},
  craft4:{name:'机巧 · 装配',need:4,parent:'craft0',sample:'竹簧弩、齿轮、背篓狸'},
  craft10:{name:'机关枢纽',need:10,parent:'craft4',sample:'跨境门、星轮蜂'},
  craft18:{name:'机械驯骑',need:18,parent:'craft10',sample:'铁蹄驹契'},
  spirit4:{name:'灵术 · 符印',need:4,parent:'spirit0',sample:'流沙卷、引魄铃'},
  spirit10:{name:'御灵秘法',need:10,parent:'spirit4',sample:'回春录、三件合成'},
  spirit18:{name:'神话秘藏',need:18,parent:'spirit10',sample:'折径杖、神话饰品'},
  armor6:{name:'编甲',need:6,parent:'arms4',sample:'藤甲、青铜锁子甲'},
  armor10:{name:'重铠',need:10,parent:'armor6',sample:'星钢战甲、青绡衣'},
  bow6:{name:'锯齿箭',need:6,parent:'craft4',sample:'穿芦弩'},
  bow10:{name:'连发机括',need:10,parent:'bow6',sample:'连星匣弩'},
  spell6:{name:'凝冰术',need:6,parent:'spirit4',sample:'霜简'},
  spell10:{name:'天象术',need:10,parent:'spell6',sample:'鸣雷录、陨火经'},
  personal:{name:'本命印',need:6}
};
const TECH_BRANCHES={arms:'armor',craft:'bow',spirit:'spell'};
const TECH_SPECIALTIES={robe_vine:'armor6',armor_bronze:'armor6',mail:'armor10',veil:'armor10',
  reedbow:'bow6',volley:'bow10',starbow:'bow10',glacier:'spell6',thunderbook:'spell10',cometbook:'spell10'};
let selectedTech=null;
function recipeForHero(r){
  const id=ITEMS[r.out]?.owner;
  return !id||currentHero()?.trait===id;
}
function recipeNode(r){
  const cost=techCost(r),id=r.out,it=ITEMS[id];
  if(TECH_SPECIALTIES[id])return TECH_SPECIALTIES[id];
  if(!cost)return it?.slot==='blade'||r.lv?'arms0':it?.kind==='use'||it?.slot==='relic'?'spirit0':'craft0';
  if(it?.owner)return 'personal';
  if(['woodbow','packcall','magpiecall','bomb','precision','cog','mazeMap','courtMap','botcall','steedcall','clock','bracer'].includes(id)||BUILDS[id]?.portal)return 'craft'+cost;
  if(['tome','blink'].includes(it?.wtype)||['relic','charm'].includes(it?.slot))return 'spirit'+cost;
  return 'arms'+cost;
}
function techParent(id){
  if(id==='personal')return (heroTrait()?.power.branch||'craft')+'4';
  return TECH_TREE[id].parent;
}
function learnedTech(id){return TECH_TREE[id]?.need===0||!!META.tech?.[id]}
function recipeKnown(r){return recipeForHero(r)&&learnedTech(recipeNode(r))}
function migrateResearch(hero){
  const meta=hero.meta;
  if(meta.tech){
    if(meta.techVersion!==2){
      // 旧版已研发的配方免费转入新分支。
      for(const [path,side] of Object.entries(TECH_BRANCHES)){
        if((meta.tech[path+'4']&&side!=='spell')||meta.tech[path+'10'])meta.tech[side+'6']='legacy';
        if(meta.tech[path+'10'])meta.tech[side+'10']='legacy';
      }
      meta.techVersion=2;
    }
    return;
  }
  meta.techVersion=2;
  const oldWisdom=(meta.research||0)+(heroTrait(hero)?.mind||0);
  meta.tech={};
  // 已在旧版取得的通用图纸不再收费，也不自动发放新增的专属印记。
  for(const [id,node] of Object.entries(TECH_TREE)){
    if(node.parent&&node.need<=oldWisdom)meta.tech[id]='legacy';
  }
}
function studyPoints(){
  const spent=Object.values(META.tech||{}).filter(n=>n===true).length;
  return Math.max(0,Math.floor(wisdom()/2)-spent);
}
function techStatus(id){
  if(learnedTech(id))return '已掌握';
  const parent=techParent(id);
  if(!learnedTech(parent))return '先研习'+TECH_TREE[parent].name;
  if(wisdom()<TECH_TREE[id].need)return '还差 '+(TECH_TREE[id].need-wisdom())+' 智慧';
  if(!studyPoints())return '需要 1 研究点';
  return '可研发';
}
function canResearchAny(){
  return !!heroTrait()&&Object.keys(TECH_TREE).some(id=>techStatus(id)==='可研发');
}
function researchTech(id){
  if(!heroTrait()||!Object.hasOwn(TECH_TREE,id)||techStatus(id)!=='可研发')return false;
  META.tech[id]=true;
  selectedTech=id;
  saveMeta();SFX.pick?.();
  renderBag();renderBench();
  if(anvilOpen)renderAnvil();
  return true;
}
function study(n){
  const old=wisdom();
  META.research=(META.research||0)+n;
  const points=Math.floor(wisdom()/2)-Math.floor(old/2);
  toast('智慧 +'+n+(points?' · 研究点 +'+points:'')+(canResearchAny()?' · I 打开科技树':''));
  metaDirty=true;
}
function selectTech(id){
  if(!Object.hasOwn(TECH_TREE,id))return;
  selectedTech=id;renderTech();
  $('techPane').querySelector('.research-detail header')?.scrollIntoView({block:'nearest'});
  $('techPane').querySelector('[data-node="'+id+'"]')?.focus({preventScroll:true});
}
function renderTech(){
  const hero=heroTrait();
  if(!hero)return;
  const a=hero.power;
  if(!selectedTech)selectedTech=Object.keys(TECH_TREE).find(id=>techStatus(id)==='可研发')||'arms0';
  const list=RECIPES.filter(r=>!r.trace&&recipeForHero(r));
  const node=id=>{
    const def=TECH_TREE[id],status=techStatus(id),open=learnedTech(id),ready=status==='可研发';
    const name=id==='personal'?hero.name+' · '+a.seal:def.name;
    const preview=id==='personal'?a.extra:def.sample;
    return '<button type="button" data-node="'+id+'" aria-pressed="'+(id===selectedTech)+'" class="research-node '+(open?'learnt':ready?'available':'locked')+'">'+
      '<b>'+name+'</b>'+(preview?'<small>'+preview+'</small>':'')+
      '<span>'+(open?'✓ 已掌握':ready?'可研发 · 1 点':'智慧 '+def.need+' · 未解锁')+'</span></button>';
  };
  let html='<div class="research-title"><b>智慧 '+wisdom()+'</b><strong>研究点 '+studyPoints()+'</strong></div>'+
    '<p class="tech-hint">首次制作 +2 智慧，重复 +1，研读残图 +3。每 2 智慧获得 1 研究点。</p>'+
    '<div class="research-tree"><div class="research-branches">'+
    Object.entries(TECH_BRANCHES).map(([branch,side])=>'<div>'+node(branch+'0')+node(branch+'4')+
      '<div class="tech-fork"><div>'+node(branch+'10')+node(branch+'18')+'</div><div>'+node(side+'6')+node(side+'10')+'</div></div></div>').join('')+
    '</div></div><div class="personal-design">'+traitEmblem(hero)+'<div><b>专属制作</b><small>由'+TECH_TREE[techParent('personal')].name+'解锁</small></div>'+node('personal')+'</div>';
  const id=selectedTech,def=TECH_TREE[id],parent=techParent(id),status=techStatus(id);
  const recipes=list.filter(r=>recipeNode(r)===id);
  html+='<section class="research-detail"><header><span><b>'+(id==='personal'?a.seal:def.name)+'</b> · '+recipes.length+' 张图纸'+
    (parent?'<small>前置「'+TECH_TREE[parent].name+'」 · 智慧 '+def.need+'</small>':'')+'</span>'+
    (status==='可研发'?'<button type="button" class="mini-btn" data-study="'+id+'">研发 · 1 点</button>':'<strong>'+status+'</strong>')+'</header>';
  for(const [where,label] of [['bag','随身'],['bench','工作台'],['anvil','锻器台'],...Object.entries(WORKSHOPS)]){
    const rows=recipes.filter(r=>r.where===where);
    if(rows.length)html+='<h4>'+label+'</h4>'+rows.map(r=>'<div class="research-recipe">'+
      (r.out?itemArt(r.out):'<b>'+r.ch+'</b>')+'<span>'+r.name+'</span><small>'+costText(recipeCost(r))+'</small></div>').join('');
  }
  $('techPane').innerHTML=html+'</section>';
}
