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
    const gap=Number(slider.value)/100,R=47,dist=R+gap*14,dx=89+yaw*32,dy=-54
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
    let pic='<g fill="none" stroke="#729bc8" stroke-dasharray="4 6"><path d="M-266 96L266 -96M-245 -44L245 44M0 -182V182"/></g>'
    for(const [x,y] of cells.sort((a,b)=>b[0]-b[1]-a[0]+a[1])){
      pic+='<g stroke-linejoin="round" stroke="#184e91" stroke-width="1.2" transform="translate('+(x-dx/2)+' '+(y-dy/2)+')">'
      pic+=poly(outer.map(shift),'#bdd9fc')
      for(const ring of [outer,inner])for(let i=0;i<6;i++){
        const p=ring[i],q=ring[(i+1)%6],facing=(q[0]-p[0])*dy-(q[1]-p[1])*dx<0
        if(facing!==(ring===outer))continue
        pic+=poly([p,q,shift(q),shift(p)],ring===outer?['#588dcd','#5485c8','#729fdb','#b6d7ff','#e5f2ff','#91bded'][i]:['#aacdfa','#78a6dd','#4b85cb','#bad6f9','#cfe5fe','#5089ce'][i])
      }
      pic+='<path fill-rule="evenodd" fill="#f8fcff" d="M'+points(outer)+'Z M'+points(inner)+'Z"/></g>'
    }
    svg.innerHTML=pic
    if(Math.abs(tx-yaw)>.01&&!still())frame=requestAnimationFrame(render)
  }
  function wake(){if(!frame)frame=requestAnimationFrame(render)}
  svg.addEventListener('pointermove',e=>{if(!still()&&fine.matches){const r=svg.getBoundingClientRect();tx=2*(e.clientX-r.left)/r.width-1;wake()}})
  svg.onpointerleave=()=>{tx=0;wake()}
  slider.oninput=wake
  render()
})
})()
