(()=>{
 const reel=document.querySelector('#reel'),movies=reel.querySelector('#movies'),video=movies.querySelector('video'),film=reel.querySelector('#film'),toggle=reel.querySelector('#switch-view');
 const clips={
  claw:['rov-claw','ROV Claw · School challenge','A CAD simulation of the bucket, coral, float and handshake challenges at Tesla STEM.'],
  flash:['flashlight','WALL-E Flashlight · Controls','The master switch powers the LEDs. The two buttons change color and hue, and the dial adjusts brightness.'],
  candy:['candybot','CandyBot · One quarter','The LCD responds to the coin, the hopper feeds the wheel, and candy drops into the tray.']
 };
 const quality=movies.querySelector('select'),chapters=movies.querySelector('.chapters');
 let current='claw',visible=false,manual=false,pending=0,loadId=0;
 const start=()=>{if(!reel.closest('section').hidden&&visible&&!movies.hidden&&!window.rbPaused&&!manual&&!document.hidden)video.play().catch(()=>{})};
 function sync(){
  if(!visible||movies.hidden||window.rbPaused||document.hidden||reel.closest('section').hidden)video.pause();
  else start()
 }
 video.addEventListener('pause',()=>{if(video.readyState>=2&&!video.seeking&&visible&&!movies.hidden&&!window.rbPaused&&!document.hidden&&!reel.closest('section').hidden&&video.currentTime>0)manual=true});
 video.addEventListener('play',()=>manual=false);
 function switchView(sim){
  film.hidden=!sim;movies.hidden=sim;
  toggle.textContent=sim?'Return to video':'Try the interactive simulation';
  toggle.setAttribute('aria-expanded',String(sim));
  film.dataset.shot=current;if(sim)film.querySelector('[data-film="'+current+'"]').click();
  sync()
 }
 function load(time=0){
  const id=++loadId,folder=clips[current][0],src=folder+'/assets/'+(quality?.value||'mobile')+'.mp4';
  video.poster=folder+'/assets/poster.webp';pending=time;
  video.onloadedmetadata=()=>{if(id===loadId&&pending>0)video.currentTime=pending};
  video.oncanplay=()=>{if(id===loadId){video.oncanplay=null;sync()}};
  video.src=src;video.load();sync()
 }
 if(quality){
  quality.value=matchMedia('(max-width:900px)').matches||navigator.connection?.saveData?'mobile':'motion';
  quality.onchange=()=>load(video.currentTime);
  video.addEventListener('error',()=>{
   if(quality.value==='motion'){quality.value='mobile';load(video.currentTime||pending)}
  })
 }
 function choose(key){
  const [folder,title,desc]=clips[key];current=key;manual=false;
  for(const b of reel.querySelectorAll('[data-clip]'))b.setAttribute('aria-pressed',String(b.dataset.clip===key));
  movies.querySelector('strong').textContent=title;movies.querySelector('p').textContent=desc;
  movies.querySelector('a').href=folder+'/';video.setAttribute('aria-label',title);
  chapters.hidden=key!=='claw';toggle.hidden=key==='candy';
  load();switchView(false)
 }
 for(const b of reel.querySelectorAll('[data-clip]'))b.onclick=()=>choose(b.dataset.clip);
 for(const b of chapters.children)b.onclick=()=>{
  pending=Number(b.dataset.seek);if(video.readyState)video.currentTime=pending;
  manual=false;video.play().catch(()=>{})
 };
 video.addEventListener('timeupdate',()=>{
  for(const b of chapters.children)b.setAttribute('aria-pressed',String(Math.floor(video.currentTime/5)===Number(b.dataset.seek)/5))
 });
 for(const b of document.querySelectorAll('[data-filter]'))b.addEventListener('click',()=>{
  const arduino=b.dataset.filter==='Arduino';
  for(const btn of reel.querySelectorAll('[data-clip]'))btn.hidden=arduino&&btn.dataset.clip!=='candy';
  choose(arduino?'candy':'claw')
 });
 document.querySelector('.feature-film').addEventListener('click',()=>document.querySelector('[data-filter="All"]').click());
 toggle.onclick=()=>switchView(film.hidden);
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()}).observe(reel);
 window.addEventListener('rb-motion',sync);window.addEventListener('hashchange',sync);
 document.addEventListener('visibilitychange',sync);
 load()
})();
