// 只有列在这里的兵器改为按住蓄力、松手出招。采集工具保留连续挥击。
const CHARGE_ARTS={
  flurry:{name:'三叠斩',time:.76,reach:1.44,power:1.14,count:3,tip:'挥出三道逐次伸长的剑弧'},
  lance:{name:'穿云刺',time:.68,reach:1.88,power:2.45,count:1,tip:'向前贯刺，枪尖必暴击'},
  wheel:{name:'断潮轮',time:.88,reach:1.52,power:1.72,count:2,tip:'两次环身横扫，击退近敌'},
  quake:{name:'崩山',time:.96,reach:1.38,power:1.94,count:1,tip:'重击后沿地面连续震裂三处'}
};
for(const [key,ids] of Object.entries({
  flurry:['blade1','blade2','blade3','sword_tie','sword_yin','sword_jin','sword_han','sword_mo','sword_yu','torch','duskblade'],
  lance:['spear1','spear2','lance','fang','tidespear'],wheel:['moonfork','axe2'],quake:['hammer2','maul','cindermaul']
})){
  for(const id of ids){
    const item=ITEMS[id],art=CHARGE_ARTS[key];
    item.charge=key;
    item.desc+=' · 长按松开「'+art.name+'」'+art.tip;
  }
}
const GROUND_ARTS={
  springbook:{mana:32,r:108,time:2.65,delay:.2,interval:1,power:.48,color:'#89eed7'},
  sandbook:{mana:22,r:98,time:2.4,delay:.18,interval:.36,power:.67,color:'#ffce75'},
  cometbook:{mana:28,r:80,time:1.12,delay:.68,interval:2,power:4.4,color:'#ff8851'}
};
function cancelHand(){
  P.focus=P.charge=P.combo=null;
}
function clearArts(){
  cancelHand();G.fields=[];G.power=null;G.towers=[];
}
function chargeArt(){
  return !activeForm()&&ITEMS[META.equip.blade]?.charge;
}
function holdStrike(dt){
  const art=chargeArt();
  if(!art||P.combo||P.swing||P.swingCd>0||P.dashT>0||P.ultT>0)return;
  const c=P.charge??={art,level:0};
  c.level=Math.min(1,c.level+dt/CHARGE_ARTS[art].time);
}
function releaseStrike(){
  const c=P.charge;
  P.charge=null;
  if(!c||c.art!==chargeArt()||G.state!=='playing'||P.combo||P.swing||P.swingCd>0||P.dashT>0||P.ultT>0)return;
  if(c.level<1){
    startSwing(1+.55*c.level,{reach:1+.24*c.level});
    return;
  }
  P.combo={key:c.art,id:META.equip.blade,aim:P.aim,index:0,wait:0};
  tickCombo(0);
}
function tickCombo(dt){
  const c=P.combo;
  if(!c)return;
  if(c.id!==META.equip.blade||activeForm()){cancelHand();return}
  c.wait-=dt;
  if(c.wait>0||P.swing)return;
  const a=CHARGE_ARTS[c.key],flurry=c.key==='flurry';
  const aim=c.aim+(flurry?[.12,-.12,0][c.index]:0);
  const reach=a.reach-(flurry?.14*(2-c.index):0);
  startSwing(a.power,{aim,reach,spin:c.key==='wheel',follow:c.index>0,finisher:flurry&&c.index===2});
  if(c.key==='quake'){
    for(let i=0;i<3;i++){
      const d=80+i*71;
      const x=P.x+d*Math.cos(aim),y=P.y+d*Math.sin(aim);
      if(!clearSight(P.x,P.y,x,y))break;
      if(c.id==='starmaul')callStar(x,y,G.mods.dmg*1.14,i*.14);
      else addField('fault',x,y,54+i*6,G.mods.dmg*.85,.18+i*.15);
    }
  }
  c.wait=flurry?.18:.24;
  if(++c.index>=a.count)P.combo=null;
}
function fieldTarget(){
  const point=input.hasMouse&&!isTouch?terrainPoint(input.mx,input.my):null;
  const d=point?hyp(point.x-P.x,point.y-P.y):65+365*(stickR.mag||0);
  const angle=point?shotAngle(P,point):P.aim;
  const reach=Math.min(500,d);
  return {x:P.x+reach*Math.cos(angle),y:P.y+reach*Math.sin(angle)};
}
function addField(type,x,y,r,damage,delay){
  const art=GROUND_ARTS[type];
  (G.fields??=[]).push({type,x,y,r,damage,age:0,next:delay,delay,time:art?.time||delay+.32});
}
function castField(id,focus){
  const a=GROUND_ARTS[id],q=fieldTarget();
  if(P.mp<a.mana)return toast('法力不足 · 需要 '+a.mana);
  if(hitWall(q.x,q.y,2)||!canSee(q.x,q.y))return toast('请瞄准视野内的空地');
  const k=clamp(focus/1.05,0,1);
  addField(id,q.x,q.y,a.r*(1+.19*k),G.mods.dmg*a.power*(1+.66*k),a.delay);
  P.mp-=a.mana;P.recovery=1.3;P.swingCd=Math.max(G.mods.swingCd,.74);
  emitNoise(380);P.swings++;triggerHandRelics(G.mods);SFX.wave();
}
function tickFields(dt){
  const list=G.fields||[];
  for(let i=list.length-1;i>=0;i--){
    const f=list[i],a=GROUND_ARTS[f.type],sand=f.type==='sandbook',rain=f.type==='springbook';
    f.age+=dt;
    while(f.next<=f.age&&f.next<f.time){
      if(f.next===f.delay)emitNoise(sand?390:620,f);
      f.next+=a?.interval||2;
      if(rain&&hyp(P.x-f.x,P.y-f.y)<=f.r&&clearSight(f.x,f.y,P.x,P.y))soulHeal(5);
      for(const e of enemies){
        if(e.dead||hyp(e.x-f.x,e.y-f.y)>f.r+e.r*.5||!clearSight(f.x,f.y,e.x,e.y))continue;
        const angle=shotAngle(f,e);
        hitEnemy(e,f.damage,{angle,quiet:true});
        if(rain)e.slowT=Math.max(e.slowT,1.15);
        else if(sand){
          const force=e.type==='boss'?160:460;
          e.kx-=Math.cos(angle)*force;e.ky-=Math.sin(angle)*force;
          e.slowT=Math.max(e.slowT,.48);
        }else if(f.type==='cometbook')applySoulEffect(e,'burn');
      }
      if(!sand&&!rain){
        G.shake=Math.max(G.shake,6);SFX.thunder?.();
        for(let j=0;j<22;j++){
          const ang=j*TAU/22;
          parts.push(makePart(f.x,f.y,Math.cos(ang)*190,Math.sin(ang)*190-55,rand(2,5),'ember',.43));
        }
      }
    }
    if(f.age>=f.time)list.splice(i,1);
  }
}
function drawArts(point){
  const charge=P.charge,spell=GROUND_ARTS[META.equip.blade];
  if(charge){
    const a=CHARGE_ARTS[charge.art],r=G.mods.bladeLen*lerp(1,a.reach,charge.level);
    ctx.save();ctx.translate(P.x,P.y-groundZ(P.x,P.y));ctx.rotate(P.aim);
    const half=charge.art==='wheel'?Math.PI:G.mods.arc/2;
    ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,r,-half,half);ctx.closePath();
    ctx.fillStyle=charge.level===1?'#ffc86838':'#a4e9ff23';ctx.fill();
    ctx.strokeStyle=charge.level===1?'#ffe299':'#8aece5';ctx.lineWidth=3;
    ctx.beginPath();ctx.arc(0,0,r,-half,-half+2*half*charge.level);ctx.stroke();ctx.restore();
  }
  if(spell&&!activeForm()&&(input.hasMouse||P.focus!=null)&&G.state==='playing'){
    const q=point||fieldTarget(),r=spell.r*(1+.19*(P.focus||0)/1.05);
    terrainCircle(q.x,q.y,r);
    ctx.fillStyle=spell.color+'22';ctx.fill();
    ctx.strokeStyle=P.mp<spell.mana||hitWall(q.x,q.y,2)||!canSee(q.x,q.y)?'#e74841':spell.color;
    ctx.lineWidth=2;ctx.stroke();
  }
  for(const f of G.fields||[]){
    if(!canSee(f.x,f.y))continue;
    const a=GROUND_ARTS[f.type],color=a?.color||'#ffe0a8';
    const t=f.age-f.delay;
    ctx.save();ctx.translate(f.x,f.y-groundZ(f.x,f.y));
    ctx.globalAlpha=clamp((f.time-f.age)*3,0,1);
    ctx.lineWidth=3;ctx.strokeStyle=color;
    ctx.beginPath();ctx.arc(0,0,f.r,0,TAU);ctx.stroke();
    if(f.type==='springbook'){
      bloom(0,0,f.r*1.2,color);
      for(let i=0;i<27;i++){
        const angle=i*2.4,rad=f.r*Math.sqrt((i+.5)/27);
        const x=rad*Math.cos(angle),y=rad*Math.sin(angle);
        const phase=(f.age*1.8+i*.381)%1;
        if(phase<.78)inkShape('#d0fff3',x,y-128+160*phase,x-2,y-113+160*phase,x+2,y-113+160*phase);
        else{ctx.beginPath();ctx.arc(x,y,3+(phase-.78)*31,0,TAU);ctx.stroke()}
      }
    }else if(f.type==='sandbook'){
      for(let j=0;j<9;j++){
        const y=-j*12,spin=f.age*(5+j/4)+j*1.67;
        ctx.strokeStyle=j%2?'#ffdf8fbd':'#cd8a4890';ctx.lineWidth=4+j*.75;
        ctx.beginPath();ctx.ellipse(0,y,f.r*(.38+j*.077),23+j*1.6,0,spin,spin+4);ctx.stroke();
        inkOval(Math.cos(spin)*f.r*.9,y+Math.sin(spin)*36,4,5,color);
      }
    }else if(t<0&&f.type==='cometbook'){
      const y=360*t/f.delay;
      inkShape('#ff783685',-24,y,7,y-130,25,y);
      bloom(0,y,80,color);inkOval(0,y,26,38,'#ff8231');inkOval(0,y,16,23,'#fff1aa');
    }else if(t>=0){
      bloom(0,0,f.r*1.6,color);
      for(let i=0;i<12;i++){ctx.rotate(TAU/12);inkShape(color,0,0,-6,-f.r*.5,0,-f.r,5,-f.r*.52)}
    }
    ctx.restore();
  }
}
