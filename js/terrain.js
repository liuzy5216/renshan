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

// 正交投影的三角网格。高度用世界单位，行走、光照、瞄准共用同一组三角形。
const MESH_STEP=24, MESH_SIDE=CHUNK/MESH_STEP, MESH_STRIDE=MESH_SIDE+1;
function makeRelief(c){
  const {cx,cy}=c, ox=cx*CHUNK,oy=cy*CHUNK;
  const r=i=>crand(cx,cy,3100+i);
  const camp=!cx&&!cy&&realmId==='surface';
  const mx=camp?560:245+225*r(1),my=camp?205:255+190*r(2);
  const scale=camp?112:112+94*r(3), angle=.52+2*r(4);
  const phase=r(5)*TAU,aspect=.85+.55*r(6),skew=.26*Math.cos(phase), height=camp?48:46+r(7)*40;
  // 内部顶点做有界扰动，避免规则田字格。边界保持共点，每个三角形的朝向不变。
  const mesh=new Float32Array(MESH_STRIDE*MESH_STRIDE);
  const X=c.xGrid=new Float32Array(mesh.length),Y=c.yGrid=new Float32Array(mesh.length);
  for(let j=0;j<=MESH_SIDE;j++)for(let i=0;i<=MESH_SIDE;i++){
    const k=j*MESH_STRIDE+i,spread=(i&&j&&i<MESH_SIDE&&j<MESH_SIDE)?MESH_STEP*.46:0;
    const u=X[k]=i*MESH_STEP+spread*(r(100+k*2)-.5),v=Y[k]=j*MESH_STEP+spread*(r(101+k*2)-.5);
    const x=ox+u,y=oy+v;
    const dx=u-mx,dy=v-my,a=Math.atan2(dy,dx);
    const d=hyp(dx+dy*skew,dy*aspect)/scale+
      .14*Math.sin(a*3+phase)+.08*Math.cos(a*5-phase);
    const ramp=Math.max(0,Math.cos(a-angle))**6;
    const edge=clamp(Math.min(u,v,CHUNK-u,CHUNK-v)/85,0,1);
    const folds=9+4*Math.sin(x*.018+y*.012)+3*Math.sin(y*.042-x*.009);
    let h=folds+height*clamp((1-d+.33*ramp)/(.15+.87*ramp),0,1);
    if(c.ruinRect||c.altar||c.pool)h=folds;
    if(c.dense)h=folds+(h-folds)*.47;
    if(c.pool&&hyp(x-c.pool.x,y-c.pool.y)<c.pool.r+32)h=0;
    if(c.ruinRect&&ptInRect(x,y,c.ruinRect,30))h=0;
    if(camp)h*=clamp((hyp(u-360,v-360)-162)/64,0,1);
    if(c.passages.some(p=>hyp(x-p.x,y-p.y)<84))h=0;
    // 云隙到岸边连续过渡。小浮岛上不生成会挡住落脚路线的陡坡。
    if(realmId==='sky'&&!G.annex){
      const margin=skyMargin(x,y);
      h=Math.min(h,Math.max(0,margin-18)*.28);
    }
    mesh[j*MESH_STRIDE+i]=h*edge;
  }
  return c.mesh=mesh;
}
function groundZ(x,y){
  const cx=Math.floor(x/CHUNK),cy=Math.floor(y/CHUNK);
  const c=chunks[cx+','+cy];
  if(!c)return 0;
  const m=c.mesh||makeRelief(c),X=c.xGrid,Y=c.yGrid;
  const u=x-cx*CHUNK,v=y-cy*CHUNK,n=MESH_STRIDE;
  // 只考察可能包含落点的相邻面，插值与绘制使用同一组网格顶点。
  const i0=Math.max(0,Math.floor(u/MESH_STEP-.23)),i1=Math.min(MESH_SIDE-1,Math.floor(u/MESH_STEP+.23));
  const j0=Math.max(0,Math.floor(v/MESH_STEP-.23)),j1=Math.min(MESH_SIDE-1,Math.floor(v/MESH_STEP+.23));
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
    const k=j*n+i;
    for(let side=0;side<2;side++){
      const p=side?k+n+1:k,q=side?k+n:k+1,s=side?k+1:k+n;
      const ax=X[q]-X[p],ay=Y[q]-Y[p],bx=X[s]-X[p],by=Y[s]-Y[p];
      const du=u-X[p],dv=v-Y[p],det=ax*by-ay*bx;
      const a=(du*by-dv*bx)/det,b=(dv*ax-du*ay)/det;
      if(a>=-1e-6&&b>=-1e-6&&a+b<=1.000001)return m[p]+a*(m[q]-m[p])+b*(m[s]-m[p]);
    }
  }
  return 0;
}
function walkSlope(o,dx,dy,rad){
  const x=o.x,y=o.y,h=groundZ(x,y);
  const can=(u,v)=>groundZ(x+u,y+v)-h<=hyp(u,v)*.68+.001;
  if(can(dx,dy)){o.x+=dx;o.y+=dy}
  else{
    if(dx&&can(dx,0))o.x+=dx;
    else if(dy&&can(0,dy))o.y+=dy;
    if(o===P&&G.t>(G.cliffTip||0)){G.cliffTip=G.t+4;toast('崖壁太陡 · 绕到浅色缓坡')}
  }
  resolveWalls(o,rad);
}
const LAND_PAINT={
 surface:['#47635e','#c8dfb9','#415561'],cave:['#2d445b','#82ddcb','#283144'],
 sky:['#6597ab','#e5f3de','#526683'],ash:['#733530','#eeb57b','#3a2835'],tide:['#266475','#92dcca','#18374e']
};
function paintRelief(g,c){
  const m=c.mesh||makeRelief(c),n=MESH_STRIDE;
  const [base,lit,rock]=LAND_PAINT[realmId];
  const X=c.xGrid,Y=c.yGrid;
  function face(p,q,s){
    const ax=X[q]-X[p],ay=Y[q]-Y[p],bx=X[s]-X[p],by=Y[s]-Y[p];
    const a=m[q]-m[p],b=m[s]-m[p],det=ax*by-ay*bx;
    const dx=(a*by-b*ay)/det,dy=(b*ax-a*bx)/det;
    const normal=(.75+.45*dx-.57*dy)/Math.sqrt(dx*dx+dy*dy+1);
    const cliff=hyp(dx,dy)>.68;
    const shade=cliff?(normal>.54?base:rock):normal>.72?lit:base;
    g.beginPath();g.moveTo(X[p],Y[p]-m[p]);g.lineTo(X[q],Y[q]-m[q]);g.lineTo(X[s],Y[s]-m[s]);g.closePath();
    g.globalAlpha=cliff?.91:clamp(Math.abs(normal-.72)*.58+(m[p]+m[q]+m[s])*.0012,.012,.48);
    g.fillStyle=shade;g.fill();
    if(cliff){
      g.strokeStyle=shade;g.lineWidth=1;g.stroke();
      // 只在坡顶侧以短笔勾边，不描出网格。
      if(m[p]>m[s]+12&&Math.abs(a)<12){
        g.beginPath();g.moveTo(X[p],Y[p]-m[p]);g.lineTo(X[q],Y[q]-m[q]);
        g.strokeStyle=lit;g.globalAlpha=.6;g.lineWidth=2;g.stroke();
      }
    }
  }
  g.save();
  for(let j=0;j<MESH_SIDE;j++)for(let i=0;i<MESH_SIDE;i++){
    const k=j*n+i;
    face(k,k+1,k+n);
    face(k+n+1,k+n,k+1);
  }
  g.restore();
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
