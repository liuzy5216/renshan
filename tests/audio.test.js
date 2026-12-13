import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInContext } from 'node:vm';
import { launch } from './launch.js';

// 用可控的音频时钟检查分轨、静音和音符调度。无需访问声卡。
function audio(store){
  const g=launch(store), events=[];
  const param=()=>({
    value:0,
    setValueAtTime(v,t){assert.ok(Number.isFinite(v+t))},
    setTargetAtTime(v,t){assert.ok(Number.isFinite(v+t))},
    exponentialRampToValueAtTime(v,t){assert.ok(v>0&&Number.isFinite(v+t))},
    linearRampToValueAtTime(v,t){assert.ok(Number.isFinite(v+t))}
  });
  function node(){
    return {connect(){},start(t=0){events.push(t)},stop(t){assert.ok(Number.isFinite(t))},
      frequency:param(),gain:param(),threshold:param(),ratio:param(),Q:param(),pan:param()};
  }
  class Clock {
    currentTime=0;
    state='running';
    sampleRate=44100;
    createBuffer(channels,n){return {getChannelData:()=>new Float32Array(n)}}
    createBufferSource=node;createOscillator=node;createGain=node;createStereoPanner=node;
    createConvolver=node;createBiquadFilter=node;createDynamicsCompressor=node;
  }
  g.window.AudioContext=Clock;
  g.document.addEventListener=()=>{};
  for(const id of ['effects','music','ambience'])g.$(id).nextElementSibling={};
  const sfx=runInContext(readFileSync(new URL('../js/audio.js',import.meta.url),'utf8')+'\nSFX',g);
  sfx.menu();sfx.unlock();
  return {g,sfx,events};
}

test('五境均能调度音乐与环境声，静音和音量跨重载保留',()=>{
  const store={};
  const {g,sfx,events}=audio(store);
  g.G.state='playing';
  for(const realm of Object.keys(g.REALMS)){
    g.realmId=realm;
    const count=events.length;
    sfx.tick();
    assert.ok(events.length>count);
    if(realm!=='surface'){
      const start=events.length;
      sfx.passage(realm,true);
      sfx.passage(realm,false);
      assert.ok(events.length>start);
    }
  }
  g.$('music').value='23';g.$('music').oninput();
  g.$('silence').onclick();
  const count=events.length;
  sfx.swing();sfx.thunder();sfx.tick();sfx.passage('sky',true);
  assert.equal(events.length,count);
  const reload=audio(store);
  assert.equal(reload.g.$('music').value,23);
  assert.ok(reload.sfx.isMuted());
});

test('密集打击限频，页面隐藏后不产生新音符',()=>{
  const {g,sfx,events}=audio({});
  const foe={x:g.P.x+80,y:g.P.y};
  sfx.hit(foe,true);
  const count=events.length;
  assert.ok(count>1);
  sfx.hit(foe,true);
  assert.equal(events.length,count);
  sfx.volley(foe);sfx.gather('mu');sfx.warning(foe);sfx.ult();sfx.dash();sfx.wave();sfx.soul();
  assert.ok(events.length>count);
  const after=events.length;
  g.document.hidden=true;
  sfx.tick();sfx.pick();sfx.swing();
  assert.equal(events.length,after);
});
