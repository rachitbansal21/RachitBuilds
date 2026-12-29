/* Interactive, original CAD exhibit: a shared mesh cache and three WebGL scenes. */
(()=>{
'use strict';
const root=document.querySelector('.rb-home');if(!root)return;
const items=[
 {key:'dispenser',name:'CandyBot dispenser',type:'Arduino · Mechanical',url:'candybot/',photo:'candybot/assets/dispenser-clean.jpg'},
 {key:'coin',name:'Coin holder',type:'Mechanical assembly',url:'candybot/#lab',photo:'candybot/assets/coin-clean.jpg'},
 {key:'claw',name:'ROV claw',type:'Hydraulic robotics',url:'rov-claw/',photo:'rov-claw/assets/claw.jpg'},
 {key:'flash',name:'WALL-E flashlight',type:'Electronics · CAD',url:'flashlight/',photo:'flashlight/assets/final.jpg'},
 {key:'mom',name:'Mom frame',type:'3D printing',url:'frames/?part=mom#cad',photo:'frames/assets/mom.jpg'},
 {key:'dad',name:'Dad frame',type:'3D printing',url:'frames/?part=dad#cad',photo:'frames/assets/dad.jpg'},
 {key:'stand',name:'Frame stand',type:'Functional CAD',url:'frames/?part=stand#cad',photo:'frames/assets/mom.jpg'}
];
const baseAngle=[.52,.65,.83,.35,.25,-.27,.72],baseTilt=[.22,.22,.65,.35,.13,.13,.38];
const easeAngle=(current,target,dt)=>current+Math.atan2(Math.sin(target-current),Math.cos(target-current))*Math.min(1,dt*4);
const reduced=()=>window.rbPaused;
const cache=new Map();
function rgb(c){return Array.isArray(c)?c:c.slice(1).match(/../g).map(x=>parseInt(x,16)/255)}
function geometry(key){
 if(cache.has(key))return cache.get(key);
 const promise=readCAD(key).then(gs=>{
  let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(let g of gs)for(let v of g.v)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],v[k]);hi[k]=Math.max(hi[k],v[k])}
  const size=Math.max(...hi.map((v,i)=>v-lo[i]))||1,mid=hi.map((v,i)=>(v+lo[i])/2),data=[],ranges=[];
  for(let g of gs){
   const start=data.length/9;const pts=g.v.map(v=>[(v[0]-mid[0])/size,(v[2]-mid[2])/size,-(v[1]-mid[1])/size]),c=rgb(g.c);
   for(let t of g.t){const [a,b,d]=t.map(i=>pts[i]);if(!a||!b||!d)continue;let x=b.map((v,i)=>v-a[i]),y=d.map((v,i)=>v-a[i]),n=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]],l=Math.hypot(...n);if(l<1e-8)continue;for(let p of [a,b,d])data.push(...p,...n.map(x=>x/l),...c)}
  ranges.push([start,data.length/9-start])}return {values:new Float32Array(data),ranges,mid,size,low:(lo[2]-mid[2])/size,high:(hi[2]-mid[2])/size}
 });promise.catch(()=>cache.delete(key));cache.set(key,promise);return promise;
}
function shader(gl,type,source){const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh}
function program(gl,vs,fs){const p=gl.createProgram();gl.attachShader(p,shader(gl,gl.VERTEX_SHADER,vs));gl.attachShader(p,shader(gl,gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p}
const rotation=`vec3 ry(vec3 p,float a){return vec3(cos(a)*p.x+sin(a)*p.z,p.y,-sin(a)*p.x+cos(a)*p.z);}
vec3 rx(vec3 p,float a){return vec3(p.x,cos(a)*p.y-sin(a)*p.z,sin(a)*p.y+cos(a)*p.z);}
vec3 rz(vec3 p,float a){return vec3(cos(a)*p.x-sin(a)*p.y,sin(a)*p.x+cos(a)*p.y,p.z);}`;
function engine(canvas,offscreen=false){
 const gl=canvas.getContext('webgl',{antialias:true,alpha:true,premultipliedAlpha:false,preserveDrawingBuffer:offscreen});if(!gl)throw Error('WebGL unavailable');
 const p=program(gl,`attribute vec3 pos,nor,col; uniform vec3 center,angles;uniform vec2 view; uniform vec2 fit; uniform float size;
 varying vec3 N,C;varying float Y; ${rotation}
 void main(){Y=pos.y;vec3 v=rz(rx(ry(pos,angles.y),angles.x),angles.z)*size+center; v=ry(rx(v,view.x),view.y); gl_Position=vec4(v.xy*fit,-v.z*.10,1.);N=rz(rx(ry(nor,angles.y),angles.x),angles.z);N=ry(rx(N,view.x),view.y);C=col;}`,
 `precision mediump float;varying vec3 N,C;varying float Y;uniform float opacity;
   uniform float cut;
  void main(){
    if(Y>cut)discard;
    if(length(N)<.1){gl_FragColor=vec4(C,opacity);return;}
    vec3 n=normalize(N);if(!gl_FrontFacing)n=-n;
    vec3 L=normalize(vec3(-.55,.83,.66)),V=vec3(0.,0.,1.);
    float key=max(dot(n,L),0.),edge=pow(1.-abs(n.z),3.);
    vec3 R=reflect(-V,n);
    float softbox=smoothstep(.64,.95,dot(R,normalize(vec3(-.72,.6,.42))));
    float strip=smoothstep(.935,.993,dot(R,normalize(vec3(.9,.25,.4))));
    vec3 fill=mix(vec3(.23,.24,.27),vec3(.75,.82,.90),n.y*.5+.5);
    vec3 color=C*(fill+.62*key+.12*max(0.,n.z))+.19*softbox+.28*strip+.12*edge;
    gl_FragColor=vec4(color,opacity);
  }`);
 const u=Object.fromEntries(['view','cut','center','angles','fit','size','opacity'].map(k=>[k,gl.getUniformLocation(p,k)])),a=Object.fromEntries(['pos','nor','col'].map(k=>[k,gl.getAttribLocation(p,k)])),meshes=new Map();
 let fit=[1,1],w=1,h=1,unit=1;
 function buffer(data,mode=gl.TRIANGLES){let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);return{b,n:data.length/9,mode}}
 let shadow=[];for(let i=0;i<40;i++){let a=i*2*Math.PI/40,b=(i+1)*2*Math.PI/40;for(let v of [[0,0,0],[Math.cos(a),Math.sin(a)*.17,0],[Math.cos(b),Math.sin(b)*.17,0]])shadow.push(...v,0,0,0,.22,.29,.33)}const sh=buffer(new Float32Array(shadow));
 async function load(key){if(!meshes.has(key)){const data=await geometry(key);meshes.set(key,{...buffer(data.values),...data})}return meshes.get(key)}
 function resize(worldW,worldH){
  w=canvas.clientWidth||canvas.width;h=canvas.clientHeight||canvas.height;if(!w||!h)return false;
  let d=offscreen?1:Math.min(2.25,window.devicePixelRatio||1);if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)}
  unit=Math.min(w/worldW,h/worldH);fit=[unit*2/w,unit*2/h];return true;
 }
 function clear(){gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)}
 function mesh(m,center,size,angles=[0,0,0],opacity=1,range,cut=99){
  if(!m)return;gl.useProgram(p);gl.bindBuffer(gl.ARRAY_BUFFER,m.b);
  for(let [k,i] of [['pos',0],['nor',1],['col',2]])if(a[k]>=0){gl.enableVertexAttribArray(a[k]);gl.vertexAttribPointer(a[k],3,gl.FLOAT,false,36,i*12)}
  gl.uniform3fv(u.center,center);gl.uniform3fv(u.angles,angles);gl.uniform2fv(u.fit,fit);gl.uniform1f(u.size,size);gl.uniform1f(u.opacity,opacity);gl.uniform1f(u.cut,cut);gl.drawArrays(m.mode,range?range[0]:0,range?range[1]:m.n);
 }
 function draw(key,center,size,angles,alpha){mesh(meshes.get(key),center,size,angles,alpha)}
 function shade(center,size,alpha=.1){gl.depthMask(false);mesh(sh,center,size,[0,0,0],alpha);gl.depthMask(true)}
 function point(x,y){return[(x-w/2)/unit,(h/2-y)/unit]}
 function project(x,y){return[w/2+x*unit,h/2-y*unit]}
 return{view:(a,b)=>{gl.useProgram(p);gl.uniform2f(u.view,a,b)},mesh,buffer,meshes,gl,resize,clear,load,draw,shade,point,project,get unit(){return unit},get fit(){return fit},get w(){return w},get h(){return h}}
}
function side(P,M,R,newY,sign){let dx=R[0]-P[0],dy=newY-P[1],d=Math.hypot(dx,dy),L=Math.hypot(M[0]-P[0],M[1]-P[1]),K=Math.hypot(M[0]-R[0],M[1]-R[1]);let a=(L*L-K*K+d*d)/(2*d),h=Math.sqrt(Math.max(0,L*L-a*a));let X=[P[0]+a*dx/d+sign*h*dy/d,P[1]+a*dy/d-sign*h*dx/d];return {angle:Math.atan2(X[1]-P[1],X[0]-P[0])-Math.atan2(M[1]-P[1],M[0]-P[0]),linkAngle:Math.atan2(X[1]-newY,X[0]-R[0])-Math.atan2(M[1]-R[1],M[0]-R[0]),jaw:[2*(X[0]-M[0]),2*(X[1]-M[1]),0]}}
function transformations(stroke){let y=49+20*stroke/100,dy=y-66.18,L=side([10.50,17.03],[-1.82,44.57],[19.98,66.19],y,-1),R=side([42.26,17.03],[54.54,44.59],[32.72,66.18],y,1);return {1:[[0,dy,0],[0,0],0,[32.72,66.18],R.linkAngle],2:[[0,0,0],[42.26,17.03],R.angle],4:[[0,dy,0],[0,0],0,[19.98,66.19],L.linkAngle],5:[[0,0,0],[10.50,17.03],L.angle],6:[[0,0,0],[42.26,-4.15],R.angle],7:[R.jaw,[0,0],0],8:[L.jaw,[0,0],0],9:[[0,0,0],[10.50,-4.15],L.angle],10:[[0,dy,0],[0,0],0]}}
function active(container,setup){
 let visible=false,started=false,frame=0,last=0,render,time=0;
 function wake(){if(visible&&render&&!frame&&!document.hidden)frame=requestAnimationFrame(run)}
 function run(t){
  frame=0;if(!visible)return;
  const dt=last?Math.min(.06,(t-last)/1000):0;last=t;
  if(!reduced())time+=dt;
  if(render(dt,time)&&!reduced())wake();else last=0
 }
 container.wake=wake;
 for(const ev of ['pointermove','click','keydown','pointerleave','focusin','focusout','pointerup'])container.addEventListener(ev,wake,true);
 window.addEventListener('rb-motion',wake);document.addEventListener('visibilitychange',wake);
 new ResizeObserver(wake).observe(container);
 new IntersectionObserver(async ([entry])=>{
  visible=entry.isIntersecting;
  if(!visible){last=0;return}
  if(!started){
   started=true;
   container.setAttribute('aria-busy','true');
   try{render=await setup();container.removeAttribute('aria-busy')}catch(err){
    container.removeAttribute('aria-busy');
    console.warn(err);const msg=document.createElement('p');
    msg.textContent='3D preview unavailable. ';const a=document.createElement('a');a.href='#projects';a.textContent='View projects';msg.append(a);container.prepend(msg);
    container.querySelector('canvas')?.setAttribute('hidden','');container.classList.remove('intro');return
   }
  }
  wake()
 }).observe(container)
}
async function loadAll(e,box){
 const result=await Promise.allSettled(items.map(i=>e.load(i.key)));
 if(result.some(r=>r.status==='rejected')){
 const b=document.createElement('button');b.textContent='Retry missing models';box.append(b);
 b.onclick=async()=>{b.remove();await loadAll(e,box);box.wake();box.repaint?.()}
 }
}
function controls(box,change,tap){
 const c=box.querySelector('canvas');let last;
 c.onpointerdown=ev=>{last=[ev.clientX,ev.clientY,0];c.setPointerCapture(ev.pointerId)};
 c.onpointermove=ev=>{if(!last)return;let x=ev.clientX-last[0],y=ev.clientY-last[1];last=[ev.clientX,ev.clientY,last[2]+Math.abs(x)+Math.abs(y)];change(x*.011,y*.011)};
 c.onpointerup=ev=>{if(last&&last[2]<7)tap?.(ev);last=null};c.onpointercancel=()=>last=null;
 c.onkeydown=ev=>{if(ev.key.startsWith('Arrow')){ev.preventDefault();change(ev.key==='ArrowLeft'?-.2:ev.key==='ArrowRight'?.2:0,ev.key==='ArrowUp'?-.2:ev.key==='ArrowDown'?.2:0)}}
}
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x));
function shadow(e,x,y,w){for(let j=1;j<=8;j++)e.shade([x,y,-1],w*(.35+j*.09),.036)}
for(const box of document.querySelectorAll('.bench'))active(box,async()=>{
 const c=box.querySelector('canvas'),e=engine(c),q=s=>box.querySelector(s);
 await loadAll(e,box);
 let angleSide=0,target=2,pos=2,angle=0,tilt=0,explode=0,split=false,spots=[],over=-1;
 const idx=n=>(n%7+7)%7;
 function select(n){target=n;angle=tilt=0;split=false;const item=items[idx(n)];q('a').href=item.url;q('a').textContent=item.name+' ↗';q('[data-split]').textContent='Explode';box.wake()}
 select(target);q('[data-prev]').onclick=()=>select(target-1);q('[data-next]').onclick=()=>select(target+1);
 if(q('[data-reset]'))q('[data-reset]').onclick=()=>select(2);
 q('[data-split]').onclick=ev=>{split=!split;ev.target.textContent=split?'Assemble':'Explode'};
 const hit=ev=>{const p=eventPoint(c,ev,e);return spots.find(o=>Math.hypot(p[0]-o.x,p[1]-o.y)<o.r)};
 controls(box,(x,y)=>{angle+=x;tilt+=y},ev=>{let o=hit(ev);if(o)o.n===target?q('[data-split]').click():select(o.n)});
 c.addEventListener('pointermove',ev=>{over=hit(ev)?.n??null});c.onpointerleave=()=>over=null;over=null;
 return dt=>{
  let narrow=c.clientWidth<680;e.resize(narrow?7.4:13,5.2);e.clear();
  const k=reduced()?1:Math.min(1,dt*9);pos+=(target-pos)*k;explode+=(+split-explode)*k;
  spots=[];const half=narrow?1:3;
  for(let j=-half;j<=half;j++){
   const n=Math.round(pos)+j,i=idx(n),d=n-pos,f=Math.exp(-d*d*2.6),m=e.meshes.get(items[i].key);
   const x=(narrow?2.5:1.76)*d+Math.tanh(3*d)*(narrow?.18:.63),y=.28*Math.abs(d)-.17+(over===n?.18:0),size=1.42+1.66*f;
   spots.push({n,x,y,r:size*.55});if(!m)continue;
   if(over===n&&!reduced()){if(n===target)angle+=dt*.55;else angleSide+=dt*1.22}
   const angles=[baseTilt[i]+tilt*f,baseAngle[i]+angle*f+d*.22+(over===n&&n!==target?angleSide:0),-.07*d];
   shadow(e,x,y-size*.47,size*.47);
   if(f*explode<.002)e.mesh(m,[x,y,0],size,angles);
   else m.ranges.forEach((r,l)=>{let a=2*Math.PI*l/m.ranges.length;e.mesh(m,[x+.86*explode*f*Math.cos(a),y+.86*explode*f*Math.sin(a),0],size*(1-.25*f*explode),angles,1,r)})
  }
  return Math.abs(pos-target)>.001||Math.abs(+split-explode)>.001||over!==null
 }
});
// Parametric hard-surface parts for the printer, tank and test objects.
function solids(e){
 const cache=new Map();
 return (center,dims,color,angles=[0,0,0],round=0,opacity=1)=>{
  let key=[...dims,color,round].join('/'),m=cache.get(key);
  if(!m){let vs=[],N=round||4;
   function point(i,s){let a=(i+(round?0:.5))*Math.PI*2/N,k=round?1:Math.SQRT2;return [Math.cos(a)*dims[0]*k/2,dims[1]*s/2,Math.sin(a)*dims[2]*k/2]}
   function tri(a,b,c,n){for(let v of [a,b,c])vs.push(...v,...n,...rgb(color))}
   for(let i=0;i<N;i++){
    const a=point(i,-1),b=point(i,1),c=point(i+1,1),d=point(i+1,-1),v=(i+(round?.5:1))*2*Math.PI/N,n=[Math.cos(v),0,Math.sin(v)];
    tri(a,b,c,n);tri(c,d,a,n);tri([0,b[1],0],c,b,[0,1,0]);tri([0,a[1],0],a,d,[0,-1,0])
   }
   m=e.buffer(new Float32Array(vs));cache.set(key,m)
  }
  e.mesh(m,center,1,angles,opacity)
 }
}
const printer=document.querySelector('#printer');
active(printer,async()=>{
 const e=engine(printer.querySelector('canvas')),part=solids(e),m=await e.load('dispenser');
 let t=0,yaw=-.26,tilt=.16,done=false;
 function finish(){t=8.5;done=true;printer.classList.remove('intro');printer.querySelector('[data-skip]').hidden=true;printer.wake()}
 function start(){t=0;done=false;printer.classList.add('intro');printer.querySelector('[data-skip]').hidden=false;printer.wake()}
 try{if(!location.hash&&!reduced()&&!sessionStorage.getItem('studioSeen')){start();sessionStorage.setItem('studioSeen','1')}else finish()}catch{finish()}
 printer.querySelector('[data-skip]').onclick=finish;printer.querySelector('[data-replay]').onclick=()=>{if(reduced())document.querySelector('[data-motion]').click();start()};
 window.addEventListener('hashchange',finish);
 controls(printer,(x,y)=>{yaw+=x;tilt=clamp(tilt+y,-.45,.7)});
 return dt=>{
  if(reduced()&&!done)finish();else if(!done){t+=dt;if(t>=8.5)finish()}
  let a=yaw+(1-smooth(t/2))*.68,b=tilt+.09*Math.sin(t*.68);
  e.resize(6.1,6.65);e.clear();shadow(e,0,-2.51,2.55);
  function at(x,y,z){let X=x*Math.cos(a)+z*Math.sin(a),Z=z*Math.cos(a)-x*Math.sin(a);return [X,y*Math.cos(b)-Z*Math.sin(b),y*Math.sin(b)+Z*Math.cos(b)]}
  const block=(x,y,z,w,h,d,c,n)=>part(at(x,y,z),[w,h,d],c,[b,a,0],n);
  const ink='#22292f',steel='#a5afb3',light='#e4e9ea',black='#11181e',orange='#ff6531';
  block(0,-2.13,0,4.15,.47,3.22,ink);block(0,-2.29,1.62,4,.06,.04,steel);
  block(0,.1,-1.52,3.9,4.05,.13,'#434e57');
  for(let side of [-1,1]){
   block(side*1.94,.05,0,.23,4.22,3.19,ink);block(side*1.94,.05,1.615,.19,4.22,.045,steel);
   block(side*1.75,.05,-1.25,.09,4,.09,light,20);block(side*1.72,.12,1.25,.05,3.6,.05,'#e2fbff');
   block(side*1.6,-2.43,0,.55,.15,2.9,black)
  }
  block(0,2.06,0,4.14,.37,3.24,ink);block(0,1.85,1.32,3.45,.052,.05,'#e9ffff');
  block(1.28,2.06,1.68,1.05,.52,.1,black);block(1.28,2.06,1.74,.91,.4,.025,'#2f5463');
  for(let i=0;i<3;i++)block(1.05,2.17-i*.105,1.76,.32,.028,.02,light);
  block(1.54,2.06,1.76,.25,.25,.02,'#50cfb4');
  block(0,2.32,0,3.55,.12,1.7,black);
  for(let j=0;j<4;j++){let x=(j-1.5)*.79;for(let i of [-1,1])part(at(x+i*.32,2.61,0),[.85,.06,.85],ink,[b,a,Math.PI/2],40);part(at(x,2.61,0),[.73,.61,.73],[orange,'#ffbd2d','#dbe1e1','#478d9e'][j],[b,a,Math.PI/2],40)}
  const f=smooth((t-.45)/6.8),lift=smooth((t-7.2)/1.25),h=1.82*(m.high-m.low),bed=.45-h*f-lift*.18;
  block(0,bed-.13,0,3.5,.22,2.88,black);block(0,bed,0,3.48,.038,2.84,'#99825d');
  e.mesh(m,at(0,bed+.02-m.low*1.82,0),1.82,[b,a,0],1,null,m.low+(m.high-m.low)*f+.0001);
  let x=Math.sin(t*12)*.36*(1-lift)+1.17*lift,z=Math.cos(t*4.2)*.18*(1-lift)-lift;
  block(0,1.02,z,3.72,.18,.17,steel);block(0,1.15,z,3.7,.06,.18,black);
  block(x,1.1,z+.14,.72,.84,.53,ink);block(x,1.16,z+.43,.66,.62,.06,light);
  for(let i=-3;i<=3;i++)block(x+i*.072,1.22,z+.47,.032,.3,.02,ink);
  block(x,.78,z+.4,.48,.065,.035,orange);block(x,.585,z+.12,.15,.23,.15,'#d29645',16);
  return !done
 }
});
function eventPoint(canvas,event,e){const r=canvas.getBoundingClientRect();return e.point(event.clientX-r.left,event.clientY-r.top)}
function nearest(objects,point,margin=1){let best=null,dist=Infinity;for(let o of objects){let d=Math.hypot(o.x-point[0],o.y-point[1]);if(d<o.size*.57*margin&&d<dist){best=o;dist=d}}return best}
function link(obj){location.href=items[obj.i].url}
/* A toy physics desk: pick up a real mesh and release it with velocity. */
const play=document.querySelector('#cad-playground');
if(play)active(play,async()=>{
 const canvas=play.querySelector('canvas'),e=engine(canvas),status=play.querySelector('.scene-status');await loadAll(e,play);
 let objects=[],hover=null,drag=null,lastMove=0;
 function reset(){objects=Array.from({length:10},(_,i)=>({i:i%7,x:(i%5-2)*2.06,y:i<5?.55:-1.23,size:1.20,angle:baseAngle[i%7],tilt:baseTilt[i%7],roll:0,vx:0,vy:0,spin:0,thrown:false,lift:0}));drag=null;hover=null}
 reset();play.querySelector('[data-play-reset]').onclick=reset;
 const get=ev=>eventPoint(canvas,ev,e);
 canvas.addEventListener('pointermove',ev=>{
  let p=get(ev);if(drag){const now=performance.now(),dt=Math.max(.008,(now-lastMove)/1000);drag.vx=(p[0]-drag.x)/dt;drag.vy=(p[1]-drag.y)/dt;drag.x=p[0];drag.y=p[1];drag.roll+=drag.vx*.003;lastMove=now;return}
  hover=nearest(objects,p,1.4);canvas.style.cursor=hover?'grab':'default';status.textContent=hover?items[hover.i].name+' · Click to open or drag to toss':'Grab a CAD model and flick it across the workbench';
 });
 canvas.addEventListener('pointerdown',ev=>{let p=get(ev);drag=nearest(objects,p,1.4);if(!drag)return;drag.sx=ev.clientX;drag.sy=ev.clientY;drag.vx=drag.vy=0;lastMove=performance.now();canvas.setPointerCapture(ev.pointerId);canvas.style.cursor='grabbing'});
 canvas.addEventListener('pointerup',ev=>{if(!drag)return;let moved=Math.hypot(ev.clientX-drag.sx,ev.clientY-drag.sy);if(moved<6){link(drag);drag=null;return}if(performance.now()-lastMove>110)drag.vx=drag.vy=0;drag.vx=Math.max(-12,Math.min(12,drag.vx));drag.vy=Math.max(-10,Math.min(10,drag.vy));drag.spin=drag.vx*.9;drag.thrown=true;drag=null;canvas.style.cursor='grab'});
 canvas.addEventListener('pointercancel',()=>{drag=null});canvas.addEventListener('pointerleave',()=>{if(!drag){hover=null;status.textContent='Grab a CAD model and flick it across the workbench'}});
 status.textContent='Grab a CAD model and flick it across the workbench';
 let selected=0;canvas.onkeydown=ev=>{if(ev.key.startsWith("Arrow")){ev.preventDefault();selected=(selected+(ev.key==="ArrowLeft"?9:1))%10;hover=objects[selected];status.textContent=items[hover.i].name+" · Enter opens, Space tosses"}if(ev.key==="Enter"&&hover)link(hover);if(ev.code==="Space"&&hover){ev.preventDefault();Object.assign(hover,{vx:4,vy:8,spin:4,thrown:true})}};return(dt)=>{if(!e.resize(12.1,4.8))return;e.clear();for(let a=0;a<objects.length;a++)for(let b=a+1;b<objects.length;b++){let p=objects[a],q=objects[b];if((!p.thrown&&!q.thrown)||p===drag||q===drag)continue;let dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy),r=.69;if(d>0.001&&d<r){let nx=dx/d,ny=dy/d,closing=(p.vx-q.vx)*nx+(p.vy-q.vy)*ny;if(closing>0){let force=closing*.72; p.vx-=force*nx;p.vy-=force*ny;q.vx+=force*nx;q.vy+=force*ny;p.thrown=q.thrown=true;q.spin+=force*.55;p.spin-=force*.43}let shift=(r-d)*.5;p.x-=nx*shift;p.y-=ny*shift;q.x+=nx*shift;q.y+=ny*shift}}for(let o of objects){
  if(reduced())o.thrown=false;if(o===drag){o.angle+=dt*.75}else if(o.thrown){o.vy-=dt*12;o.x+=o.vx*dt;o.y+=o.vy*dt;o.angle+=o.spin*dt;o.roll+=o.spin*dt*.23;
   if(o.x>5.4||o.x< -5.4){o.x=Math.max(-5.4,Math.min(5.4,o.x));o.vx*=-.69}
   if(o.y>1.9){o.y=1.9;o.vy*=-.62}if(o.y< -1.5){o.y=-1.5;o.vy=Math.abs(o.vy)*.55;o.vx*=.80;o.spin*=.80;if(o.vy<.3){o.vy=0;if(Math.abs(o.vx)<.05){o.thrown=false;o.spin=0}}}
  }else if(o===hover&&!reduced())o.angle+=dt*1.8;
  o.lift+=(Number(o===hover&&o!==drag&&!o.thrown)*.24-o.lift)*Math.min(1,dt*7);
  e.shade([o.x,-2.02,-.55],.5,.15*Math.max(.3,1-(o.y+1.5)/4));e.draw(items[o.i].key,[o.x,o.y+o.lift,o===drag?2:.5],o.size*(o===drag?1.13:1),[o.tilt,o.angle,o.roll])
 }return !!drag||!!hover||objects.some(o=>o.thrown||o.lift>.002)}
});
/* Individual, accessible 3D previews with one reusable GPU context. */
const library=document.querySelector('#cad-catalog');
if(library)active(library,async()=>{
 const off=document.createElement('canvas');off.width=480;off.height=330;const e=engine(off,true);await loadAll(e,library);
 const cards=[...library.querySelectorAll('[data-model-card]')],angles=cards.map((_,i)=>baseAngle[i]);let hover=-1,lastHover=-1;
 cards.forEach((c,i)=>{c.addEventListener('pointerenter',()=>hover=i);c.addEventListener('pointerleave',()=>hover=-1);c.addEventListener('focusin',()=>hover=i);c.addEventListener('focusout',()=>hover=-1)});
 function paint(i){const canvas=cards[i].querySelector('canvas'),ctx=canvas.getContext('2d');if(!e.resize(3.3,2.6))return;e.clear();e.shade([0,-.85,-.5],.82,.11);e.draw(items[i].key,[0,.03,.3],1.95,[baseTilt[i],angles[i],-.10]);ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(off,0,0,canvas.width,canvas.height)}
 library.repaint=()=>cards.forEach((_,i)=>paint(i));library.repaint();return dt=>{if(hover>=0&&!reduced()){angles[hover]+=dt*1.8;paint(hover)}if(lastHover>=0&&lastHover!==hover){angles[lastHover]=baseAngle[lastHover];paint(lastHover)}lastHover=hover;return hover>=0}
});
const film=document.querySelector('#film');
active(film,async()=>{
 const q=s=>film.querySelector(s),canvas=q('canvas'),e=engine(canvas),part=solids(e),video=q('video'),play=q('[data-play]');
 let shot=film.dataset.shot,t=0,rolling=true,yaw=0,pitch=0;
 await loadAll(e,film);
 const gl=e.gl, water=program(gl,`attribute vec2 p;varying vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,.98,1.);}`,
 `precision mediump float;varying vec2 uv;uniform float time;
 float caustic(vec2 v){
   vec2 p=v*9.;
   for(int i=1;i<5;i++){float k=float(i);p+=.63*vec2(sin(p.y*k*.64+time*.8),cos(p.x*.68+time*.47+k));}
   return pow(max(0.,1.-abs(sin(p.x+p.y*.56))),5.);
 }
 void main(){
   float y=uv.y;float x=uv.x;
   vec2 p=vec2(x*1.9,y);
   vec3 c=mix(vec3(.018,.15,.25),vec3(.025,.59,.7),y);
   c+=vec3(.12,.32,.25)*exp(-5.*distance(p,vec2(.79,1.09)));
   float beam=x-.24*y+.012*sin(time*.5+x*13.);
   c+=vec3(.19,.24,.21)*y*pow(.5+.5*sin(beam*44.+sin(beam*22.)),4.)*.44;
   float floorY=.225+.014*sin(x*4.);
   if(y<floorY){
    vec2 floorUV=vec2(x-.5,.26)/(floorY-y+.25);
    c=mix(c,vec3(.075,.42,.51)+caustic(floorUV)*vec3(.09,.20,.18),smoothstep(0.,.18,floorY-y));
   }
   if(y>.78)c+=smoothstep(.78,1.,y)*caustic(vec2(x*1.6,y*7.))*.34;
   gl_FragColor=vec4(c,1.);
 }`);
 const sheet=e.buffer(new Float32Array([-1,-1,3,-1,-1,3]));
 function pool(t){gl.useProgram(water);gl.bindBuffer(gl.ARRAY_BUFFER,sheet.b);const i=gl.getAttribLocation(water,'p');gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,2,gl.FLOAT,false,0,0);gl.uniform1f(gl.getUniformLocation(water,'time'),t);gl.drawArrays(gl.TRIANGLES,0,3)}
 const titles=['Retrieve the bucket','Lift the coral prop','Recover the surface float','Handshake test'];
 const sceneLinks={claw:'rov-claw/',flash:'flashlight/',candy:'candybot/'};
 function sync(){
  film.dataset.shot=shot;canvas.hidden=shot==='candy';video.hidden=!canvas.hidden;
  const going=rolling&&!reduced();play.textContent=going?'Pause':'Play';
  if(canvas.hidden&&going&&!film.closest('section').hidden)video.play().catch(()=>{});else video.pause();
  q('[data-project]').href=sceneLinks[shot];q('.scene-status').textContent=shot==='claw'?'Tesla STEM school challenge · CAD simulation':shot==='flash'?'WALL-E flashlight · CAD light study':'CandyBot · Prototype footage';
  for(let b of film.querySelectorAll('[data-film]'))b.setAttribute('aria-pressed',String(b.dataset.film===shot));
  film.wake()
 }
 function restart(){t=0;yaw=pitch=0;video.currentTime=0;rolling=true;sync()}
 for(let b of film.querySelectorAll('[data-film]'))b.onclick=()=>{shot=b.dataset.film;restart()};
 q('[data-again]').onclick=restart;play.onclick=()=>{if(reduced())document.querySelector('[data-motion]').click(),rolling=true;else rolling=!rolling;sync()};
 controls(film,(x,y)=>{yaw+=x;pitch=clamp(pitch+y,-.5,.5)});
 window.addEventListener('rb-motion',sync);window.addEventListener('hashchange',sync);
 new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)video.pause();else sync()}).observe(film);
 shot=film.dataset.shot;sync();
 return dt=>{
  if(rolling&&!reduced())t+=dt;
  if(shot==='candy'){q('.caption').textContent='';return false}
  const small=canvas.clientWidth<620;e.resize(small?6:10,6.6);e.clear();e.view(0,0);
  if(shot==='flash'){
   const u=t%12,spread=smooth((u-7)/1.6)*(1-smooth((u-10)/1.7)),m=e.meshes.get('flash');
   const ang=-.88+yaw+Math.sin(t*.65)*.27,el=.36+pitch,roll=-.18;
   const dx=Math.sin(ang),dy=-Math.sin(el)*Math.cos(ang);
   const x=dx*Math.cos(roll)-dy*Math.sin(roll),y=dx*Math.sin(roll)+dy*Math.cos(roll);
   const [px,py]=e.project(.6+1.7*x,1.7*y);
   film.style.setProperty('--px',px+'px');film.style.setProperty('--py',py+'px');
   film.style.setProperty('--dir',Math.atan2(-y,x)+'rad');
   const hue=(t*54)%360;film.style.setProperty('--hue',hue);
   film.style.setProperty('--beam',String((1-spread)*(.68+.28*Math.sin(t*3))*clamp(Math.hypot(x,y)*1.7)));
   const label=spread>.1?'Inside the enclosure':'RGB color and brightness';if(q('.caption').textContent!==label)q('.caption').textContent=label;
   if(m)m.ranges.forEach((range,i)=>{
    const a=i*2.4;
    e.mesh(m,[.6+spread*1.65*Math.sin(a),spread*1.6*Math.cos(a),spread*.25*i],3.4-spread,[.36+pitch,-.88+yaw+Math.sin(t*.65)*.27,-.18],1,range)
   });
   return rolling
  }
  pool(t);const n=Math.floor(t/7)%4,u=t%7,close=smooth((u-1.75)/.9)*(1-smooth((u-5.2)/.68)),lift=smooth((u-2.7)/1.2)*(1-smooth((u-4.3)/.9)),reach=smooth(u/1.72)*(1-smooth((u-5.9)/1.1));
  const wave=n===3?Math.sin(t*8)*.16*close:0,level=n===2?-.12:-1.48,y=level+lift*(n===2?.46:1.22)+wave;
  if(q('.caption').textContent!==titles[n])q('.caption').textContent=titles[n];
  const m=e.meshes.get('claw'),s=2.68,Y=y+1.03+(1-reach)*1.25;
  if(m){
   e.view(pitch,yaw+.13*Math.sin(t*.9));const tr=transformations(close*97),a=yaw+.12*Math.sin(t*.9),b=pitch-.15;
   for(const [i,r] of m.ranges.entries()){
    const f=tr[i]||[[0,0],[0,0],0],p=f.length===5?f[3]:f[1],rot=f.length===5?f[4]:f[2],x=p[0]-m.mid[0],v=p[1]-m.mid[1],k=s/m.size;
    let dx=(x*(1-Math.cos(rot))+v*Math.sin(rot)+f[0][0])*k,dy=-(v*(1-Math.cos(rot))-x*Math.sin(rot)+f[0][1])*k;
    e.mesh(m,[dx,Y+dy,0],s,[-Math.PI/2,0,-rot],1,r)
   }
   part([0,Y+1.62,-.17],[.34,1.35,.34],'#b3d6dd',[0,0,0],32);
   part([0,Y+1.49+.28*close,-.16],[.36,.12,.36],'#26434d',[0,0,0],30);
   part([0,Y+3.3,-.17],[.095,2.1,.095],'#69c9c9',[0,0,0],20)
  }
  const rod=(x,h,w,l,c,z=0,r=0)=>part([x,y+h,z],[w,l,w],c,[0,0,r],28);
  if(n===0){
   rod(0,-1,.99,.96,'#eb812e');rod(0,-.53,1.08,.1,'#ffb455');rod(0,0,.14,1,'#f6e4c3',0,1.57);
   for(let j of [-1,1])rod(j*.46,-.26,.07,.56,'#e1e6de')
  }else if(n===1){
   rod(0,-.56,.28,1.35,'#ff7055');
   for(let j of [-1,1]){rod(j*.31,-.72,.19,.89,'#ff795c',0,j*.92);rod(j*.65,-.32,.175,.5,'#ff9a6e')}
   rod(0,-1.26,1.17,.24,'#546565')
  }else if(n===2){
   rod(0,0,.19,2.75,'#f7f6e9',0,1.57);for(let j of [-1,1])rod(j*1.1,0,.64,.7,'#3686f6',0,1.57)
  }else{
   part([0,y-.33,0],[.47,.62,.29],'#e7ab84',[0,0,0],24);
   for(let i=0;i<4;i++){let x=(i-1.5)*.108;rod(x,.12,.105,.38+.09*Math.cos(i-1.3),'#efbc96',.04,-x*.63)}
   rod(.26,-.23,.15,.46,'#efbe9d',.08,-.46);rod(0,-.77,.36,.34,'#de9975');rod(0,-1.95,.52,2.27,'#265972')
  }
  for(let j=0;j<32;j++){const z=(t*(.29+j%5*.1)+j*.277)%7;part([Math.sin(j*8.9)*4.8+.09*Math.sin(z*4),z-3.5,-1.5],[.04,.04,.04],'#d7ffff',[0,0,0],8,.52)}
  return rolling
 }
});
})();
