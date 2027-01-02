// 操作设置按设备保存，与人物、山图分开。游戏内仍用默认键名表示动作。
const CONTROL_STORE='renshan.controls.v1';
const KEY_NAMES={w:'上移',a:'左移',s:'下移',d:'右移',' ':'闪身',q:'怒斩 / 上一建筑',
  e:'交互 / 下一建筑',f:'天赋',r:'换武',g:'建筑模式',i:'行囊',m:'地图',j:'主线',b:'图鉴',
  tab:'背包 / 建筑翻页',x:'攻击 / 蓄力',p:'暂停 / 继续'};
const TOUCH_NAMES={l:'移动',r:'攻击',rage:'怒斩',dash:'闪身',powerBtn:'天赋',wheelBtn:'换武',buildBtn:'建筑',
  btnBag:'行囊',btnMap:'地图',btnCodex:'图鉴'};
const defaultKeys=()=>Object.fromEntries(Object.keys(KEY_NAMES).map(k=>[k,k]));
const controls={keys:defaultKeys(),portrait:{},landscape:{}};
let listening=null,padDrag=null;
try{
  const data=JSON.parse(localStorage.getItem(CONTROL_STORE));
  if(data){
    const keys=Object.keys(KEY_NAMES).map(k=>data.keys[k]);
    if(keys.every(validBinding)&&keys.length===new Set(keys).size)controls.keys=data.keys;
    for(const view of ['portrait','landscape'])for(const id in TOUCH_NAMES){
      const p=data[view]?.[id];
      if(p&&Number.isFinite(p.x)&&Number.isFinite(p.y))controls[view][id]=p;
    }
  }
}catch{}
function validBinding(k){return typeof k==='string'&&(/^[a-z0-9 ]$/.test(k)||['tab','shift','arrowleft','arrowright','arrowup','arrowdown'].includes(k))}
function writeControls(){
  try{localStorage.setItem(CONTROL_STORE,JSON.stringify(controls))}
  catch{$('controlHint').textContent='设备存储不可用，设置只在本次有效'}
}
function gameKey(e){
  const k=e.key.toLowerCase();
  return Object.keys(KEY_NAMES).find(id=>controls.keys[id]===k)||
    (Object.hasOwn(KEY_NAMES,k)?'':k);
}
function prettyKey(id){
  const k=controls.keys[id];
  return ({' ':'空格',arrowup:'↑',arrowdown:'↓',arrowleft:'←',arrowright:'→',shift:'Shift',tab:'Tab'})[k]||k.toUpperCase();
}
function assignKey(action,key){
  if(!Object.hasOwn(KEY_NAMES,action)||!validBinding(key))return false;
  const used=Object.keys(KEY_NAMES).find(k=>controls.keys[k]===key);
  if(used)controls.keys[used]=controls.keys[action];
  controls.keys[action]=key;
  writeControls();return true;
}
function updateKeyLabels(){
  setText($('buildBtn'),isTouch?'建筑':prettyKey('g')+' · 建筑');
  setText($('leaveBuild'),isTouch?'收起':'收起 · '+prettyKey('g')+' / Esc');
  setText($('buildKeys'),prettyKey('q')+' / '+prettyKey('e')+' 切换 · '+prettyKey('tab')+' 翻页 · 左键拖建 · 右键拆除');
  for(const [id,k] of [['btnMap','m'],['btnBag','i'],['btnCodex','b'],['huntTracker','j']]){
    if($(id))$(id).title=KEY_NAMES[k]+'（'+prettyKey(k)+'）';
  }
  $('keyHints').textContent=Object.keys(KEY_NAMES).map(id=>prettyKey(id)+' '+KEY_NAMES[id]).join(' · ');
}
function showBindings(){
  $('keyList').innerHTML=Object.entries(KEY_NAMES).map(([id,label])=>
    '<button type="button" data-bind="'+id+'" aria-pressed="'+(listening===id)+'">'+label+'<kbd>'+
      (listening===id?'请按键':prettyKey(id))+'</kbd></button>').join('');
}
function captureBinding(e){
  if(!$('controls').open||listening===null)return;
  e.preventDefault();e.stopImmediatePropagation();
  if(e.repeat)return;
  if(e.key!=='Escape'&&(e.ctrlKey||e.altKey||e.metaKey||!assignKey(listening,e.key.toLowerCase()))){
    $('controlHint').textContent='请用字母、数字、方向键、空格、Tab 或 Shift';return;
  }
  listening=null;showBindings();updateKeyLabels();
  $('controlHint').textContent='已保存 · 选择操作再按新键，冲突时互换，Esc 取消';
}
function padView(){return W>H?'landscape':'portrait'}
function padSize(id){
  if(touchUI[id])return [touchUI[id].r*2,touchUI[id].r*2];
  return id.startsWith('btn')?[38,38]:[62,38];
}
function padPosition(id,p){
  const [w,h]=padSize(id);
  return {x:clamp(p.x*W,w/2+4,W-w/2-4),y:clamp(p.y*H,h/2+4,H-h/2-4)};
}
function applyTouchLayout(){
  const view=controls[padView()];
  for(const id in TOUCH_NAMES){
    const pos=view[id]&&padPosition(id,view[id]);
    if(touchUI[id]){
      if(pos)Object.assign(touchUI[id],pos);
    }else if($(id)){
      $(id).classList.toggle('positioned',!!pos);
      $(id).style.left=pos?pos.x+'px':'';
      $(id).style.top=pos?pos.y+'px':'';
    }
  }
  if($('padEditor').open)renderPads();
}
function renderPads(){
  padDrag=null;
  const defaults={buildBtn:[W/2-68,H-27],wheelBtn:[W/2,H-27],powerBtn:[W/2+68,H-27],
    btnMap:[W-188,32],btnBag:[W-146,32],btnCodex:[W-104,32]};
  $('padSurface').innerHTML=Object.entries(TOUCH_NAMES).map(([id,label])=>{
    const [w,h]=padSize(id),d=defaults[id];
    const p=padPosition(id,controls[padView()][id]||(d?{x:d[0]/W,y:d[1]/H}:{x:touchUI[id].x/W,y:touchUI[id].y/H}));
    return '<button type="button" data-pad="'+id+'" style="width:'+w+'px;height:'+h+'px;left:'+p.x+'px;top:'+p.y+'px">'+label+'</button>';
  }).join('');
}
function initControls(){
  updateKeyLabels();
  const menu=$('controls'),pads=$('padEditor');
  for(const id of ['openControls','pauseControls'])$(id).addEventListener('click',()=>{
    listening=null;showBindings();menu.showModal();
    $('controlHint').textContent='选中操作后按新键，冲突时互换，Esc 取消。';
  });
  window.addEventListener('keydown',captureBinding,true);
  $('keyList').addEventListener('click',e=>{
    const b=e.target.closest('[data-bind]');if(!b)return;
    listening=b.dataset.bind;showBindings();
    $('controlHint').textContent='为「'+KEY_NAMES[listening]+'」设置按键，Esc 取消';
  });
  $('keyReset').addEventListener('click',()=>{
    controls.keys=defaultKeys();listening=null;writeControls();updateKeyLabels();showBindings();
    $('controlHint').textContent='已恢复默认键位';
  });
  $('editPads').addEventListener('click',()=>{
    listening=null;showBindings();pads.showModal();renderPads();
  });
  $('padReset').addEventListener('click',()=>{controls[padView()]={};layoutTouch();writeControls()});
  $('padDone').addEventListener('click',()=>pads.close());
  const surface=$('padSurface');
  surface.addEventListener('pointerdown',e=>{
    const btn=e.target.closest('[data-pad]');
    if(!btn||padDrag)return;
    e.preventDefault();surface.setPointerCapture(e.pointerId);
    padDrag={btn,pointer:e.pointerId,id:btn.dataset.pad,dx:parseFloat(btn.style.left)-e.clientX,dy:parseFloat(btn.style.top)-e.clientY};
  });
  surface.addEventListener('pointermove',e=>{
    if(!padDrag||e.pointerId!==padDrag.pointer)return;
    const {id,btn,dx,dy}=padDrag;
    const p=padPosition(id,{x:(e.clientX+dx)/W,y:(e.clientY+dy)/H});
    btn.style.left=p.x+'px';btn.style.top=p.y+'px';
    controls[padView()][id]={x:p.x/W,y:p.y/H};
  });
  surface.addEventListener('lostpointercapture',()=>{padDrag=null;writeControls()});
  pads.addEventListener('close',()=>{padDrag=null;writeControls();layoutTouch()});
}
