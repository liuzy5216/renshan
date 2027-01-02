// 主动天赋独立于怒斩和武器。专属印记占用现有饰品格，效果在出招时确定。
const POWERS={
  storm:{name:'连霆',mana:18,cd:8,life:.48,r:360,tip:'引雷，在附近至多四个敌人之间跳跃。',branch:'spirit',seal:'回雷佩',extra:'雷链末端再击首个目标',cost:{tong:4,mo:2,teng:3}},
  gale:{name:'回风',mana:16,cd:9,life:2,r:138,tip:'推开近敌，风圈持续吹散来弹。',branch:'arms',seal:'逆风扣',extra:'将吹散的射弹反射回去',cost:{gu:3,song:3,teng:4}},
  flame:{name:'莲火',mana:22,cd:10,life:4,r:112,tip:'在瞄准处绽开火莲，持续灼烧。',branch:'spirit',seal:'烬心莲',extra:'火莲凋落时再爆燃一次',cost:{tong:3,song:4,mo:2}},
  frost:{name:'凝霜',mana:20,cd:10,life:.62,r:206,tip:'冰封周围小怪两秒，首领减速。',branch:'spirit',seal:'碎冰坠',extra:'解冻时冰晶碎裂并造成伤害',cost:{shui:3,tie:3,teng:3}},
  forge:{name:'裂山',mana:14,cd:7,life:.55,r:148,tip:'震开周围地下岩层，击退近敌。',branch:'arms',seal:'叠锤印',extra:'短暂延迟后在原地震击第二次',cost:{shi:8,tie:4,tong:2}},
  moon:{name:'留影',mana:20,cd:13,life:4,r:115,tip:'留下诱敌残影，隐身至攻击、闪身或四秒后。',branch:'craft',seal:'碎月镜',extra:'残影自然消散时重创近敌',cost:{yin:2,mo:3,teng:3}},
  grove:{name:'春生',mana:24,cd:16,life:6,r:123,tip:'种下回血的藤阵，缠住踏入的敌人。',branch:'spirit',seal:'荆种囊',extra:'踏入藤阵的敌人还会中毒',cost:{cao:6,teng:4,mo:2}},
  horus:{name:'鹰瞳',mana:18,cd:12,life:6,r:92,tip:'透视墙壁，识破藏在阴影中的敌人。',branch:'arms',seal:'曜羽轮',extra:'开眼时以日光灼伤附近墙后的敌人',cost:{jin:2,gu:4,tong:3}},
  gearborn:{name:'哨塔',mana:24,cd:15,life:8,r:390,tip:'在脚下架设自动炮台，持续 8 秒，同时最多两座。',branch:'craft',seal:'双簧芯',extra:'炮台同时射击第二个目标',cost:{cog:3,tie:4,tong:2}},
  porcelain:{name:'镜甲',mana:22,cd:12,life:5,r:76,tip:'展开琉璃护镜，抵挡下一次伤害。',branch:'craft',seal:'返照棱镜',extra:'护镜碎裂时向四周射出八枚晶片',cost:{yu:3,shui:2,cog:2}}
};
for(const [id,a] of Object.entries(POWERS)){
  const hero=HERO_TRAITS[id];
  hero.power=a;
  frontierItem('seal_'+id,a.seal,a.seal[0],{kind:'gear',slot:'relic',owner:id,stats:{},tint:hero.color,
    desc:hero.name+'专属 · '+a.name+' · '+a.extra},a.cost,'bench');
}
function syncPowerHUD(){
  const a=heroTrait()?.power,btn=$('powerBtn');
  if(!a||!btn)return;
  const cd=Math.ceil((G.powerReady||0)-G.t),form=activeForm();
  const state=form?'化形中':cd>0?cd+'秒':P.mp<a.mana?'缺法':a.mana+'法';
  const name=currentHero()?.trait==='gearborn'?a.name+' '+(G.towers?.length||0)+'/'+TOWER_LIMIT:a.name;
  setText(btn,isTouch?name:prettyKey('f')+' · '+name+' '+state);
  btn.disabled=!!form||cd>0||P.mp<a.mana;
  btn.title=a.tip+' 冷却 '+a.cd+' 秒';
}
function powerTargets(origin,r){
  return enemies.filter(e=>!e.dead&&hyp(e.x-origin.x,e.y-origin.y)<=r+e.r*.5&&clearSight(origin.x,origin.y,e.x,e.y))
    .sort((a,b)=>hyp(a.x-origin.x,a.y-origin.y)-hyp(b.x-origin.x,b.y-origin.y));
}
function powerHit(s,e,mult){
  hitEnemy(e,s.dmg*mult,{quiet:true,angle:shotAngle(s,e)});
}
function forgePulse(s){
  if(realmId==='cave')strikeStrata({forge:true,x:s.x,y:s.y,a0:-Math.PI,a1:Math.PI,half:Math.PI});
  for(const e of powerTargets(s,s.r)){
    powerHit(s,e,1.8);applySoulEffect(e,'push');
  }
  G.shake=Math.max(5,G.shake);emitNoise(535,s);
  rings.push({x:s.x,y:s.y,r:15,maxR:s.r,life:.36,max:.36,dmg:0,hit:new Set()});
}
function castPower(){
  const id=currentHero()?.trait,a=POWERS[id];
  if(!a||G.state!=='playing'||buildMode||activeForm()||G.t<G.powerReady||P.mp<a.mana)return false;
  const origin=id==='flame'?fieldTarget():P;
  if(id==='flame'&&(hitWall(origin.x,origin.y,2)||!canSee(origin.x,origin.y))){
    toast('请瞄准视野内的空地');return false;
  }
  if(id==='gearborn'&&(G.towers?.length||0)>=TOWER_LIMIT){toast('炮台已达上限 · 最多两座');return false}
  if(id==='gearborn'&&overCloud(P.x,P.y))return toast('需要在实地架设炮台');
  if(id==='storm'&&!powerTargets(P,a.r).length){toast('附近没有引雷目标');return false}
  const s={id,x:origin.x,y:origin.y,r:a.r,age:0,next:0,dmg:G.mods.dmg,
    enhanced:ACCESSORY_SLOTS.some(slot=>META.equip[slot]==='seal_'+id)};
  P.mp-=a.mana;
  if(wearing('dawn')&&P.hp<P.maxHp*.5)soulGuard(.8);
  if(wearing('scale'))soulHeal(6);
  if(wearing('tide'))restoreMana(5);
  P.recovery=1.3;G.powerReady=G.t+a.cd;G.campGrace=false;
  G.power=s;
  if(id!=='moon')emitNoise(395);
  SFX.wave();
  if(id==='storm'){
    const hit=new Set();
    let from=s;
    for(let i=0;i<4;i++){
      const e=powerTargets(from,i?210:a.r).find(t=>!hit.has(t));
      if(!e)break;
      hit.add(e);spawnBolt(from,e,.36,i?0:120);powerHit(s,e,1.8);from=e;
    }
    const first=hit.values().next().value;
    if(s.enhanced&&!first.dead){spawnBolt(first,first,.48,210);powerHit(s,first,1.5)}
    SFX.thunder?.();
  }else if(id==='gearborn'){
    (G.towers??=[]).push({...s,angle:P.aim,ttl:a.life});
  }else if(id==='gale'){
    for(const e of powerTargets(s,a.r)){applySoulEffect(e,'push');powerHit(s,e,1)}
  }else if(id==='frost'){
    for(const e of powerTargets(s,a.r)){
      if(e.type==='boss')applySoulEffect(e,'slow');
      else{e.frozen=2;e.shatter=s.enhanced?s.dmg*2:0}
      powerHit(s,e,1.25);
    }
  }else if(id==='forge')forgePulse(s);
  else if(id==='horus'&&s.enhanced){
    for(const e of enemies)if(!e.dead&&hyp(P.x-e.x,P.y-e.y)<360&&!clearSight(P.x,P.y,e.x,e.y)){
      spawnBolt(e,e,.32,120);powerHit(s,e,2);applySoulEffect(e,'burn');
    }
  }
  tickPower(0);syncPowerHUD();return true;
}
function absorbWithMirror(){
  const s=G.power;
  if(s?.id!=='porcelain')return false;
  G.power=null;soulGuard(.55);
  if(s.enhanced)soulShots(s.dmg,8,TAU/8,1.35,'slow');
  rings.push({x:P.x,y:P.y,r:20,maxR:130,life:.36,max:.36,dmg:0,hit:new Set()});
  SFX.pick();return true;
}
function tickPower(dt){
  tickTowers(dt);
  const s=G.power;
  if(!s)return;
  const a=POWERS[s.id];
  s.age+=dt;
  if(s.id==='gale'){
    s.x=P.x;s.y=P.y;
    for(let i=bullets.length-1;i>=0;i--){
      const b=bullets[i];
      if(!b.foe||hyp(b.x-P.x,b.y-P.y)>s.r||!clearSight(P.x,P.y,b.x,b.y))continue;
      bullets.splice(i,1);
      if(s.enhanced)fireProjectile(b,Math.atan2(-b.vy,-b.vx),450,{gearShot:'orb',r:6,life:1.1,dmg:s.dmg*.85,pierce:1,hit:new Set()});
    }
  }
  if(s.id==='forge'&&s.enhanced&&s.age>=.34&&!s.echo){s.echo=true;forgePulse(s)}
  while(s.next<=s.age&&s.next<a.life){
    s.next+=s.id==='flame'?.8:1;
    if(s.id==='moon')emitNoise(485,s);
    if(s.id==='flame'){
      for(const e of powerTargets(s,s.r)){powerHit(s,e,.68);applySoulEffect(e,'burn')}
    }
    if(s.id==='grove'){
      if(hyp(P.x-s.x,P.y-s.y)<=s.r&&clearSight(P.x,P.y,s.x,s.y))soulHeal(4);
      for(const e of powerTargets(s,s.r)){
        e.slowT=Math.max(1.2,e.slowT);
        if(s.enhanced)applySoulEffect(e,'venom');
      }
    }
  }
  if(s.age>=a.life){
    if(s.enhanced&&(s.id==='moon'||s.id==='flame')){
      for(const e of powerTargets(s,s.r))powerHit(s,e,s.id==='moon'?3.2:1.8);
      rings.push({x:s.x,y:s.y,r:18,maxR:s.r,life:.36,max:.36,dmg:0,hit:new Set()});
    }
    G.power=null;
  }
}
function drawPower(){
  drawTowers();
  const s=G.power;
  if(!s||s.id==='gearborn')return;
  const a=POWERS[s.id],c=HERO_TRAITS[s.id].color;
  const q=['horus','porcelain'].includes(s.id)?P:s;
  if(!canSee(q.x,q.y))return;
  const t=s.age;
  ctx.save();ctx.translate(q.x,q.y-groundZ(q.x,q.y));
  ctx.globalAlpha=Math.min(1,(a.life-t)*4);
  const ring=r=>{ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.strokeStyle=c;ctx.lineWidth=2.2;ctx.stroke()};
  if(s.id==='moon'){
    ctx.globalAlpha*=.65;
    ring(28+t%1*60);inkShape(c,-21,2,-8,-47,7,-48,22,2);inkOval(0,-54,10,13,c);
    inkShape('#3b2952',-22,-43,0,-64,23,-43);
  }else if(s.id==='porcelain'){
    ctx.translate(0,-31);ctx.scale(1,1.35);ring(38);ctx.rotate(t);
    for(let i=0;i<6;i++){ctx.rotate(TAU/6);inkShape(c,-9,38,0,31,9,38,0,46)}
  }else if(s.id==='horus'){
    ctx.rotate(t*.6);ring(s.r);
    for(let i=0;i<8;i++){ctx.rotate(TAU/8);inkShape('#ffe8a4',-4,s.r,0,s.r+18,4,s.r)}
  }else{
    const burst=a.life<1,r=burst?s.r*Math.min(1,t*4):s.r;
    ctx.fillStyle=c+'22';ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.fill();ring(r);
    ctx.rotate(t*(s.id==='gale'?4:.73));
    for(let i=0;i<12;i++){
      ctx.rotate(TAU/12);
      if(s.id==='gale'){
        ctx.beginPath();ctx.arc(0,0,r*(.4+.17*(i%4)),0,1.15);ctx.stroke();
      }else inkShape(c+'a6',0,r*.22,-10,r*.65,0,r*(.84+.14*Math.sin(t*6+i)),10,r*.65);
    }
  }
  ctx.restore();
}

