// Use the HTML as the catalog, including in the draggable view.
(() => {
  const $ = selector => document.querySelector(selector)
  const controls = [...document.querySelectorAll('[data-filter]')]
  const finder = $('#find'), toggle = $('#wall-mode'), gallery = $('#wall')
  const wall = gallery.querySelector('[tabindex]'), dialog = $('dialog.preview')
  const tags = {
    'rov-claw':'mate manipulator syringe hydraulic pvc water robot pla onshape',
    'candybot':'arduino stepper lcd coin quarter sound sensor vending machine onshape pla',
    frames:'gift mom dad photo stl pla', flashlight:'pico led emergency charger rgb',
    mousetrap:'flap reusable pla animal trap onshape', lumaflow:'ldr motor buzzer',
    'rgb-led':'color colour mixer switch potentiometer',
    'jingle-bell-piano':'music sound buttons piezo buzzer',
    'ultrasonic-scale':'music buzzer sensor distance theremin'
  }
  const all = [...document.querySelectorAll('.tile,.circuits li')].map((el,i) => {
    const link = el.querySelector('h3 a'), image = el.querySelector('img')
    const id = link.getAttribute('href').split('/')[1], title = link.textContent
    const action = el.querySelector('.row a')
    const cad = el.matches('.tile'), arduino = !cad || id==='candybot'
    const text = [el.textContent,tags[id],cad?'3d print cad':'',arduino?'arduino':''].join(' ').toLowerCase()
    const button = document.createElement('button')
    button.className='plain peek'
    button.textContent='Quick look'
    button.setAttribute('aria-label','Quick look at '+title)
    button.setAttribute('aria-haspopup','dialog')
    button.onclick=()=>open(i)
    action.parentElement.append(button)
    return {el,link,image,id,title,action,cad,arduino,text,i}
  })
  function open(index) {
    const {el,link,image,title,action}=all[index]
    dialog.querySelector('img').src=image.src
    dialog.querySelector('h2').textContent=title
    dialog.querySelector('p').textContent=el.querySelector('p').textContent
    const [a,b]=dialog.querySelectorAll('a')
    a.href=link.href; b.href=action.href; b.textContent=action.textContent
    dialog.showModal()
  }
  dialog.querySelector('button').onclick=()=>dialog.close()
  dialog.onclick=e=>{if(e.target===dialog) dialog.close()}
  let category='all', found=[], free=false
  function filter() {
    const query=finder.value.trim().toLowerCase().split(/\s+/)
    found=all.filter(t=>{
      const show=(category==='all'||t[category]) && query.every(word=>t.text.includes(word))
      t.el.hidden=!show
      return show
    })
    const count=found.length
    $('#matches').textContent=count ? count+' project'+(count===1?'':'s') : 'No matches. Try a tool, material or project name.'
    $('#clear').hidden=!finder.value && category==='all'
    $('#printed').hidden=free||!found.some(x=>x.cad)
    $('#circuits').hidden=free||!found.some(x=>!x.cad)
    $('#vex').hidden=free||count!==all.length
    gallery.hidden=!free||!count
    controls.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===category)))
    toggle.setAttribute('aria-pressed',String(free))
    toggle.textContent=free?'List view':'Drag gallery'
    $('#printed .tiles').classList.toggle('filtered',count!==all.length)
    if(!gallery.hidden) reset()
    window.ScrollTrigger?.refresh()
  }
  controls.forEach(b=>b.onclick=()=>{category=b.dataset.filter;filter()})
  finder.oninput=filter
  toggle.onclick=()=>{free=!free;filter()}
  $('#clear').onclick=()=>{finder.value='';category='all';filter();finder.focus()}
  // Recycle a small window of tiles as the visitor drags in either axis.
  let x=0,y=0,w,h,drag,frame,cols,nodes=[],selected=0
  const mod=(i,n)=>(i%n+n)%n
  function draw() {
    const cx=Math.round(-x/w),cy=Math.round(-y/h)
    selected=mod(cx+cols*cy,found.length)
    for(const node of nodes){
      const i=cx+node.dx,j=cy+node.dy
      const item=found[mod(i+j*cols,found.length)]
      if(node.item!==item){
        node.item=item;node.img.src=item.image.src;node.label.textContent=item.title
      }
      node.el.style.transform='translate3d('+(i*w+x-w/2)+'px,'+(j*h+y-h/2)+'px,0)'
      node.el.classList.toggle('center',i===cx&&j===cy)
    }
    const name=gallery.querySelector('.row span')
    if(name.textContent!==found[selected].title) name.textContent=found[selected].title
  }
  function reset(){
    if(gallery.hidden||!wall.clientWidth)return
    cancelAnimationFrame(frame);x=y=0;drag=null;wall.replaceChildren();nodes=[]
    w=Math.min(340,Math.max(190,wall.clientWidth*.32));h=w*.73
    cols=Math.max(1,Math.round(Math.sqrt(found.length)))
    const a=Math.ceil(wall.clientWidth/(2*w))+1,b=Math.ceil(wall.clientHeight/(2*h))+1
    for(let dy=-b;dy<=b;dy++)for(let dx=-a;dx<=a;dx++){
      const el=document.createElement('div'),img=document.createElement('img'),label=document.createElement('span')
      img.alt='';el.setAttribute('aria-hidden','true')
      el.style.width=w-14+'px';el.style.height=h-14+'px'
      el.append(img,label);wall.append(el)
      nodes.push({dx,dy,el,img,label})
    }
    draw()
  }
  function settle(tx,ty) {
    cancelAnimationFrame(frame)
    function step(){
      const end=window.rbPaused || Math.hypot(tx-x,ty-y)<.55
      x=end?tx:x+(tx-x)*.17;y=end?ty:y+(ty-y)*.17
      draw()
      if(!end)frame=requestAnimationFrame(step)
    }
    step()
  }
  wall.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    cancelAnimationFrame(frame)
    drag={x:e.clientX,y:e.clientY,startX:x,startY:y,time:e.timeStamp,vx:0,vy:0,item:nodes.find(n=>n.el.contains(e.target))?.item}
    wall.setPointerCapture(e.pointerId)
  }
  wall.onpointermove=e=>{
    if(!drag||!e.isPrimary)return
    const nx=drag.startX+e.clientX-drag.x,ny=drag.startY+e.clientY-drag.y
    const dt=Math.max(8,e.timeStamp-drag.time)
    drag.vx=(nx-x)/dt;drag.vy=(ny-y)/dt;drag.time=e.timeStamp
    x=nx;y=ny;draw()
  }
  wall.onpointerup=e=>{
    if(!drag||!e.isPrimary)return
    const d=drag;drag=null
    if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<7&&d.item){open(d.item.i);return}
    const power=window.rbPaused||e.timeStamp-d.time>80?0:110
    settle(Math.round((x+d.vx*power)/w)*w,Math.round((y+d.vy*power)/h)*h)
  }
  wall.onlostpointercapture=wall.onpointercancel=()=>{drag=null}
  const move=(a,b=0)=>settle((Math.round(x/w)-a)*w,(Math.round(y/h)-b)*h)
  wall.onkeydown=e=>{
    const delta={ArrowRight:[1],ArrowLeft:[-1],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
    if(delta){e.preventDefault();move(...delta)}
    if(e.key==='Enter')open(found[selected].i)
  }
  const [prev,next,preview]=gallery.querySelectorAll('button')
  prev.onclick=()=>move(-1);next.onclick=()=>move(1);preview.onclick=()=>open(found[selected].i)
  new ResizeObserver(reset).observe(wall)
  $('.browse').hidden=false
  filter()
})()
