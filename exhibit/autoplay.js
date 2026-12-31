// Project demonstrations are silent loops, with no native timeline or chrome.
(() => {
 for(const video of document.querySelectorAll('video[data-film-fallback]')){
  let visible=false,fallback=false;
  function recover(){
   if(fallback)return;
   fallback=true;video.src=video.dataset.filmFallback;video.load();sync();
  }
  function sync(){
   if(!visible||video.hidden||window.rbPaused||document.hidden)video.pause();
   else video.play().catch(()=>{});
  }
  video.addEventListener('error',recover);
  if(video.error)recover();
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(video);
  window.addEventListener('rb-motion',sync);
  document.addEventListener('visibilitychange',sync);
  video.addEventListener('click',sync);
  sync();
 }
})();
