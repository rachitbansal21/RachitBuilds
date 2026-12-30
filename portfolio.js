(()=>{
const q=s=>document.querySelector(s);
let setting;
try{setting=localStorage.getItem('rb-motion')}catch{}
window.rbPaused=setting?setting==='pause':matchMedia('(prefers-reduced-motion: reduce)').matches;
function motion(){
 const paused=window.rbPaused;
 document.documentElement.classList.toggle('rb-still',paused);
 document.querySelectorAll('[data-motion]').forEach(b=>{b.textContent=paused?'Resume animations':'Pause animations'});
 const gears=q('#play');
 if(gears&&gears.classList.contains('stopped')!==paused)gears.click();
 if(paused){
  document.querySelectorAll('video').forEach(v=>v.pause());
  const spin=q('#spin[aria-pressed="true"]');if(spin)spin.click()
 }
 window.dispatchEvent(new Event('rb-motion'))
}
document.querySelectorAll('[data-motion]').forEach(b=>b.onclick=()=>{
 window.rbPaused=!window.rbPaused;
 try{localStorage.setItem('rb-motion',window.rbPaused?'pause':'play')}catch{}
 motion()
});
motion();
document.querySelectorAll('[data-resume]').forEach(b=>b.onclick=()=>window.print());
const media=q('.rb-media');
if(media){
 const candy=media.dataset.project==='candybot';
 const photos=candy?[['IMG_2439','CandyBot prototype'],['IMG_2442','Coin holder and sensor'],['IMG_2443','Dispenser and motor']]:[['printed','Mom frame, as printed'],['mom','Mom frame, cleaned-up photo'],['dad','Dad frame · CAD visualization'],['back','Engraved message on the back']];
 const fig=media.querySelector('figure'),img=fig.querySelector('img'),vid=media.querySelector('video'),model=media.querySelector('[data-print]'),buttons=media.querySelectorAll('.rb-media-buttons button');
 for(const b of buttons)b.onclick=()=>{
  const key=b.dataset.show;
  fig.hidden=!!key;model.hidden=key!=='print';
  if(vid){vid.hidden=key!=='video';if(vid.hidden||window.rbPaused)vid.pause();else vid.play().catch(()=>{})}
  if(!key){const [src,title]=photos[+b.dataset.photo];img.src='assets/'+src+'.jpg';img.alt=title;fig.querySelector('figcaption').textContent=title}
  for(const x of buttons)x.setAttribute('aria-pressed',String(x===b))
 }
 return
}
const steps=document.querySelectorAll('.rb-steps button'),picture=q('.rb-story img'),video=q('.rb-story video');
const shots=[['IMG_2442','Coin holder and sound sensor'],['IMG_2443','Printed dispenser and stepper motor'],['IMG_2439','CandyBot · CAD animation']];
function stage(i){
 steps.forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)));
 const [file,label]=shots[i];picture.hidden=i===2;video.hidden=i!==2;
 picture.src='candybot/assets/'+file+'.jpg';picture.alt=label;q('.rb-story figcaption').textContent=label;
 if(i===2&&!window.rbPaused)video.play().catch(()=>{});else video.pause()
}
steps.forEach((b,i)=>b.onclick=()=>stage(i));
const about=q('.rb-about-photo');
const photos=[['candybot/assets/IMG_2439.jpg','CandyBot'],['frames/assets/printed.jpg','Mom frame'],['candybot/assets/IMG_2442.jpg','Coin detector'],['rov-claw/assets/claw.jpg','ROV claw'],['mousetrap/assets/prototype.webp','Humane mousetrap'],['frames/assets/back.jpg','Engraved message']];
let i=0;
about.onclick=()=>{i=(i+1)%photos.length;const [file,label]=photos[i];about.querySelector('img').src=file;about.querySelector('img').alt=label;about.querySelector('span').textContent=label+' (click for the next photo)'};
const form=q('#feedback'),topic=new URL(location.href).searchParams.get('item');
form.elements.topic.selectedIndex=({candybot:0,frames:1,claw:2})[topic]??4;
form.elements.comment.addEventListener('input',()=>{form.elements.comment.removeAttribute('aria-invalid');q('#feedback-status').textContent=''})
form.onsubmit=e=>{
 e.preventDefault();const f=new FormData(form),title=f.get('topic')+' feedback',rating=f.get('rating'),message=f.get('comment').trim();
 if(!message){form.elements.comment.setAttribute('aria-invalid','true');q('#feedback-status').textContent='Please enter a comment before sending feedback.';form.elements.comment.focus();return}
 const params=new URLSearchParams({title,body:(rating?'Rating: '+rating+'\n\n':'')+message});
 window.location.assign('https://github.com/rachitbansal21/RachitBuilds/issues/new?'+params)
};
})();

