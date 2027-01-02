// 用墙体的实际轮廓计算视线。狭窄门缝不能用寻路网格近似，否则能走到的地方会突然变黑。
function blocksSight(w){
  return !w.dead&&!w.window&&(w.solidSeal||w.ridge||!w.k||w.k==='cavewall'||w.k==='ruinwall'||w.k==='cliff'||w.k==='iceblk');
}
function trueSight(){
  return !!G.mods?.wallSight||G.visionUntil>G.t||G.power?.id==='horus';
}
function clearSight(x,y,u,v){
  const dx=u-x,dy=v-y,len2=dx*dx+dy*dy;
  if(!len2)return true;
  const lowX=Math.min(x,u),highX=Math.max(x,u),lowY=Math.min(y,v),highY=Math.max(y,v);
  const steps=rockGrid?Math.ceil(Math.sqrt(len2)/150):1;
  for(let i=0;i<steps;i++){
    const t=(i+.5)/steps;
    for(const w of localSolids(x+dx*t,y+dy*t,0)){
      if(!blocksSight(w))continue;
      if(w.shape==='c'){
        const a=w.x-x,b=w.y-y;
        const f=clamp((a*dx+b*dy)/len2,0,1);
        if((a-f*dx)**2+(b-f*dy)**2<w.r*w.r)return false;
      }else{
        if(w.x>=highX||w.x+w.w<=lowX||w.y>=highY||w.y+w.h<=lowY)continue;
        const a=dx?(w.x-x)/dx:-Infinity,b=dx?(w.x+w.w-x)/dx:Infinity;
        const c=dy?(w.y-y)/dy:-Infinity,d=dy?(w.y+w.h-y)/dy:Infinity;
        if(Math.max(0,Math.min(a,b),Math.min(c,d))<Math.min(1,Math.max(a,b),Math.max(c,d)))return false;
      }
    }
  }
  return true;
}
function canSee(x,y){return trueSight()||clearSight(P.x,P.y,x,y)}

// 将每面墙在玩家视角中的两条切线延伸到屏外。所有扇形按同一方向一次填充，重叠不会加深。
function drawBlindSpots(){
  if(trueSight())return;
  const far=hyp(W,H)*2.2;
  ctx.save();ctx.translate(P.x,P.y-groundZ(P.x,P.y));ctx.beginPath();
  for(const w of solids){
    if(!blocksSight(w))continue;
    const x=w.x-P.x,y=w.y-P.y;
    let ax,ay,bx,by;
    if(w.shape==='c'){
      const d=x*x+y*y;
      if(d<=w.r*w.r||d>far*far*.4)continue;
      const h=1-w.r*w.r/d,t=w.r*Math.sqrt(h/d);
      ax=h*x+t*y;ay=h*y-t*x;bx=h*x-t*y;by=h*y+t*x;
    }else{
      const u=x+w.w,v=y+w.h;
      if(x>W||u<-W||y>H||v<-H)continue;
      // 先取近边的两个切角，斜视时使用对角。
      if(x>=0){ax=y>0?u:x;ay=y;bx=v<0?u:x;by=v}
      else if(u<=0){ax=v<0?x:u;ay=v;bx=y>0?x:u;by=y}
      else if(y>=0){ax=u;ay=y;bx=x;by=y}
      else if(v<=0){ax=x;ay=v;bx=u;by=v}
      else continue;
    }
    const a=far/Math.max(.01,hyp(ax,ay)),b=far/Math.max(.01,hyp(bx,by));
    ctx.moveTo(ax,ay);ctx.lineTo(ax*a,ay*a);
    // 长墙紧贴玩家时，两端连线可能落在屏内，补一个远处的中点。
    const mx=ax*a+bx*b,my=ay*a+by*b,m=far/Math.max(.01,hyp(mx,my));
    ctx.lineTo(mx*m,my*m);ctx.lineTo(bx*b,by*b);ctx.lineTo(bx,by);ctx.closePath();
  }
  ctx.fillStyle='#08111efb';ctx.fill();ctx.restore();
}
