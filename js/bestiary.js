// 妖物图鉴。狩猎与收集进度跟随人物，消耗或存入木箱不会扣减进度。
function soul(name,loot,goal,skill,cd,desc,cast){
  return {name,loot,goal,skill,cd,desc,cast};
}
const SOULS={
  dog:soul('野狗','断齿',3,'群吠',6,'震退周围敌人，获得 12 点怒气。',p=>{ soulBlast(p,145,1,'push'); addSoulRage(12); }),
  fox:soul('野狐','赤尾绒',2,'狐隐',7,'清除减速，重置闪身，避伤 1.5 秒。',()=>{ P.slowT=P.dashCd=0; soulGuard(1.5); }),
  wolf:soul('灰狼','啸月牙',3,'狼扑',5,'扑向前方，贯穿并撕裂敌人。',p=>soulLunge(p,168,2.2,'bleed')),
  boar:soul('野猪','獠牙',3,'拱山',6,'沿地面猛冲，撞开敌人和障碍。',p=>soulLunge(p,218,2.1,'push',true)),
  ink:soul('墨团','墨胆',3,'泼墨',6,'向四周泼出八点减速墨滴。',p=>soulShots(p,8,TAU/8,1,'slow')),
  charger:soul('冲撞怪','裂甲角',3,'破锋',5,'向前冲撞，震退并重创沿途敌人。',p=>soulLunge(p,192,2.55,'push')),
  spitter:soul('吐墨怪','漆舌',3,'墨矢',4,'吐出一支可穿透六名敌人的墨箭。',p=>soulShots(p,1,0,3.4,null,6)),
  splitter:soul('裂墨怪','双生核',2,'裂影',6,'分裂成两束交叉的贯穿墨刃。',p=>soulShots(p,2,0.16,2.25,null,5)),
  mini:soul('小墨灵','浮墨珠',4,'轻身',4,'化墨闪避一瞬，向四周弹开敌人。',p=>{ soulGuard(0.85); soulBlast(p,108,0.7,'push'); }),
  deepone:soul('深潜者','深潜鳞',3,'滞潮',7,'扩散寒潮，使周围敌人减速。',p=>soulBlast(p,222,1.8,'slow')),
  color:soul('星之彩','彩星尘',2,'虹吸',8,'吸取周围敌人的精气，每个目标回复 6 点生命。',p=>soulBlast(p,190,1.25,'drain')),
  tentacle:soul('深渊触手','吸盘',3,'缠身',7,'鞭打附近敌人，将它们拉近并减速。',p=>soulBlast(p,252,1.35,'pull')),
  rakshasa:soul('罗刹','罗刹爪',3,'鬼闪',5,'向前闪过一段距离，点燃沿途敌人。',p=>soulLunge(p,142,1.8,'burn')),
  garuda:soul('迦楼罗','迦楼金翎',3,'金羽',5,'展翼射出三道贯穿飞羽。',p=>soulShots(p,3,0.24,1.55,'sun',4)),
  asura:soul('阿修罗','残臂环',2,'四臂斩',6,'向四方甩出灼烧敌人的刃气。',p=>soulShots(p,4,TAU/4,2.4,'burn',5)),
  minotaur:soul('牛头兽','迷宫铜角',2,'践踏',7,'猛踏大地，击碎障碍并震退群敌。',p=>{ soulBlast(p,180,2.5,'push'); damageWall(P.x,P.y,150,p*4); }),
  medusa:soul('美杜莎','石化蛇瞳',2,'凝视',6,'射出三道寒芒，令命中的敌人迟缓。',p=>soulShots(p,3,0.31,1.45,'slow',3)),
  cyclops:soul('独眼巨人','石巨瞳',2,'飞岩',6,'抛出一块穿透敌阵的巨石。',p=>soulShots(p,1,0,4,'push',4,16)),
  anubis:soul('死灵侍从','冥河金面',2,'骨矛',5,'投出一根吸取生命的贯穿骨矛。',p=>soulShots(p,1,0,2.8,'drain',3)),
  scarab:soul('圣甲虫','流金翅鞘',3,'流金',5,'避伤前冲，留下六束金光。',p=>{ soulShots(p,6,TAU/6,1,'sun'); soulLunge(p,134,1.2); }),
  berserker:soul('狂战士','狂血石',3,'嗜战',9,'立即积怒 32 点，半血以下额外回复 15 点生命。',()=>{ addSoulRage(32); if(P.hp<P.maxHp/2) soulHeal(15); }),
  valkyrie:soul('女武神','银翼羽',2,'银枪',6,'向前突刺，随后射出一支寒枪。',p=>{ soulLunge(p,166,1.65); soulShots(p,1,0,2.2,'slow',4); }),
  xingtian:soul('刑天残魂','断盾纹',2,'干戚',9,'举盾避伤 2 秒，以斧震击周围。',p=>{ soulGuard(2); soulBlast(p,150,2,'push'); }),
  nine_fox:soul('九尾妖狐','绯尾珠',2,'魅火',7,'五团狐火追踪附近的敌人。',p=>soulShots(p,5,0.5,0.93,'hunt')),
  bat:soul('血蝠','血翼膜',3,'吮血',6,'掠过敌人，每命中一只回复 6 点生命。',p=>soulLunge(p,160,1.45,'drain')),
  geode:soul('晶甲虫','水晶鞘',3,'晶棘',6,'向六方弹出减速尖晶，避伤 1 秒。',p=>{ soulShots(p,6,TAU/6,1.25,'slow'); soulGuard(1); }),
  crane:soul('纸鹤','丹顶笺',3,'鹤信',5,'散出三羽，飞羽撕裂沿途敌人。',p=>soulShots(p,3,0.15,1.15,'bleed',2)),
  kite:soul('风鸢','风纹羽',2,'俯冲',6,'俯冲结束后向前散出三道飞羽。',p=>{ soulLunge(p,188,1.1); soulShots(p,3,0.35,1,'sun'); }),
  wick:soul('灯奴','长明芯',3,'双灯',5,'并排放出两团引燃敌人的灯火。',p=>soulShots(p,2,0.22,1.7,'burn',2)),
  salamander:soul('火蜥','灼尾鳞',2,'燎原',7,'以自身为中心点燃周围的敌人。',p=>soulBlast(p,182,1.75,'burn')),
  ray:soul('魍魉鳐','潮蓝刺',2,'穿潮',6,'贯穿敌阵，在落点释放减速水波。',p=>{ soulLunge(p,176,1.5); soulBlast(p,124,1.1,'slow'); }),
  jelly:soul('灯海蜇','海月珠',3,'浮灯',7,'两盏追踪水灯穿过敌阵，同时回复 8 点生命。',p=>{ soulShots(p,2,0.65,1.6,'hunt',2); soulHeal(8); }),
  moth:soul('月蛾','霜翅粉',3,'月尘',6,'抖落三束霜粉，清除自身减速并积怒 8 点。',p=>{ soulShots(p,3,0.31,1,'slow'); P.slowT=0; addSoulRage(8); }),
  thorn:soul('棘种','青棘仁',3,'飞棘',6,'八枚尖刺向四方飞散，造成持续撕裂。',p=>soulShots(p,8,TAU/8,1.3,'bleed',2)),

  wolfking:soul('狼王','月牙王冠',1,'月啸',10,'长啸回复 16% 生命，并向前撕出五道爪痕。',p=>{ soulHeal(P.maxHp*0.16); soulShots(p,5,0.25,1.3,'bleed',2); }),
  giant:soul('巨灵','古岩拳骨',1,'三叠震',9,'向前连震三次，击退敌人并震碎障碍。',p=>{ for(let k=1;k<=3;k++){ const x=P.x+Math.cos(P.aim)*82*k,y=P.y+Math.sin(P.aim)*82*k; soulBlast(p,82+k*10,1.75,'push',x,y); damageWall(x,y,88,p*3); } }),
  stonebell:soul('石钟鬼母','钟心舍利',1,'暮鼓',9,'敲响石钟，重击周围敌人并散出十片冰晶。',p=>{ soulBlast(p,158,2.3); soulShots(p,10,TAU/10,1.25,'slow'); }),
  stormbird:soul('雷鹏','鸣雷骨',1,'天罚',8,'引下五道落雷，依次劈向附近目标。',p=>soulThunder(p,5,1.5)),
  jiao:soul('泽蛟','泽蛟逆鳞',1,'水龙卷',9,'吸引周围敌人，射出三团追踪水弹。',p=>{ soulBlast(p,285,1.6,'pull'); soulShots(p,3,0.9,1.5,'hunt'); }),
  mandrill:soul('山魈','赤纹面具',1,'撼山',8,'跃向前方，落地时重击大片敌人。',p=>{ soulLunge(p,232,1.2); soulBlast(p,170,3.7,'push'); }),
  bloodbat:soul('赤翼夜侯','夜侯血玉',1,'血月',10,'吸取周围生命，追射六束血光。',p=>{ soulBlast(p,245,1.3,'drain'); soulShots(p,6,TAU/6,1.3,'hunt'); }),
  sunhart:soul('玄日鹿','玄阳鹿角',1,'逐日',8,'向前奔袭，散出十二道贯穿日光。',p=>{ soulLunge(p,268,3.2,'burn'); soulShots(p,12,TAU/12,1.35,'sun',5); }),
  flame:soul('赤炎兽','不熄火髓',1,'火轮',9,'向四周炸出十六束火焰，积怒 24 点。',p=>{ soulShots(p,16,TAU/16,2,'burn',2); addSoulRage(24); }),
  frost:soul('雪魄','万年霜核',1,'极寒',10,'扩散霜气，重击并减速敌人，避伤 2.5 秒。',p=>{ soulBlast(p,336,3.6,'slow'); soulGuard(2.5); }),
  cthulhu:soul('克苏鲁之影','沉眠邪眼',1,'旧日凝视',10,'释放九道会追逐目标的虚空之光。',p=>soulShots(p,9,TAU/9,1.6,'hunt',2)),
  asura_king:soul('六臂阿修罗','六臂轮印',1,'业火六斩',9,'向六方放出业火，冲入敌阵重击落点。',p=>{ soulShots(p,6,TAU/6,2,'burn',3); soulLunge(p,184,2.25,'burn'); soulBlast(p,125,2.2); }),
  jormungandr:soul('尘世巨蟒·耶梦加得','环世蛇蜕',1,'环世毒息',9,'九道毒息贯穿前方，使目标中毒 3 秒。重复命中刷新持续时间。',p=>soulShots(p,9,0.18,1.75,'venom',2)),
  kiln:soul('熔炉君','熔心铸印',1,'焚城',10,'焚烧周身敌人，沿刃向喷出一枚巨火球。',p=>{ soulBlast(p,278,3.4,'burn'); soulShots(p,1,0,4,'burn',5,17); }),
  whale:soul('吞潮鲸','鲸落幽珀',1,'吞海',11,'将大范围敌人卷入寒潮，回复 18% 生命。',p=>{ soulBlast(p,374,3.8,'pull'); soulHeal(P.maxHp*0.18); })
};
frontierSouls();
registerMonsterLoot(SOULS);

