// 《刃山》核心配置、基础常量、昼夜周期、生物与神怪属性表

// ================= 工具 =================
var TAU = Math.PI * 2;
var clamp = function(v,a,b){ return v<a?a:(v>b?b:v); };
var lerp = function(a,b,t){ return a+(b-a)*t; };
var rand = function(a,b){ return a+Math.random()*(b-a); };
var easeOut = function(t){ return 1-Math.pow(1-t,3); };
var hyp = function(x,y){ return Math.sqrt(x*x+y*y); };
var normAng = function(a){ a=(a+Math.PI)%TAU; if(a<0) a+=TAU; return a-Math.PI; };
var CN = '零一二三四五六七八九';
function cnNum(n){
  if(n<=10) return n===10?'十':CN[n];
  if(n<20) return '十'+CN[n%10];
  if(n<100){ var t=Math.floor(n/10), o=n%10; return CN[t]+'十'+(o?CN[o]:''); }
  return String(n);
}
function fmtTime(s){
  s=Math.max(0,Math.floor(s));
  var m=Math.floor(s/60), ss=s%60;
  return (m<10?'0':'')+m+':'+(ss<10?'0':'')+ss;
}
var $ = function(id){ return document.getElementById(id); };


// ================= 画布与纸 =================
var cv = $('cv'), ctx = cv.getContext('2d');
var W = 800, H = 600, DPR = 1, PAD = 54;
var WW = 3200, WH = 2200;               // 旧版有界山场，只为地图比例留个参照
var CHUNK = 720;                         // 山块：一座山按此无限铺开
var SEED = 1;                            // 每座山一个种子，走回来还是原样
var chunks = {}, chg = {}, nodeChg = {}, activeKeys = {}, actCX = 1e9, actCY = 1e9;
var legacyWalls = [], legacyPits = [];   // 旧存档留下的固定墙穴
var visitedKeys = {};                    // 走过的山块（大地图只画这些）
var decals = [];                         // 血迹墨点
var paperPat = null, gradCache = {};
var cam = {x:0, y:0};                    // 镜头
var walls = [], pits = [], solids = [], START = {x:0,y:0}, reviveQ = [];
var chests = [], openedKeys = {};
var isTouch = window.matchMedia('(pointer:coarse)').matches;

function brushRect(g,x,y,w,h){
  g.beginPath();
  g.moveTo(x+10,y);
  g.bezierCurveTo(x+w*0.34,y-3.5, x+w*0.68,y+3.5, x+w-8,y-1);
  g.bezierCurveTo(x+w+3,y+h*0.3, x+w-2.5,y+h*0.7, x+w+1,y+h-5);
  g.bezierCurveTo(x+w*0.66,y+h+2.5, x+w*0.32,y+h-3, x+4,y+h+1);
  g.bezierCurveTo(x-2.5,y+h*0.66, x+3,y+h*0.32, x-1,y+7);
  g.closePath();
  g.stroke();
}


// ================= 山场：无界山块 =================
// 一座山 = 无穷多个 720×720 的山块。每块由（种子 + 块坐标）掷定：群系、石墙、料场、妖穴、遗迹。
// 走到哪生成到哪，走回去还是原样；块与块的边界带永不放墙，所以山永远走得通。
var BIOMES = {
  plain: {name:'原野', tint:[152,140,106,0.055], nodes:['cao','cao','tong','tong','tie','gu','yu','lingzhi'], foes:['dog','dog','fox','ink','charger','rakshasa','minotaur','scarab']},
  pine:  {name:'松林', tint:[74,102,78,0.075],   nodes:['mu','song','song','mu','teng','tong','tie','lingzhi'],      foes:['wolf','fox','dog','ink','spitter','charger','rakshasa','garuda','nine_fox']},
  waste: {name:'枯谷', tint:[138,108,68,0.080],  nodes:['gu','gu','shi','bei','yin','yin','tie'],        foes:['boar','dog','charger','splitter','ink','asura','minotaur','medusa','anubis','scarab']},
  marsh: {name:'水泽', tint:[62,98,104,0.075],   nodes:['cao','shui','shui','teng','shi','yin','lingzhi'], foes:['fox','dog','spitter','mini','ink','deepone','tentacle','nine_fox']},
  shoal: {name:'石滩', tint:[100,104,106,0.075], nodes:['shi','han','han','tie','bei','yu','yin'],         foes:['boar','wolf','splitter','charger','ink','deepone','cyclops','berserker','xingtian']},
  bamboo:{name:'竹海', tint:[96,132,72,0.080],   nodes:['mu','mu','teng','teng','cao','song','tong','lingzhi'],      foes:['fox','wolf','fox','ink','spitter','garuda','rakshasa','nine_fox','xingtian']},
  ember: {name:'赤岩', tint:[156,80,52,0.080],   nodes:['jin','jin','tie','han','shi','gu'],               foes:['boar','wolf','charger','splitter','ink','asura','cyclops','anubis','berserker']},
  snow:  {name:'雪原', tint:[150,172,190,0.110], nodes:['shui','han','han','yu','shi','cao'],              foes:['wolf','wolf','fox','spitter','mini','color','tentacle','medusa','valkyrie','berserker']}
};
var BIOME_KEYS = ['plain','pine','waste','marsh','shoal','bamboo','ember','snow'];

