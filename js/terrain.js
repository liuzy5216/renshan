// 世界坐标上每 60 步一处测高点。每格两块三角面，行走、落点和地面着色共用这些面。
const RIDGE_STEP=60, RIDGE_MAX=144;
const heightRows=new Map();
let heightSeed, heightRealm, ridgePhase;

function rawSummit(i,j){
  // 山门所在的高台。南面中间缓降成石阶，两翼是更陡的石岸。
  if(realmId==='surface'&&Math.abs(i-6)<=5&&j>=-1&&j<=11){
    const u=Math.abs(i-6);
    const side=[112,112,112,104,36,12][u];
    const front=u<=1?[112,112,64,16,16,12]:[112,112,104,22,14,12];
    return Math.min(side,j>=6?front[j-6]:Math.min(112,64+j*22));
  }
  // 岛屿、岩洞在栈桥和通道边缘收回到零，保证桥面与陆地相接。
  const shore=realmId==='sky'||realmId==='cave';
  const inland=shore?Math.min(Math.abs(i-Math.round(i/12)*12),Math.abs(j-Math.round(j/12)*12)):12;
  const p=ridgePhase;
  const ridge=67+40*Math.sin(.52*i+.29*j+p)+36*Math.cos(.41*j-.34*i+p*.81)
             +22*Math.sin(.85*i-.63*j+p*.5)+16*crand(i,j,1063);
  const terraced=24*Math.round(ridge/24);
  return clamp(terraced,0,Math.min(RIDGE_MAX,Math.max(0,inland-1)*32));
}

function summit(i,j){
  if(heightSeed!==SEED||heightRealm!==realmId){
    heightRows.clear();
    heightSeed=SEED; heightRealm=realmId;
    ridgePhase=crand(0,0,1062)*TAU;
  }
  let row=heightRows.get(j);
  if(!row){
    if(heightRows.size>=128) heightRows.delete(heightRows.keys().next().value);
    heightRows.set(j,row=new Map());
  }
  let h=row.get(i);
  if(h!==undefined)return h;
  h=rawSummit(i,j);
  // 远侧山坡至多每 60 步升高 24。视线与地面相交一次，鼠标选点不会穿山。
  for(let n=1;n*24<h;n++)h=Math.min(h,rawSummit(i,j-n)+24*n);
  if(row.size>=192)row.delete(row.keys().next().value);
  row.set(i,h);
  return h;
}

function terrainZ(x,y){
  const sx=x/RIDGE_STEP, sy=y/RIDGE_STEP;
  const i=Math.floor(sx),j=Math.floor(sy),u=sx-i,v=sy-j;
  if(u+v<=1)return (1-u-v)*summit(i,j)+u*summit(i+1,j)+v*summit(i,j+1);
  return (u+v-1)*summit(i+1,j+1)+(1-u)*summit(i,j+1)+(1-v)*summit(i+1,j);
}
function gradeSpeed(x,y,dx,dy){
  if(!dx&&!dy)return 1;
  const rise=(terrainZ(x+dx*14,y+dy*14)-terrainZ(x,y))/14;
  return clamp(1-rise*(rise>0?.78:.36),.55,1.24);
}
function steepSite(x,y,r){
  const corners=[terrainZ(x-r,y-r),terrainZ(x+r,y-r),terrainZ(x+r,y+r),terrainZ(x-r,y+r),terrainZ(x,y)];
  return Math.max(...corners)-Math.min(...corners)>Math.max(14,r*.85);
}
function groundY(x,y){return y-terrainZ(x,y)/PITCH}
function groundShift(x,y){ctx.translate(0,-terrainZ(x,y)/PITCH)}
