/* Interactive, original CAD exhibit: a shared mesh cache and three WebGL scenes. */
(()=>{
'use strict';
const root=document.querySelector('.rb-home');if(!root)return;
const items=[
 {key:'dispenser',name:'CandyBot dispenser',type:'Arduino · Mechanical',url:'candybot/',photo:'candybot/assets/dispenser-clean.jpg'},
 {key:'coin',name:'Coin holder',type:'Mechanical assembly',url:'candybot/#lab',photo:'candybot/assets/coin-clean.jpg'},
 {key:'claw',name:'ROV claw',type:'Hydraulic robotics',url:'rov-claw/',photo:'rov-claw/assets/claw.jpg'},
 {key:'flash',name:'WALL-E flashlight',type:'Electronics · CAD',url:'flashlight/',photo:'flashlight/assets/final.jpg'},
 {key:'mom',name:'Mom frame',type:'3D printing',url:'frames/#cad',photo:'frames/assets/mom.jpg'},
 {key:'dad',name:'Dad frame',type:'3D printing',url:'frames/#cad',photo:'frames/assets/dad.jpg'},
 {key:'stand',name:'Frame stand',type:'Functional CAD',url:'frames/#cad',photo:'frames/assets/mom.jpg'}
];
const baseAngle=[.52,.65,.83,.35,.25,-.27,.72],baseTilt=[.22,.22,.65,.35,.13,.13,.38];
const easeAngle=(current,target,dt)=>current+Math.atan2(Math.sin(target-current),Math.cos(target-current))*Math.min(1,dt*4);
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||window.rbPaused;
let candy;
const cache=new Map();
async function groups(key){
 if(key==='dispenser'||key==='coin'){
  candy ||= fetch('candybot/geometry.json').then(r=>{if(!r.ok)throw Error('CAD');return r.json()});
  return (await candy).filter(p=>p.assembly===key).map(p=>({v:p.vertices,t:p.triangles,c:p.color}));
 }
 if(key==='claw'||key==='flash'){
  const r=await fetch(key==='claw'?'rov-claw/models/final.json.gz':'flashlight/models/demo.json.gz');if(!r.ok)throw Error(key);
  const data=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();
  return data.map((p,i)=>({...p,c:p.c||(i===4?'#859aa6':'#323b45')}));
 }
 const r=await fetch('frames/models/'+key+'.mesh');if(!r.ok)throw Error(key);
 let d=new DataView(await r.arrayBuffer()),o=0;
 const read=(t,n)=>{let v=d[t](o,true);o+=n;return v};
 const out=[],n=read('getUint32',4);
 for(let k=0;k<n;k++){
  const nv=read('getUint32',4),nt=read('getUint32',4),v=Array.from({length:nv},()=>Array.from({length:3},()=>read('getInt16',2)/100)),t=Array.from({length:nt},()=>Array.from({length:3},()=>read('getUint16',2)));
  out.push({v,t,c:key==='stand'?'#424952':k?'#d94138':'#373b43'});
 }return out;
}
function rgb(c){return Array.isArray(c)?c:c.slice(1).match(/../g).map(x=>parseInt(x,16)/255)}
function geometry(key){
 if(cache.has(key))return cache.get(key);
 const promise=groups(key).then(gs=>{
  let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(let g of gs)for(let v of g.v)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],v[k]);hi[k]=Math.max(hi[k],v[k])}
  const size=Math.max(...hi.map((v,i)=>v-lo[i]))||1,mid=hi.map((v,i)=>(v+lo[i])/2),data=[];
  for(let g of gs){
   const pts=g.v.map(v=>[(v[0]-mid[0])/size,(v[2]-mid[2])/size,-(v[1]-mid[1])/size]),c=rgb(g.c);
   for(let t of g.t){const [a,b,d]=t.map(i=>pts[i]);if(!a||!b||!d)continue;let x=b.map((v,i)=>v-a[i]),y=d.map((v,i)=>v-a[i]),n=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]],l=Math.hypot(...n);if(l<1e-8)continue;for(let p of [a,b,d])data.push(...p,...n.map(x=>x/l),...c)}
  }return new Float32Array(data)
 });cache.set(key,promise);return promise;
}
function shader(gl,type,source){const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh}
function program(gl,vs,fs){const p=gl.createProgram();gl.attachShader(p,shader(gl,gl.VERTEX_SHADER,vs));gl.attachShader(p,shader(gl,gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p}
const rotation=`vec3 ry(vec3 p,float a){return vec3(cos(a)*p.x+sin(a)*p.z,p.y,-sin(a)*p.x+cos(a)*p.z);}
vec3 rx(vec3 p,float a){return vec3(p.x,cos(a)*p.y-sin(a)*p.z,sin(a)*p.y+cos(a)*p.z);}
vec3 rz(vec3 p,float a){return vec3(cos(a)*p.x-sin(a)*p.y,sin(a)*p.x+cos(a)*p.y,p.z);}`;
function engine(canvas,offscreen=false){
 const gl=canvas.getContext('webgl',{antialias:true,alpha:true,premultipliedAlpha:false,preserveDrawingBuffer:offscreen});if(!gl)throw Error('WebGL unavailable');
 const p=program(gl,`attribute vec3 pos,nor,col; uniform vec3 center,angles; uniform vec2 fit; uniform float size;
 varying vec3 N,C; ${rotation}
 void main(){vec3 v=rz(rx(ry(pos,angles.y),angles.x),angles.z)*size+center; gl_Position=vec4(v.xy*fit,-v.z*.10,1.);N=rz(rx(ry(nor,angles.y),angles.x),angles.z);C=col;}`,
 `precision mediump float;varying vec3 N,C;uniform float opacity;
 void main(){if(length(N)<.1){gl_FragColor=vec4(C,opacity);return;}vec3 n=normalize(N);if(!gl_FrontFacing)n=-n;vec3 l=normalize(vec3(-.48,.72,1.));float diffuse=.68+.52*max(0.,dot(n,l))+.16*max(0.,dot(n,normalize(vec3(.8,-.3,.4))));float spec=.14*pow(max(0.,dot(n,normalize(l+vec3(0.,0.,1.)))),26.);gl_FragColor=vec4(clamp(C*diffuse+spec,0.,1.),opacity);}`);
 const u=Object.fromEntries(['center','angles','fit','size','opacity'].map(k=>[k,gl.getUniformLocation(p,k)])),a=Object.fromEntries(['pos','nor','col'].map(k=>[k,gl.getAttribLocation(p,k)])),meshes=new Map();
 let fit=[1,1],w=1,h=1,unit=1;
 function buffer(data,mode=gl.TRIANGLES){let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);return{b,n:data.length/9,mode}}
 let shadow=[];for(let i=0;i<40;i++){let a=i*2*Math.PI/40,b=(i+1)*2*Math.PI/40;for(let v of [[0,0,0],[Math.cos(a),Math.sin(a)*.17,0],[Math.cos(b),Math.sin(b)*.17,0]])shadow.push(...v,0,0,0,.22,.29,.33)}const sh=buffer(new Float32Array(shadow));
 async function load(key){if(!meshes.has(key)){const data=await geometry(key);meshes.set(key,buffer(data))}return meshes.get(key)}
 function resize(worldW,worldH){
  w=canvas.clientWidth||canvas.width;h=canvas.clientHeight||canvas.height;if(!w||!h)return false;
  let d=offscreen?1:Math.min(1.65,window.devicePixelRatio||1);if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)}
  unit=Math.min(w/worldW,h/worldH);fit=[unit*2/w,unit*2/h];return true;
 }
 function clear(){gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)}
 function mesh(m,center,size,angles=[0,0,0],opacity=1){
  if(!m)return;gl.useProgram(p);gl.bindBuffer(gl.ARRAY_BUFFER,m.b);
  for(let [k,i] of [['pos',0],['nor',1],['col',2]])if(a[k]>=0){gl.enableVertexAttribArray(a[k]);gl.vertexAttribPointer(a[k],3,gl.FLOAT,false,36,i*12)}
  gl.uniform3fv(u.center,center);gl.uniform3fv(u.angles,angles);gl.uniform2fv(u.fit,fit);gl.uniform1f(u.size,size);gl.uniform1f(u.opacity,opacity);gl.drawArrays(m.mode,0,m.n);
 }
 function draw(key,center,size,angles,alpha){mesh(meshes.get(key),center,size,angles,alpha)}
 function shade(center,size,alpha=.1){gl.depthMask(false);mesh(sh,center,size,[0,0,0],alpha);gl.depthMask(true)}
 function point(x,y){return[(x-w/2)/unit,(h/2-y)/unit]}
 function project(x,y){return[w/2+x*unit,h/2-y*unit]}
 return{gl,resize,clear,load,draw,shade,point,project,get unit(){return unit},get fit(){return fit},get w(){return w},get h(){return h}}
}
function active(container,setup){
 let started=false,visible=false,frame=0,render=null,last=0;
 const run=t=>{frame=0;if(!visible||!render)return;let dt=Math.min(.04,last?(t-last)/1000:0);last=t;render(dt,t);frame=requestAnimationFrame(run)};
 new IntersectionObserver(async ([e])=>{
  visible=e.isIntersecting;if(!visible){cancelAnimationFrame(frame);frame=0;last=0;return}
  if(!started){started=true;try{render=await setup()}catch(err){console.error('CAD exhibit',err);container.querySelector('.scene-status')?.replaceChildren('3D unavailable. Use the project links below.');return}}
  if(render&&visible&&!frame)frame=requestAnimationFrame(run)
 },{rootMargin:'120px'}).observe(container);
}
async function loadAll(e){return Promise.allSettled(items.map(i=>e.load(i.key)))}
function eventPoint(canvas,event,e){const r=canvas.getBoundingClientRect();return e.point(event.clientX-r.left,event.clientY-r.top)}
function nearest(objects,point,margin=1){let best=null,dist=Infinity;for(let o of objects){let d=Math.hypot(o.x-point[0],o.y-point[1]);if(d<o.size*.57*margin&&d<dist){best=o;dist=d}}return best}
function link(obj){location.href=items[obj.i].url}
/* Home measuring bench: a line of actual CAD parts lifting and turning on hover. */
const rail=document.querySelector('#model-rail');
if(rail)active(rail,async()=>{
 const canvas=rail.querySelector('canvas'),e=engine(canvas),labels=[...rail.querySelectorAll('[data-rail]')];await loadAll(e);
 const objects=items.map((_,i)=>({i,x:(i-3)*1.83,y:0,size:1.38,angle:baseAngle[i],lift:0}));
 let hover=null;
 function setHover(o){hover=o;canvas.style.cursor=o?'pointer':'default';labels.forEach((a,i)=>a.classList.toggle('active',o?.i===i))}
 canvas.addEventListener('pointermove',ev=>setHover(nearest(objects,eventPoint(canvas,ev,e),1.3)));
 canvas.addEventListener('pointerleave',()=>setHover(null));canvas.addEventListener('click',ev=>{const o=nearest(objects,eventPoint(canvas,ev,e),1.4);if(o)link(o)});
 labels.forEach((a,i)=>{a.addEventListener('pointerenter',()=>setHover(objects[i]));a.addEventListener('pointerleave',()=>setHover(null));a.addEventListener('focus',()=>setHover(objects[i]));a.addEventListener('blur',()=>setHover(null))});
 rail.querySelector('.scene-status').textContent='Hover a model to lift it · Click to open its project';
 return dt=>{if(!e.resize(13.3,3.2))return;e.clear();for(let o of objects){
  o.x=(o.i-3)*(e.w/7/e.unit);let on=hover===o;o.lift+=(Number(on)*.70-o.lift)*Math.min(1,dt*9);if(on&&!reduced())o.angle+=dt*1.55;else if(!on)o.angle=easeAngle(o.angle,baseAngle[o.i],dt);
  e.shade([o.x,-.77,-.7],.58*(1-o.lift*.15),.12-o.lift*.075);
  e.draw(items[o.i].key,[o.x,o.lift-.05,.2],o.size*(1+o.lift*.18),[baseTilt[o.i],o.angle,-.10]);
 }}
});
/* Actual photographic Earth with exaggerated interactive terrain. */
async function makeEarth(e){
 const gl=e.gl,images=window.RB_EARTH;if(!images)throw Error('Earth textures unavailable');
 const image=src=>new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=src});
 const [day,relief]=await Promise.all([image(images.color),image(images.height)]);
 const c=document.createElement('canvas');c.width=512;c.height=256;const ct=c.getContext('2d',{willReadFrequently:true});ct.drawImage(relief,0,0,512,256);const pixels=ct.getImageData(0,0,512,256).data;
 const elev=(u,v)=>pixels[(Math.max(0,Math.min(255,Math.round(v*255)))*512+(Math.round(u*511)%512))*4]/255;
 const verts=[],cols=160,rows=80;
 function vertex(i,j){const u=i/cols,v=j/rows,phi=u*2*Math.PI,theta=v*Math.PI,n=[-Math.sin(theta)*Math.cos(phi),Math.cos(theta),Math.sin(theta)*Math.sin(phi)],h=elev(u,v);return[...n,u,v,h]}
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){let a=vertex(i,j),b=vertex(i+1,j),c=vertex(i,j+1),d=vertex(i+1,j+1);verts.push(...a,...c,...b,...b,...c,...d)}
 const vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW);
 const p=program(gl,`attribute vec3 sphere;attribute vec2 uv;attribute float elevation;uniform vec2 fit;uniform float yaw,pitch,radius,relief;varying vec2 U;varying vec3 N;varying float E;${rotation}void main(){N=rx(ry(sphere,yaw),pitch);vec3 pos=N*radius*(1.+relief*elevation*.095);gl_Position=vec4(pos.xy*fit,-pos.z*.10,1.);U=uv;E=elevation;}`,
 `precision highp float;uniform sampler2D surface,heightMap;uniform float relief;varying vec2 U;varying vec3 N;varying float E;void main(){vec3 color=texture2D(surface,U).rgb;float d=dot(normalize(N),normalize(vec3(-.65,.55,1.)));float h1=texture2D(heightMap,U+vec2(.0015,0.)).r,h2=texture2D(heightMap,U-vec2(.0015,0.)).r;float h3=texture2D(heightMap,U+vec2(0.,.002)).r,h4=texture2D(heightMap,U-vec2(0.,.002)).r;float terrain=(h2-h1+h4-h3)*relief*.75;float light=.47+.63*max(0.,d)+terrain;float fresnel=pow(1.-max(0.,N.z),3.5);vec3 col=color*light+vec3(.14,.37,.62)*fresnel*.7;gl_FragColor=vec4(clamp(col,0.,1.),1.);}`);
 const u=Object.fromEntries(['fit','yaw','pitch','radius','relief','surface','heightMap'].map(k=>[k,gl.getUniformLocation(p,k)]));
 const a=Object.fromEntries(['sphere','uv','elevation'].map(k=>[k,gl.getAttribLocation(p,k)]));
 function texture(img,unit){const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);return t}
 const tex=texture(day,0),hm=texture(relief,1);
 function draw(yaw,pitch,radius,amount){
  gl.useProgram(p);gl.bindBuffer(gl.ARRAY_BUFFER,vb);
  // Attribute indices can differ between the globe shader and the CAD shader.
  for(let k=0;k<gl.getParameter(gl.MAX_VERTEX_ATTRIBS);k++)gl.disableVertexAttribArray(k);
  for(let [k,n,offset] of [['sphere',3,0],['uv',2,12],['elevation',1,20]]){gl.enableVertexAttribArray(a[k]);gl.vertexAttribPointer(a[k],n,gl.FLOAT,false,24,offset)}
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,hm);
  gl.uniform1i(u.surface,0);gl.uniform1i(u.heightMap,1);gl.uniform2fv(u.fit,e.fit);gl.uniform1f(u.yaw,yaw);gl.uniform1f(u.pitch,pitch);gl.uniform1f(u.radius,radius);gl.uniform1f(u.relief,amount);
  gl.enable(gl.DEPTH_TEST);gl.drawArrays(gl.TRIANGLES,0,verts.length/6);
  for(let k=0;k<gl.getParameter(gl.MAX_VERTEX_ATTRIBS);k++)gl.disableVertexAttribArray(k)
 }return{draw};
}
const globe=document.querySelector('#engineering-world');
if(globe)active(globe,async()=>{
 const canvas=globe.querySelector('canvas'),e=engine(canvas),tip=globe.querySelector('.world-tip'),status=globe.querySelector('.scene-status'),pause=globe.querySelector('[data-globe-pause]'),reset=globe.querySelector('[data-globe-reset]');
 const [earth]=await Promise.all([makeEarth(e),loadAll(e)]);
 let yaw=-.95,pitch=.12,zoom=1,auto=!reduced(),drag=null,overGlobe=false,relief=.17,hover=null;
 let objects=Array.from({length:18},(_,i)=>({i:i%7,slot:i,angle:baseAngle[i%7],x:0,y:0,size:.81,lift:0}));
 function state(){pause.textContent=auto?'Pause rotation':'Play rotation';pause.setAttribute('aria-pressed',String(!auto))}
 function onHover(ev){let p=eventPoint(canvas,ev,e);overGlobe=Math.hypot(...p)<2.32*zoom;hover=nearest(objects,p,1.24);canvas.style.cursor=hover?'pointer':drag?'grabbing':'grab';if(hover){tip.hidden=false;tip.textContent=items[hover.i].name;let [x,y]=e.project(hover.x,hover.y+.62);tip.style.left=x+'px';tip.style.top=y+'px'}else tip.hidden=true}
 canvas.addEventListener('pointermove',ev=>{if(drag){let dx=ev.clientX-drag.x,dy=ev.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>1){auto=false;state();yaw+=dx*.008;pitch=Math.max(-1.3,Math.min(1.3,pitch+dy*.007));drag.x=ev.clientX;drag.y=ev.clientY}}onHover(ev)});
 canvas.addEventListener('pointerdown',ev=>{drag={x:ev.clientX,y:ev.clientY,sx:ev.clientX,sy:ev.clientY,o:hover};canvas.setPointerCapture(ev.pointerId)});
 canvas.addEventListener('pointerup',ev=>{if(drag&&Math.hypot(ev.clientX-drag.sx,ev.clientY-drag.sy)<7&&drag.o)link(drag.o);drag=null});
 canvas.addEventListener('pointercancel',()=>drag=null);canvas.addEventListener('pointerleave',()=>{hover=null;overGlobe=false;tip.hidden=true});
 canvas.addEventListener('wheel',ev=>{if(!canvas.matches(':focus')&&!ev.ctrlKey)return;ev.preventDefault();zoom=Math.max(.8,Math.min(1.30,zoom*Math.exp(-ev.deltaY*.0008)))},{passive:false});
 canvas.addEventListener('keydown',ev=>{if(ev.key.startsWith('Arrow')){ev.preventDefault();auto=false;state();yaw+=(ev.key==='ArrowRight'?1:ev.key==='ArrowLeft'?-1:0)*.16;pitch+=(ev.key==='ArrowUp'?1:ev.key==='ArrowDown'?-1:0)*.11}else if(ev.key==='+'||ev.key==='-')zoom=Math.max(.8,Math.min(1.30,zoom+(ev.key==='+'?.1:-.1)))});
 pause.onclick=()=>{auto=!auto;state()};reset.onclick=()=>{yaw=-.95;pitch=.12;zoom=1;auto=!reduced();state()};globe.querySelector('[data-terrain]').onclick=ev=>{const on=ev.currentTarget.getAttribute('aria-pressed')!=='true';ev.currentTarget.setAttribute('aria-pressed',String(on));ev.currentTarget.textContent=on?'Relief on':'Relief off'};
 state();status.textContent='Drag Earth to rotate · Hover to lift its terrain and models';
 return(dt,t)=>{if(!e.resize(13,6.2))return;e.clear();if(auto&&!drag&&!reduced())yaw+=dt*.13;
 let target=globe.querySelector('[data-terrain]').getAttribute('aria-pressed')==='true'?1:overGlobe?.85:.11;relief+=(target-relief)*Math.min(1,dt*5);earth.draw(yaw,pitch,2.19*zoom,relief);
 // Two staggered constellations around Earth; each copy is the same real CAD object.
 for(let o of objects){let i=o.slot,side=i<9?-1:1,j=i%9,col=j%2,row=Math.floor(j/2);let a=t*.0004+i*.82;
  o.x=side*(3.12+col*1.63+.12*Math.sin(a));o.y=2.25-row*1.14+(col?.38:0)+.12*Math.cos(a);o.size=.87+(hover===o?.24:0);o.lift+=(Number(hover===o)*.24-o.lift)*Math.min(1,dt*7);if(hover===o&&!reduced())o.angle+=dt*1.65;else o.angle=easeAngle(o.angle,baseAngle[o.i]+(reduced()?0:.18*Math.sin(a)),dt);
  e.shade([o.x,o.y-.55,-.35],.42,.06);
  e.draw(items[o.i].key,[o.x,o.y+o.lift,.7],o.size,[baseTilt[o.i],o.angle,.07*Math.sin(a)]);
 }
 }
});
/* A toy physics desk: pick up a real mesh and release it with velocity. */
const play=document.querySelector('#cad-playground');
if(play)active(play,async()=>{
 const canvas=play.querySelector('canvas'),e=engine(canvas),status=play.querySelector('.scene-status');await loadAll(e);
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
 return(dt)=>{if(!e.resize(12.1,4.8))return;e.clear();for(let a=0;a<objects.length;a++)for(let b=a+1;b<objects.length;b++){let p=objects[a],q=objects[b];if((!p.thrown&&!q.thrown)||p===drag||q===drag)continue;let dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy),r=.69;if(d>0.001&&d<r){let nx=dx/d,ny=dy/d,closing=(p.vx-q.vx)*nx+(p.vy-q.vy)*ny;if(closing>0){let force=closing*.72; p.vx-=force*nx;p.vy-=force*ny;q.vx+=force*nx;q.vy+=force*ny;p.thrown=q.thrown=true;q.spin+=force*.55;p.spin-=force*.43}let shift=(r-d)*.5;p.x-=nx*shift;p.y-=ny*shift;q.x+=nx*shift;q.y+=ny*shift}}for(let o of objects){
  if(o===drag){o.angle+=dt*.75}else if(o.thrown){o.vy-=dt*12;o.x+=o.vx*dt;o.y+=o.vy*dt;o.angle+=o.spin*dt;o.roll+=o.spin*dt*.23;
   if(o.x>5.4||o.x< -5.4){o.x=Math.max(-5.4,Math.min(5.4,o.x));o.vx*=-.69}
   if(o.y>1.9){o.y=1.9;o.vy*=-.62}if(o.y< -1.5){o.y=-1.5;o.vy=Math.abs(o.vy)*.55;o.vx*=.80;o.spin*=.80;if(o.vy<.3){o.vy=0;if(Math.abs(o.vx)<.05){o.thrown=false;o.spin=0}}}
  }else if(o===hover&&!reduced())o.angle+=dt*1.8;
  o.lift+=(Number(o===hover&&o!==drag&&!o.thrown)*.24-o.lift)*Math.min(1,dt*7);
  e.shade([o.x,-2.02,-.55],.5,.15*Math.max(.3,1-(o.y+1.5)/4));e.draw(items[o.i].key,[o.x,o.y+o.lift,o===drag?2:.5],o.size*(o===drag?1.13:1),[o.tilt,o.angle,o.roll])
 }}
});
/* Individual, accessible 3D previews with one reusable GPU context. */
const library=document.querySelector('#cad-catalog');
if(library)active(library,async()=>{
 const off=document.createElement('canvas');off.width=480;off.height=330;const e=engine(off,true);await loadAll(e);
 const cards=[...library.querySelectorAll('[data-model-card]')],angles=cards.map((_,i)=>baseAngle[i]);let hover=-1,lastHover=-1;
 cards.forEach((c,i)=>{c.addEventListener('pointerenter',()=>hover=i);c.addEventListener('pointerleave',()=>hover=-1);c.addEventListener('focusin',()=>hover=i);c.addEventListener('focusout',()=>hover=-1)});
 function paint(i){const canvas=cards[i].querySelector('canvas'),ctx=canvas.getContext('2d');if(!e.resize(3.3,2.6))return;e.clear();e.shade([0,-.85,-.5],.82,.11);e.draw(items[i].key,[0,.03,.3],1.95,[baseTilt[i],angles[i],-.10]);ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(off,0,0,canvas.width,canvas.height)}
 cards.forEach((_,i)=>paint(i));return dt=>{if(hover>=0&&!reduced()){angles[hover]+=dt*1.8;paint(hover)}if(lastHover>=0&&lastHover!==hover){angles[lastHover]=baseAngle[lastHover];paint(lastHover)}lastHover=hover}
});
})();