function h32(a,b,c){
  var h = Math.imul(a|0, 374761393);
  h = (h + Math.imul(b|0, 668265263))|0;
  h = (h ^ Math.imul(c|0, 1442695041))|0;
  h = (h ^ Math.imul(SEED|0, 2654435761))|0;
  h = Math.imul(h ^ (h>>>15), 2246822519);
  h = Math.imul(h ^ (h>>>13), 3266489917);
  h = (h ^ (h>>>16))>>>0;
  return h/4294967296;
}
function crand(cx,cy,k){ return h32(cx*7919+13, cy*104729+7, k*31337+11); }

function pickBiome(cx,cy){
  var v = crand(Math.floor(cx/2)+7, Math.floor(cy/2)-3, 907)*0.6 + crand(cx,cy,911)*0.4;
  // 近处（两块以内）保持原样；再往外才有竹海、赤岩、雪原
  if(Math.max(Math.abs(cx),Math.abs(cy))>=2){
    var w2=crand(Math.floor(cx/2)-11, Math.floor(cy/2)+5, 913);
    if(w2<0.08) return 'bamboo';
    if(w2<0.15) return 'ember';
    if(w2<0.22) return 'snow';
  }
  if(v<0.20) return 'marsh';
  if(v<0.40) return 'pine';
  if(v<0.58) return 'plain';
  if(v<0.78) return 'waste';
  return 'shoal';
}
function biomeAt(x,y){
  var cx=Math.floor(x/CHUNK), cy=Math.floor(y/CHUNK);
  if(cx===0&&cy===0) return 'plain';
  return pickBiome(cx,cy);
}

// ================= 障碍物 =================
// shape:'c' 圆形（x,y 为圆心，r 为半径）；'r' 矩形（x,y 为左上角，w×h）。全部可被刀与妖拆掉。
var OBST = {
  // 原野
  bush:    {name:'灌木丛', shape:'c', r:[20,30],  hp:28,  mat:'cao',  n:1},
  boulder: {name:'巨岩',   shape:'c', r:[30,46],  hp:110, mat:'shi',  n:2},
  mound:   {name:'土垄',   shape:'r', w:[90,150], h:[30,42], hp:70, mat:'shi', n:1},
  // 松林
  pine:    {name:'古松',   shape:'c', r:[22,32],  hp:80,  mat:'mu',   n:2, bonus:'song'},
  log:     {name:'倒木',   shape:'r', w:[110,190],h:[26,34], hp:60, mat:'mu', n:2},
  stump:   {name:'树桩',   shape:'c', r:[15,21],  hp:38,  mat:'mu',   n:1},
  // 枯谷
  deadtree:{name:'枯树',   shape:'c', r:[18,25],  hp:45,  mat:'mu',   n:1},
  bones:   {name:'骨冢',   shape:'c', r:[24,34],  hp:55,  mat:'gu',   n:2},
  cliff:   {name:'断崖',   shape:'r', w:[110,200],h:[44,70], hp:160, mat:'shi', n:2},
  // 水泽
  reed:    {name:'芦苇荡', shape:'c', r:[24,36],  hp:22,  mat:'teng', n:1},
  sunk:    {name:'沉木',   shape:'r', w:[80,140], h:[26,36], hp:55, mat:'mu', n:1, bonus:'shui'},
  mudrock: {name:'泥石',   shape:'c', r:[26,38],  hp:70,  mat:'shi',  n:1},
  // 石滩
  reef:    {name:'礁石',   shape:'c', r:[28,46],  hp:120, mat:'shi',  n:2},
  pillar:  {name:'石柱',   shape:'r', w:[40,56],  h:[40,56], hp:140, mat:'shi', n:1, bonus:'han'},
  shards:  {name:'碎礁',   shape:'r', w:[100,170],h:[34,50], hp:100, mat:'shi', n:2},
  // 竹海
  bamboo:  {name:'竹丛',   shape:'c', r:[16,24],  hp:30,  mat:'mu',   n:1, bonus:'teng'},
  grove:   {name:'密竹',   shape:'c', r:[32,44],  hp:70,  mat:'mu',   n:2, bonus:'teng'},
  lantern: {name:'石灯',   shape:'r', w:[30,38],  h:[30,38], hp:90, mat:'shi', n:1},
  // 赤岩
  basalt:  {name:'玄武岩', shape:'c', r:[26,42],  hp:120, mat:'shi',  n:2, bonus:'tie'},
  obsid:   {name:'黑曜石', shape:'r', w:[90,160], h:[30,44], hp:140, mat:'han', n:1},
  vent:    {name:'地火口', shape:'c', r:[22,30],  hp:60,  mat:'tie',  n:1},
  // 雪原
  snowpine:{name:'雪松',   shape:'c', r:[22,30],  hp:80,  mat:'mu',   n:2},
  iceblk:  {name:'冰岩',   shape:'r', w:[60,120], h:[36,56], hp:90, mat:'shui', n:1, bonus:'han'},
  drift:   {name:'雪堆',   shape:'c', r:[24,36],  hp:22,  mat:'shui', n:1},
  // 遗迹
  ruinwall:{name:'断墙',   shape:'r', w:[20,20],  h:[20,20], hp:150, mat:'shi', n:1, bonus:'brick'}
};
// 每个群系：障碍物种类（按权重抽）+ 每块数量范围
var BIOME_OBST = {
  plain:{kinds:['bush','bush','bush','boulder','mound'],          n:[3,6]},
  pine: {kinds:['pine','pine','pine','log','stump','stump'],      n:[6,10]},
  waste:{kinds:['deadtree','deadtree','bones','cliff'],           n:[3,6]},
  marsh:{kinds:['reed','reed','reed','sunk','mudrock'],           n:[4,7]},
  shoal:{kinds:['reef','reef','pillar','shards'],                 n:[4,8]},
  bamboo:{kinds:['bamboo','bamboo','bamboo','grove','lantern'],  n:[6,10]},
  ember:{kinds:['basalt','basalt','obsid','vent'],                n:[4,7]},
  snow: {kinds:['snowpine','snowpine','iceblk','drift','drift'],  n:[5,8]}
};