function codex(){
  const book=META.codex||(META.codex={});
  if(!book.hunts) book.hunts={};
  if(!book.pending){
    book.pending={};
    // 旧档的藏品只能看不能用，首次载入时允许逐项取出，不重复计入任务。
    for(const [id,rec] of Object.entries(book.hunts)){
      if(SOULS[id] && rec.loot>0) book.pending['trace_'+id]={n:rec.loot,counted:rec.loot};
    }
  }
  return book;
}
function soulHunt(id){
  const records=codex().hunts;
  return records[id]||(records[id]={kills:0,loot:0});
}
// 化形魄是独立佩饰，存放于人物图鉴的专用魄位。妖材和击杀计数只作记录。
for(const [id,def] of Object.entries(SOULS)){
  ITEMS['spirit_'+id]={name:def.name+'魄',kind:'spirit',soulId:id,ch:'魄',desc:'在图鉴装备，化形并继承'+def.skill};
}
function recordHunt(e){
  const id=e.type==='boss'?(e.bk||'giant'):e.type;
  const rec=soulHunt(id);
  rec.kills++;
  // 第一次必掉，便于解锁图鉴与体验；此后普通妖物稀有掉落（约 18%），首领必掉。
  if(!rec.loot || BOSSDEF[id] || Math.random()<0.18){
    dropTrophy(e,'trace_'+id);
  }
  if(BOSSDEF[id]) dropTrophy(e,'relicWeapon_'+id);
  // 跟人物图鉴走，旧人物即使已有击杀记录，也能在更新后的第一次击杀获得。
  if(MYTH_RELICS[id]&&!rec.relicAwarded){
    dropTrophy(e,'relicMyth_'+id);
    rec.relicAwarded=true;
  }
  trySoulDrop(e,id);
  metaDirty=true;
}
// 死亡结算时就记入人物存档。回城、换境或重新载入导致地面物消失时，仍可从图鉴领取。
function dropTrophy(e,item){
  const pending=codex().pending;
  if(!pending[item]) pending[item]={n:0,counted:0};
  pending[item].n++;
  spawnDrop(e.x,e.y,item,1,120,{home:true,pickupDelay:0.25,trophy:true});
}
function pickupTrophy(item,counted=false){
  const book=codex(), stack=book.pending[item], it=ITEMS[item];
  if(!stack) return;
  if(it.soulId)return ownSoul(it.soulId);
  const fits=bagAdd(item,1);
  if(fits){
    if(counted)stack.counted--;
    stack.n--;
    if(!stack.n) delete book.pending[item];
  }else{
    stack.counted++;
    book.unread=it.guardId||it.bossId||it.source;
  }
  if(it.source&&!counted) collectTrace(it.source,1);
  pushText(P.x,P.y-(it.slot==='relic'?123:it.bossId?96:69),0,(fits?'+1 ':'图鉴待领 · ')+it.name,it.bossId?18:15,false);
  metaDirty=true;
}
function claimTrophy(item){
  const pending=codex().pending, stack=pending[item], it=ITEMS[item];
  if(!stack || (!it.soulId&&!bagAdd(item,stack.n))) return false;
  if(it.soulId)ownSoul(it.soulId);
  if(it.source && stack.n>stack.counted) collectTrace(it.source,stack.n-stack.counted);
  delete pending[item];
  // 手动领取有可能早于自动拾取，只清掉本次结算的物品，不动玩家丢出的同名物品。
  for(let i=drops.length-1;i>=0;i--){
    if(drops[i].trophy && drops[i].type===item) drops.splice(i,1);
  }
  metaDirty=true;
  return true;
}
function collectTrace(id,n){
  if(!SOULS[id]) return false;
  const rec=soulHunt(id);
  rec.loot+=n;
  G.matsGained+=n;

  metaDirty=true;
  return true;
}

