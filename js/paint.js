// 由左上方照亮体块。场景、化形和图鉴使用同一套画法，不描外轮廓。
function pigment(g,x,y,r,top,middle,base){
  const fill=g.createRadialGradient(x-r*.3,y-r*.42,0,x,y,r*1.1);
  fill.addColorStop(0,top);fill.addColorStop(.56,middle);fill.addColorStop(1,base);
  return fill;
}
function dab(g,x,y,w,h,c,turn=0){
  g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,turn,0,TAU);g.fill();
}
function leaf(g,c,x,y,dx,dy,b){
  const k=b/(Math.hypot(dx,dy)||1),u=dy*k,v=-dx*k;
  g.beginPath();g.moveTo(x,y);
  g.quadraticCurveTo(x+dx*.27+u,y+dy*.27+v,x+dx,y+dy);
  g.quadraticCurveTo(x+dx*.55-u,y+dy*.55-v,x,y);
  g.fillStyle=c;g.fill();
}
function mass(g,c,x,y,...points){
  g.beginPath();g.moveTo(x,y);
  for(let i=0;i<points.length;){
    const u=points[i++];
    if(Array.isArray(u))g.quadraticCurveTo(...u);
    else g.lineTo(u,points[i++]);
  }
  g.closePath();g.fillStyle=c;g.fill();
}
// 近景角色用局部坐标，不给小体型的野兽放大五官。远侧肢体先画，再盖上躯干。
function paintedAnimal(g,e,id,r,angle){
  const boss=id==='wolfking',pig=id==='boar'||id==='blazeboar',hare=id==='sparkhare',otter=id==='surgeotter';
  const [lit,fur,under]=({
    dog:['#caa779','#855639','#302431'],wolf:['#a5b6b0','#485c67','#101d29'],
    fox:['#f2a46c','#b84023','#401e27'],boar:['#aa7851','#55312a','#211921'],
    firelord:['#ffb657','#96371e','#2d1419'],wolfking:['#e3ebda','#688491','#101d32'],sparkhare:['#e6dcf6','#8668a2','#242037'],
    surgeotter:['#96c7bd','#356067','#132535'],rimewolf:['#e2ffff','#6299ac','#142741'],
    blazeboar:['#ec8744','#86352b','#261720']
  })[id];
  const t=e.t||0,glint=ELEMENTS[id]?.[3]||'#ffb64f';
  const shape=(c,...p)=>mass(g,c,...p);
  const running=e.mode==='dash'||e.rush?.left>0;
  const gait=Math.sin(t*(running?21:11))*(running?7:3);
  g.save();g.rotate(-angle);
  const size=r/(boss?15:14);
  g.scale(Math.cos(angle)<0?-size:size,size);
  g.translate(-1,-3);g.scale(.89+.11*Math.abs(Math.cos(angle)),1);
  for(const side of [-1,1]){
    const c=side<0?under:fur,step=gait*side;
    shape(c,-12,0,-4,1,[-4,5,-9,8],-12+step,11,-10+step,16,-6+step,18,-12+step,18,-15+step,10,-12,7);
    shape(c,6,0,12,1,10,8,11-step,15,15-step,17,9-step,17,6-step,9,5,7);
    if(side>0)break;
    g.save();g.translate(0,Math.abs(gait)*.25);
    if(!pig&&!hare){
      const v=10+Math.sin(t*5)*3;
      shape(under,-8,-5,[-21,-8,-25,v-4],-31,v+3,[-17,v+2,-9,0]);
      shape(fur,-10,-5,[-20,-7,-24,v-5],-28,v,[-20,v,-12,-3]);
      shape(id==='fox'?'#f6deb0':lit,-25,v-5,-31,v+3,-22,v-2,-24,v-2,-19,v-9);
    }
    if(hare){
      shape(lit,-9,3,-19,-6,-9,-3);
      g.scale(.76,1.08);
    }
    if(pig)g.scale(1,1.24);
    // 胯、腹、肩和颈分开上色，背线压低，前倾时向前探头。
    shape(under,-16,1,[-15,-10,-5,-6],3,-8,10,-12,16,-7,14,4,8,8,1,5,-6,4,-12,8);
    shape(fur,-15,3,[-15,-9,-4,-6],5,-9,12,-11,8,1,1,5,-7,0,-11,4);
    shape(lit,-15,-1,[-13,-8,-6,-6],7,-9,0,-5,-5,-4,-9,-5);
    shape('#0e162750',-10,-4,[0,-1,9,-8],6,1,-4,2,1,0);
    shape(fur,3,4,6,-10,1,-11,11,-14,16,-10,11,4,8,7);
    if(!otter&&!hare)for(let j=0;j<(pig?11:7);j++){
      const x=11-j*(pig?2:2.75),y=-12+j*(pig?.69:.96),h=(boss?7:pig?4:1.4)*(1+Math.sin(j*71)*.35);
      shape(j%3?fur:lit,x+1,y+4,x-3,y-h,x-8,y-h-1,x-3,y+4);
      if(ELEMENTS[id]||boss)shape(glint,x-.8,y+1,x-7,y-h-1,x-4,y+1);
    }
    if(boss){
      shape('#b53321',4,-12,11,-12,16,-2,10,6,12,-1);
      shape('#a32921',8,-8,-7,-13,-24,-11,-35,-16,-23,-9,-5,-10,7,-4);
      shape('#f3ce87',7,-11,10,-10,15,0,13,2);
    }
    g.translate(12,otter?-5:pig?-3:-9+Math.sin(t*5)*.6);
    if(hare)for(let s=0;s<2;s++)leaf(g,s?fur:lit,3,-2,-8+s*8,-15-s*5,3);
    if(!otter&&!hare)shape(under,-3,-2,-4,-10,2,-5,5,-9,5,-2);
    shape(fur,-7,-1,[-1,-9,6,-4],9,0,14,1,12,5,5,6,0,10,1,6,-6,9,-3,4,-8,6);
    shape(lit,-6,-3,-2,-5,-3,-9,1,-5,5,-4,8,-1,13,1,7,1,2,-2);
    shape(under,1,-1,7,-1,9,2,12,4,5,3,2,1,-2,4);
    shape('#dfd6bd',0,5,3,2,7,4,13,4,10,6,5,6,0,10);
    shape('#101724',11,.4,15,1,13,4,11,3);
    shape('#ffd885',3,-1,7,0,4,1);
    if(pig)shape('#fff2c9',8,6,[14,5,13,-3],[16,5,8,8]);
    if(otter)dab(g,-2,-4,2,2,under);
    g.restore();
  }
  g.restore();
}

