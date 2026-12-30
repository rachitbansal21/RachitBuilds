(()=>{
 const root=document.querySelector('.journey-print');if(!root)return;
 const list=[...root.querySelectorAll('.about-timeline li')],track=root.querySelector('.filament-track'),button=root.querySelector('.journey-replay');
 let frame=0,start=0,done=false;
 function show(n){root.style.setProperty('--printed',(n*100)+'%');root.style.setProperty('--head-bottom',(n*100)+'%');root.dataset.complete=String(n>=1);list.forEach((li,i)=>li.classList.toggle('printed',n>=(list.length-i-.65)/list.length))}
 function run(t){if(window.rbPaused){show(1);frame=0;done=true;return}if(!start)start=t;let p=Math.min(1,(t-start)/5400);show(p);if(p<1)frame=requestAnimationFrame(run);else{done=true;frame=0}}
 function replay(){cancelAnimationFrame(frame);start=0;done=false;if(matchMedia('(prefers-reduced-motion: reduce)').matches||window.rbPaused){show(1);done=true;return}show(0);frame=requestAnimationFrame(run)}
 button.onclick=replay;
 new IntersectionObserver(([e])=>{if(e.isIntersecting&&!done&&!frame)replay()},{threshold:.05}).observe(root);
})();