// 点到障碍物表面的最近点与距离（在里面为 0）

// ================= 遗迹、巢穴、祭坛、Boss =================
var lairs=[], altars=[];          // 活动山块里的巢与祭坛
var bossDone={};                  // 已平的巢/守卫：key → 1
var BOSSDEF = {
  wolfking:{name:'狼王',   tier:1, hp:300, speed:80, r:28, dmg:16, xp:40, look:'wolfking', col:'#4d5154'},
  giant:   {name:'巨灵',   tier:1, hp:380, speed:36, r:46, dmg:22, xp:50, look:'giant',    col:'#1a1814'},
  jiao:    {name:'泽蛟',   tier:2, hp:390, speed:48, r:28, dmg:16, xp:55, look:'serpent',  col:'#2f5658'},
  mandrill:{name:'山魈',   tier:2, hp:420, speed:60, r:30, dmg:22, xp:55, look:'mandrill', col:'#3b2b22'},
  flame:   {name:'赤炎兽', tier:3, hp:520, speed:58, r:32, dmg:22, xp:75, look:'flame',    col:'#2a1610'},
  frost:   {name:'雪魄',   tier:3, hp:490, speed:52, r:30, dmg:18, xp:75, look:'frost',    col:'#c4d6e2'},
  cthulhu:    {name:'克苏鲁之影',   tier:3, hp:660, speed:46, r:44, dmg:24, xp:110, look:'cthulhu',    col:'#1e3d35'},
  asura_king: {name:'六臂阿修罗',   tier:3, hp:620, speed:66, r:38, dmg:25, xp:110, look:'asura_king', col:'#4a1e1a'},
  jormungandr:{name:'尘世巨蟒·耶梦加得', tier:3, hp:700, speed:50, r:42, dmg:26, xp:120, look:'jormungandr',col:'#233b2e'}
};
var BOSS_TIER_NAME = {1:'一阶 · 初境', 2:'二阶 · 凶煞', 3:'三阶 · 极境 / 神话'};
function bossKilledCount(bk){ return (G.killedBosses && G.killedBosses[bk])|0; }
function bossTierUnlocked(tier){
  if(tier<=1) return true;
  if(tier===2) return bossKilledCount('wolfking')>0 || bossKilledCount('giant')>0;
  if(tier===3) return bossKilledCount('jiao')>0 || bossKilledCount('mandrill')>0;
  return false;
}
function bossUnlockMsg(bk){
  var d=BOSSDEF[bk]; if(!d || bossTierUnlocked(d.tier)) return null;
  if(d.tier===2) return '山中煞气未消，尚未开启中阶封印（需先击败 狼王 或 巨灵）';
  if(d.tier===3) return '极境与神话封印未破，强唤恐反噬（需先击败 泽蛟 或 山魈）';
  return '封印未开';
}
var BIOME_BOSS = {plain:'wolfking', pine:'wolfking', waste:'mandrill', marsh:'jiao', shoal:'giant',
                  bamboo:'mandrill', ember:'flame', snow:'frost'};
