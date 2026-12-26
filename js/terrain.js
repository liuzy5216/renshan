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
