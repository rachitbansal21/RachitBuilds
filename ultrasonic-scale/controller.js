(() => {
  const get=id=>document.getElementById(id);
  const bands=[['C5',523],['B4',494],['A4',440],['G4',392],['F4',349],['E4',330],['D4',294],['C4',262]];
  const distance=get('distance'),field=get('field'),indicator=get('sound');
  const markers=[...document.querySelectorAll('.scale-strip [data-note]')];
  let audio=null,voice=null,enabled=false,frequency=0,drag=null;
  function silence(){
    if(!voice)return;
    const {osc,gain}=voice;voice=null;
    const t=audio.currentTime;
    gain.gain.cancelScheduledValues(t);gain.gain.setTargetAtTime(0,t,.008);
    osc.stop(t+.045);
  }
  function setTone(hz){
    if(!enabled||!hz){silence();frequency=0;return;}
    if(frequency===hz&&voice)return;
    silence();frequency=hz;
    if(!audio)return;
    const osc=audio.createOscillator(),gain=audio.createGain();
    osc.type='square';osc.frequency.value=hz;
    gain.gain.setValueAtTime(0,audio.currentTime);gain.gain.setTargetAtTime(.04,audio.currentTime,.008);
    osc.connect(gain);gain.connect(audio.destination);
    osc.onended=()=>{osc.disconnect();gain.disconnect();};
    osc.start();voice={osc,gain};
  }
  function update(){
    const count=Number(distance.value);
    const note=count<160?bands[Math.floor(count/20)]:null;
    get('count').textContent=String(count);
    get('note').textContent=note?note[0]:'—';
    get('frequency').textContent=note?note[1]+' Hz':'Silent';
    distance.setAttribute('aria-valuetext',note?('Echo count '+count+', '+note[0]):('Echo count '+count+', silent'));
    const position=28+count/180*58;
    field.style.setProperty('--hand-x',position+'%');
    get('signal').style.right=(100-position)+'%';
    markers.forEach(m=>m.classList.toggle('active',m.dataset.note===note?.[0]));
    setTone(note?.[1]||0);
  }
  function disable(){
    enabled=false;indicator.setAttribute('aria-pressed','false');
    indicator.textContent='Enable sound';get('status').textContent='Sound is off. The display still responds to your hand.';
    silence();frequency=0;
  }
  async function enable(){
    try{
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio)throw Error('Web Audio unavailable');
      if(!audio)audio=new Audio();
      enabled=true;indicator.setAttribute('aria-pressed','true');indicator.textContent='Mute sound';
      if(audio.state==='suspended')await audio.resume();
      if(!enabled)return;
      get('status').textContent='Sound is on. Move the hand to change notes.';
      update();
    }catch{disable();get('status').textContent='Audio is unavailable in this browser; the visual instrument still works.';}
  }
  indicator.addEventListener('click',()=>enabled?disable():enable());
  distance.addEventListener('input',update);
  get('away').addEventListener('click',()=>{distance.value=180;update();});
  function move(e){
    const rect=field.getBoundingClientRect();
    const fraction=(e.clientX-rect.left)/rect.width;
    distance.value=Math.round(Math.max(0,Math.min(1,(fraction-.28)/.58))*180);update();
  }
  field.addEventListener('pointerdown',e=>{if(drag!==null||(e.pointerType==='mouse'&&e.button!==0))return;drag=e.pointerId;field.setPointerCapture?.(drag);move(e);});
  field.addEventListener('pointermove',e=>{if(drag===e.pointerId)move(e);});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])field.addEventListener(event,e=>{if(drag===e.pointerId)drag=null;});
  window.addEventListener('blur',disable);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)disable();});
  update();
})();