const FIELD_TONES={
  plain:'#879b78',pine:'#38675d',waste:'#b99168',marsh:'#407b80',shoal:'#7d9794',
  bamboo:'#668566',ember:'#944c40',snow:'#cee2eb',crag:'#897e70',shale:'#76838f',
  thicket:'#4a8061',thunderwood:'#685982',riverbed:'#428d92',rime:'#92bfd3',cinder:'#ab5439'
};
function paintMeadow(g,ch,roll){
  const id=ch.biome,detail=BIOMES[id].detail||id;
  const cold=['snow','shoal'].includes(detail),dry=['ember','waste'].includes(detail);
  const shade=cold?'#1b3a53':dry?'#502d25':'#0f393d';
  const mid=cold?'#689096':dry?'#a56642':'#466851';
  const sun=cold?'#eeffff':dry?'#ffe0a7':'#e8dba1';
  const accent=({thunderwood:'#c9aff6',riverbed:'#82f4ef',rime:'#a4d3ff',cinder:'#ff956a'})[id]||'#b6331c';
  // 大片干湿明暗上再叠碎石、叶丛和纸纹。边缘超出山块以消除接缝。
  for(let i=0;i<86;i++){
    const x=roll()*CHUNK,y=roll()*CHUNK,r=38+roll()*54,c=roll()<.53?shade:sun;
    const wash=g.createRadialGradient(x,y,0,x,y,r);
    wash.addColorStop(0,c+'59');wash.addColorStop(1,c+'00');
    dab(g,x,y,r,r,wash);
    for(let j=0;j<18;j++){
      const u=x+(roll()-.5)*r,v=y+(roll()-.5)*r,w=6+roll()*36;
      mass(g,c+'14',u-w,v+2,u-w*.3,v-roll()*6,u+w,v-4,u+w*.4,v+2,u-w*.61,v+roll()*6);
    }
  }
  for(let i=0;i<95;i++){
    const x=roll()*CHUNK,y=roll()*CHUNK;
    for(let k=0;k<9;k++){
      const u=x+roll()*63-30,v=y+roll()*39-17,s=roll()*4;
      if(i%5){
        dab(g,u+s,v+s,s*2,s,shade+'66',.18);
        mass(g,shade+'ab',u-s,v,u,v-s,u+s*2,v,u+s,v+s,u-s*1.1,v+s*.6);
        mass(g,sun+'b9',u-s,v,u,v-s,u+s*2,v,u,v+s*.13);
      }else leaf(g,accent+'d5',u,v,roll()*11-9,roll()*9-5,1+roll()*3);
    }
  }
  for(let i=0;i<63;i++){
    const x=roll()*CHUNK,y=roll()*CHUNK;
    for(let j=0;j<4;j++){
      const u=x+roll()*41,v=y+roll()*25,s=.28+roll()*.96;
      dab(g,u+6*s,v+4*s,12*s,3*s,shade+'66',.27);
      for(let k=0;k<7;k++){
        const dx=(roll()*19-13)*s,h=(4+roll()*16)*s;
        leaf(g,k===2||k===6?sun+'bb':k%3?shade+'c6':mid,u+roll()*9-4,v,dx,-h,(1+roll()*2)*s);
        if(k===2&&i%6===0)leaf(g,sun,u+dx,v-h,dx*.5,-9*s,2*s);
      }
    }
  }
}
// 不规则针叶树冠，短小的斑驳亮面朝上；分枝和缺口由树本身的种子决定。
function canopy(x,y,r,pine,ice,seed){
  const low=ice?'#27434e':pine?'#0c2931':'#1d3a34',mid=ice?'#709098':pine?'#235048':'#365b42';
  const hi=ice?'#ddecdf':pine?'#638278':'#748d59';
  const hash=i=>h32(i,23,51,Math.floor(seed*1e7));
  if(pine){
    inkShape('#392a28',x-r*.34,y+r*.54,x-r*.13,y-r*.22,x-r*.03,y-r*3.7,x+r*.11,y-r*1.4,x+r*.22,y+r*.54);
    inkShape('#977454',x-r*.26,y+r*.47,x-r*.1,y-r*.52,x-r*.06,y+r*.31);
  }
  const layers=pine?9:3;
  for(let i=0;i<layers;i++){
    const v=y-r*(.16+i*(pine?.42:.29)),span=r*(pine?1.49-i*.143:1.13-i*.21);
    for(const side of [-1,1]){
      const w=span*(.72+.33*hash(i*side+2));
      const u=x+side*w,b=v+(pine?.35:.15)*w;
      mass(ctx,low,x,v-r*.74,u,b,u-side*w*.25,b-.5,u+side*.08*w,b+6,x+side*2,b-1,x-side*4,v+3);
      for(let j=0;j<10;j++){
        const d=hash(i*30+side*j),ax=x+d*side*w,ay=v+d*(b-v)-r*hash(j+i)*.28;
        const dx=side*(.17+hash(i+j)*.39)*span;
        mass(ctx,mid,ax,ay-7,[ax+dx*.4,ay+2,ax+dx,ay-2],ax+dx*.52,ay+3,ax,ay+3,ax-side*6,ay-1);
        leaf(ctx,hi,ax,ay-2,dx,-2-hash(i-j)*5,1.5+hash(j)*3);
      }
    }
  }
}
