(()=>{
 const reel=document.querySelector('#reel'),movies=reel.querySelector('#movies'),video=movies.querySelector('video'),film=reel.querySelector('#film'),toggle=reel.querySelector('#switch-view'),chapters=movies.querySelector('.chapters');
 const clips={
  claw:['rov-claw','MATE ROV Claw demonstration','The claw rolls to grip a bucket handle and coral stem on the pool floor, then rises to the float and handshake near the surface.','dive-4k','dive-hd','dive'],
  flash:['flashlight','WALL-E flashlight demonstration','Master switch, power button, color and hue, and brightness.','controls-4k','controls-hd','poster'],
  candy:['candybot','CandyBot demonstration','The LCD responds to the coin, the hopper feeds the wheel, and candy drops into the tray.','motion','mobile','poster']
 };
 let current='claw',visible=false, fallback=false, pending=0;
 function sync(){
  if(!visible||movies.hidden||window.rbPaused||document.hidden||reel.closest('section').hidden)video.pause();
  else video.play().catch(()=>{});
 }
 function switchView(sim){
  film.hidden=!sim;movies.hidden=sim;
  toggle.textContent=sim?'Return to demonstration':'Try the interactive simulation';
  toggle.setAttribute('aria-expanded',String(sim));
  film.dataset.shot=current;if(sim)film.querySelector('[data-film="'+current+'"]').click();
  sync();
 }
 function url(file){return '../'+clips[current][0]+'/assets/'+file+'.mp4'}
 function load(useFallback=false){
  fallback=useFallback;
  const file=clips[current][useFallback?4:3];
  video.poster='../'+clips[current][0]+'/assets/'+clips[current][5]+'.webp';
  if(video.getAttribute('src')!==url(file)){video.src=url(file);video.load()}
  sync();
 }
 video.addEventListener('error',()=>{if(!fallback){pending=video.currentTime||0;load(true)}});
 video.addEventListener('loadedmetadata',()=>{if(pending){video.currentTime=Math.min(pending,video.duration||pending);pending=0}sync()});
 function choose(key){
  current=key;pending=0;
  const [folder,title,desc]=clips[key];
  for(const b of reel.querySelectorAll('[data-clip]'))b.setAttribute('aria-pressed',String(b.dataset.clip===key));
  movies.querySelector('strong').textContent=title;movies.querySelector('p').textContent=desc;
  movies.querySelector('a').href='../'+folder+'/';video.setAttribute('aria-label',title);
  chapters.hidden=key!=='claw';toggle.hidden=key==='candy';load();switchView(false);
 }
 for(const b of reel.querySelectorAll('[data-clip]'))b.onclick=()=>choose(b.dataset.clip);
 for(const b of chapters.children)b.onclick=()=>{pending=Number(b.dataset.seek);if(video.readyState){video.currentTime=pending;pending=0}sync()};
 video.addEventListener('timeupdate',()=>{
  for(const b of chapters.children)b.setAttribute('aria-pressed',String(Math.floor(video.currentTime/5)===Number(b.dataset.seek)/5))
 });
 toggle.onclick=()=>switchView(film.hidden);
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()}).observe(reel);
 window.addEventListener('rb-motion',sync);window.addEventListener('hashchange',sync);
 document.addEventListener('visibilitychange',sync);
 video.addEventListener('click',sync);
 load();
})();
