// 行走、建造和射弹共用平面。山脊借用已有山石的碰撞范围和存档下标，不额外占路。
const PITCH=.62, ATTACK_HEIGHT=18;
const ridgeKinds=new Set(['mound','cliff','shards','boulder','basalt','mudrock','reef']);
function markRidge(chunk){
  const {cx,cy}=chunk;
  if((cx===0&&cy===0)||crand(cx,cy,1062)>=.4)return;
  const rocks=chunk.walls.filter(w=>ridgeKinds.has(w.k));
  if(rocks.length)rocks[Math.floor(crand(cx,cy,1063)*rocks.length)].ridge=true;
}

// 矮岭的石脚沿原有碰撞轮廓铺开，上沿的折线和两侧明暗提示障碍范围。
function drawRidge(w){
  const b=obBox(w), n=Math.max(3,Math.round(b.w/25));
  const warm=realmId==='ash', edge=warm?'#dc9670':'#b5cbca';
  ctx.translate(b.x,b.y);
  const height=32+sj(w,13)*16;
  function crest(t){
    return -height*(.32+.68*Math.sin(t*Math.PI))+(sj(w,20+Math.round(t*n))-.5)*13;
  }
  for(let j=0;j<n;j++){
    const x=j*b.w/n,r=(j+1)*b.w/n,u=crest(j/n),v=crest((j+1)/n);
    const y=b.h-4-sj(w,30+j)*5;
    inkShape(warm?'#471f26':'#152e38',x,u,r,v,r,b.h,x,b.h);
    inkShape(j%2?'#3a535a':'#2c454f',x,u,r,v,r-3,y-8,x+3,y);
    inkShape(warm?'#9e5040':'#678485',x,u,r,v,r-4,v+b.h*.52,x+4,u+b.h*.62);
    inkShape(edge,x,u,r,v,r-4,v+4,x+3,u+3);
    inkShape('#192931aa',x+5,u+b.h*.64,r-6,v+b.h*.52,x+7,y);
  }
}

// 只有遗迹北侧的宝台有高度。浅色石阶是坡道，横向跨越陡边时保留落差。
function ruinTerraces(c,r){
  const R=c.ruinRect,s=c.chest.seal;
  if(s.boss||s.lock==='千扉宫')return [];
  const count=s.lock==='入地宫'?3:1,pitch=(R.w-40)/count;
  return Array.from({length:count},(_,i)=>{
    const x=R.x+20+i*pitch,top=R.y+20,lip=R.y+R.h*.29;
    const toe=R.y+R.h*(count===3?.51:.402);
    const center=x+pitch*(r(11851+i)<.5?.29:.71);
    const width=Math.min(82,pitch*.37);
    return {x,top,lip,toe,w:pitch,z:Math.min(32,(toe-lip)*.46),left:center-width/2,right:center+width/2};
  });
}
function groundSpeed(p){
  return REGIONS[biomeAt(p.x,p.y)]?.ore ? .9 : 1;
}
function groundZ(x,y){
  const terraces=chunks[Math.floor(x/CHUNK)+','+Math.floor(y/CHUNK)]?.terraces;
  if(!terraces)return 0;
  for(const a of terraces){
    if(y<a.top||y>=a.toe||x<a.x||x>a.x+a.w)continue;
    if(y<=a.lip)return a.z;
    if(x>=a.left&&x<=a.right)return a.z*(a.toe-y)/(a.toe-a.lip);
  }
  return 0;
}
function drawTerraces(c){
  for(const a of c.terraces||[]){
    const {x,w,top,lip,toe,z,left,right}=a;
    ctx.fillStyle='#1b3039';ctx.fillRect(x,lip-z,w,z);
    ctx.fillStyle='#596b68';ctx.fillRect(x,top-z,w,lip-top);
    ctx.fillStyle='#c1b990';ctx.fillRect(x,lip-z,w,3);
    for(let u=x;u<x+w-8;u+=32){
      ctx.fillStyle='#2f4949';ctx.fillRect(u,lip-z+5,Math.min(29,x+w-u),z-8);
      ctx.fillStyle='#94aba433';ctx.fillRect(u,top-z,2,lip-top);
    }
    ctx.fillStyle='#b4a486';ctx.fillRect(left,lip-z,right-left,toe-lip+z);
    for(let i=0;i<7;i++){
      const y=lip-z+i*(toe-lip+z)/7;
      ctx.fillStyle='#736956';ctx.fillRect(left+4,y,right-left-8,3);
      ctx.fillStyle='#f8dfad';ctx.fillRect(left+4,y+3,right-left-8,2);
    }
    for(const u of [left,right]){
      ctx.fillStyle='#4a4438';ctx.fillRect(u-3,lip-z,6,toe-lip+z);
      ctx.fillStyle='#eed39c';ctx.fillRect(u-2,lip-z,4,toe-lip+z);
    }
  }
}
function walkSlope(o,dx,dy,rad){
  const x=o.x,y=o.y,h=groundZ(x,y);
  const can=(u,v)=>groundZ(x+u,y+v)-h<=hyp(u,v)*.68+.001;
  if(can(dx,dy)){o.x+=dx;o.y+=dy}
  else{
    if(dx&&can(dx,0))o.x+=dx;
    else if(dy&&can(0,dy))o.y+=dy;
  }
  resolveWalls(o,rad);
}
function mapWash(x,y,r,b){
  const [a,d,e]=b.tint,gradient=ctx.createRadialGradient(x,y,0,x,y,r);
  gradient.addColorStop(0,'rgba('+[a,d,e,.48].join(',')+')');
  gradient.addColorStop(1,'rgba('+[a,d,e,0].join(',')+')');
  ctx.fillStyle=gradient;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();
}
// 山崖与地下岩脊沿原来可开凿的岩臂连续分布，每簇独立倾斜，留出天然缺口。
function drawOutcrop(w){
  if(w.shape==='c')w={...w,...obBox(w)};
  const tall=w.h>w.w,span=tall?w.h:w.w,thick=tall?w.w:w.h;
  const count=Math.ceil(span/32),cave=w.k==='cavewall',soil=w.k==='mound';
  const [shadow,face,sun]=soil?['#354137','#677050','#a7ad75']:cave?['#142738','#354e61','#759395']:['#203642','#495f62','#93a8a1'];
  for(let i=0;i<count;i++){
    const along=(i+.5)*span/count,across=thick*(.34+.27*sj(w,21+i));
    const x=w.x+(tall?across:along),y=w.y+(tall?along:across);
    const rx=(tall?thick:span/count)*(.53+sj(w,41+i)*.2),ry=(tall?span/count:thick)*.54;
    const h=(soil?25:cave?87:54)*(.56+sj(w,71+i)*.69);
    const peak=(sj(w,1+i)-.58)*rx;
    ctx.save();ctx.translate(x,y);
    inkOval(0,3,rx,ry,shadow);
    inkShape(shadow,-rx,0,-rx*.77,-h*.67,peak,-h,rx*.8,-h*.72,rx,0,rx*.6,ry*.85,0,ry,-rx*.8,ry*.52);
    inkShape(face,-rx,0,-rx*.77,-h*.67,peak,-h,peak+rx*.31,-h*.6,-rx*.2,ry*.76,-rx*.84,ry*.4);
    inkShape(sun,-rx*.77,-h*.67,peak,-h,rx*.8,-h*.72,peak,-h*.78,-rx*.71,-h*.44);
    inkShape(face,rx*.24,ry*.55,rx*.66,-h*.68,rx*.87,-h*.12);
    if(cave&&sj(w,i+52)>.59){
      inkShape('#40adb2',-8,0,2,-40,7,-21,2,6);
      inkShape('#a2f5df',-6,-2,2,-40,0,-14);
    }
    ctx.restore();
  }
}