function soulBattleProfile(id){
  if(!id || !SOULS[id]) return null;
  if(SOULS[id].combat) return SOULS[id].combat;
  const boss = !!BOSSDEF[id];
  const flameSet = new Set(['sunbud','blazeboar','flare','rakshasa','asura','wick','salamander','flame','sunhart','kiln','asura_king']);
  const frostSet = new Set(['surgeotter','pearlclam','snowbell','rimewolf','iceling','eddy','wisp','lotus','deepone','medusa','geode','moth','ray','jelly','frost','whale','stonebell','jiao']);
  const thunderSet = new Set(['sparkhare','bellbud','volta','coil','needle','mender','clocklord','stormbird','garuda','kite','crane']);
  const voidSet = new Set(['ink','spitter','splitter','mini','color','tentacle','cthulhu','nine_fox','anubis']);
  const bleedSet = new Set(['briar','brassbug','dog','wolf','boar','charger','minotaur','berserker','valkyrie','xingtian','bat','thorn','wolfking','giant','mandrill','bloodbat','scarab','cyclops']);
  if(id==='jormungandr'){
    return {
      ult:{kind:'venom_ring',label:'环世毒环',desc:'毒环向外扩散，使沿途敌人中毒'},
      dash:{kind:'venom_dash',label:'游蛇',desc:'闪身穿敌时施毒，延长无敌时间'},
      shot:{kind:'pierce_venom',label:'毒牙',desc:'飞刃穿透力 +2，命中时施毒'}
    };
  }
  if(flameSet.has(id)){
    return {
      ult:{kind:'burn_nova', label:'业火焚域', desc:'怒斩附带范围灼烧与炎爆震波'},
      dash:{kind:'ember_trail', label:'炎步余烬', desc:'闪身穿敌时点燃目标，延长无敌时间'},
      shot:{kind:'split_fire', label:'分裂炎矢', desc:'飞刃分裂为两道火矢，点燃命中的目标'}
    };
  }
  if(frostSet.has(id)){
    return {
      ult:{kind:'frost_prison', label:'极寒冰域', desc:'怒斩冰封减速周围妖物并碎冰重创'},
      dash:{kind:'frost_escape', label:'冰霜脱身', desc:'闪身无敌延长，起步迸发寒霜震波减速周围'},
      shot:{kind:'pierce_frost', label:'贯穿霜矢', desc:'飞刃/剑气贯穿提升并附带极寒减速'}
    };
  }
  if(thunderSet.has(id)){
    return {
      ult:{kind:'thunder_cleave', label:'天雷狂斩', desc:'怒斩额外引下两道天雷'},
      dash:{kind:'blink_bolt', label:'瞬雷残影', desc:'闪身距离增加，起步时引下一道天雷'},
      shot:{kind:'chain_shot', label:'雷击飞刃', desc:'飞刃/剑气命中引出连锁雷击'}
    };
  }
  if(voidSet.has(id)){
    return {
      ult:{kind:'void_pull', label:'虚空吸噬', desc:'怒斩牵引群妖并回复 6% 生命'},
      dash:{kind:'shadow_clone', label:'残影幻身', desc:'闪身留下牵引敌人的残影震波'},
      shot:{kind:'homing_split', label:'追踪分裂', desc:'飞刃分裂穿透，沿瞄准方向微调，最多偏转 5°'}
    };
  }
  if(bleedSet.has(id)){
    return {
      ult:{kind:'crit_rend', label:boss?'霸道撕裂':'范围撕裂', desc:'怒斩暴击率翻倍，命中造成范围撕裂流血与强力击退'},
      dash:{kind:'phase_guard', label:'铁血突袭', desc:'闪身无敌帧延长并穿敌撕裂'},
      shot:{kind:'pierce_bleed', label:'贯穿裂刃', desc:'飞刃/剑气穿透力+2并附加流血撕裂'}
    };
  }
  return {
    ult:{kind:'crit_rend', label:'范围撕裂', desc:'怒斩附带范围撕裂与击退'},
    dash:{kind:'phase_guard', label:'轻身避伤', desc:'闪身无敌帧延长'},
    shot:{kind:'pierce_bleed', label:'贯穿剑气', desc:'飞刃/剑气穿透增强'}
  };
}
function equippedSoulProfile(){
  const book=codex(), id=book.equipped;
  if(!id || !SOULS[id] || !soulHunt(id).earned) return null;
  return {id, def:SOULS[id], combat:soulBattleProfile(id)};
}
function addSoulRage(n){ G.rage=Math.min(100,G.rage+n); }
function soulGuard(sec){ P.invuln=Math.max(P.invuln,sec); }
function soulHeal(n){ P.hp=Math.min(P.maxHp,P.hp+n); }
function applySoulEffect(e,fx){
  if(fx==='venom'){
    e.venomT=3;
    e.venomDps=G.mods.dmg*.48;
  }
  if(fx==='bleed'){
    e.bleedT=3;
    e.bleedDps=G.mods.dmg*0.30;
  }
  if(fx==='burn'){
    e.burnT=3;
    e.burnDps=Math.max(e.burnDps||0,G.mods.dmg*0.42);
  }
  if(fx==='slow'||fx==='pull') e.slowT=Math.max(3,e.slowT);
  if(fx==='pull'||fx==='push'){
    const a=Math.atan2(e.y-P.y,e.x-P.x);
    const force=(fx==='pull'?-1080:860)*(e.type==='boss'?0.3:1);
    e.kx+=Math.cos(a)*force; e.ky+=Math.sin(a)*force;
  }
  if(fx==='drain') soulHeal(6);
}
function soulBlast(power,r,mult,fx,x=P.x,y=P.y){
  rings.push({x,y,r:12,maxR:r,life:0.42,max:0.42,dmg:0,hit:new Set()});
  enemies.forEach(e=>{
    if(e.dead||hyp(e.x-x,e.y-y)>r+e.r) return;
    hitEnemy(e,power*mult,{angle:Math.atan2(e.y-y,e.x-x),quiet:true});
    applySoulEffect(e,fx);
  });
}
function soulShots(power,count,spread,mult,fx,pierce=1,r=8,relicShape=null){
  const soulTint=({venom:'#b1ed63',burn:'#ff8b52',slow:'#8feafa',bleed:'#ffb3a7',hunt:'#fca6c7',drain:'#a1e7ba'})[fx]||'#ffd881';
  const aim=playerShotAim(),volley=new Map();
  for(let i=0;i<count;i++){
    const a=aim+(i-(count-1)/2)*spread, speed=fx==='hunt'?320:510;
    fireProjectile(P,a,speed,{life:fx==='hunt'?2:1.2,
      r,volley,dmg:power*mult,foe:false,hit:new Set(),pierce,homing:fx==='hunt'?6:0,soulTint,soulEffect:fx,relicShape});
  }
}
function soulLunge(power,dist,mult,fx,smash){
  const touched=new Set(), dx=Math.cos(P.aim)*8, dy=Math.sin(P.aim)*8;
  soulGuard(0.45); P.dashT=0;
  for(let n=0;n<dist;n+=8){
    if(groundZ(P.x+dx,P.y+dy)-groundZ(P.x,P.y)>5.45)break;
    if(hitWall(P.x+dx,P.y+dy,P.r)){
      if(smash) damageWall(P.x+dx,P.y+dy,P.r+15,power*5);
      break;
    }
    P.x+=dx; P.y+=dy;
    parts.push(makePart(P.x,P.y,rand(-30,30),rand(-30,30),4,n%16?'ink':'ember',0.36));
    enemies.forEach(e=>{
      if(e.dead||touched.has(e.id)||hyp(e.x-P.x,e.y-P.y)>P.r+e.r+14) return;
      touched.add(e.id);
      hitEnemy(e,power*mult,{angle:P.aim,quiet:true});
      applySoulEffect(e,fx);
    });
  }
  resolveWalls(P,P.r);
}
function soulThunder(power,count,mult){
  const pool=enemies.filter(e=>!e.dead&&hyp(e.x-P.x,e.y-P.y)<435);
  for(let i=0;i<count&&pool.length;i++){
    const idx=i%pool.length,e=pool[idx];
    spawnBolt(e,e,0.33,300,rand(-75,75));
    hitEnemy(e,power*mult,{quiet:true});
    if(e.dead) pool.splice(idx,1);
  }
}

