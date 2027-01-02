// 首领主体以 40 为基准半径。战场放大轮廓，图鉴和化形保持各自的显示尺寸。
// 冠顶、足底用于遮挡淡化和地面投影，长角和展开的翅膀不参与接触伤害。
const BOSS_SILHOUETTES={
  wolfking:[1.32,1.91,.84],flame:[1.44,1.89,.82],sunhart:[1.42,2.21,.98],
  giant:[1.29,1.67,.97],mandrill:[1.45,1.67,.92],kiln:[1.38,1.95,.99],
  stonebell:[1.45,1.92,1.05],asura_king:[1.36,2.05,1.07],frost:[1.47,2.12,1.14],
  stormbird:[1.43,1.94,1.02],bloodbat:[1.39,2.02,1.04],whale:[1.35,1.61,.91],
  lotus:[1.42,1.98,1.05],clocklord:[1.27,1.85,1.17],
  cthulhu:[1.39,2.03,1.18],jiao:[1.5,1.68,.73],jormungandr:[1.34,1.72,.74]
};
function bossLift(e){return e.r*BOSS_SILHOUETTES[e.bk][2]}
function bossCrown(e){return e.r*BOSS_SILHOUETTES[e.bk][1]}
// 姿态取自真正的攻击倒计时；多段技能的每一次命中都有独立的发力和收势。
function bossMotion(e){
  let wind=0,hit=clamp((e.recoil||0)/.23,0,1);
  const dash=e.mode==='dash'||(e.rush&&e.rush.wind<=0);
  if(e.mode==='wind'||e.mode==='crouch')wind=1-clamp(e.windT/(e.windSpan||.54),0,1);
  if(e.rush?.wind>0)wind=1-e.rush.wind/.43;
  if(e.cast)wind=1-e.cast.time/(e.cast.delay||.8);
  const beat=left=>{
    if(left>0)wind=Math.max(wind,clamp(1-left/.64,0,1));
    else hit=Math.max(hit,1+left/.27);
  };
  if(e.pattern)for(const z of e.pattern.move.zones)beat(z.at-e.pattern.time);
  for(const m of e.marks||[])beat(m.left);
  if(e.impact>0)hit=Math.max(hit,e.impact/.27);
  return {wind,hit,dash:dash?1:0};
}
function drawSovereign(g,e,angle){
  const id=e.bk,t=e.t||0,{wind,hit,dash}=bossMotion(e);
  const field=!!e.origin;
  const r=e.r*(field?BOSS_SILHOUETTES[id][0]:.94),ink='#0b1622',gold='#dca65b',ivory='#f8e5b6';
  const glow=BOSS_SHOTS[id].color,hot=e.flash>0?'#fff7d7':glow;
  const face=e.rush?.angle??(e.mode==='wind'||e.mode==='dash'?e.dashAngle:null)??angle;
  const side=Math.cos(face)<0?-1:1;
  const p=(c,...a)=>mass(g,c,...a);
  const both=fn=>{for(const s of [-1,1]){g.save();g.scale(s,1);fn(s);g.restore()}};
  const light=(x,y,r,c=hot)=>dab(g,x,y,r,r,pigment(g,x,y,r,c+'c0',c+'38',c+'00'));
  const gem=(x,y,w,h,c=hot)=>{
    p(ink,x-w*1.35,y,x,y-h*1.3,x+w*1.35,y,x,y+h*1.3);
    p(c,x-w,y,x,y-h,x+w,y,x,y+h);
    p('#fffde2',x-w*.58,y,x,y-h*.8,x+1,y,x,y+h*.33);
  };
  const mask=(x,y,size,c)=>{
    g.save();g.translate(x,y);g.scale(size,size);
    p(ink,-17,-12,0,-22,17,-12,14,7,0,23,-14,7);
    if(id==='mandrill'){
      for(let j=0;j<24;j++){
        g.rotate(TAU/24);
        leaf(g,j%3?'#5e392d':'#c39979',8,0,19+Math.sin(j*13)*4,6,9);
      }
      p('#972b23',-11,-7,0,-14,11,-7,9,9,0,17,-9,9);
      both(()=>{
        p('#54818b',4,-8,18,-14,15,3,5,9);
        p(ink,1,-5,16,-8,9,0,4,0);p(gold,4,-4,11,-5,5,-2);
        p(ivory,11,3,15,5,6,17);
      });
      p(ink,-6,6,0,3,6,6,0,10);g.restore();return;
    }
    if(id==='stormbird'||id==='bloodbat'){
      const bat=id==='bloodbat';
      both(()=>{
        if(bat){
          p('#411732',2,-8,24,-42,17,-6,9,8);p(c,9,-9,22,-36,16,-13);
          p(ivory,4,6,13,1,9,21);
        }else{
          for(let i=0;i<4;i++)leaf(g,i%2?'#42617e':ivory,1,6,22-i*4,-31-i*3,8);
        }
        p(ink,0,-8,20,-9,13,1,3,11);p(hot,2,-3,13,-6,8,-1);
      });
      p(bat?'#bb3454':gold,0,-6,7,4,0,bat?9:20,-6,4);g.restore();return;
    }
    if(id==='giant'||id==='kiln'){
      const furnace=id==='kiln';
      p(c,-16,-18,8,-22,18,-13,13,6,4,17,-9,13,-15,0);
      p('#131f29',-17,-5,14,-9,12,5,3,16,-9,13,-7,1);
      p(hot,-13,-3,13,-6,8,-1,-8,1);
      if(furnace)for(let i=-2;i<=2;i++)p('#d58e53',i*4,2,i*4+2,2,i*3,15);
      else p('#818e89',-16,-18,-5,-21,-9,-14,9,-16,-7,-11,-12,5);
      g.restore();return;
    }
    if(id==='lotus'||id==='frost'){
      for(let j=-2;j<3;j++)leaf(g,j%2?c:ivory,0,-8,j*12,-35+j*j*4,9);
      p('#171c32',-13,-12,14,-11,10,9,0,19,-11,6);
      if(id==='lotus'){
        p('#e1c6aa',-9,-6,9,-6,6,7,0,13,-6,6);
        both(()=>p('#813237',1,1,8,-2,4,2));
      }else both(()=>p(hot,2,3,12,-5,7,3));
      gem(0,-9,3,7);g.restore();return;
    }
    both(()=>{
      p(c,0,-18,22,-25,14,-6,6,-3,2,8,0,2);
      p(ivory,1,-17,21,-25,11,-18,4,-11);
      p(c,14,1,16,10,5,17,8,8,1,14,4,5);
      p(hot,3,2,15,-5,10,2,4,4);
      p(ivory,11,10,8,23,6,12);
    });
    gem(0,-12,3,8);g.restore();
  };
  g.save();g.globalAlpha*=e.appear??1;
  g.translate(e.x,e.y-(e.hop||0)*34);
  if(e.trail?.length)paintCoils(g,e,r,hot);
  g.scale(r/40,r/40);
  if(field){
    const corona=g.createRadialGradient(0,0,19,0,0,68);
    corona.addColorStop(0,'#050f1ba3');corona.addColorStop(1,'#050f1b00');
    dab(g,0,1,70,67,corona);
  }
  const surge=wind*.72+hit+.36*(e.enraged?1:0);
  if(surge>0){
    g.save();g.globalAlpha*=Math.min(.85,surge);
    light(0,-6,69+surge*15);
    for(let i=0;i<9;i++){
      const a=t*1.65+i*TAU/9,d=54-17*wind+hit*25;
      leaf(g,hot+'91',Math.cos(a)*d,Math.sin(a)*d,-Math.cos(a+.6)*14,-Math.sin(a+.6)*14,1.9);
    }
    g.restore();
  }
  g.translate(side*(hit*5-wind*5),wind*5-hit*4+Math.sin(t*3)*1.5);
  if(dash)g.transform(1,0,-side*.26,1,0,0);
  if(id==='jiao'||id==='jormungandr'){
    const venom=id==='jormungandr',plate=venom?'#54744f':'#338889',ridge=venom?'#9caa68':'#9ccdbb';
    g.rotate(face);
    bothJaw();
    function bothJaw(){
      for(const s of [-1,1]){
        g.save();g.scale(1,s);g.rotate((hit+wind*.28)*.19);
        p(ink,-42,9,-62,36,-30,27,-14,45,4,20,28,13,46,15,36,4,-21,-3);
        p(plate,-45,9,-25,27,-8,31,8,13,34,10,30,4,-10,0);
        for(let j=0;j<4;j++){
          const x=-17+j*10;
          p(ridge,x-23,32-j*3,x+2,8,x+10,13,x,17);
          p(ink,x-20,27-j*3,x+2,9,x-3,17);
        }
        p(venom?gold:ivory,3,18,[-27,48,-60,43],[-29,37,-8,13]);
        if(!venom){
          p(ivory,-30,35,-50,22,-37,36);
          mass(g,hot,35,12,[-5,53,-76,46+Math.sin(t*5)*17],[-6,46,31,9]);
        }
        p(ink,2,9,14,18,27,14,6,3);
        p(hot,4,8,14,15,20,13,12,9);
        p(ivory,36,9,49,15+6*hit,42,3);
        g.restore();
      }
    }
    p(plate,-37,0,-4,-16,29,-7,46,0,29,7,-4,16);
    p(ridge,-32,0,-4,-12,32,-4,7,-4);gem(1,0,12,5);
    if(hit>0)light(42,0,24*hit);
  }else if(id==='wolfking'||id==='flame'){
    const fire=id==='flame';
    g.scale(1+dash*.15,1-wind*.21-dash*.13);
    g.save();g.scale(side,1);
    for(let j=0;j<11;j++){
      const x=18-j*4,y=-15+Math.sin(j*.9)*4,k=fire?1.2:.69;
      const h=(20+9*Math.sin(j*1.71+t*7)+wind*19)*k;
      leaf(g,fire?'#a42b16':'#2b4b60',x,y,-22-h*.53,-h,9);
      leaf(g,fire?'#fb732d':'#a1c3c1',x,y,-24,-h*.78,5);
      leaf(g,hot,x-1,y-2,-19,-h*.56,1.8);
    }
    g.restore();
    paintedAnimal(g,e,fire?'firelord':id,36,face);
    g.save();g.scale(side,1);
    p(fire?'#582420':ink,1,-13,10,-26,27,-20,18,-3,11,7,4,3);
    p(fire?gold:'#a2c6ce',2,-16,12,-25,24,-19,12,-20,7,-12);
    gem(12,-12,4,8);p(ivory,51,-13,49,0,45,-12);
    if(fire){
      p(gold,36,-25,[12,-32,8,-54],[20,-34,39,-34]);
      light(48,-14,12+surge*10);
    }
    g.restore();
  }else if(id==='sunhart'){
    g.scale(side,1);
    const stride=Math.sin(t*9)*6,red='#813324';
    light(6,-24,38,'#ffc14a');
    dab(g,6,-25,23,23,'#f2a642');dab(g,6,-25,21,21,'#4d211e');
    for(const s of [-1,1])for(const a of [-1,1]){
      const x=s*19+5*a,u=x+stride*s*a;
      p(a>0?red:ink,x-5,-6,x+5,-4,u,17,u+4,35,u+9,40,u-1,40,u-5,16,x-6,9);
    }
    p(ink,-42,-14,-24,-20,12,-21,28,-44,46,-38,33,-24,27,-3,12,10,-15,4,-32,12,-32,-9);
    p(red,-31,-13,-15,-20,12,-19,29,-43,29,-24,16,3,-12,0,-23,6);
    p(gold,-36,-15,-21,-21,9,-23,26,-42,13,-16,-11,-15);
    g.save();g.translate(31,-36);g.rotate(wind*.63-hit*.48+dash*.68);
    for(let i=0;i<2;i++){
      g.save();g.rotate(i*.74);g.scale(.89,.78);
      p(gold,0,0,[-17,-6,-44,-27],-19,-17,-33,-45,-12,-19,-7,-34,-5,-14,4,-5);
      p(ivory,-11,-18,-24,-30,-14,-17,3,-5);g.restore();
    }
    p('#502323',-4,-3,5,-8,23,6,19,9,-1,6);
    p(hot,2,0,10,-1,6,3);g.restore();
  }else if(id==='stormbird'||id==='bloodbat'){
    const bat=id==='bloodbat',red=bat?'#8e2538':'#305374';
    const flap=Math.sin(t*(bat?7:4.6))*.28-wind*.43+hit*.64;
    for(let i=-2;i<=2;i++)leaf(g,ink,0,4,i*12,44-Math.abs(i)*7,10);
    both(()=>{
      g.save();g.translate(8,-4);g.rotate(flap);
      p(ink,-6,3,24,-33,54,-37,83,-51,65,-21,69,-12,44,7,29,15,8,11);
      if(bat){
        for(let j=0;j<4;j++){
          const u=77-j*14,v=-18+j*17;
          p(red,25,-26,u,v,[u-14,v-6,u-16,v+17],5,8);
          p('#4a192d',25,-26,u,v,u-5,v-1);
        }
        p(ivory,14,-15,26,-42,27,-27,36,-26);
      }else{
        for(let j=0;j<8;j++){
          const u=88-j*6,v=-47+j*10;
          leaf(g,j%2?red:ink,12,-9,u-11,v+10,11);
          p(j%3?hot:'#85abc1',u-34,v+3,u,v,u-9,v+5);
        }
      }
      p(red,0,-4,21,-35,49,-37,26,-26,17,-1);
      p(hot,4,-11,22,-34,53,-38,26,-31);
      g.restore();
      p(gold,3,12,13,18,19,32,10,26,9,33,2,24);
    });
    p(ink,0,-34,18,-12,10,16,0,26,-11,16,-17,-11);
    mask(0,-14,.86,bat?'#94333e':'#769cb7');
    if(!bat){
      for(let i=0;i<4;i++)p('#b5d9dd',-10+i*6,0,-6+i*6,0,-6+i*6,14-i%2*6);
    }
  }else if(id==='whale'){
    g.scale(side,1);
    for(let i=0;i<4;i++)leaf(g,i%2?'#a5dbc8':'#5098a3',-18+i*12,-9,-18,-35+Math.sin(t*3+i)*6,7);
    const wave=13*Math.sin(t*3.4)+wind*17;
    p(ink,-44,3,-76,-18+wave,-64,5+wave,-80,21+wave,-41,14);
    p(pigment(g,0,-12,59,'#60a0ab','#22516e','#101b30'),-59,3+wave,[-24,-35,39,-26],[65,-24,55,13],[33,42,-13,16],-52,12+wave);
    p('#9ac1ba',-43,0,[-11,-29,44,-22],23,-18,5,-16);
    p('#122940',-23,6,16,-11,53,-5,58,12,35,17,2,17);
    p('#c8d2b7',-2,10,[35,19,57,7],[52,32+hit*9,10,23]);
    for(let i=0;i<7;i++)p('#647d82',i*6+10,16,i*6+16,25,i*6+12,16);
    leaf(g,'#102539',4,-3,-33,44+wave*.54,22);leaf(g,hot,2,2,-29,40+wave*.54,3);
    gem(32,-4,8,3);light(35,-5,14);
  }else if(id==='clocklord'){
    g.save();g.rotate(face);drawClocklord(g,e,40);g.restore();
    for(let j=0;j<6;j++){
      const a=t*.47+j*TAU/6;
      g.save();g.rotate(a);g.translate(54+wind*9,0);
      p(ink,-6,-12,6,-14,12,0,3,14,-6,12,1,0);
      p('#678495',-4,-12,5,-12,9,1,1,-6);p(hot,0,12,8,2,5,9);g.restore();
    }
    both(()=>{
      g.save();g.translate(39+wind*10,0);g.rotate(.16+wind*.45-hit*.31);
      p(ink,-8,-24,6,-32,14,-16,10,32,-7,24);
      p('#537592',-5,-23,6,-27,9,-14,1,19,-4,21);
      for(let i=-2;i<=2;i++)p(hot,-3,i*7,6,i*7-3,6,i*7,-3,i*7+2);
      if(hit)light(2,25,22*hit);g.restore();
    });
  }else if(id==='lotus'||id==='frost'){
    const frost=id==='frost',shade=frost?'#23516e':'#742745',edge=frost?'#a5ddeb':'#de7180';
    g.save();g.rotate(t*.27);
    const n=frost?6:12;
    for(let j=0;j<n;j++){
      g.rotate(TAU/n);
      const d=51+8*Math.sin(t*3+j)+12*wind;
      if(frost){
        p('#132f4d',6,0,39,-11,d,0,35,10);p(edge,10,0,39,-9,d,0,38,-2);
        p('#fff',22,1,d,0,31,4);
      }else{
        leaf(g,j%2?shade:ink,4,0,d,3,22);leaf(g,edge,15,0,d-8,5,9);leaf(g,ivory,24,1,d-16,5,3);
      }
    }
    g.restore();
    for(let i=-3;i<=3;i++){
      const dx=i*9+Math.sin(t*3+i)*9;
      p(i%2?shade:edge,-4,-20,[dx-12,19,dx,47],[dx+9,26,6,-14]);
    }
    both(()=>{
      p(ink,0,-25,17,-18,35,14-hit*36,23,16-hit*28,4,0,9,25,0,40);
      p(hot,10,-17,35,14-hit*36,14,1);
      p(edge,2,-28,16,-56-wind*12,15,-32,29,-42,13,-18);
    });
    mask(0,-23,.76,edge);gem(0,3,5,11);
  }else if(id==='cthulhu'){
    both(()=>{
      p('#112432',9,-6,[24,-51,72,-46],[43,-18,62,17],43,8,46,25,24,0,8,16);
      for(let k=0;k<4;k++)leaf(g,'#325355',20,-10,42-k*8,-31+k*12,8);
    });
    p('#0e1b27',-32,3,[-47,-44,-6,-55],[40,-54,36,-2],21,22,-27,22);
    p('#2e5251',-32,-16,[-25,-58,7,-51],[35,-43,32,-17],13,-27,-8,-15);
    for(let j=-5;j<=5;j++){
      const u=j*5.8,a=t*3.4+j*.84,k=Math.sin(a)*17;
      const x=u*1.8+k,y=34+Math.cos(a)*13+wind*16-hit*31;
      const tentacle=(color,w)=>p(color,u-w,-11,[u*2-k,13,x,y],[x+k,52,x-13,45],[x+k+3,55,x+w,y],[u*2.3-k,15,u+w,-9]);
      tentacle('#0a1824',6);tentacle(j%2?'#2c5757':'#3e6860',3.6);
      leaf(g,'#759b80',u,-4,u*.43-k*.38,20,1.7);
    }
    both(()=>{
      for(let j=0;j<3;j++)gem(9+j*8,-8-j*3,4,2.1);
    });
    for(let i=0;i<9;i++){
      const a=i*.72;
      p('#76aba04b',Math.cos(a)*26,-26+Math.sin(a)*18,Math.cos(a+.41)*19,-21+Math.sin(a+.41)*17,Math.cos(a+.64)*20,-26+Math.sin(a+.64)*13);
    }
    light(0,-28,22+surge*10);gem(0,-28,15,7+wind*6);gem(0,-28,3,8,ink);
  }else if(id==='stonebell'){
    both(()=>{
      for(let j=0;j<5;j++)leaf(g,j%2?'#317274':'#102d39',6,3,14+j*8,45+Math.sin(t*4+j)*12,8);
      p('#907049',0,-41,15,-55,22,-45,10,-35);
    });
    p(ink,-43,20,-31,2,-26,-34,0,-45,26,-34,31,2,43,20,22,28,-21,28);
    both(()=>{
      p('#675239',0,-39,22,-32,31,5,0,18);
      for(let i=0;i<3;i++)p(i===1?gold:'#aa945f',1,-32+i*12,24,-29+i*12,29,-24+i*12,0,-27+i*12);
      p(gold,2,18,40,10,39,19,0,26);
    });
    mask(0,-2,.96,'#498e81');gem(0,26+wind*8,8,12);light(0,28,13+surge*22);
  }else{
    // 山魈摆臂跃砸，巨灵扬起岩拳，炉君打开胸炉，阿修罗六臂交错出刃。
    const six=id==='asura_king',ape=id==='mandrill',kiln=id==='kiln';
    const plate=six?'#9d3829':ape?'#5c392f':kiln?'#54403c':'#455764';
    const edge=six||kiln?gold:ape?'#be8a5a':'#98a197',n=six?3:1;
    if(kiln||id==='giant')both(()=>{
      for(let i=0;i<5;i++){
        const x=9+i*8,h=19+Math.sin(t*2+i*12)*4+wind*17;
        if(kiln)leaf(g,i%2?hot:'#b8481e',x,-27,4,-h-10,10);
        else p(i%2?'#2b404b':'#617582',x-10,-11,x-7,-h-12,x+4,-h-19,x+9,-15,x+6,-4);
      }
    });
    if(six||kiln){
      dab(g,0,-8,39,39,'#411e22');
      for(let i=0;i<16;i++){
        const a=i*TAU/16+t*.32;
        leaf(g,hot,Math.cos(a)*32,Math.sin(a)*32,Math.cos(a+.35)*17,Math.sin(a+.35)*17,4);
      }
    }
    both(s=>{
      const foot=Math.sin(t*7)*s*4;
      p(ink,1,6,24,2,26,23,22,31,34+foot,39,8+foot,39,6,22);
      p(plate,12,17,26,13,20+foot,31,10+foot,32);
      for(let i=0;i<n;i++){
        g.save();g.translate(19,-13+i*8);
        g.rotate((six?-.94+i*.93:.77)-wind*1.37+hit*.88+Math.sin(t*4+i+s)*.13);
        p(ink,-7,-13,14,-14,23,-7,38,-12,45,6,36,14,16,9,0,13);
        p(plate,3,-10,14,-12,23,3,12,8,-4,4);
        p(edge,5,-12,16,-12,20,-3,10,-7);
        if(six){
          p(gold,25,-12,42,-13,40,-4,28,-1);
          p('#732719',26,-7,38,-10,34,0,29,1);
          gem(16,-1,4.3,3,gold);
          p('#efc57d',38,-26,42,13,37,21);
          p(hot,37,-5,[45,-14,39,-42],[55,-18,42,-6]);
        }else{
          p(plate,19,-9,43,-13,50,9,31,16,20,11);
          for(let k=0;k<4;k++)p(k%2?edge:plate,33,-10+k*6,50,-14+k*7,ape?58:49,1+k*5,36,-4+k*6);
          p(hot,22,-7,29,-9,27,13,25,16);
        }
        g.restore();
      }
    });
    const lacquer=pigment(g,0,-12,38,six?'#de6130':edge,plate,ink);
    p(ink,-33,-24,-6,-33,31,-28,25,5,13,23,-14,23,-23,7);
    if(six)both(()=>{
      const flutter=Math.sin(t*5)*5;
      p('#9f2319',6,11,[20,29,47,27+flutter],31,33+flutter,37,38+flutter,[11,32,6,17]);
      leaf(g,'#f1ac58',9,14,20,17+flutter,1.5);
    });
    both(()=>{
      p(lacquer,0,-18,31,-31,26,-4,5,5,1,18);
      p('#14152599',4,4,25,-10,24,-4,6,11);
      p('#ffffcf8a',6,-12,27,-23,13,-13);
      for(let k=0;k<3;k++){
        const u=11+4*k;
        p(ink,u,-6-k*2,u+7,-8-k*2,u,-3-k*2);
      }
      p(edge,1,-14,35,-33,28,-18,20,-18);
      for(let i=0;i<3;i++){
        p(lacquer,1,5+i*6,22,-3+i*6,18,5+i*6,0,11+i*6);
        p(edge,1,6+i*6,20,-1+i*6,17,2+i*6);
      }
      if(kiln)p(ink,13,-22,21,-57,32,-52,27,-19);
      if(ape)for(let i=0;i<6;i++)leaf(g,i%2?plate:edge,5,-29,18+i*3,-21+i*6,7);
    });
    if(kiln)both(()=>p('#dc7843',16,-36,22,-62,27,-37,24,-56,30,-45));
    mask(0,-26,ape?1.12:.88,ape?'#b03723':edge);
    if(kiln){
      light(0,3,26+surge*9);
      for(let j=-2;j<=2;j++)gem(j*6,3,2.8,13-Math.abs(j)*3+wind*7);
    }else gem(0,0,6,10);
  }
  g.restore();
}
function paintCoils(g,e,r,color){
  const serpent=e.bk==='jormungandr';
  for(let i=e.trail.length-1;i>=0;i--){
    const a=e.trail[i],b=i?e.trail[i-1]:e;
    const w=r*(.7-.48*i/e.trail.length);
    g.save();g.translate(a.x-e.x,a.y-e.y);g.rotate(shotAngle(a,b));
    g.scale(w,w);
    dab(g,0,0,1.21,1,'#0c2026');
    mass(g,serpent?'#3d5b42':'#29545e',1,0,.24,-1,-1.26,-1.23,-.59,-.44,-1,0,-.55,.52,-1.22,1.1,.33,.85);
    mass(g,serpent?'#91a058':'#67ae9d',.69,0,-.07,-.8,-.96,-.89,-.21,-.58);
    mass(g,color,.49,0,-.86,-.21,-.27,.06);
    g.restore();
  }
}