const TOWER_LIMIT=2;
function tickTowers(dt){
  if(!G.towers?.length)return;
  for(const s of G.towers){
    s.ttl-=dt;s.next-=dt;
    if(s.ttl<=0||s.next>0)continue;
    const targets=powerTargets(s,s.r).slice(0,s.enhanced?2:1);
    s.next+=.68;
    for(const e of targets){
      s.angle=shotAngle(s,e);
      fireProjectile(s,s.angle,490,{gearShot:'bow',r:5,life:.9,dmg:s.dmg*.57,pierce:1,hit:new Set()});
    }
  }
  G.towers=G.towers.filter(s=>s.ttl>0);
}
function drawTowers(){
  for(const s of G.towers||[]){
    if(!canSee(s.x,s.y))continue;
    ctx.save();ctx.translate(s.x,s.y-groundZ(s.x,s.y));
    inkOval(0,0,25,19,'#14212c');inkOval(0,-5,21,16,'#b4733d');
    ctx.fillStyle='#82f1f2';ctx.fillRect(-20,20,40*s.ttl/POWERS.gearborn.life,4);
    ctx.translate(0,-22);ctx.rotate(s.angle);
    for(const y of s.enhanced?[-7,7]:[0]){
      ctx.fillStyle='#1c3544';ctx.fillRect(-9,y-5,36,10);
      ctx.fillStyle='#ffe29b';ctx.fillRect(4,y-2,23,3);
    }
    inkOval(-5,0,12,12,'#e8aa66');inkOval(-5,0,7,7,'#76eeec');ctx.restore();
  }
}