var ALTAR_MAT = {plain:'yu', pine:'song', waste:'gu', marsh:'shui', shoal:'han', bamboo:'teng', ember:'tie', snow:'shui'};
var BIOME_INTRO = {
  plain:'野狗、野狐出没', pine:'林子里有狼群', waste:'枯谷里野猪横冲直撞', marsh:'泽里藏着狐与蛟',
  shoal:'石滩上狼与野猪抢食', bamboo:'竹影里狐狼成群', ember:'地火烫脚，野猪更凶', snow:'雪原上狼嚎不断'
};
var TIER_MSG = {
  1:['墨妖出没','第一头巢主倒了，山里的墨气散开——墨团、冲撞怪混进了兽群'],
  2:['妖气更重','吐墨怪、裂墨怪也出来了'],
  3:['山愈深','剩下的巢主更凶，妖物也是']
};
var BEASTCOL = {
  dog:'#6f5c45', fox:'#b2622f', wolf:'#5b5f62', boar:'#3e3128',
  deepone:'#244b48', color:'#7e468a', tentacle:'#271f2e',
  rakshasa:'#5e2124', garuda:'#8c6326', asura:'#702920',
  minotaur:'#453226', medusa:'#335238', cyclops:'#524c44',
  anubis:'#2a2320', scarab:'#8e7328',
  berserker:'#6e2620', valkyrie:'#54687d',
  xingtian:'#3b2824', nine_fox:'#b83e48'
};


// ================= NPC 系统 =================
var NPCS = [
  {id:'merchant', name:'行脚商人·多宝', ch:'商', role:'游方奇商', ox:-150, oy:-95, x:0, y:0, col:'#7b562e',
   greet:'「客官，山路迢迢！我这行囊里藏着山外奇珍：稀世古图、九转大还丹、便携营火、秘境传送符……只要你带够了金银玉石、灵芝或兽骨，尽管挑！」',
   trades:[
     {id:'t_pill',   ch:'丹', name:'九转大还丹',   out:'pill_high',      n:1, cost:{cao:3, lingzhi:1},      desc:'瞬间回血 120 + 怒气 40'},
     {id:'t_camp',   ch:'营', name:'便携营火',     out:'camp_pack',      n:1, cost:{mu:3, song:2},          desc:'随时随地脚下起火回血'},
     {id:'t_scroll', ch:'券', name:'秘境传送符',   out:'secret_scroll',  n:1, cost:{yin:2, yu:2, mo:2},     desc:'瞬移至未知秘境遗迹'},
     {id:'t_blue',   ch:'图', name:'神兵古图',     out:'rare_blueprint', n:1, cost:{jin:3, yu:3, gu:4},     desc:'研习后永久全刃伤 +8%'},
     {id:'t_wind',   ch:'风', name:'风行履（直购）',out:'relic_wind',    n:1, cost:{yin:4, lingzhi:2, yu:2},desc:'移速 +20%，冲刺距离 +35%'},
     {id:'t_gem',    ch:'髓', name:'纯化玉髓',     out:'gem',            n:1, cost:{yu:4, jin:1},           desc:'高阶打造必备核心灵玉'}
   ]},
  {id:'smith', name:'铸甲隐士·莫冶', ch:'匠', role:'绝世铸师', ox:155, oy:-95, x:0, y:0, col:'#2f424a',
   greet:'「叮叮当当半生，老夫最瞧不上花架子。要保命、要杀神，就得穿硬甲、佩奇宝！把材料拿来，老夫替你淬炼专属神甲与词条强化！」',
   trades:[
     {id:'s_armor_b', ch:'铜', name:'打造·青铜锁子甲', out:'armor_bronze', n:1, cost:{tong:6, tie:4, gu:3},    desc:'生命 +75，减伤 18%'},
     {id:'s_armor_m', ch:'玄', name:'打造·陨铁玄铠',   out:'armor_meteor', n:1, cost:{han:6, yin:5, mo:4},     desc:'生命 +120，减伤 26%'},
     {id:'s_armor_j', ch:'玉', name:'打造·神玉战衣',   out:'armor_jade',   n:1, cost:{yu:8, gem:2, jin:5},     desc:'生命 +170，减伤 34%，移速 +8%'},
     {id:'s_fang',    ch:'牙', name:'词条·饕餮吸血牙', out:'relic_fang',   n:1, cost:{gu:6, mo:5, jin:2},      desc:'近战吸血 8% + 击杀回血'},
     {id:'s_eld',     ch:'符', name:'词条·旧日符咒',   out:'relic_eldritch',n:1,cost:{shui:5, mo:6, gem:1},    desc:'神话怪物减伤 30% + 抗精神异常'},
     {id:'s_asura',   ch:'腕', name:'词条·阿修罗腕',   out:'relic_asura',  n:1, cost:{jin:5, tie:5, gu:4},     desc:'暴击 +22%，怒斩 +40%'},
     {id:'s_quench',  ch:'淬', name:'词条强化·千锤百炼', lv:'quench', max:5, cost:{tie:4, mo:2, jin:1},      desc:'本命刀刃锋锐词条提升（+9% 伤害）'}
   ]},
  {id:'guide', name:'引路仙翁', ch:'仙', role:'山中先知', ox:0, oy:-165, x:0, y:0, col:'#5e5642',
   greet:'「少侠入山持刃，切记【昼采夜战】：白昼 90 秒适合挖矿、采集灵芝与打造营地；黑夜 60 秒山中妖邪与域外神话怪物齐出。多备护甲与法宝方能走得更远！」',
   trades:[
     {id:'g_tip1', ch:'卷', name:'山海密卷·白昼与黑夜', tip:'白昼采矿安全，黑夜妖邪现形；随时可在行囊切换快捷键，或去行脚商人处购置便携营火与传送符！', cost:{}, desc:'免费阅览山中生存法则'},
     {id:'g_tip2', ch:'诀', name:'神兵密卷·防具与法宝', tip:'行囊左侧新增「护甲」与「法宝」双槽位！神玉战衣配旧日符咒或阿修罗金刚腕，可轻松抗衡三阶与神话 Boss。', cost:{}, desc:'免费阅览装备搭配秘诀'},
     {id:'g_gift', ch:'囊', name:'仙翁赠礼·行囊乾坤袋', tip:'老夫看你骨骼清奇，送你一贴缠布条与几枚铜矿防身。', out:'band', n:2, once:'guide_gift', cost:{}, desc:'初入刃山的见面礼（限领一次）'}
   ]}
];
var curNpc = null, npcOpen = false;