function castMonsterUltimate(id){
  const def=SOULS[id];
  if(!def) return false;
  const power=G.mods.dmg*(G.mods.ult||1)*1.35;
  def.cast(power);
  pushText(P.x,P.y-58,0,'怒斩 · '+def.skill,24,false);
  return true;
}
function updateSoulSkill(){
  syncSoulButton();
}

// HUD 与图鉴
$('btnBag').insertAdjacentHTML('afterend',
  '<button type="button" id="btnCodex" class="icon-btn craft-btn" title="怪物图鉴（B）" aria-label="怪物图鉴">鉴</button>');
$('stage').insertAdjacentHTML('beforeend',
  '<section hidden id="bestiary" role="dialog" aria-modal="true" aria-labelledby="codexTitle">'+
    '<div class="codex-page">'+
      '<header><h2 id="codexTitle">怪物图鉴</h2><span id="codexCount"></span>'+
        '<button type="button" aria-label="关闭图鉴" id="codexExit">×</button></header>'+
      '<nav id="codexFilter" aria-label="图鉴分类"></nav>'+
      '<div id="codexList"></div><article id="codexDetail"></article>'+
    '</div>'+
  '</section>');
const codexIds=Object.keys(SOULS).filter(id=>!BOSSDEF[id]).concat(HUNTS.flatMap(step=>step.ids));
let codexTab='全部', codexId='dog', huntPage=0;
function pendingItems(id){
  const pending=codex().pending;
  const claims=['spirit_'+id,'relicMyth_'+id,'relicWeapon_'+id,'trace_'+id].filter(key=>pending[key]);
  return claims.concat(Object.keys(pending).filter(k=>ITEMS[k]?.guardId===id));
}
const codexFilters={
  '主线':()=>false,
  '全部':()=>true,
  '妖物':id=>!BOSSDEF[id],
  '首领':id=>!!BOSSDEF[id],
  '已解锁':id=>!!codex().hunts[id]?.earned,
  '待领':id=>pendingItems(id).length>0
};

