(()=>{
 const word=document.querySelector('.hero-title h1');if(word)for(const l of word.querySelectorAll('.kin-letter')){
  l.addEventListener('pointermove',e=>{let r=l.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;l.style.setProperty('--rx',Math.round(-y*35+12)+'deg');l.style.setProperty('--ry',Math.round(x*40)+'deg');l.style.setProperty('--rz',Math.round(x*8)+'deg')});
 }
 const root=document.querySelector('.journey-print');if(!root)return;
 const list=[...root.querySelectorAll('.about-timeline li')],track=root.querySelector('.filament-track'),button=root.querySelector('.journey-replay');
 let frame=0,start=0,done=false;
 function show(n){root.style.setProperty('--printed',(n*100)+'%');root.style.setProperty('--head-bottom',(n*100)+'%');root.dataset.complete=String(n>=1);list.forEach((li,i)=>li.classList.toggle('printed',n>=(list.length-i-.65)/list.length))}
 function run(t){if(window.rbPaused){show(1);frame=0;done=true;return}if(!start)start=t;let p=Math.min(1,(t-start)/5400);show(p);if(p<1)frame=requestAnimationFrame(run);else{done=true;frame=0}}
 function replay(){cancelAnimationFrame(frame);start=0;done=false;if(matchMedia('(prefers-reduced-motion: reduce)').matches||window.rbPaused){show(1);done=true;return}show(0);frame=requestAnimationFrame(run)}
 button.onclick=replay;
 new IntersectionObserver(([e])=>{if(e.isIntersecting&&!done&&!frame)replay()},{threshold:.05}).observe(root);
})();

(()=>{
 const grid=document.querySelector('.achievement-grid');
 const stats=[...grid.querySelectorAll('dd')].filter(el=>el.textContent!=='2030').map(el=>[el,el.textContent]);
 let raf;
 function count(){
  cancelAnimationFrame(raf);let start=performance.now();
  function update(t){
   const f=window.rbPaused?1:Math.min(1,(t-start)/1900);
   for(let [el,label] of stats)el.textContent=label.replace(/\d+/,n=>String(Math.round(+n*f))).replace(/^1 years/,"1 year");
   if(f<1)raf=requestAnimationFrame(update)
  }
  raf=requestAnimationFrame(update)
 }
 new IntersectionObserver(([e])=>{if(e.isIntersecting)count()}).observe(grid);
 document.querySelector('.journey-replay').addEventListener('click',count)
})();