// ================= 声音 =================
var SFX = (function(){
  var ac=null, master=null, noiseBuf=null, muted=false;
  function init(){
    if(ac) return;
    var AC = window.AudioContext || window.webkitAudioContext;
    if(!AC) return;
    try{
      ac = new AC();
      master = ac.createGain();
      master.gain.value = 0.3;
      master.connect(ac.destination);
      var len = Math.floor(ac.sampleRate*0.6);
      noiseBuf = ac.createBuffer(1,len,ac.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for(var i=0;i<len;i++) d[i]=Math.random()*2-1;
    }catch(e){ ac=null; }
  }
  function tune(f0,f1,dur,type,vol){
    if(!ac||muted) return;
    var t=ac.currentTime;
    var o=ac.createOscillator(), g=ac.createGain();
    o.type=type||'sine';
    o.frequency.setValueAtTime(Math.max(20,f0),t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);
    g.gain.setValueAtTime(0.0001,t);
    g.gain.linearRampToValueAtTime(vol,t+0.008);
    g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t+dur+0.03);
  }
  function burst(dur,vol,freq,q){
    if(!ac||muted||!noiseBuf) return;
    var t=ac.currentTime;
    var s=ac.createBufferSource(); s.buffer=noiseBuf;
    var f=ac.createBiquadFilter(); f.type='bandpass'; f.frequency.value=freq; f.Q.value=q||1;
    var g=ac.createGain();
    g.gain.setValueAtTime(vol,t);
    g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t); s.stop(t+dur);
  }
  return {
    unlock:function(){
      init();
      if(ac && ac.state==='suspended') ac.resume();
    },
    toggle:function(){
      muted=!muted;
      if(master) master.gain.value = muted?0:0.3;
      return muted;
    },
    isMuted:function(){ return muted; },
    swing:function(){ burst(0.13,0.15,1900,1.1); tune(320,150,0.1,'triangle',0.04); },
    hit:function(){ tune(120,58,0.09,'square',0.05); burst(0.07,0.1,700,1.6); },
    kill:function(){ burst(0.16,0.12,420,0.8); tune(160,70,0.16,'sine',0.05); },
    hurt:function(){ tune(200,55,0.26,'sine',0.13); burst(0.18,0.1,300,0.6); },
    wave:function(){ tune(392,392,0.42,'sine',0.05); tune(523,523,0.5,'sine',0.035); },
    level:function(){ tune(523,523,0.18,'sine',0.05); setTimeout(function(){tune(659,659,0.2,'sine',0.05);},90); setTimeout(function(){tune(784,784,0.35,'sine',0.05);},190); },
    ult:function(){ tune(90,42,0.6,'sawtooth',0.1); burst(0.5,0.16,900,0.7); },
    dash:function(){ burst(0.12,0.09,1200,1.4); },
    pick:function(){ tune(660,880,0.16,'sine',0.05); }
  };
})();

// ================= 状态 =================
var G = {
  state:'title',
  t:0, elapsed:0,
  dayTime:0, dayCount:1,
  threat:1, spawnTimer:2.4, bossTimer:150, nodeTimer:9,
  reviveCap:2, revived:0,
  kills:0, matsGained:0, killedBosses:{},
  best:(function(){ try{ return Number(localStorage.getItem('renshan.best.time')||0); }catch(e){ return 0; } })(),
  rage:0, mods:null,
  shake:0, hitstop:0, flash:0
};
// 昼夜系统常数：白天90秒 + 夜晚60秒 = 150秒一昼夜
var DAY_DUR = 90, NIGHT_DUR = 60, CYCLE_DUR = DAY_DUR + NIGHT_DUR;
function getDayState(){
  var t = ((G.dayTime||0) % CYCLE_DUR + CYCLE_DUR) % CYCLE_DUR;
  var isNight = t >= DAY_DUR;
  // darkness: 0 = 正午, 1 = 深夜；平滑过渡（黄昏12秒、黎明10秒）
  var dark = 0, phase = '白昼', icon = '☀';
  if(!isNight){
    if(t < 8){ dark = (1 - t/8) * 0.45; phase = '黎明'; icon = '🌅'; }
    else if(t > DAY_DUR - 12){ dark = ((t - (DAY_DUR-12))/12) * 0.6; phase = '黄昏'; icon = '🌇'; }
    else { dark = 0; phase = '白昼'; icon = '☀'; }
  } else {
    var nt = t - DAY_DUR;
    if(nt < 8){ dark = 0.6 + (nt/8)*0.4; phase = '入夜'; icon = '🌙'; }
    else if(nt > NIGHT_DUR - 8){ dark = 1.0 - ((nt - (NIGHT_DUR-8))/8)*0.55; phase = '微明'; icon = '🌙'; }
    else { dark = 1.0; phase = '黑夜'; icon = '🌑'; }
  }
  return {t:t, isNight:isNight, dark:clamp(dark,0,1), phase:phase, icon:icon,
          prog: isNight ? ((t-DAY_DUR)/NIGHT_DUR) : (t/DAY_DUR)};
}

