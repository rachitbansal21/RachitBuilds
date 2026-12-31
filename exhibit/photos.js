(() => {
// Keep the original photo and its alternative text accessible at all times.
const about = document.querySelector('.next-photo')
if (about) {
  const photos = [['rov-claw/assets/claw.jpg','ROV claw'],['flashlight/assets/flashlight-actual.webp','WALL-E flashlight'],['candybot/assets/IMG_2439.jpg','CandyBot'],['frames/assets/printed.jpg','Mom frame'],['candybot/assets/IMG_2442.jpg','Coin detector'],['mousetrap/assets/prototype.webp','Humane mousetrap'],['frames/assets/back.jpg','Engraved message']]
  const img=about.querySelector('img'),label=about.querySelector('span')
  const holder=document.createElement('div'),canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
  holder.className='print-photo'
  img.before(holder);holder.append(img,canvas)
  canvas.hidden=true; canvas.setAttribute('aria-hidden','true')
  let index=0,busy=false,frame=0,x=0,y=0,strength=0,overlay
  function stop(){
    cancelAnimationFrame(frame);frame=0;strength=0;canvas.hidden=true
    img.style.opacity='';overlay?.remove()
  }
  addEventListener('rb-motion',stop)
  function ripple(){
    frame=0
    if(strength<.2||busy||window.rbPaused){stop();return}
    const w=canvas.width,h=canvas.height
    ctx.clearRect(0,0,w,h)
    const s=Math.min(w/img.naturalWidth,h/img.naturalHeight)
    const tw=img.naturalWidth*s,th=img.naturalHeight*s
    for(let j=0;j<th;j+=3){
      const z=j+(h-th)/2-y,dx=Math.cos(z*.031+strength*.24)*strength*Math.exp(-z*z/42000)
      ctx.drawImage(img,0,j/s,img.naturalWidth,3/s,(w-tw)/2+dx,j+(h-th)/2,tw,3.2)
    }
    strength*=.9;frame=requestAnimationFrame(ripple)
  }
  holder.onpointermove=e=>{
    if(e.pointerType!=='mouse'||busy||window.rbPaused||!img.naturalWidth)return
    const r=img.getBoundingClientRect()
    if(!r.width||!r.height)return
    if(!frame){
      canvas.width=Math.round(r.width*2);canvas.height=Math.round(r.height*2)
      img.style.opacity='0';canvas.hidden=false
      frame=requestAnimationFrame(ripple)
    }
    y=(e.clientY-r.top)*2;strength=Math.min(16,strength+Math.abs(x-e.clientX)*.6)
    x=e.clientX
  }
  about.onclick=async()=>{
    if(busy)return
    busy=true;stop()
    const next=(index+1)%photos.length,[file,caption]=photos[next],photo=new Image()
    photo.src='../'+file
    try{await photo.decode()}catch{busy=false;index=next;return}
    if(!window.rbPaused){
      overlay=document.createElement('div');overlay.className='quilt';overlay.setAttribute('aria-hidden','true')
      const w=img.clientWidth,h=img.clientHeight,s=Math.min(w/img.naturalWidth,h/img.naturalHeight)
      const tw=img.naturalWidth*s,th=img.naturalHeight*s
      for(let j=0;j<20;j++){
        const tile=document.createElement('i'),col=j%5,row=Math.floor(j/5)
        tile.style.background='var(--c) url("'+img.src+'") '+((w-tw)/2-col*w/5)+'px '+((h-th)/2-row*h/4)+'px / '+tw+'px '+th+'px no-repeat'
        overlay.append(tile)
        tile.animate([{transform:'rotateY(0)'},{transform:'rotateY(94deg)'}],{duration:315,delay:(row+col)*32,easing:'ease-in-out',fill:'both'})
      }
      holder.append(overlay)
    }
    img.src=photo.src;img.alt=caption;label.textContent=caption+' · Next photo →';index=next
    about.setAttribute('aria-label',caption+'. Show next project photo')
    if(overlay)await Promise.allSettled(overlay.getAnimations({subtree:true}).map(a=>a.finished))
    overlay?.remove();overlay=null;busy=false
  }
}

const story = document.querySelector('.inside')
if (!story) return
const steps = [...story.querySelectorAll('.rb-steps button')], picture = story.querySelector('img'), video = story.querySelector('video')
const shots = [['IMG_2442', 'Coin holder and sound sensor'], ['IMG_2443', 'Printed dispenser and stepper motor'], ['IMG_2439', 'CandyBot demonstration']]
steps.forEach((b, i) => { b.onclick = () => {
  steps.forEach((s, n) => s.setAttribute('aria-pressed', String(n === i)))
  picture.hidden = i === 2; video.hidden = i !== 2
  picture.src = 'assets/' + shots[i][0] + '.jpg'; picture.alt = shots[i][1]; story.querySelector('figcaption').textContent = shots[i][1]
  if (i === 2 && !window.rbPaused) video.play().catch(() => {}); else video.pause()
} })
})()
