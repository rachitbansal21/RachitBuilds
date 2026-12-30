(() => {
  const order = ['E','G','C','D','F'];
  const hz = {E:329,G:392,C:261,D:293,F:349};
  // The exact note order and timing from the supplied Arduino sketch.
  const sequence = [
    ['E',500],['E',500],['E',1000],['E',500],['E',500],['E',1000],[null,500],
    ['E',500],['G',500],['C',500],['D',500],['E',2000],
    ['F',500],['F',500],['F',500],['F',500],['F',500],['E',500],['E',500],['E',500],
    ['G',500],['G',500],['F',500],['D',500],['C',2000]
  ];
  const get = id => document.getElementById(id);
  const buttons = [...document.querySelectorAll('.note-key')];
  const held = new Map(order.map(n=>[n,new Set()]));
  let audio = null, voice = null, active = null, auto = false, timer = null, run = 0, audioOk = true;
  function enableAudio(){
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if(!Audio){audioOk=false;return;}
      if(!audio)audio=new Audio();
      if(audio.state==='suspended')audio.resume().catch(()=>{audioOk=false;get('status').textContent='Audio unavailable; the display still responds.';});
    } catch {audioOk=false;}
  }
  function silence(){
    if(!voice)return;
    const {osc,gain}=voice;voice=null;
    const t=audio.currentTime;
    gain.gain.cancelScheduledValues(t);
    gain.gain.setTargetAtTime(0,t,.008);
    osc.stop(t+.045);
  }
  function sound(note){
    silence();
    if(!note||!audio||!audioOk)return;
    const osc=audio.createOscillator(),gain=audio.createGain();
    osc.type='square';osc.frequency.value=hz[note];
    gain.gain.setValueAtTime(0,audio.currentTime);
    gain.gain.setTargetAtTime(.045,audio.currentTime,.006);
    osc.connect(gain);gain.connect(audio.destination);
    osc.onended=()=>{osc.disconnect();gain.disconnect();};
    osc.start();voice={osc,gain};
  }
  function show(note){
    if(note!==active){active=note;sound(note);}
    get('current-note').textContent=note||'—';
    get('frequency').textContent=note?hz[note]+' Hz':'Ready';
    get('piezo').classList.toggle('sounding',!!note);
    buttons.forEach(b=>{
      const n=b.dataset.note;
      b.setAttribute('aria-pressed',String(auto?n===note:held.get(n).size>0));
      b.classList.toggle('sounding',n===note);
    });
  }
  function manual(){
    if(auto)return;
    show(order.find(n=>held.get(n).size>0)||null);
  }
  function press(n,source){
    if(auto)return;
    enableAudio();
    held.get(n).add(source);manual();
    get('status').textContent=audioOk?'Hold to play; release to stop.':'Audio unavailable; the display still responds.';
  }
  function release(n,source){
    held.get(n).delete(source);manual();
  }
  function clearHeld(){held.forEach(s=>s.clear());}
  function stop(message='Automatic playback stopped.'){
    run++;clearTimeout(timer);timer=null;auto=false;
    clearHeld();show(null);
    get('auto').setAttribute('aria-pressed','false');
    get('auto-label').textContent='Play Jingle Bells';
    get('mode').textContent='Manual mode';get('status').textContent=message;
  }
  function start(){
    enableAudio();clearHeld();show(null);
    auto=true;const token=++run;
    get('mode').textContent='Automatic mode';
    get('auto').setAttribute('aria-pressed','true');
    get('auto-label').textContent='Stop playback';
    get('status').textContent=audioOk?'Playing the programmed melody.':'Audio unavailable; showing the melody visually.';
    function play(i){
      if(!auto||token!==run)return;
      if(i===sequence.length){stop('Melody complete.');return;}
      const [n,ms]=sequence[i];
      if(!n){show(null);timer=setTimeout(()=>play(i+1),ms);return;}
      show(n);timer=setTimeout(()=>{if(token!==run)return;show(null);timer=setTimeout(()=>play(i+1),ms);},ms);
    }
    play(0);
  }
  buttons.forEach(b=>{
    const n=b.dataset.note;
    b.addEventListener('pointerdown',e=>{if(e.button!==0&&e.pointerType==='mouse')return;e.preventDefault();b.setPointerCapture?.(e.pointerId);press(n,'p'+e.pointerId);});
    for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,e=>release(n,'p'+e.pointerId));
    b.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!e.repeat)press(n,'focus');}});
    b.addEventListener('keyup',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();release(n,'focus');}});
    b.addEventListener('blur',()=>release(n,'focus'));
    b.addEventListener('click',e=>{if(e.detail===0&&!auto){press(n,'assist');setTimeout(()=>release(n,'assist'),250);}});
  });
  window.addEventListener('keydown',e=>{const n=order[Number(e.key)-1];if(!n||!(/^[1-5]$/).test(e.key)||e.ctrlKey||e.metaKey||e.altKey)return;e.preventDefault();if(!e.repeat)press(n,'k'+e.key);});
  window.addEventListener('keyup',e=>{if(!(/^[1-5]$/).test(e.key))return;release(order[Number(e.key)-1],'k'+e.key);});
  get('auto').addEventListener('click',()=>auto?stop():start());
  window.addEventListener('blur',()=>{if(auto)stop();else{clearHeld();manual();}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){if(auto)stop();else{clearHeld();manual();}}});
  show(null);
})();