var P = {
  x:400, y:300, r:13, vx:0, vy:0,
  hp:100, maxHp:100,
  aim:-Math.PI/2, swingCd:0, swings:0, swing:null,
  dashT:0, dashCd:0, dvx:0, dvy:0, dashHits:null,
  invuln:0, flash:0, ultT:0, ultA:0, ultTick:0, echoDone:0,
  echoPending:0, echoAim:0
};

var enemies = [], bullets = [], parts = [], texts = [], rings = [], slashes = [], bolts = [];
var UID = 0;


// ================= 局外：锻刀 =================
var META_KEY='renshan.meta';
var UPG=[
  {id:'atk', ch:'锋', name:'锋锐', max:8, base:18,
   desc:function(n){ return '挥斩伤害 +'+Math.round(6*n)+'%'; }},
  {id:'hp',  ch:'骨', name:'铁骨', max:8, base:16,
   desc:function(n){ return '生命上限 +'+Math.round(10*n); }},
  {id:'spd', ch:'疾', name:'疾行', max:6, base:20,
   desc:function(n){ return '走位速度 +'+Math.round(3*n)+'%'; }},
  {id:'len', ch:'长', name:'续锋', max:6, base:22,
   desc:function(n){ return '刃身长度 +'+Math.round(4*n)+'%'; }},
  {id:'swi', ch:'快', name:'快手', max:6, base:22,
   desc:function(n){ return '挥斩节奏 +'+Math.round(4.5*n)+'%'; }},
  {id:'xp',  ch:'缘', name:'刀缘', max:6, base:20,
   desc:function(n){ return '所得经验 +'+Math.round(6*n)+'%'; }}
];
var MATS = [
  {id:'tong',ch:'铜', name:'铜矿'},
  {id:'tie', ch:'铁', name:'铁矿'},
  {id:'yin', ch:'银', name:'银矿'},
  {id:'jin', ch:'金', name:'金矿'},
  {id:'han', ch:'寒', name:'寒铁'},
  {id:'mo',  ch:'墨', name:'墨核'},
  {id:'yu',  ch:'玉', name:'玉屑'},
  {id:'gu',  ch:'骨', name:'兽骨'},
  {id:'cao', ch:'草', name:'灵草'},
  {id:'mu',  ch:'木', name:'木料'},
  {id:'shi', ch:'石', name:'青石'},
  {id:'teng',ch:'藤', name:'山藤'},
  {id:'song',ch:'脂', name:'松脂'},
  {id:'shui',ch:'精', name:'水精'},
  {id:'lingzhi',ch:'芝', name:'灵芝'}
];
var MATCH = {tong:'铜', tie:'铁', yin:'银', jin:'金', gu:'骨', mo:'墨', cao:'草', mu:'木', shi:'石', teng:'藤', yu:'玉',
             song:'脂', shui:'精', han:'寒', lingzhi:'芝',
             plank:'板', nail:'钉', brick:'砖', cord:'绳', gem:'髓'};
var META = { soul:0, lv:{}, craft:{}, bag:[], equip:{}, eqv:2, pl:null, pets:[], tamed:{} };
var forgeOpen = false, bagOpen = false, benchOpen = false;


