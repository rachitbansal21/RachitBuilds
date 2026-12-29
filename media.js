(()=>{
 const reel=document.querySelector('#reel'),movies=reel.querySelector('#movies'),video=movies.querySelector('video'),film=reel.querySelector('#film'),toggle=reel.querySelector('#switch-view');
 const clips={
  claw:['rov-claw','testing','ROV Claw · Pool test','The tethered ROV enters the pool with the hydraulic claw mounted on its frame.'],
  flash:['flashlight','showcase','Flashlight · CAD animation','The shell lifts away to show the controls, lights and electronics, then the parts fit back together.'],
  candy:['candybot','demo','CandyBot · Prototype test','A quarter goes into the left slot and the dispenser on the right turns.'],
  frames:['frames','showcase','Christmas frames · CAD animation','The Mom and Dad frames turn to show how the red details fit onto each base.']
 };
 let current='claw',visible=false,manual=false;
 const start=()=>{if(visible&&!movies.hidden&&!window.rbPaused&&!manual&&!document.hidden)video.play().catch(()=>{})};
 function sync(){
  if(!visible||movies.hidden||window.rbPaused||document.hidden||reel.closest('section').hidden)video.pause();
  else start()
 }
 video.addEventListener('pause',()=>{if(visible&&!movies.hidden&&!window.rbPaused&&!document.hidden&&!reel.closest('section').hidden&&video.currentTime>0)manual=true});
 video.addEventListener('play',()=>manual=false);
 function switchView(sim){
  film.hidden=!sim;movies.hidden=sim;
  toggle.textContent=sim?'Return to video':'Try the interactive simulation';
  toggle.setAttribute('aria-expanded',String(sim));
  film.dataset.shot=current;if(sim)film.querySelector('[data-film="'+current+'"]').click();
  sync()
 }
 function choose(key){
  const [folder,name,title,desc]=clips[key];
  current=key;manual=false;
  for(const b of reel.querySelectorAll('[data-clip]'))b.setAttribute('aria-pressed',String(b.dataset.clip===key));
  movies.querySelector('strong').textContent=title;movies.querySelector('p').textContent=desc;
  movies.querySelector('a').href=folder+'/';video.setAttribute('aria-label',title);
  video.src=folder+'/assets/'+name+'.mp4';video.load();
  toggle.hidden=!['claw','flash'].includes(key);switchView(false)
 }
 for(const b of reel.querySelectorAll('[data-clip]'))b.onclick=()=>choose(b.dataset.clip);
 toggle.onclick=()=>switchView(film.hidden);
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()}).observe(reel);
 window.addEventListener('rb-motion',sync);window.addEventListener('hashchange',sync);
 document.addEventListener('visibilitychange',sync);
})();