function syncSoulButton(){
  const book=codex(), equipped=SOULS[book.equipped];
  const notice=$('btnCodex');
  if(notice.classList.contains('has-news')!==!!book.unread) notice.classList.toggle('has-news',!!book.unread);
  const ultNode=$('ultName');
  if(!equipped || !soulHunt(book.equipped).earned){
    if(typeof el!=='undefined' && el.rageBar) el.rageBar.title='怒斩（右键/Q）';
    setText(ultNode,'怒斩');
    return;
  }
  const caption='怒斩 · '+equipped.skill+'（右键/Q）';
  if(typeof el!=='undefined' && el.rageBar && el.rageBar.title!==caption) el.rageBar.title=caption;
  setText(ultNode,equipped.skill);
}
function openBestiary(tab){
  if(G.state!=='playing'||buildMode) return;
  input.attack=input.mouseDown=false;
  stickL.active=stickR.active=false;
  stickL.id=stickR.id=null;
  input.keys={}; G.state='bestiary';
  const book=codex();
  codexTab=tab==='主线'?'主线':'全部';
  huntPage=huntStage()<0?HUNTS.length-1:huntStage();
  codexId=book.unread||book.equipped||codexIds.find(id=>book.hunts[id]?.kills)||'dog';
  $('bestiary').hidden=false;
  renderBestiary(true);
  $('codexExit').focus({preventScroll:true});
}
function closeBestiary(){
  if(G.state!=='bestiary') return;
  $('bestiary').hidden=true;
  G.state='playing'; input.keys={};
}
function codexLocations(id){
  if(ENCOUNTERS[id])return routeText(id);
  const places={};
  if(ELEMENTS[id]){
    const b=REGIONS[ELEMENTS[id][4]];
    return b.name+' · '+(regionOpen(b)?'已解锁':'击败'+b.boss.map(k=>BOSSDEF[k].name).join('或')+'后出现')+' · 掉落'+b.material;
  }
  for(const key in BIOMES){
    const biome=BIOMES[key], realm=biome.realm||'surface';
    if(!biome.foes.includes(id)) continue;
    (places[realm]||(places[realm]=[])).push(biome.name);
  }
  // 优先列当前维度；每境示出两处有代表性的栖息地。
  const order=Object.keys(places).sort((a,b)=>(b===realmId)-(a===realmId));
  return order.map(k=>REALMS[k].name+' · '+places[k].slice(0,2).join('、')+(places[k].length>2?'等':'')).join('　');
}
function codexPortrait(canvas,id,large){
  const g=canvas.getContext('2d'), size=canvas.width,boss=BOSSDEF[id],r=size*(boss ? .204 : large ? .258 : .235);
  const center=size*0.5;
  const e={type:boss?'boss':id,bk:boss?id:null,x:center,y:center,r,face:-0.29,appear:1,
    mode:'walk',t:0.48,seed:2,flash:0,slowT:0,hp:1,maxHp:1};
  if(id==='jiao'||id==='jormungandr'){
    e.x=size*0.61;
    e.trail=Array.from({length:9},(_,i)=>({x:e.x-i*r*0.17,y:e.y+Math.sin(i*0.34)*r*0.69}));
  }
  if(large){
    g.save(); g.translate(center,center); g.strokeStyle='rgba(112,62,28,.36)'; g.lineWidth=1.5;
    for(let k=0;k<36;k++){
      g.rotate(TAU/36); g.beginPath(); g.moveTo(0,size*0.445);
      g.lineTo(0,size*(k%3?0.46:0.48)); g.stroke();
    }
    g.restore();
  }
  drawCreature(e,g);
}
function renderBestiary(reveal){
  const book=codex(), ids=codexIds.filter(codexFilters[codexTab]);
  const num=codexIds.filter(codexFilters['已解锁']).length;
  if(!ids.includes(codexId)) codexId=ids[0];
  if(book.unread===codexId) delete book.unread;
  const quest=codexTab==='主线';
  setText($('codexTitle'),quest?'五境行记':'怪物图鉴');
  $('bestiary').classList.toggle('quests',quest);
  setText($('codexCount'),quest?'本山进度 '+(huntStage()<0?HUNTS.length:huntStage())+' / '+HUNTS.length:'已获化形魄 '+num+' / '+codexIds.length);
  $('codexFilter').innerHTML=Object.keys(codexFilters).map(key=>
    '<button type="button" data-filter="'+key+'" aria-pressed="'+(codexTab===key)+'">'+key+'</button>').join('');
  if(quest){renderHunts(reveal);return}
  const list=$('codexList'), detail=$('codexDetail');
  list.innerHTML=ids.map(id=>{
    const rec=book.hunts[id]||{}, def=SOULS[id];
    const status=codexFilters['待领'](id)?'待领':book.equipped===id?'当前怒斩':rec.earned?'已解锁':'斩 '+(rec.kills||0);
    return '<button type="button" data-beast="'+id+'" aria-pressed="'+(id===codexId)+'">'+
      '<canvas width="96" height="96" aria-hidden="true"></canvas><span>'+def.name+'</span>'+
      '<small class="'+(rec.earned?'obtained':'')+'">'+status+'</small></button>';
  }).join('');
  list.querySelectorAll('canvas').forEach((canvas,i)=>codexPortrait(canvas,ids[i],false));
  if(reveal) list.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'});
  if(!ids.length){
    if(codexTab==='待领'){
      list.innerHTML='<p>没有待领掉落</p>';
      detail.innerHTML='<p>行囊满时，妖物专属材料与首领兵器会暂存在这里。</p>';
      return;
    }
    list.innerHTML='<p>尚未解锁绝技</p>';
    detail.innerHTML='<p>佩戴引魄铃斩妖，才有机会获得化形魄。<br>在图鉴中装备一枚魄，化形成对应妖物并获得绝技。</p>';
    return;
  }
  const id=codexId, boss=BOSSDEF[id], def=SOULS[id], rec=book.hunts[id]||{};
  const category=boss?cnNum(boss.tier)+'阶首领':'妖物';
  const hint=boss?'射弹「'+BOSS_SHOTS[id].name+'」':ETYPES[id].tier?'击败 '+ETYPES[id].tier+' 个首领后出没':'夜间活跃';
  const equipped=book.equipped===id;
  const trace='trace_'+id, weapon=ITEMS['relicWeapon_'+id];
  const craftMap={
    wolf:'啸月牙坠（工作台）', dog:'啸月牙坠（工作台）', boar:'獠牙重护（工作台）',
    garuda:'金翎缠柄（工作台）', flame:'焚炎心印（锻器台）', salamander:'焚炎心印（锻器台）',
    nine_fox:'九尾魅珠（锻器台）', stormbird:'鸣雷佩（锻器台）', kite:'鸣雷佩（锻器台）',
    frost:'玄霜宝甲（锻器台）', geode:'玄霜宝甲（锻器台）'
  };
  const cp=soulBattleProfile(id);
  const mythRelic=MYTH_RELICS[id];
  const claims=pendingItems(id).map(key=>{
    const full=!ITEMS[key].soulId&&bagCount(key)===0 && META.bag.length>=bagCap();
    return '<div class="codex-task"><span>'+ITEMS[key].name+' ×'+book.pending[key].n+'</span>'+
      '<strong>'+(full?'行囊已满':'<button type="button" data-claim="'+key+'">领取 ›</button>')+'</strong></div>';
  }).join('');
  detail.innerHTML=
    '<div class="codex-profile"><canvas width="320" height="320" aria-hidden="true"></canvas><div>'+
      '<small>'+category+'　·　'+hint+'</small><h3>'+def.name+'</h3>'+
      '<p>'+codexLocations(id)+'</p></div></div>'+
    (boss?'<p>'+ENCOUNTERS[id].tip+'</p><button class="hunt-back" type="button" data-route="'+id+'">'+(huntLock(id)||'已解封')+' · 查看召唤方式 ›</button>':'')+
    (boss?bossMoveGuide(id):'')+
    (claims?'<div class="codex-label">待领掉落</div>'+claims:'')+
    '<div class="codex-label">狩猎记录<span>共斩 '+(rec.kills||0)+'　·　累计收集 '+(rec.loot||0)+'</span></div>'+
    (CARRIED[id]?'<p>随身携带「'+ITEMS[CARRIED[id]].name+'」 · 击败时有 16% 概率掉落。</p>':'')+
    (MACHINES.includes(id)?'<p>必掉齿轮 · 23% 精密仪器 · 8% 机巧残图</p>':'')+
    '<p>'+ITEMS[trace].desc+(craftMap[id]?' 可在工作台/锻器台秘炼高阶装备「'+craftMap[id]+'」。':'')+'</p>'+
    (weapon?'<div class="codex-label">首领掉落<span>兵器与妖材每战必掉</span></div>'+
      '<p><b>「'+weapon.name+'」</b> '+weapon.effect+'</p>'+
      '<p>'+costText(BOSS_MATERIALS[id])+'</p>':'')+
    (mythRelic?'<div class="myth-loot"><strong>「'+mythRelic.name+'」</strong> '+(rec.relicAwarded?'已掉落':'本人物下次击败必得')+
      '<p>'+mythRelic.desc+'</p><p>可在锻器台重铸 · '+costText(RECIPES.find(r=>r.out==='relicMyth_'+id).cost)+'</p></div>':'')+
    '<div class="codex-label">专属怒斩绝技<span>怒气满 100 时替换基础怒斩</span></div>'+
    '<h4>'+def.skill+'</h4><p>'+def.desc+'</p>'+
    (cp?
      '<div class="codex-label">连携式势<span>装备化形魄后同时强化招式</span></div>'+
        '<p><b>怒斩 · '+cp.ult.label+'：</b>'+cp.ult.desc+'</p>'+
        '<p><b>闪身 · '+cp.dash.label+'：</b>'+cp.dash.desc+'</p>'+
        '<p><b>左键 · '+FORM_ATTACKS[id].name+'</b>　化形后收起兵器，按住连续出招。按 R 选回武器恢复人形。</p>':'')+
    (rec.earned?
      '<div class="codex-act"><button type="button" id="equipSoul">'+(equipped?'卸下化形魄':'装备化形魄')+'</button>'+
      '<span>'+(equipped?'当前怒斩已替换为「'+def.skill+'」 · ':'')+'怒气满按右键 / Q 施放</span></div>':
      '<p class="codex-reward">研发「灵术 · 符印」后在工作台制作引魄铃。佩戴后击杀该妖物有'+(boss?14:4)+'% 概率掉落化形魄。</p>');
  codexPortrait(detail.querySelector('canvas'),id,true);
  detail.scrollTop=0;
  syncSoulButton();
}