// ================= 修行：等级、属性、特长 =================
var ATTRS = [
  {id:'str', ch:'力', name:'膂力', desc:'刃伤 +4%'},
  {id:'vit', ch:'体', name:'筋骨', desc:'生命上限 +8'},
  {id:'agi', ch:'敏', name:'身法', desc:'走位 +2%，出手 +2.5%'},
  {id:'wis', ch:'悟', name:'悟性', desc:'怒斩 +5%，经验 +3%'}
];
var PERK_BRANCH = [
  {name:'刃 · 攻', sub:'出刀更狠 · 剑气与雷电'},
  {name:'身 · 守', sub:'活得更久 · 气血与身法'},
  {name:'器 · 巧', sub:'采料、宝箱、器灵'}
];
// br 分支 · x 在分支里的横向位置(0~1) · row 第几层 · parent 前置特长（学到 1 级才解锁）
var PERKS = [
  {id:'edge',       br:0, x:0.5,  row:0, parent:null,         ch:'锋', name:'锋芒',       max:3, req:1, desc:function(n){ return '刃伤 +'+(8*n)+'%'; }},
  {id:'back',       br:0, x:0.25, row:1, parent:'edge',       ch:'回', name:'回身斩',     max:2, req:2, desc:function(n){ return '挥斩时身后补一刀（'+Math.round(45*n)+'% 伤）'; }},
  {id:'burn',       br:0, x:0.75, row:1, parent:'edge',       ch:'灼', name:'灼刃',       max:3, req:3, desc:function(n){ return '挨刀的妖烧 3 秒，每秒 '+(4+2*n); }},
  {id:'throwB',     br:0, x:0.25, row:2, parent:'back',       ch:'飞', name:'飞刃',       max:3, req:4, desc:function(n){ return '每次挥斩甩出 '+n+' 道飞刃'; }},
  {id:'shock',      br:0, x:0.75, row:2, parent:'burn',       ch:'震', name:'刃震',       max:3, req:5, desc:function(n){ return '挥斩带一圈震波（'+(30+15*n)+'% 伤）'; }},
  {id:'echo',       br:0, x:0.15, row:3, parent:'throwB',     ch:'响', name:'余响',       max:1, req:8, desc:function(n){ return '斩完补一道余响（55% 伤）'; }},
  {id:'sword_qi',   br:0, x:0.35, row:3, parent:'throwB',     ch:'气', name:'剑气破空',   max:3, req:6, desc:function(n){ return '飞刃附带穿透并增加 '+(20*n)+'% 射程与伤害'; }},

  // 雷电分支系（深层自然进阶）
  {id:'chain',      br:0, x:0.75, row:3, parent:'shock',      ch:'雷', name:'引雷诀',     max:3, req:6, desc:function(n){ return '每第三斩引落天雷，连锁跳跃 '+(n+1)+' 只妖物'; }},
  {id:'thunder_cnt',br:0, x:0.60, row:4, parent:'chain',      ch:'霆', name:'九天落雷',   max:3, req:8, desc:function(n){ return '引雷时额外从天而降 '+(n)+' 道落雷劈向周围随机妖邪'; }},
  {id:'thunder_dmg',br:0, x:0.90, row:4, parent:'chain',      ch:'煞', name:'狂雷狂啸',   max:3, req:8, desc:function(n){ return '雷电伤害提升 '+(30*n)+'%，且对群怪造成 0.5 秒麻痹'; }},

  {id:'drink',      br:1, x:0.5,  row:0, parent:null,         ch:'饮', name:'饮血',       max:3, req:1, desc:function(n){ return '每斩一只回 '+n+' 生命'; }},
  {id:'swift',      br:1, x:0.25, row:1, parent:'drink',      ch:'疾', name:'疾身',       max:3, req:2, desc:function(n){ return '闪身冷却 −'+(10*n)+'%'; }},
  {id:'guardP',     br:1, x:0.75, row:1, parent:'drink',      ch:'铁', name:'铁壁',       max:3, req:3, desc:function(n){ return '受到的伤害 −'+(6*n)+'%'; }},
  {id:'freeze',     br:1, x:0.25, row:2, parent:'swift',      ch:'凝', name:'凝霜',       max:2, req:5, desc:function(n){ return '挨刀的妖慢 '+(30+15*n)+'%，持续 '+(1.5+0.5*n)+' 秒'; }},
  {id:'wrath',      br:1, x:0.75, row:2, parent:'guardP',     ch:'怒', name:'积怒',       max:3, req:5, desc:function(n){ return '击杀攒怒 +'+(40*n)+'%，怒气上限 +'+(15*n); }},
  {id:'windwalk',   br:1, x:0.25, row:3, parent:'freeze',     ch:'幻', name:'踏影身法',   max:2, req:7, desc:function(n){ return '闪身后遗留一具残影，迷惑妖物并加 '+(15*n)+'% 移速'; }},
  {id:'iron_skin',  br:1, x:0.75, row:3, parent:'wrath',      ch:'罡', name:'天罡护体',   max:2, req:8, desc:function(n){ return '生命低于 35% 时触发罡气护体，减伤 '+(20*n)+'%，回血速度翻倍'; }},

  {id:'gather',     br:2, x:0.5,  row:0, parent:null,         ch:'采', name:'巧采',       max:2, req:1, desc:function(n){ return '采料时 '+(25*n)+'% 多得一份'; }},
  {id:'luck',       br:2, x:0.25, row:1, parent:'gather',     ch:'寻', name:'寻宝',       max:3, req:3, desc:function(n){ return '宝箱多开出 '+n+' 件，稀有材料概率 +'+(15*n)+'%'; }},
  {id:'tame',       br:2, x:0.75, row:1, parent:'gather',     ch:'御', name:'御器',       max:3, req:3, desc:function(n){ return '器灵上限 +'+n+'，器灵伤害 +'+(25*n)+'%'; }},
  {id:'bond',       br:2, x:0.75, row:2, parent:'tame',       ch:'契', name:'灵契',       max:3, req:5, desc:function(n){ return '器灵出手快 '+(15*n)+'%'; }},
  {id:'spirit_sync',br:2, x:0.75, row:3, parent:'bond',       ch:'合', name:'人器合一',   max:2, req:7, desc:function(n){ return '器灵攻击时有 '+(15*n)+'% 概率协同触发一道本命刀气'; }}
];
var perkSel = null;

