(()=>{
 if(!matchMedia('(any-pointer:coarse), (max-width:1100px)').matches)return;
 for(const canvas of document.querySelectorAll('canvas:is(#model,#cad,#cad-canvas,#canvas),.play-stage canvas,.bench canvas')){
  const b=document.createElement('button');
  const toss=canvas.closest('.play-stage');
  b.className='gesture';b.type='button';
  function mode(full){
   canvas.classList.toggle('free-touch',full);
   b.setAttribute('aria-pressed',String(full));
   b.textContent=full?'Allow page scrolling':toss?'Enable free throwing':'Enable full rotation';
  }
  mode(false);
  b.onclick=()=>mode(!canvas.classList.contains('free-touch'));
  const parent=toss||canvas.closest('.bench')||canvas.parentElement;
  parent.after(b);
  if(!toss&&!canvas.closest('.bench'))new IntersectionObserver(([e])=>{b.hidden=!e.isIntersecting},{rootMargin:'200px'}).observe(canvas)
 }
})();
