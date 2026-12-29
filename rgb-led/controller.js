'use strict';
function ledColor(power,purple,green){
 const p=Math.max(0,Math.min(100,purple))/100;
 const g=Math.max(0,Math.min(100,green))/100;
 return power?[Math.round(220*p),Math.round(255*g),Math.round(255*p)]:[0,0,0];
}
if(typeof module!=='undefined')module.exports={ledColor};
if(typeof document!=='undefined'){
 const $=id=>document.getElementById(id);
 const power=$('power'),purple=$('purple'),green=$('green'),stage=document.querySelector('.light-stage');
 let enabled=true;
 function update(){
  const p=Number(purple.value),g=Number(green.value),[r,bg,b]=ledColor(enabled,p,g),on=enabled&&(p>0||g>0);
  stage.style.setProperty('--led',on?'rgb('+[r,bg,b].join(',')+')':'#68717c');
  stage.style.setProperty('--glow',on?'rgba('+[r,bg,b,.55].join(',')+')':'transparent');
  stage.querySelector('.diode').style.opacity=on?1:.6;
  $('purple-value').value=p+'%';$('green-value').value=g+'%';
  document.querySelector('.dial.purple').style.setProperty('--angle',(-135+2.7*p)+'deg');
  document.querySelector('.dial.green').style.setProperty('--angle',(-135+2.7*g)+'deg');
  power.setAttribute('aria-pressed',String(enabled));$('power-state').textContent=enabled?'On':'Off';
  $('light-status').value=on?'LED on':enabled?'LED at zero brightness':'LED off';
 }
 purple.addEventListener('input',update);green.addEventListener('input',update);
 power.addEventListener('click',()=>{enabled=!enabled;update()});
 $('reset-controls').addEventListener('click',()=>{enabled=true;purple.value=70;green.value=0;update()});update();
 const video=$('prototype-video'),toggle=$('video-toggle'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let active=false,manual=false,requested=false;
 function sync(){if(active&&!document.hidden&&!manual&&(!reduced.matches||requested))video.play().catch(()=>{});else video.pause()}
 video.addEventListener('play',()=>toggle.textContent='Pause video');video.addEventListener('pause',()=>toggle.textContent='Play video');
 toggle.addEventListener('click',()=>{if(video.paused){manual=false;requested=true;video.play().catch(()=>{})}else{manual=true;video.pause()}});
 if('IntersectionObserver' in window)new IntersectionObserver(([e])=>{active=e.isIntersecting;sync()},{threshold:.2}).observe(video);
 document.addEventListener('visibilitychange',sync);reduced.addEventListener?.('change',sync);
}
