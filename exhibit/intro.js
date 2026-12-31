(()=>{
 const root=document.documentElement,boot=document.querySelector('.startup'),main=document.querySelector('main'),header=document.querySelector('header');
 const footer=document.querySelector('footer'); document.body.prepend(boot);
 const pass=boot.querySelector('#pass'),slice=boot.querySelector('#slice'),tool=boot.querySelector('#hotend'),skip=boot.querySelector('button');
 const replay=document.querySelector('#intro-replay');
 let frame,focus,exitTimer;
 function done(){
  if(boot.hidden)return;
  cancelAnimationFrame(frame);clearTimeout(exitTimer);boot.hidden=true;
  root.classList.remove('printing');footer.inert=main.inert=header.inert=false;
  window.dispatchEvent(new Event('rb-loaded'));
  if(focus)focus.focus({preventScroll:true});
 }
 function start(){
  if(!boot.hidden)return;
  focus=document.activeElement===replay?replay:null;
  boot.hidden=false;boot.style.opacity=1;
  footer.inert=main.inert=header.inert=true;root.classList.add('printing');
  skip.focus({preventScroll:true});
  const startTime=performance.now();
  function tick(now){
   const ms=now-startTime,p=Math.max(0,Math.min(1,(ms-64)/1568));
   const i=Math.floor(p*16),d=p*16-i,dir=i%2;
   const y=382-i*12,x=55+870*(dir?1-d:d);
   slice.setAttribute('y',y);
   pass.setAttribute('x',dir?x:55);pass.setAttribute('width',dir?925-x:x-55);pass.setAttribute('y',y-12);
   const lift=Math.max(0,ms-1632)/228;
   tool.setAttribute('transform','translate('+x+' '+(y-6-lift*lift*335)+')');
   boot.style.opacity=Math.max(0,Math.min(1,(2000-ms)/136));
   if(ms<2000)frame=requestAnimationFrame(tick);else done()
  }
  frame=requestAnimationFrame(tick);exitTimer=setTimeout(done,2050);
 }
 skip.onclick=done;replay.onclick=start;
 window.addEventListener('hashchange',done);
 window.addEventListener('keydown',e=>{if(e.key==='Escape')done()});
 // Play once per visit; the Replay button always works.
 let seen=false;
 try{seen=sessionStorage.getItem('rb-intro')==='1';sessionStorage.setItem('rb-intro','1')}catch{}
 if(!seen&&!location.hash&&!window.rbPaused)start();
 const trail=document.querySelector('.route-line'),stops=[...document.querySelectorAll('.waypoint')];
 const observer=new IntersectionObserver(entries=>entries.forEach(e=>{
  if(e.isIntersecting)e.target.classList.add('in-view')
 }),{rootMargin:'0px 0px -5% 0px'});
 stops.forEach(el=>observer.observe(el));
 let raf=0;
 function trace(){
  raf=0;
  if(!trail.clientHeight)return;
  const rect=trail.getBoundingClientRect(),pct=window.rbPaused?1:Math.min(1,Math.max(0,(innerHeight*.78-rect.top)/rect.height));
  trail.style.setProperty('--draw',pct);
 }
 function update(){if(!raf)raf=requestAnimationFrame(trace)}
 new ResizeObserver(update).observe(trail);
 window.addEventListener('scroll',update,{passive:true});window.addEventListener('rb-motion',update);
 const title=document.querySelector('.hero-title');
 title.addEventListener('pointermove',e=>{
  if(window.rbPaused)return;
  for(const l of title.querySelectorAll('span')){
   const r=l.getBoundingClientRect(),dx=(e.clientX-r.left-r.width/2)/title.clientWidth;
   l.style.setProperty('--rise',(-.09*Math.exp(-120*dx*dx))+'em');
  }
 });
 title.addEventListener('pointerleave',()=>title.querySelectorAll('span').forEach(l=>l.style.removeProperty('--rise')));
})();
(()=>{
 const word=document.querySelector('.hero-title h1');if(word)for(const l of word.querySelectorAll('.kin-letter')){
  l.addEventListener('pointermove',e=>{let r=l.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;l.style.setProperty('--rx',Math.round(-y*35+12)+'deg');l.style.setProperty('--ry',Math.round(x*40)+'deg');l.style.setProperty('--rz',Math.round(x*8)+'deg')});
 }
})();
