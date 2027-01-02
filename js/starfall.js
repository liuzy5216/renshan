// 自然落星和武器引来的星火共享落地动画。只有自然落星能造矿、伤人。
NODEDEF.meteorite={mat:'meteorite',hp:6,r:19,label:'陨铁'};
frontierItem('meteorite','陨铁','陨',{kind:'mat',tint:'#ff994e',desc:'落星坑中的灼红矿核。用镐或锤开采，在铁砧锻造星陨装备。'});
for(const [id,name,ch,tint,wtype,cost,stats,desc] of [
  ['starmaul','坠日锤','坠','#ff9957','hammer',{meteorite:7,tie:6,cog:2},{dmgMul:1.82,lenAdd:15},'蓄满重击，沿锤击方向依次坠下三颗星火。'],
  ['starbow','逐星弩','逐','#83e5ff','bow',{meteorite:6,mu:6,silk:1},{dmgMul:1.49},'瞄准蓄满后，首个命中位置会落下一颗星火，波及附近敌人。'],
  ['starguard','熔星护符','熔','#ff7240',null,{meteorite:4,tong:5},{hp:20},'生命 +20，免疫自然落星伤害，被砸中时恢复 12 法力。'],
  ['starheart','星髓坠','髓','#ffcf75',null,{meteorite:5,yin:3},{crit:.06},'暴击率 +6%，近战暴击在命中处引来一颗星火，冷却 3 秒。']
]){
  frontierItem(id,name,ch,{kind:'gear',slot:wtype?'blade':'relic',wtype,stats,desc,tint},cost);
  RECIPES.at(-1).grp='星陨锻造';
}
ITEMS.starmaul.charge='quake';
function starEquipped(id){
  return ACCESSORY_SLOTS.some(s=>META.equip[s]===id);
}
function callStar(x,y,power,delay=0){
  (G.meteors??=[]).push({x,y,power,age:-delay,flight:.39,drift:102,hit:false});
}
function restoreCraters(rows){
  G.craters=(rows||[]).map(([x,y,hp])=>({...makeChunkNode('meteorite',x,y),hp}));
}
function craterSite(m){
  return !hitWall(m.x,m.y,22)&&!overCloud(m.x,m.y,22)
    &&!builds.some(b=>hyp(m.x-b.x,m.y-b.y)<48)
    &&!nodes.some(n=>hyp(n.x-m.x,n.y-m.y)<36)
    &&!G.craters?.some(n=>hyp(n.x-m.x,n.y-m.y)<86);
}
function leaveCrater(m){
  if(!craterSite(m))return;
  const pits=G.craters??=[];
  const n=makeChunkNode('meteorite',m.x,m.y);
  // 挖完的浅坑先消散，再淘汰最早的矿坑。限制每层存档大小。
  if(pits.length>=64){
    const i=pits.findIndex(p=>p.dead);
    const old=pits.splice(i<0?0:i,1)[0],j=nodes.indexOf(old);
    if(j>=0)nodes.splice(j,1);
  }
  pits.push(n);nodes.push(n);metaDirty=true;
}
function landMeteor(m){
  if(!m.power&&m.metal)leaveCrater(m);
  const radius=m.power?63:43;
  for(const e of enemies.slice()){
    if(e.dead||hyp(e.x-m.x,e.y-m.y)>radius+e.r||!clearSight(m.x,m.y,e.x,e.y))continue;
    if(m.power){
      hitEnemy(e,m.power,{quiet:true,ranged:true,angle:shotAngle(m,e)});
    }else{
      // 天灾不继承武器的暴击、吸血、灼烧和击退。
      const damage=e.type==='boss'?64:48;
      depleteHp(e,damage);e.flash=.14;
      pushText(e.x,e.y-e.r,damage,null,16,false);
      if(e.hp<=0)killEnemy(e);
    }
  }
  if(!m.power&&hyp(P.x-m.x,P.y-m.y)<38&&clearSight(m.x,m.y,P.x,P.y)){
    if(starEquipped('starguard'))restoreMana(12);
    else hurtPlayer(16,m.x,m.y);
  }
}
function drawCraters(){
  for(const n of G.craters||[]){
    if(n.x<cam.x-70||n.x>cam.x+W+70||n.y<cam.y-70||n.y>cam.y+H+70||!canSee(n.x,n.y))continue;
    ctx.save();ctx.translate(n.x,n.y-groundZ(n.x,n.y));
    if(n.dead)ctx.globalAlpha=.46;
    const pit=ctx.createRadialGradient(0,0,4,0,0,62);
    for(const [pos,c] of [[0,'#31182a'],[.47,'#472739'],[.55,'#7e4235'],[.66,'#bd8155'],[.72,'#3b2a34ab'],[1,'#4f292100']])pit.addColorStop(pos,c);
    inkOval(0,0,62,62,pit);
    for(let j=0;j<17;j++){
      const k=h32(n.x,n.y,j),l=3+k*11;
      ctx.rotate(TAU/17);
      inkShape(k>.32?'#412f33':'#60403a',30,-6,34+l,-8,39+l,3,34,8);
      inkShape(k>.4?'#91543c':'#c37a48',30,-6,34+l,-8,35,0,32,7);
      if(k>.55)inkShape('#372426b5',45+l,2,49+l,-3,54+l,3,47+l,6);
      if(!n.dead&&j%3===0)inkShape('#ffb656',9,-4,37+k*16,0,30,2,21,1);
    }
    if(!n.dead){ctx.globalAlpha=.62+.2*Math.sin(G.t*3+n.t);bloom(0,0,42,'#ff6c23')}
    ctx.restore();
  }
}
