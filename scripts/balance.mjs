// 固定种子、60 Hz、空场单挑。不开弩台、宠物和药物，不计顿帧及捡取时间。
// 第一轮对静止目标在 68 距离连续普攻，第二轮追击移动目标，自动瞄准，满怒即放。
// 第二轮不主动闪身，第三轮看到预警后侧闪。倒地后继续测输出，不能解读为真人通关率。
import { runInContext } from 'node:vm';
import { launchScene } from '../tests/launch.js';

const sets=[
  {name:'初入',threat:2,kills:0,gear:{blade:'sword_tong',armor:'robe_cloth'}},
  {name:'进阶',threat:7,kills:2,gear:{blade:'sword_yin',armor:'armor_bronze',relic:'relic_feather',charm:'relic_bell'},skill:'wolfking',str:3},
  {name:'成型',threat:16,kills:5,gear:{blade:'sword_han',armor:'armor_meteor',relic:'relic_feather',charm:'relic_bell',relic2:'relic_firefan',relic3:'relic_rain'},skill:'jiao',str:6},
  {name:'入神话',threat:20,kills:6,gear:{blade:'sword_yu',armor:'armor_jade',relic:'relic_feather',charm:'relic_asura',relic2:'relic_firefan',relic3:'charm_wolf_fang'},skill:'flame',str:8,perks:{edge:1,back:1,throwB:2,sword_qi:1}},
  {name:'旧日化形',threat:20,kills:6,gear:{blade:'relicWeapon_cthulhu',armor:'armor_jade',relic:'relic_feather',charm:'relic_asura',relic2:'relic_firefan',relic3:'charm_wolf_fang'},skill:'cthulhu',str:8,perks:{edge:1,back:1,throwB:2,sword_qi:1}}
];
function duel(id,build,moving,evade=false){
  const g=launchScene(),dt=1/60;
  runInContext('let seed=137; Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)',g);
  g.createHero('试招',build.kills>=6?'frost':'storm');
  const {G,P,META}=g;
  Object.assign(G,{state:'playing',threat:build.threat,bossKills:build.kills});
  META.equip={...build.gear};
  g.plState().attr.str=build.str||0;
  g.plState().perks=build.perks||{};
  if(build.skill){
    g.codex().equipped=build.skill;
    g.soulHunt(build.skill).earned=true;
  }
  g.computeMods();g.resetArmory();
  P.hp=P.maxHp=G.mods.maxHp;
  const boss=g.spawnBoss(id,P.x+(moving?270:68),P.y);
  let down=0,casts=0,t=0;
  const phases=new Set();
  g.die=()=>{down=t;P.hp=1e6};
  if(!moving)g.bossAI=()=>{};
  g.input.attack=true;
  while(!boss.dead&&t<90){
    t+=dt;
    if(!moving)Object.assign(boss,{x:P.x+68,y:P.y,kx:0,ky:0});
    const dx=boss.x-P.x,dy=boss.y-P.y,d=Math.hypot(dx,dy)||1;
    P.aim=Math.atan2(dy,dx);
    const step=moving?Math.max(-1,Math.min(1,(d-G.mods.bladeLen*.8-boss.r*.55)/18)):0;
    const pattern=boss.pattern;
    if(pattern)phases.add(pattern.phase);
    const danger=evade&&(
      pattern?.move.zones.some(z=>z.at>pattern.time&&z.at-pattern.time<.15&&g.insideBossZone(pattern,z,P))||
      (boss.cast&&boss.cast.time<.15&&Math.hypot(P.x-boss.cast.x,P.y-boss.cast.y)<boss.cast.r)||
      (boss.mode==='leap'&&boss.leapT>.72&&Math.hypot(P.x-boss.tx,P.y-boss.ty)<boss.landRadius)||
      (boss.rush?.wind>0&&boss.rush.wind<.1)||
      (boss.mode==='wind'&&boss.windT<.1)||
      boss.marks?.some(m=>m.left<.15&&Math.hypot(P.x-m.x,P.y-m.y)<m.r)
    );
    if(danger&&P.dashCd<=0){
      g.moveVector=()=>({x:-dy/d,y:dx/d});
      g.tryDash();
    }
    g.moveVector=()=>({x:step*dx/d,y:step*dy/d});
    if(moving&&G.rage>=100&&P.ultT<=0&&d<155){g.tryUltimate();casts++}
    g.updatePlayer(dt);g.updateSwing(dt);g.updateShells(dt);g.updateEnemies(dt);
    g.updateBullets(dt);g.updateHazards(dt);g.updateRings(dt);
    g.parts.length=g.texts.length=g.slashes.length=g.bolts.length=0;
  }
  return {hp:boss.maxHp,seconds:boss.dead?t.toFixed(1):'>90',down:down?down.toFixed(1):'—',casts,phases:[...phases].join('/')};
}
const catalog=launchScene().BOSSDEF;
function measure(id,build){
  const dummy=duel(id,build,false),fight=duel(id,build,true),dodge=duel(id,build,true,true);
  return {首领:catalog[id].name,配装:build.name,生命:dummy.hp,定点秒:dummy.seconds,追击秒:fight.seconds,
    怒斩:fight.casts,追击倒地秒:fight.down,闪避秒:dodge.seconds,闪避倒地秒:dodge.down,触发阶段技:dodge.phases};
}
const rows=Object.keys(catalog).sort((a,b)=>catalog[a].tier-catalog[b].tier).map(id=>measure(id,sets[catalog[id].tier-1]));
for(const id of ['wolfking','jiao','jormungandr'])rows.push(measure(id,sets[4]));
console.table(rows);