// 岩帽相接，迎光面以青灰断层画出。暗面沿开凿边缘露出晶簇。
function drawStrata(w){
  const r=w.r,h=r*(.53+.44*w.seed);
  ctx.translate(w.x,w.y);
  if(!w.cap){
    w.cap=Array.from({length:10},(_,i)=>{
      const a=i*TAU/10+w.seed*.53,d=r*(1.01+.094*sj(w,i+50));
      return [Math.cos(a)*d,Math.sin(a)*d];
    });
  }
  const rim=w.cap;
  realmPoly(rim,'#0d1a29');
  for(let i=0;i<10;i++){
    const a=rim[i],b=rim[(i+1)%10];
    if(a[0]<b[0])continue;
    const v=sj(w,98+i);
    realmPoly([a,b,[b[0],b[1]-h],[a[0],a[1]-h]],v>.6?'#264152':v>.25?'#304d5c':'#193246');
    inkShape('#516974',a[0],a[1]-h,b[0],b[1]-h,b[0],b[1]-h*.83,a[0],a[1]-h*.7);
    if(v>.8)inkShape('#73e3d1',a[0],a[1]-4,a[0]-6,a[1]-10,a[0]-4,a[1]-27,a[0]+3,a[1]-13);
  }
  ctx.translate(0,-h);
  realmPoly(rim,w.maxHp===6?'#423955':w.maxHp===4?'#214753':'#112636');
  if(w.maxHp>2){
    const color=w.maxHp===6?'#cea9ed':'#89ced7';
    inkShape(color,-r*.6,0,-r*.12,-r*.32,r*.44,-r*.21,-r*.14,-r*.17);
  }
  if(w.vein&&!w.vein.dead&&(w.chip==null||w.chip===0)){
    const color={shui:'#77e0ff',tong:'#ef9c62',tie:'#acc3cd',jin:'#ffd366',yin:'#f3f2eb',han:'#79bcff',yu:'#71dfbf'}[w.vein.type];
    for(let i=-1;i<=1;i++){
      const x=i*r*.22,y=Math.abs(i)*r*.13;
      inkShape(color,x-r*.08,y,x,y-r*.22,x+r*.1,y-r*.07,x,y+r*.06);
    }
  }
  if(w.hp<w.maxHp){
    ctx.strokeStyle='#ffda98';ctx.lineWidth=2;
    ctx.beginPath();ctx.arc(0,0,r*.68,-Math.PI/2,TAU*w.hp/w.maxHp-Math.PI/2);ctx.stroke();
  }
  for(let i=0;i<10;i++){
    const a=rim[i],b=rim[(i+1)%10];
    if(a[0]>b[0]){
      inkShape('#425f6b',a[0],a[1],b[0],b[1],b[0]*.8,b[1]*.77,a[0]*.92,a[1]*.92);
      inkShape('#627d80',a[0],a[1],b[0],b[1],a[0]*.96,a[1]*.94);
    }
  }
  if(w.seed>.45){
    ctx.rotate(w.seed*14);
    const f=sj(w,43);
    inkShape('#091c29',-r*.63,-r*.45,-r*f,-r*.49,r*.28,-r*.3,r*.54,r*f,r*.12,-r*.19,-r*.13,r*.24);
    inkShape('#223e4a',r*.12,-r*.19,r*.54,r*f,r*.32,r*.6*f);
  }
}
