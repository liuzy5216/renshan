// 实时合成：短音由 AudioContext 时钟调度，背景声仅在游戏可见时播放。
const SFX=(()=>{
  const key='renshan.audio.v1', levels={effects:82,ambience:52,music:45};
  const bus={}, last={}, notes=[0,3,5,7,10,12,15,17,19];
  let ac,master,noise,reverb,wind,windVolume,muted=false;
  let beat=0,nextBeat=0,nextStep=0,nextAir=0,previous='',boss=false;
  const scores={
    surface:[146.83,480, [0,-1,3,4,5,-1,4,-1,2,1,0,-1,1,3,-1,-1]],
    cave:[110,190, [0,-1,-1,3,1,-1,0,-1,5,-1,4,-1,1,-1,-1,-1]],
    sky:[196,1350,[5,7,8,-1,7,5,3,-1,2,3,-1,5,4,3,-1,-1]],
    ash:[123.47,300,[0,0,-1,1,0,-1,3,1,4,-1,3,1,0,1,-1,-1]],
    tide:[130.81,630,[0,3,5,7,-1,5,4,3,1,4,6,-1,5,3,1,-1]]
  };
  try{
    const stored=JSON.parse(localStorage.getItem(key));
    if(stored){
      muted=!!stored.muted;
      for(const k in levels) if(Number.isFinite(stored[k])) levels[k]=clamp(stored[k],0,100);
    }
  }catch{}
  function gain(out,value){
    const node=ac.createGain(); node.gain.value=value; node.connect(out); return node;
  }
  function mix(){
    if(!ac)return;
    master.gain.setTargetAtTime(muted||document.hidden?0:.61,ac.currentTime,.02);
    for(const k in levels) bus[k].gain.setTargetAtTime((levels[k]/100)**1.5,ac.currentTime,.02);
  }
  function unlock(){
    if(!ac){
      const AC=window.AudioContext||window.webkitAudioContext;
      if(!AC)return;
      try{
        ac=new AC();
        const limiter=ac.createDynamicsCompressor();
        limiter.threshold.value=-14; limiter.ratio.value=6; limiter.connect(ac.destination);
        master=gain(limiter,0);
        for(const k in levels)bus[k]=gain(master,0);
        noise=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);
        const samples=noise.getChannelData(0);
        for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
        // 两声道独立衰减脉冲，留出环境回声。
        reverb=ac.createConvolver();
        const ir=ac.createBuffer(2,Math.floor(ac.sampleRate*1.35),ac.sampleRate);
        for(let i=0;i<2;i++){
          const data=ir.getChannelData(i);
          for(let j=0;j<data.length;j++)data[j]=(Math.random()*2-1)*(1-j/data.length)**3;
        }
        reverb.buffer=ir; reverb.connect(gain(master,.22));
        for(const k in bus)bus[k].connect(reverb);
        wind=ac.createBiquadFilter(); wind.type='bandpass'; wind.Q.value=.64;
        windVolume=gain(bus.ambience,0); wind.connect(windVolume);
        const loop=ac.createBufferSource();loop.buffer=noise;loop.loop=true;loop.connect(wind);loop.start();
        mix();
      }catch{ac=null;return}
    }
    if(ac.state==='suspended') ac.resume().catch(()=>{});
  }
  function save(){
    try{localStorage.setItem(key,JSON.stringify({...levels,muted}))}catch{}
    mix();
    $('btnSound').classList.toggle('off',muted);
    setText($('silence'),muted?'取消静音':'静音');
  }
  function ready(id,interval=.06){
    if(!ac||muted||document.hidden||last[id]>ac.currentTime)return false;
    last[id]=ac.currentTime+interval;return true;
  }
  // type 为 noise 时对噪声作扫频，其余为有音高的泛音。
  function voice(type,f,end,len,vol,delay=0,pan=0,track='effects',attack=.006){
    if(!ac||muted||!levels[track]||document.hidden)return;
    const t=ac.currentTime+delay;
    let out=bus[track];
    if(pan && ac.createStereoPanner){
      const p=ac.createStereoPanner();p.pan.value=clamp(pan,-1,1);p.connect(out);out=p;
    }
    const env=gain(out,0),s=type==='noise'?ac.createBufferSource():ac.createOscillator();
    let fader=s;
    if(type==='noise'){
      fader=ac.createBiquadFilter();fader.type='bandpass';fader.Q.value=1.35;
      s.buffer=noise;s.loop=true;s.connect(fader);
    }else s.type=type;
    fader.frequency.setValueAtTime(f,t);
    fader.frequency.exponentialRampToValueAtTime(end,t+len);
    fader.connect(env);
    env.gain.setValueAtTime(.00001,t);
    env.gain.linearRampToValueAtTime(vol,t+attack);
    env.gain.exponentialRampToValueAtTime(.00001,t+len);
    s.start(t);s.stop(t+len+.02);
  }
  function chime(f,vol,delay=0,pan=0,track='effects'){
    [1,2.005,3.98,5.44].forEach((h,i)=>voice('sine',f*h*1.003,f*h,1.65/(1+i*.8),vol/[1,3,6,10][i],delay,pan,track));
  }
  function drum(v,d=0,track='effects'){
    voice('sine',155,46,.55,v,d,0,track);
    voice('noise',660,115,.23,v*.75,d,0,track);
  }
  function tick(){
    if(!ac||document.hidden||muted||ac.state!=='running')return;
    const t=ac.currentTime,play=G.state==='playing',realm=G.state==='title'?'surface':realmId;
    const [root,air,phrase]=scores[realm];
    if(previous!==realm){previous=realm;nextBeat=t;beat=0;nextAir=t;}
    if(t>=nextAir){
      nextAir=t+rand(1.5,3.8);
      wind.frequency.setTargetAtTime(air*rand(.65,1.25),t,.8);
      windVolume.gain.setTargetAtTime(rand(.13,.32)*(play?1:.5),t,.75);
      const pan=rand(-.85,.85);
      if(realm==='sky')chime(root*4,.068,0,pan,'ambience');
      if(realm==='cave'||realm==='tide')voice('sine',520,rand(870,1360),.35,.08,0,pan,'ambience');
      if(realm==='ash')for(let j=0;j<7;j++)voice('noise',rand(1200,4800),300,.07,.19,j*.12,pan,'ambience');
      if(realm==='surface'&&play&&getDayState().isNight) voice('triangle',440,300,1.1,.038,0,pan,'ambience',.18);
    }
    if(!play&&G.state!=='title')return;
    if(t>=nextBeat-.06){
      const delay=Math.max(0,nextBeat-t);
      boss=play&&enemies.some(e=>e.type==='boss'&&!e.dead&&hyp(e.x-P.x,e.y-P.y)<850);
      const step=beat%16,idx=phrase[step];
      if(step%8===0){
        const bass=step===0?root/2:root*.75;
        voice('triangle',bass,bass*.998,5.3,.108,delay,0,'music',.55);
      }
      if(idx>=0){
        const f=root*2**(notes[idx]/12)*(beat%64>=48?.5:1);
        chime(f,.083,delay,Math.sin(beat)*.36,'music');
        if(beat%32>16)voice('sine',f*1.97,f*2,1.1,.044,delay+.04,.28,'music',.13);
      }
      if(boss&&[0,3,4,6].includes(step%8))drum(step%4===0?.26:.12,delay,'music');
      nextBeat=t+delay+(boss?.273:play?.548:.71);beat++;
    }
    if(play&&hyp(P.vx,P.vy)>55&&P.dashT<=0&&t>nextStep){
      nextStep=t+.27; const hard=realm==='cave'||realm==='ash';
      voice('noise',hard?880:2100,290,.15,.086);
      voice('sine',hard?215:140,75,.088,.042);
      if(realm==='tide') voice('noise',480,2200,.23,.11);
    }
  }
  function menu(){
    for(const k in levels){
      const slider=$(k);slider.value=levels[k];slider.nextElementSibling.textContent=slider.value;
      slider.oninput=()=>{levels[k]=+slider.value;slider.nextElementSibling.textContent=slider.value;save()};
      slider.onchange=()=>chime(392,.18,0,0,k);
    }
    $('silence').onclick=()=>{muted=!muted;save();chime(440,.18)};
    $('trySound').onclick=()=>{api.swing();chime(660,.16,.16);drum(.24,.15)};
    $('openMix').onclick=$('pauseMix').onclick=$('btnSound').onclick=()=>{
      if(G.state==='playing'){togglePause();resumeMix=true}
      $('mix').showModal();
    };
    let resumeMix=false;
    $('mix').onclose=()=>{if(resumeMix&&G.state==='paused')togglePause();resumeMix=false};
    document.addEventListener('pointerdown',unlock,{capture:true});
    document.addEventListener('keydown',unlock,{capture:true});
    document.addEventListener('click',e=>{if(e.target.closest('button')&&ready('ui'))chime(494,.063)});
    document.addEventListener('visibilitychange',mix);
    save();
  }
  const api={
    unlock,tick,menu,isMuted:()=>muted,
    swing(){const f=rand(1900,3100);voice('noise',f,280,.23,.39,0,0,'effects',.046);voice('triangle',390,92,.19,.077);},
    hit(e,crit){
      if(!ready('hit',.035))return;
      const pan=e?(e.x-P.x)/390:0, f=rand(810,965);
      voice('noise',2950,390,.135,.48,0,pan);
      voice('sine',185,60,.18,.3,0,pan);
      voice('sine',f,f*.94,.27,.07,0,pan);
      if(crit)chime(1320,.11,.03,pan);
    },
    kill(){if(ready('kill')){drum(.22);voice('noise',1530,160,.36,.24)}},
    hurt(){voice('triangle',245,52,.32,.32);voice('noise',650,90,.42,.4)},
    wave(){drum(.3);chime(220,.21);chime(330,.17,.18);chime(660,.11,.34)},
    passage(kind,up){
      if(kind==='sky'){
        voice('noise',up?260:2700,up?2700:260,1.2,.55,0,0,'effects',.32);
        [392,587,784].forEach((f,i)=>chime(f,.11,(up?i:2-i)*.16));
      }else if(kind==='tide'){
        voice('noise',1300,180,.8,.4);
        for(let i=0;i<8;i++)voice('sine',rand(270,440),rand(680,990),.15,.1,.08*i,rand(-.4,.4));
      }else{
        voice('noise',kind==='ash'?1900:490,90,.92,.52,0,0,'effects',.16);
        for(let i=0;i<4;i++)drum(.17-i*.025,i*.13);
      }
    },
    level(){[392,494,587,784].forEach((f,i)=>chime(f,.154,i*.095))},
    ult(){drum(.46);voice('noise',230,2800,.55,.43,0,0,'effects',.15);chime(293.66,.18,.09)},
    dash(){voice('noise',450,3000,.22,.35,0,0,'effects',.045);voice('sine',330,67,.14,.12)},
    pick(){if(ready('pick',.096))chime(rand(740,780),.109)},
    thunder(){if(ready('thunder',.28)){voice('noise',4200,100,.51,.54);voice('noise',245,50,1.8,.72,.09);drum(.4,.08)}},
    gather(mat){
      if(!ready('gather'))return;
      if(['mu','cao','song','teng'].includes(mat)){
        voice('noise',1750,530,.21,.36);
        voice('triangle',236,110,.13,.14);
      }else{
        voice('noise',3200,840,.13,.36);
        chime(rand(920,1110),.1);
      }
    },
    volley(e){
      const d=hyp(e.x-P.x,e.y-P.y);
      if(d>720||!ready('volley',.16))return;
      const pan=(e.x-P.x)/520;
      voice('noise',510,2770,.26,.19,0,pan);
      voice('sine',530,142,.23,.086,0,pan);
    },
    warning(e){
      const d=hyp(P.x-e.x,P.y-e.y);
      if(d>650||!ready('warn',.19))return;
      const pan=(e.x-P.x)/400,v=.23*(1-d/860);
      voice('triangle',150,420,.32,v,0,pan,'effects',.12);
      voice('noise',550,1800,.32,v,0,pan);
    },
    soul(){voice('noise',360,2700,.48,.31);[330,660,990].forEach((f,i)=>chime(f,.13,.065*i))}
  };
  return api;
})();
