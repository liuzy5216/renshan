// 行囊和地面共用同一张小画。只在第一次遇到物品时落笔，之后直接贴图。
const iconCache=new Map();
function itemPicture(id){
  if(iconCache.has(id))return iconCache.get(id);
  const it=ITEMS[id]||{name:'本命刀',wtype:'blade'},tile=document.createElement('canvas');
  tile.width=tile.height=88;
  const g=tile.getContext('2d');
  g.save();g.translate(44,44);g.scale(2,2);g.lineWidth=1.45;g.lineJoin='round';g.lineCap='round';
  const ink='#1a2b34',ivory='#fff0c8',gold='#e7b05c',red='#bb4635';
  let seed=0;
  for(const ch of id)seed=(seed*31+ch.charCodeAt(0))>>>0;
  const c=it.tint||COMPANIONS[id]?.[4]||['#86b8ae','#b692ce','#de8360','#efc775','#758eab','#79b091','#c15646'][seed%7];
  function shape(fill,...p){
    g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
    g.closePath();g.fillStyle=fill;g.fill();g.strokeStyle=ink;g.stroke();
  }
  function dot(x,y,r,color){
    g.fillStyle=color;g.strokeStyle=ink;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();g.stroke();
  }
  function line(color,w,...p){
    g.strokeStyle=color;g.lineWidth=w;g.beginPath();
    for(let j=0;j<p.length;j+=2)g.lineTo(p[j],p[j+1]);g.stroke();g.lineWidth=1.45;
  }
  const source=it.soulId||it.source;
  if(id==='meteorite'){
    shape('#542a41',-17,7,-11,-10,1,-17,15,-8,17,8,4,16,-12,13);
    shape('#fc6036',-12,5,-6,-8,0,-13,9,-4,7,8,1,12);
    shape('#ffdf73',-7,4,0,-9,4,1,0,9);
    shape('#fff5b4',8,-10,14,-19,13,-10,19,-9,12,-6,10,0);
  }else if(source){
    const boss=BOSSDEF[source],r=boss?.r||ETYPES[source]?.r||16;
    if(it.soulId){dot(0,0,19,ink);dot(0,0,17,'#88d4be')}
    else shape('#e9d5a6',-14,-14,11,-17,17,3,1,19,-16,8);
    g.save();g.scale(10/r,10/r);
    drawMonster({x:0,y:0,type:boss?'boss':source,bk:boss?source:null,r,face:-.46,t:2.3,appear:1,mode:'walk',seed:.65},g);
    g.restore();
    if(it.soulId)shape(ivory,8,-13,11,-20,14,-13,19,-10,12,-9,9,-3);
    else line(red,2,-8,10,0,15,7,10);
  }else if(NODEDEF[id]?.plant){
    line('#44845c',3,-4,18,1,-7);
    shape('#78b97b',-3,12,-16,3,-9,1,0,7);
    shape('#9cc968',0,5,9,-1,16,-1,10,7);
    const petals=4+seed%4;
    for(let i=0;i<petals;i++){
      g.save();g.translate(1,-7);g.rotate(i*TAU/petals);
      shape(c,0,0,-4,-7,0,-13,4,-7);g.restore();
    }
    dot(1,-7,4,ivory);
  }else if(it.omen){
    dot(0,0,18,ink);dot(0,0,15,c);
    for(let i=0;i<4;i++){g.rotate(Math.PI/2);shape(gold,-3,-12,0,-20,3,-12)}
    if(id==='beastcall')shape(ivory,-12,-8,-4,-4,0,-8,5,-4,12,-8,8,5,0,11,-8,5);
    else {dot(0,0,10,ink);dot(0,0,6,ivory)}
  }else if(it.wtype||it.slot==='blade'){
    const t=it.wtype||'blade';
    if(t==='tome'){
      if(GROUND_ARTS[id]){
        shape(ink,-15,-11,9,-16,17,11,-9,17);shape(GROUND_ARTS[id].color,-13,-10,8,-14,14,10,-8,15);
        line(ivory,2,-10,-8,-5,12);
        if(id==='springbook'){
          line(ink,3,-4,0,7,0);line(ink,3,1,-5,1,5);
        }else if(id==='sandbook')for(let j=-1;j<=1;j++)line(ink,2,-4+j,-j*4,7-j,-j*4-2);
        else shape('#a42b21',-3,4,3,-10,5,-2,9,0,6,6,1,8);
      }else{
      shape(ink,-16,-11,10,-17,16,10,-9,17);shape(ivory,-16,-11,7,-18,9,-12,-12,-6);
      shape(c,-14,-8,10,-14,15,9,-8,16);line(gold,2,-10,-9,-4,14);
      shape(ivory,0,-6,8,-1,4,8,-3,2);line(ink,1,4,-3,1,4);}
    }else{
      g.rotate(-.79);line(ink,6,-20,0,13,0);line('#ae6540',3,-19,0,13,0);
      if(t==='bow'){
        shape(c,2,-18,11,-10,13,0,10,11,2,18,7,0);
        if(id==='reedbow')for(const y of [-10,0,10])shape(red,7,y-3,14,y,7,y+3);
        line(ink,1,2,-17,-12,0,2,17);line(ivory,1,-13,0,19,0);shape(red,12,-4,20,0,12,4);
      }else if(t==='pick')shape('#a6c9cb',0,-18,14,-6,15,7,1,18,8,4,8,-6);
      else if(t==='hammer')shape(c,3,-12,17,-14,20,9,5,12);
      else if(t==='axe'||t==='glaive')shape(c,-3,-9,5,-16,19,-15,15,0,21,5,0,9,6,1);
      else if(t==='blink'){dot(11,0,9,gold);dot(11,0,6,'#9b7cc5')}
      else{
        const w=t==='spear'?6:3+seed%4;
        shape(c,-6,-w,14,-w,23,0,12,w,-6,w);line(ivory,1.5,-3,-w+1,16,-w+2);
        line(ink,4,-7,-9,-7,9);line(gold,1.6,-7,-8,-7,8);
      }
      dot(-10,0,2.5,c);
    }
  }else if(['botcall','birdcall','mothcall','magpiecall','sparkcall'].includes(id)){
    for(const s of [-1,1]){
      shape(c,s*4,-5,s*20,-15,s*16,1,s*6,6);
      line(ivory,2,s*8,-2,s*14,-7);
    }
    dot(0,1,10,ink);dot(0,-1,8,c);
    if(id==='botcall'){dot(0,0,6,ink);dot(0,0,3,'#74eef0')}
    else{shape(gold,-4,2,4,2,0,10);dot(-4,-2,1,ink);dot(4,-2,1,ink)}
  }else if(it.slot==='pet'){
    if(isMount(id)){line(gold,3,-9,-6,-15,-17,-10,-13,-7,-18);line(gold,3,9,-6,15,-17,10,-13,7,-18)}
    shape(c,-14,-14,-5,-8,6,-8,14,-14,13,6,0,16,-13,6);
    for(const s of [-1,1])dot(s*6,0,2,ink);shape(ivory,-6,6,6,6,0,12);
  }else if(it.slot==='armor'){
    shape(c,-8,-16,0,-10,8,-16,19,-5,13,2,10,0,13,15,-12,15,-10,0,-14,2,-19,-5);
    line(gold,2,-8,-15,0,3,9,-15);line(ink,4,-10,6,10,6);
  }else if(id==='cog'||id==='precision'){
    const n=id==='cog'?8:12;
    for(let i=0;i<n;i++){g.rotate(TAU/n);shape(gold,-4,-11,-3,-18,3,-18,4,-11)}
    dot(0,0,14,gold);dot(0,0,9,ink);dot(0,0,5,id==='cog'?ivory:'#76dbdf');
  }else if(id==='catcher'||id==='relic_bell'){
    dot(0,-13,5,gold);dot(0,-13,2,ink);
    shape(gold,-16,8,-11,0,-9,-9,0,-12,9,-9,12,2,16,9);
    line(ivory,2,-8,0,-6,-6,-1,-8);dot(0,12,4,red);line(ink,3,-14,7,14,7);
  }else if(it.slot==='grip'||it.slot==='guard'){
    g.rotate(-.55);
    shape(c,-10,-14,10,-14,7,14,-8,14);line(gold,3,-10,-11,10,-11);line(gold,3,-9,11,9,11);
    for(const y of [-8,-3,2])line(ink,2,-8,y,8,y+5);
  }else if(it.owner||it.find){
    line(red,3,-9,-19,0,-10,9,-19);line(red,3,-4,18,0,10,4,19);
    dot(0,-12,3,gold);
    if(it.parts){
      for(const side of [-1,1]){
        shape(gold,side*9,-8,side*20,-13,side*17,6,side*8,12);
        dot(side*15,-4,3,ITEMS[it.parts[side>0?1:0]].tint||ivory);
      }
      dot(0,1,14,gold);
    }else if(it.owner)shape(gold,-14,-9,14,-9,14,10,0,15,-14,10);
    else dot(0,1,14,gold);
    dot(0,1,11,c);
    g.fillStyle=ink;g.font='bold 14px serif';g.textAlign='center';g.fillText(it.ch,0,6);
  }else if(it.slot){
    const n=5+(seed%4);
    line(ink,2,-7,-16,0,-9,7,-16);dot(0,-13,4,gold);
    const points=[];
    for(let i=0;i<2*n;i++){const a=i*Math.PI/n,r=i%2?10:16;points.push(r*Math.sin(a),r*Math.cos(a)+2)}
    shape(c,...points);dot(0,2,8,gold);dot(0,2,5,c);line(ivory,1.5,-2,0,0,-1);
  }else if(id==='bomb'){
    dot(-2,3,14,'#42515a');shape(gold,-3,-11,3,-16,8,-13,6,-8);
    line(red,2,5,-14,12,-19,14,-16);dot(14,-16,3,gold);line(ivory,2,-12,2,-9,-4);
  }else if(id==='mu'||id==='plank'){
    for(const y of [-6,4]){shape('#ad7545',-17,y,8,y-9,16,y,-10,y+12);dot(-11,y+6,6,'#e4ba7c');dot(-11,y+6,2,'#855431')}
  }else if(['teng','cao','song','skyvine'].includes(id)){
    line(ink,2,-9,17,4,-13);
    for(let i=0;i<4;i++){const s=i%2?1:-1,y=10-i*6;shape(i%2?'#75a674':'#b6c874',-4+i*2,y,11*s,y-3,16*s,y-10,3*s,y-8)}
    if(id!=='cao')dot(1,5,5,id==='skyvine'?gold:c);
  }else if(id==='gu'){
    line(ink,8,-10,11,10,-11);line(ivory,5,-10,11,10,-11);
    for(const s of [-1,1]){dot(-14*s,9*s,4,ivory);dot(-9*s,14*s,4,ivory)}
  }else if(id.startsWith('token_')||id.includes('scroll')||id==='plan'||it.blueprint){
    g.rotate(.2);shape(ivory,-11,-15,11,-15,11,15,-11,15);
    for(const y of [-15,15])line('#644331',4,-14,y,14,y);
    dot(0,1,8,red);g.font='bold 11px serif';g.fillStyle=ivory;g.textAlign='center';g.fillText(it.ch,0,5);
  }else if(['cord','silk','band'].includes(id)){
    const thread=id==='cord'?'#be885b':ivory;
    for(let i=0;i<3;i++){dot(-6+i*5,-4+i*4,11,thread);dot(-6+i*5,-4+i*4,6,ink)}
    line(red,4,-12,6,9,-8);
  }else if(['alloy','brick','whet'].includes(id)){
    const bar=id==='brick'?'#ab674c':id==='whet'?'#7c8e8f':'#a4b8c5';
    shape(bar,-18,2,6,-12,17,-6,18,4,-6,16,-18,10);
    shape('#e5c991',-18,2,6,-12,17,-6,-6,7);line(ink,1.6,-6,7,-6,15);
  }else if(id==='nail'){
    g.rotate(.54);
    for(const x of [-7,5]){shape('#b1c2ca',x-3,-14,x+3,-14,x,16);line(ink,4,x-5,-13,x+5,-13)}
  }else if(id==='lingzhi'){
    line('#ad663d',5,-7,16,3,6,0,-8);shape(red,-17,-6,-14,-13,-7,-17,4,-14,11,-15,17,-10,17,-4,8,3,1,-3,-10,1);
    line(gold,2,-15,-7,-8,-13,12,-10,14,-6);
  }else if(id==='shui'||id==='gem'){
    shape(id==='shui'?'#5bbdda':'#8fc8a3',0,-19,14,-1,12,10,0,17,-13,9,-14,-1);
    line(ivory,2,-9,3,-8,-3,0,-11);line(ink,1.5,-12,6,1,11,12,6);
  }else if(id==='fence'){
    for(const y of [-7,6])line('#9f5b3d',5,-19,y,19,y);
    for(const x of [-13,0,13])shape('#dfaf70',x-4,15,x-4,-11,x,-17,x+4,-11,x+4,15);
  }else if(id==='wallstone'){
    for(let i=0;i<3;i++){
      const y=-14+i*10,mid=i===1?-7:6;
      for(const [a,b] of [[-18,mid],[mid,18]])shape(i===1?'#97a6b6':'#bfccd7',a,y,b,y,b,y+10,a,y+10);
      line(ivory,1.5,-17,y+2,16,y+2);
    }
  }else if(id==='campfire'){
    line('#a46542',6,-17,15,15,7);line('#c97f49',6,15,15,-16,7);
    shape('#ee6035',-3,-19,5,-11,7,-4,12,-9,14,3,5,10,-6,10,-14,1,-9,-11,-6,-4);
    shape('#ffdb70',-1,-9,6,4,2,10,-5,6);
  }else if(id==='anvil'){
    shape('#b5c9d7',-20,-12,17,-12,17,-5,7,1,7,8,15,13,-13,13,-6,8,-6,0,-14,-3);
    line(ivory,2,-15,-9,13,-9);line('#627c91',4,-3,1,5,1);
  }else if(id==='bench'){
    for(const x of [-12,12])line('#c98f59',5,x,-1,x,15);
    shape('#da9955',-19,-6,19,-6,19,1,-19,1);
    line('#ffe0a7',3,7,-12,-4,-4);line('#95bdca',7,0,-17,10,-7);
  }else if(id==='beacon'){
    line('#a67552',5,0,-8,0,16);line('#daad66',6,-10,15,10,15);
    shape(gold,-10,-10,11,-10,8,5,-8,5);shape('#643936',-15,-9,0,-18,15,-9);dot(0,-3,5,ivory);
  }else if(id==='spike'||id==='trap'){
    if(id==='trap')dot(0,1,17,'#65453a');
    for(const x of [-10,0,10])shape('#bedbe2',x-5,10,x,-16+Math.abs(x)*.52,x+5,10);
    line('#b47b4d',5,-16,12,16,12);
  }else if(BUILDS[id]?.decor){
    g.save();g.scale(.56,.56);paintFurniture(g,id,false);g.restore();
  }else if(id==='ballista'){
    line('#ab7046',7,-11,15,0,3,11,15);line('#d4a06c',6,0,8,0,-13);
    line(gold,4,-17,2,0,-9,17,2);line(ivory,2,0,-17,0,4);shape(ivory,0,-20,-5,-11,5,-11);
  }else if(id==='chest'){
    shape('#905334',-17,-10,12,-10,18,-4,18,13,-17,13);
    line(gold,3,-17,-1,17,-1);line(gold,2,-13,-8,-13,12);line(gold,2,13,-6,13,12);dot(0,1,4,gold);
  }else if(id==='gate'||id.startsWith('portal_')){
    const aura=id==='gate'?gold:id==='portal_tide'?'#7ae1fa':'#ff8553';
    dot(0,0,18,ink);dot(0,0,15,aura);dot(0,0,12,ink);
    shape(aura,-6,0,0,-10,6,0,0,10);
  }else if(it.kind==='use'){
    shape(ivory,-6,-17,6,-17,5,-7,14,2,12,13,0,17,-12,13,-14,2,-5,-7);
    shape(id==='flask'?'#4899ad':id==='salve'?'#67ac78':red,-12,1,11,1,10,12,0,15,-10,12);line(gold,4,-5,-13,5,-13);line(ivory,2,-8,4,-7,8);
  }else if(it.kind==='build'||it.kind==='place'){
    shape('#926243',-13,-4,14,-4,14,14,-13,14);
    shape(c,-19,-3,0,-18,19,-3);shape(gold,-5,14,-5,3,4,3,4,14);
  }else{
    const color=({jin:'#fdcc55',tie:'#96a8b2',tong:'#d47b50',yu:'#71cb97',han:'#73cce1',shi:'#909591',mo:'#414052',yin:'#dfedf3'})[id]||c;
    for(const [x,y,r] of [[-9,6,9],[0,-3,13],[10,6,9]]){
      shape(color,x-r*.75,y+6,x-r*.7,y-r*.6,x+2,y-r,x+r*.72,y-3,x+r*.64,y+7,x,y+10);
      line(ivory,1.5,x-r*.54,y-4,x+1,y-r+2,x-1,y+3);
    }
  }
  if(!source&&it.ch&&!['use','place','build'].includes(it.kind)&&!it.find&&!it.owner){
    dot(12,12,7,ink);g.fillStyle=ivory;g.font='bold 10px serif';g.textAlign='center';g.fillText(it.ch,12,15);
  }
  g.restore();
  const entry={tile,url:tile.toDataURL?.()||''};iconCache.set(id,entry);return entry;
}
function itemArt(id){
  return '<img class="lootArt" draggable="false" alt="'+(ITEMS[id]?.name||'本命刀')+'" src="'+itemPicture(id).url+'">';
}
function drawDrops(){
  for(const d of drops){
    if(d.x<cam.x-60||d.x>cam.x+W+60||d.y<cam.y-60||d.y>cam.y+H+150)continue;
    if(!canSee(d.x,d.y))continue;
    ctx.save();uprightAt(d.x,d.y-groundZ(d.x,d.y),12+2*Math.sin(d.t*4+d.x*.1));
    if(d.trophy)bloom(0,0,30,ITEMS[d.type].soulId?'#80ffda':'#ffe38a');
    ctx.drawImage(itemPicture(d.type).tile,-16,-16,32,32);
    if(d.n>1){ctx.font='bold 12px sans-serif';ctx.fillStyle='#fff4cc';ctx.strokeStyle='#142534';ctx.lineWidth=3;ctx.strokeText('×'+d.n,7,11);ctx.fillText('×'+d.n,7,11)}
    ctx.restore();
  }
}