$('huntTracker').addEventListener('click',()=>openBestiary('主线'));
$('btnCodex').addEventListener('click',openBestiary);
$('codexExit').addEventListener('click',closeBestiary);
$('bestiary').addEventListener('click',ev=>{
  if(ev.target===$('bestiary')){ closeBestiary(); return; }
  const btn=ev.target.closest('button');
  if(!btn) return;
  if(btn.dataset.chapter!=null){huntPage=Number(btn.dataset.chapter);renderHunts(false);return}
  if(btn.dataset.hunt){codexId=btn.dataset.hunt;codexTab='首领';renderBestiary(true);return}
  if(btn.dataset.route){huntPage=HUNTS.findIndex(s=>s.ids.includes(btn.dataset.route));codexTab='主线';renderBestiary(true);return}
  if(btn.dataset.filter){ codexTab=btn.dataset.filter; renderBestiary(true); }
  if(btn.dataset.beast){ codexId=btn.dataset.beast; renderBestiary(false); }
  if(btn.dataset.claim && claimTrophy(btn.dataset.claim)){
    SFX.pick(); saveMeta(); renderBestiary(true);
  }
  if(btn.id==='equipSoul' && soulHunt(codexId).earned){
    const book=codex();
    changeForm(book.equipped===codexId?null:codexId);
    SFX.pick(); renderBestiary(false);
  }
});
window.addEventListener('keydown',ev=>{
  if(ev.ctrlKey||ev.metaKey||ev.altKey||ev.isComposing) return;
  if($('controls').open||$('padEditor').open||$('mix').open||$('guide').open)return;
  const key=gameKey(ev);
  if(G.state==='bestiary'){
    ev.stopImmediatePropagation();
    if(key==='escape'||key==='b'||key==='j'){
      ev.preventDefault();
      if(!ev.repeat) closeBestiary();
    }
    if(key==='tab'){
      const buttons=Array.from($('bestiary').querySelectorAll('button'));
      const i=buttons.indexOf(document.activeElement);
      if(i===-1 || (!ev.shiftKey&&i===buttons.length-1) || (ev.shiftKey&&i===0)){
        ev.preventDefault();
        buttons[ev.shiftKey?buttons.length-1:0].focus();
      }
    }
    return;
  }
  if(G.state==='playing' && !ev.repeat && !buildMode){
    if(key==='b') openBestiary();
    if(key==='j') openBestiary('主线');
  }
});