// 地面爆发被裁在实际的命中区内，圆环中空处与两条攻击线之间保持可见。
function paintBurst(g,id,z,k){
  const color=BOSS_SHOTS[id].color,sweep=!z.r;
  const pulse=1-Math.abs(.45-k),large=z.r||z.length/2;
  const ember=id==='kiln'||id==='flame',water=id==='jiao'||id==='whale';
  const blade=id==='asura_king'||id==='wolfking'||id==='bloodbat';
  const rock=id==='giant'||id==='mandrill',gear=id==='clocklord';
  const n=sweep?15:Math.round(clamp(z.r/9,9,24));
  for(let j=0;j<n;j++){
    const f=(j+.5)/n,theta=f*TAU,noise=Math.sin(j*72.1);
    const d=z.r?z.inner+(z.r-z.inner)*(.42+k*.47):0;
    g.save();
    if(sweep)g.translate((2*f-1)*large,noise*z.width*(blade ? .08 : .18));
    else {g.rotate(theta);g.translate(d,0);g.rotate(Math.PI/2)}
    const h=(11+10*noise+23*pulse),w=5+3*noise;
    if(ember){
      leaf(g,'#ce371c',0,h*.34,w,-h*1.6,w*2);leaf(g,color,0,h*.27,w,-h,w);
      leaf(g,'#fff5ca',0,0,-4,-h*.49,4);
    }else if(rock||id==='frost'){
      mass(g,rock?'#3d2c2b':'#29608a',-w,9,-w,-h*.42,w*.4,-h,w*1.4,-3,w,10);
      mass(g,color,-w,7,-w,-h*.42,w*.4,-h,w*.3,-8);
      mass(g,'#fffbd8',-w,-h*.42,w*.4,-h,-1,-h*.41);
    }else if(id==='stormbird'){
      mass(g,'#fff8cc',0,0,6,-14,-1,-11,w,-h,0,-17,11,-20);
    }else if(id==='cthulhu'||id==='jormungandr'){
      mass(g,'#191d39',-8,13,[-h,-14,0,-h],[-15,-6,6,11]);
      leaf(g,color,-7,2,-5,-h*.71,3);
    }else if(blade){
      const u=j%2?1:-1;
      mass(g,color+'ad',-54,u*7,2,-u*8,56,-u*9,5,u*3);
      leaf(g,'#fffadf',-46,u*8,93,-u*14,2);
    }else if(gear){
      mass(g,'#16394a',-24,6,1,-12,27,-7,6,10);
      mass(g,color,-31,7,9,-9,38,-8,4,0);
      mass(g,'#fff9db',-23,5,9,-6,24,-6);
    }else if(id==='lotus'){
      leaf(g,'#80285a',0,5,13,-h,14);leaf(g,color,1,4,12,-h,7);
    }else{
      const bend=water?16:4;
      mass(g,color,-22,0,[0,-h*.65,29,-bend],[2,-h*.29,-22,12]);
      leaf(g,'#fffde3',-16,1,30,-12,2);
    }
    g.restore();
  }
  if(!z.inner&&!sweep){
    dab(g,0,0,large,large,pigment(g,0,0,large,'#fffad5bc',color+'89',color+'00'));
  }
}
function paintChargeWake(e){
  const dash=e.rush&&e.rush.wind<=0;
  const a=dash?e.rush.angle:Math.atan2(e.dvy,e.dvx);
  const c=BOSS_SHOTS[e.bk].color,r=e.r;
  ctx.save();ctx.translate(e.x,e.y-groundZ(e.x,e.y));ctx.rotate(a);
  for(let j=0;j<7;j++){
    const d=r*(j-3)*.34,h=125+Math.sin(e.t*32+j)*48;
    mass(ctx,c+'55',0,d-6,-h,d*.7,0,d+7);
    leaf(ctx,j%2?'#fffadcbb':c+'ab',-12,d,-h*.79,-d*.12,3);
  }
  ctx.restore();
}
