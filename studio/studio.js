(() => {
'use strict'
const $ = s=>document.querySelector(s)
const each = (s,f)=>document.querySelectorAll(s).forEach(f)
const base = new URL('../',document.currentScript.src)
const reduced=matchMedia('(prefers-reduced-motion:reduce)')
const still=()=>window.rbPaused||reduced.matches
const fine=matchMedia('(hover:hover) and (pointer:fine)')
const el=(tag,cls)=>Object.assign(document.createElement(tag),{className:cls})
const watch=(node,callback,options)=>new IntersectionObserver(entries=>callback(entries[0].isIntersecting),options).observe(node)
const move=(node,frames,ms,delay=0)=>{
  if(!still())node.animate(frames,{duration:ms,delay,easing:'cubic-bezier(.18,.8,.25,1)'})
}
const nav=$('.top nav'),name=$('.top .name')
if(name)name.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 32 34" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" aria-hidden="true"><path d="M2 11l14-7 14 7-14 7Z" fill="#f6fbff"/><path d="M2 17l14 7 14-7"/><path d="M2 23l14 7 14-7"/></svg>')
if(nav){
  const compact=matchMedia('(max-width:660px)')
  const button=el('button','menu-button')
  nav.id='main-nav'; nav.before(button)
  button.type='button';button.setAttribute('aria-controls',nav.id)
  function show(open){
    button.hidden=!compact.matches
    nav.hidden=compact.matches&&!open
    button.setAttribute('aria-expanded',String(!nav.hidden))
    button.textContent=open?'Close':'Menu'
  }
  show(false)
  compact.onchange=()=>show(false)
  button.onclick=()=>show(nav.hidden)
  addEventListener('keydown',e=>{if(e.key==='Escape'&&compact.matches&&!nav.hidden){show(false);button.focus()}})
  document.addEventListener('click',e=>{if(compact.matches&&!nav.hidden&&e.target!==button&&!nav.contains(e.target))show(false)})
}
if(!$("#feedback")&&!$("#print")){
 const a=el('a','float-contact')
 a.href=new URL('feedback/#request',base)
 a.innerHTML='<svg width="23" height="23" viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="1.8" aria-hidden="true"><path d="M14 4H4v16h16V10M18 3l3 3-9 9-4 1 1-4zM16 5l3 3"/></svg><span role="tooltip">Request a design</span>'
 a.setAttribute('aria-label','Request a design')
 document.body.append(a)
}
each('.knobs input[type=checkbox],.cad input[type=checkbox]',c=>c.setAttribute('role','switch'))
each('.waypoint',(node,i)=>node.dataset.number='0'+(i+1)+' / 04')
each('.print-options button',b=>{b.dataset.label=b.title;b.removeAttribute('title')})
each('.ticker',node=>{const copy=node.firstChild.cloneNode(true);copy.setAttribute('aria-hidden','true');node.append(copy)})
each('.btn',b=>{
  b.addEventListener('pointermove',e=>{
    if(still()||!fine.matches)return
    const r=b.getBoundingClientRect()
    b.style.translate=((e.clientX-r.left)/r.width-.5)*7+'px '+((e.clientY-r.top)/r.height-.5)*6+'px'
  })
  b.onpointerleave=()=>b.style.translate=''
})
each('.sleeves a',a=>a.onclick=e=>{
  if(still()||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
  e.preventDefault();a.classList.add('out')
  setTimeout(()=>location.assign(a.href),300)
})
each('.rooms a',a=>a.onclick=e=>{
  if(still()||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
  e.preventDefault()
  const row=a.closest('li')
  move(row,[{transform:'scale(1)'},{transform:'scale(1.045)',color:'#154f9a'}],200)
  setTimeout(()=>location.assign(a.href),175)
})
// Reveal only small details once. Real content always has its final layout.
const once=new IntersectionObserver((entries,obs)=>{
  let i=0
  for(const e of entries)if(e.isIntersecting){
    obs.unobserve(e.target)
    move(e.target,[{opacity:.8,transform:'translateY(8px)'},{opacity:1,transform:'none'}],440,Math.min(5,i++)*54)
  }
},{rootMargin:'0px 0px 30px'})
each('.wrap>h2,.books details,.exp-club,.exp-sport,.story-pair article,.demo-head h2,.questions details,.rooms h2',n=>once.observe(n))
each('.exp-metrics dd',d=>{
  const text=(d.querySelector('a')||d).firstChild,total=Number(text.data)
  if(!total)return
  let ran=false
  watch(d,on=>{
    if(!on||ran||still())return
    ran=true
    const start=performance.now()
    const frame=t=>{
      const p=Math.min(1,Math.max(0,(t-start)/1050))
      text.data=still()?total:Math.round(total*(1-(1-p)**3))
      if(p<1&&!still())requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
  })
})
function reveal(){
  each('.kin-letter',(node,i)=>move(node,[{opacity:.6,transform:'translateY(.13em)'},{opacity:1,transform:'translateY(-.03em)',offset:.73},{transform:'none'}],420,i*23))
}
if(!document.documentElement.classList.contains('printing'))reveal()
addEventListener('rb-loaded',reveal)
addEventListener('rb-motion',()=>{if(still())document.getAnimations().forEach(a=>{if(a.effect?.target?.closest?.('.launch,.books,.rooms,.story-pair'))a.cancel()})})
// Wire grid in the hero. One short pulse on entry, then only redraw on input.
const top=$('#top')
if(top&&!still()){
  const canvas=el('canvas',''),ctx=canvas.getContext('2d')
  canvas.id='field';canvas.setAttribute('aria-hidden','true');top.prepend(canvas)
  const visual=$('.launch-visual')
  let frame=0,x,y,tx,ty,visible=false,start=0
  function wake(){if(visible&&!frame&&!still())frame=requestAnimationFrame(paint)}
  function paint(t){
    frame=0
    if(!visible||still())return
    if(!start)start=t
    const r=top.getBoundingClientRect(),v=visual.getBoundingClientRect(),w=r.width,h=r.height,d=Math.min(2,devicePixelRatio)
    const cx=v.left-r.left+v.width*.52,cy=v.top-r.top+v.height*.43
    if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)}
    ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h)
    const ex=tx??cx,ey=ty??cy
    x=(x??cx)+(ex-(x??cx))*.16;y=(y??cy)+(ey-(y??cy))*.16
    const fade=ctx.createRadialGradient(cx,cy,18,cx,cy,v.width*.65)
    fade.addColorStop(0,'#367ad73d');fade.addColorStop(.62,'#367ad727');fade.addColorStop(1,'#367ad700')
    ctx.strokeStyle=fade;ctx.lineWidth=.75
    const pulse=Math.max(0,1-(t-start)/1700)
    function point(a,b){
      const dx=a-x,dy=b-y,m=(.42+pulse*.3)*Math.exp(-(dx*dx+dy*dy)/23500)
      return [a-dx*m,b-dy*m]
    }
    const step=32,shift=-r.top*.08%step
    ctx.beginPath()
    for(let i=0;i<w+step;i+=step)for(let j=-step;j<h+step;j+=8){
      const p=point(i,j+shift)
      if(j===-step)ctx.moveTo(...p);else ctx.lineTo(...p)
    }
    for(let j=-step;j<h+step;j+=step)for(let i=0;i<w+step;i+=8){
      const p=point(i,j+shift)
      if(!i)ctx.moveTo(...p);else ctx.lineTo(...p)
    }
    ctx.stroke()
    if(pulse||Math.hypot(x-ex,y-ey)>.4)wake()
  }
  top.addEventListener('pointermove',e=>{const r=top.getBoundingClientRect();tx=e.clientX-r.left;ty=e.clientY-r.top;wake()},{passive:true})
  top.addEventListener('pointerleave',()=>{tx=ty=null;wake()})
  watch(top,on=>{visible=on;wake()})
  new ResizeObserver(wake).observe(top)
  addEventListener('scroll',wake,{passive:true})
  addEventListener('rb-motion',()=>canvas.hidden=still())
  addEventListener('rb-loaded',()=>{start=0;wake()})
}
// Axonometric sketch. Each extruded tube has a back rim, inner walls and a front rim.
each('.hexes',figure=>{
  const svg=figure.querySelector('svg'),slider=figure.querySelector('input')
  const corners=r=>Array.from({length:6},(_,i)=>[r*.9*Math.cos(i*Math.PI/3),r*Math.sin(i*Math.PI/3)+r*.16*Math.cos(i*Math.PI/3)])
  let yaw=0,tx=0,frame=0
  function render(){
    frame=0;yaw+=(tx-yaw)*.23
    const gap=Number(slider.value)/100,R=52,dist=R+gap*15,dx=76+yaw*29,dy=-43
    const cells=[[0,0]]
    for(let i=0;i<6;i++){
      const a=Math.PI/6+i*Math.PI/3
      const x=Math.sqrt(3)*dist*Math.cos(a),y=Math.sqrt(3)*dist*Math.sin(a)
      cells.push([.9*x,y+.16*x])
    }
    const points=arr=>arr.map(p=>p.map(z=>z.toFixed(2)).join(',')).join(' ')
    const poly=(pts,c)=>'<polygon points="'+points(pts)+'" fill="'+c+'"/>'
    const shift=p=>[p[0]+dx,p[1]+dy]
    const outer=corners(R),inner=corners(R-5)
    let pic='<defs><clipPath id="bore"><polygon points="'+points(inner)+'"/></clipPath></defs><g fill="none" stroke="#729bc8" stroke-dasharray="4 6"><path d="M-266 96L266 -96M-245 -44L245 44M0 -182V182"/></g>'
    // Draw the shell behind the entire front plane so the seven openings stay clear.
    const start=([x,y])=>'<g stroke-linejoin="round" stroke="#184e91" stroke-width="1.2" transform="translate('+(x-dx/2)+' '+(y-dy/2)+')">'
    const sides=(ring,external,colors)=>ring.map((p,i)=>{
      const q=ring[(i+1)%6]
      const visible=(q[0]-p[0])*dy-(q[1]-p[1])*dx < 0
      return visible===external ? poly([p,q,shift(q),shift(p)],colors[i]) : ''
    }).join('')
    const shell=poly(outer.map(shift),'#bdd9fc')+sides(outer,true,['#588dcd','#5485c8','#729fdb','#b6d7ff','#e5f2ff','#91bded'])
    const opening='<g clip-path="url(#bore)">'+poly(inner,'#a3c5eb')+
      sides(inner,false,['#aacdfa','#78a6dd','#4b85cb','#bad6f9','#cfe5fe','#5089ce'])+
      '</g><path fill-rule="evenodd" fill="#f8fcff" d="M'+points(outer)+'Z M'+points(inner)+'Z"/>'
    cells.sort((a,b)=>(b[0]-a[0])*dx+(b[1]-a[1])*dy)
    for(const layer of [shell,opening])for(const cell of cells)pic+=start(cell)+layer+'</g>'
    svg.innerHTML=pic
    if(Math.abs(tx-yaw)>.01&&!still())frame=requestAnimationFrame(render)
  }
  function wake(){if(!frame)frame=requestAnimationFrame(render)}
  svg.addEventListener('pointermove',e=>{if(!still()&&fine.matches){const r=svg.getBoundingClientRect();tx=2*(e.clientX-r.left)/r.width-1;wake()}})
  svg.onpointerleave=()=>{tx=0;wake()}
  slider.oninput=wake
  render()
})
// A small, navigable workshop made from the same six links as the page index.
const rooms=$('.rooms')
if(rooms){
  const routes=[...rooms.querySelectorAll('a')]
  const stage=el('div','map-stage'),map=el('div','map'),button=el('button','map-toggle')
  const heading=rooms.previousElementSibling,bar=el('div','demo-line')
  heading.before(bar);bar.append(heading,button)
  stage.append(map);rooms.before(stage)
  button.type='button'
  function toggle(on){
    rooms.hidden=on;stage.hidden=!on
    button.textContent=on?'Show links':'Explore the workshop map'
    button.setAttribute('aria-pressed',String(on))
    if(on)move(map,[{transform:'translateZ(-160px) rotateX(9deg)',opacity:.5},{transform:'none',opacity:1}],420)
    window.ScrollTrigger?.refresh()
  }
  button.onclick=()=>toggle(stage.hidden)
  toggle(false)
  const scenes=[
    // Parts rack.
    '<path d="M42 143V48H218V143M42 93H218M42 137H218"/><path fill="#9bc6fa" d="M49 67h56l-5 23H54zM112 67h54l-5 23h-44zM58 110h65l-4 24H62zM132 110h65l-4 24h-57z"/><path d="M69 79h15m45 0h20m-71 43h18m58 0h20M178 90V58h12v32m6 0V55h12v35"/>',
    // Electronics bench and oscilloscope.
    '<rect x="52" y="67" width="112" height="66" rx="5" fill="#d9edff"/><rect x="60" y="75" width="72" height="47" fill="#fff"/><path d="M62 99h14V85h15v27h15V85h15v14h9"/><circle cx="148" cy="86" r="7"/><circle cx="148" cy="110" r="7"/><path d="M176 132q2-22 30-13t-4-27V73m-18 46V69h17m-22 63h38"/><circle cx="201" cy="65" r="8" fill="#79baff"/>',
    // CAD workstation.
    '<rect x="52" y="46" width="150" height="78" rx="4" fill="#fff"/><path d="M68 47v75m112-75v76M117 124v10h-11m31-10v10h10m-77 7h108"/><path d="M122 56l31 15v29l-31 15-31-15V71z" fill="#94c7ff"/><path d="M91 71l31 14 31-14m-31 14v30m60-53h15m-15 7h15m-15 7h10"/>',
    // A small competition robot.
    '<path d="M51 124V99h135v25z" fill="#8abaef"/><path d="M83 98l38-50 56 31 16-9m-26 19 25 1m-102 9 34-40 48 26M62 98V79h30v10M68 87h16"/><circle cx="121" cy="53" r="7" fill="#eef7ff"/>'+[76,117,158].map(x=>'<circle cx="'+x+'" cy="122" r="16" fill="#bedcff"/><circle cx="'+x+'" cy="122" r="6" fill="#fff"/>').join(''),
    // Baseball and glove shelf.
    '<circle cx="107" cy="91" r="40" fill="#fff"/><path d="M86 57q36 35 0 69m42-69q-36 35 0 69" stroke-dasharray="4 4"/><path d="M67 138l10-15 14 9h33l12-9 12 15zM163 140l-2-76 21-22 13 23-7 75" fill="#b7d9ff"/><path d="M162 74h30m-28 40h23m-23 8h23"/>',
    // Mail slot and design brief.
    '<path d="M54 69l75-35 76 35v68H54z" fill="#9bc6fa"/><path d="M74 90V43h110v49l-55 40z" fill="#fff"/><path d="M88 57h65M88 68h40M88 79h73"/><path fill="#cee7ff" d="M54 69l75 45 76-45v68H54z"/><path d="M54 137l57-34m94 34-57-34"/>'
  ]
  const takeOff=(e,a)=>{
    if(still()||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
    e.preventDefault()
    const rect=a.getBoundingClientRect(),outer=map.getBoundingClientRect()
    map.style.transformOrigin=(rect.left-outer.left+rect.width/2)+'px '+(rect.top-outer.top+rect.height*.44)+'px'
    move(map,[{transform:'none'},{transform:'scale(2.8)',opacity:0}],380)
    setTimeout(()=>location.assign(a.href),320)
  }
  routes.forEach((route,i)=>{
    const a=el('a','bay')
    a.href=route.href
    a.innerHTML='<svg viewBox="0 0 260 172" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round"><path d="M0 0L28 24H232L260 0M28 24V144H232V24M0 172L28 144M232 144L260 172" stroke="#92b6e0" stroke-width="1.4"/><path d="M15 155H245" stroke-width="1" stroke="#92b6e0"/><g>'+scenes[i]+'</g></svg><span>'+route.textContent+' ↗</span>'
    a.onclick=e=>takeOff(e,a)
    map.append(a)
  })
  // Pixel seam tracks the edge of the workshop, without covering any content.
  const seam=el('div','seam')
  seam.setAttribute('aria-hidden','true')
  $('.wash').prepend(seam)
  for(let n=0;n<64;n++){
    const piece=el('i','')
    piece.style.setProperty('--cut',((n*31%17)-8)*2+'px')
    seam.append(piece)
  }
  let tick=0
  function trace(){
    tick=0
    const y=seam.getBoundingClientRect().top
    if(y<0||y>innerHeight||still())return
    seam.style.setProperty('--gap',Math.sin(Math.PI*y/innerHeight).toFixed(3))
  }
  addEventListener('scroll',()=>{if(!tick)tick=requestAnimationFrame(trace)},{passive:true})
  trace()
}
// A cluster of gear teeth scatters from the full stop when the cursor approaches.
const dot=$('.hero-title .dot')
if(dot&&fine.matches&&!still()){
  const cluster=el('span','pinions')
  cluster.setAttribute('aria-hidden','true')
  for(let i=0;i<7;i++){
    const gear=el('i','')
    const a=i*Math.PI*2/7
    gear.style.setProperty('--dx',Math.cos(a)*(i%2?36:52)+'px')
    gear.style.setProperty('--dy',Math.sin(a)*(i%2?36:52)+'px')
    gear.style.width=10+i%3*3+'px'
    cluster.append(gear)
  }
  dot.append(cluster)
}
})()