// ================= 器灵 =================
var PETDEF = {
  blade: {spd:330, dmg:0.55, cd:0.45, reach:24, desc:'刀灵：快，贴身连砍'},
  axe:   {spd:250, dmg:0.80, cd:0.75, reach:26, chop:2, desc:'斧灵：采料、劈障碍翻倍，最适合派去采集'},
  spear: {spd:300, dmg:0.62, cd:0.55, reach:60, desc:'枪灵：隔着老远就扎，守点最稳'},
  hammer:{spd:210, dmg:1.00, cd:1.05, reach:30, aoe:66, desc:'锤灵：慢，一锤砸一片'}
};
var PETMODE = {follow:'随身', gather:'采集', guard:'守点'};
function petCap(){ return 2 + ((G.mods && G.mods.tame)|0); }

// ================= 采集点与掉落 =================
var NODEDEF = {
  tong:{mat:'tong',hp:3, r:23, label:'铜矿脉'},
  tie:{mat:'tie', hp:4, r:25, label:'铁矿脉'},
  yin:{mat:'yin', hp:5, r:24, label:'银矿脉'},
  jin:{mat:'jin', hp:6, r:25, label:'金矿脉'},
  gu :{mat:'gu',  hp:3, r:23, label:'兽骸'},
  cao:{mat:'cao', hp:2, r:21, label:'灵草'},
  mu :{mat:'mu',  hp:3, r:24, label:'枯木'},
  shi:{mat:'shi', hp:4, r:26, label:'石堆'},
  teng:{mat:'teng', hp:3, r:23, label:'藤丛'},
  yu :{mat:'yu',  hp:5, r:24, label:'玉脉'},
  bei:{mat:'mo',  hp:7, r:26, label:'残碑'},
  song:{mat:'song', hp:5, r:24, label:'松脂'},
  shui:{mat:'shui', hp:4, r:23, label:'水精'},
  han :{mat:'han',  hp:6, r:25, label:'寒铁矿'}
};
var nodes = [], drops = [], metaDirty = false;


// ================= 敌 =================
var ETYPES = {
  dog:      {hp:7,  speed:90, r:12, dmg:6,  xp:1, tier:0, beast:true},
  fox:      {hp:6,  speed:104,r:11, dmg:5,  xp:1, tier:0, beast:true},
  wolf:     {hp:14, speed:82, r:15, dmg:10, xp:2, tier:0, beast:true},
  boar:     {hp:24, speed:50, r:18, dmg:14, xp:2, tier:0, beast:true},
  ink:      {hp:9,  speed:66, r:14, dmg:9,  xp:1, tier:1},
  charger:  {hp:16, speed:54, r:16, dmg:15, xp:2, tier:1},
  spitter:  {hp:11, speed:44, r:15, dmg:8,  xp:2, tier:2},
  splitter: {hp:18, speed:58, r:19, dmg:10, xp:2, tier:2},
  mini:     {hp:6,  speed:92, r:10, dmg:7,  xp:1, tier:2},
  deepone:  {hp:18, speed:68, r:15, dmg:11, xp:3, tier:0, beast:true},
  color:    {hp:13, speed:78, r:14, dmg:8,  xp:3, tier:0, beast:true},
  tentacle: {hp:22, speed:42, r:16, dmg:13, xp:3, tier:1, beast:true},
  rakshasa: {hp:15, speed:118,r:13, dmg:12, xp:3, tier:0, beast:true},
  garuda:   {hp:14, speed:86, r:14, dmg:9,  xp:3, tier:1, beast:true},
  asura:    {hp:26, speed:72, r:17, dmg:15, xp:4, tier:1, beast:true},
  minotaur: {hp:34, speed:64, r:20, dmg:18, xp:4, tier:0, beast:true},
  medusa:   {hp:19, speed:56, r:15, dmg:10, xp:3, tier:1, beast:true},
  cyclops:  {hp:42, speed:44, r:24, dmg:20, xp:5, tier:2, beast:true},
  anubis:   {hp:28, speed:62, r:16, dmg:15, xp:4, tier:1, beast:true, myth:true},
  scarab:   {hp:11, speed:122,r:10, dmg:8,  xp:2, tier:0, beast:true, myth:true},
  berserker:{hp:32, speed:72, r:17, dmg:17, xp:4, tier:0, beast:true, myth:true},
  valkyrie: {hp:26, speed:86, r:15, dmg:16, xp:4, tier:1, beast:true, myth:true},
  xingtian: {hp:48, speed:50, r:21, dmg:20, xp:5, tier:1, beast:true, myth:true},
  nine_fox: {hp:24, speed:76, r:15, dmg:13, xp:4, tier:1, beast:true, myth:true},
  boss:     {hp:190,speed:36, r:46, dmg:22, xp:14}
};


