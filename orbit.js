'use strict';
(()=>{
const root=document.getElementById('engineering-world');if(!root)return;
const canvas=root.querySelector('canvas'),labels=root.querySelector('.orbit-labels'),status=root.querySelector('.orbit-status'),pause=root.querySelector('[data-orbit-pause]'),reset=root.querySelector('[data-orbit-reset]'),cards=[...root.querySelectorAll('[data-orbit-target]')];
const gl=canvas.getContext('webgl',{antialias:true,alpha:true});if(!gl){status.textContent='3D is unavailable on this device. Open any project below.';return}
const projects=[
 {name:'CandyBot',sub:'Dispensing wheel',url:'candybot/',key:'dispenser',angle:0.15},
 {name:'ROV claw',sub:'Hydraulic manipulator',url:'rov-claw/',key:'claw',angle:.98},
 {name:'WALL-E',sub:'Flashlight assembly',url:'flashlight/',key:'flash',angle:1.88},
 {name:'Mom frame',sub:'Custom photo frame',url:'frames/#cad',key:'mom',angle:2.78},
 {name:'Dad frame',sub:'Custom photo frame',url:'frames/#cad',key:'dad',angle:3.68},
 {name:'Coin holder',sub:'Payment mechanism',url:'candybot/#lab',key:'coin',angle:4.58},
 {name:'Frame stand',sub:'Display support',url:'frames/#cad',key:'stand',angle:5.48}
];
let yaw=-.9,pitch=.58,zoom=1,auto=!window.rbPaused&&!matchMedia("(prefers-reduced-motion: reduce)").matches,drag=null,visible=false,focus=-1,frame=0,last=0,ready=0,meshes={},hit=[];
const vs=`attribute vec3 pos,nor,col;uniform vec3 center;uniform float scale,angle,worldYaw,worldPitch,aspect,zoom,alpha;varying vec3 N,C;varying float A;vec3 rotate(vec3 v,float a){return vec3(v.x*cos(a)-v.y*sin(a),v.x*sin(a)+v.y*cos(a),v.z);}vec3 view(vec3 v){v=rotate(v,worldYaw);return vec3(v.x,v.y*sin(worldPitch)+v.z*cos(worldPitch),-v.y*cos(worldPitch)+v.z*sin(worldPitch));}void main(){vec3 p=view(rotate(pos,angle)*scale+center);float d=13.-p.z;gl_Position=vec4(p.x*3.6*zoom/aspect,p.y*3.6*zoom,0.25*d-3.25,d);N=view(rotate(nor,angle));C=col;A=alpha;}`;
const fs=`precision mediump float;varying vec3 N,C;varying float A;void main(){vec3 n=normalize(N);if(length(N)<.1){gl_FragColor=vec4(C,A);return;}float l=.53+.60*max(0.,dot(n,normalize(vec3(-.5,.8,1.))))+.22*max(0.,dot(n,normalize(vec3(.8,-.3,.5))));float spec=.24*pow(max(0.,dot(n,normalize(vec3(-.35,.5,1.)))),27.);gl_FragColor=vec4(clamp(C*l+vec3(spec),0.,1.),A);}`;
function shader(type,s){const sh=gl.createShader(type);gl.shaderSource(sh,s);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh}
const prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,vs));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);
const u=Object.fromEntries(['center','scale','angle','worldYaw','worldPitch','aspect','zoom','alpha'].map(k=>[k,gl.getUniformLocation(prog,k)]));
const a=Object.fromEntries(['pos','nor','col'].map(k=>[k,gl.getAttribLocation(prog,k)]));gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
const color=s=>Array.isArray(s)?s:s.slice(1).match(/../g).map(x=>parseInt(x,16)/255);
function prep(groups,normalize=true){
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(const g of groups)for(const v of g.v)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],v[k]);hi[k]=Math.max(hi[k],v[k])}
 const size=normalize?Math.max(...hi.map((x,i)=>x-lo[i])):1,mid=normalize?hi.map((x,i)=>(x+lo[i])/2):[0,0,0],data=[];
 for(const g of groups){const p=g.v.map(v=>v.map((x,i)=>(x-mid[i])/size)),c=color(g.c||'#a7b7c6');for(const ids of g.t){const [v,w,z]=ids.map(i=>p[i]);if(!v||!w||!z)continue;const x=w.map((q,i)=>q-v[i]),y=z.map((q,i)=>q-v[i]),n=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]],l=Math.hypot(...n)||1;for(const vtx of [v,w,z])data.push(...vtx,...n.map(q=>q/l),...c)}}
 return makeBuffer(data,gl.TRIANGLES);
}
function makeBuffer(data,mode){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);return{b,count:data.length/9,mode}}
function torus(R,r,c,axis=0){const v=[],t=[],M=100,N=12;for(let i=0;i<M;i++)for(let j=0;j<N;j++){let a=i*2*Math.PI/M,b=j*2*Math.PI/N,p=[(R+r*Math.cos(b))*Math.cos(a),(R+r*Math.cos(b))*Math.sin(a),r*Math.sin(b)];if(axis===1)p=[p[0],p[2],p[1]];if(axis===2)p=[p[2],p[1],p[0]];v.push(p)}for(let i=0;i<M;i++)for(let j=0;j<N;j++){let k=i*N+j,h=((i+1)%M)*N+j,m=i*N+(j+1)%N,n=((i+1)%M)*N+(j+1)%N;t.push([k,h,m],[m,h,n])}return{v,t,c}}
function coreShape(){const v=[],t=[],N=64;for(let k=0;k<2;k++)for(let i=0;i<N;i++){let a=i*2*Math.PI/N;v.push([Math.cos(a)*.7,Math.sin(a)*.7,k? .34:-.34])}v.push([0,0,-.34],[0,0,.34]);for(let i=0;i<N;i++){let j=(i+1)%N;t.push([i,j,N+i],[j,N+j,N+i],[2*N,j,i],[2*N+1,N+i,N+j])}return{v,t,c:'#46667f'}}
const hub=prep([coreShape(),torus(1.12,.075,'#82a9c3',1),torus(1.42,.055,'#e9a66a',2),torus(1.67,.045,'#66819e',0),torus(.78,.09,'#e6b16b',0)],false);
const orbitData=[];for(let i=0;i<240;i++){const p=i*Math.PI/120,q=(i+1)*Math.PI/120;for(const a of [p,q])orbitData.push(Math.cos(a)*3.5,Math.sin(a)*3.5,-.43,0,0,0,.30,.46,.59)}const track=makeBuffer(orbitData,gl.LINES);
const gridData=[];for(let i=-7;i<=7;i++){for(const p of [[i,-7,-1.33],[i,7,-1.33],[-7,i,-1.33],[7,i,-1.33]])gridData.push(...p,0,0,0,.20,.30,.40)}const grid=makeBuffer(gridData,gl.LINES);
async function gz(path){const r=await fetch(path);if(!r.ok)throw Error(path);return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()}
async function frameModel(key){const r=await fetch('frames/models/'+key+'.mesh');if(!r.ok)throw Error(key);const d=new DataView(await r.arrayBuffer());let o=0;const read=(type,n)=>{let x=d[type](o,true);o+=n;return x},n=read('getUint32',4),out=[];for(let k=0;k<n;k++){const nv=read('getUint32',4),nt=read('getUint32',4),v=Array.from({length:nv},()=>Array.from({length:3},()=>read('getInt16',2)/100)),t=Array.from({length:nt},()=>Array.from({length:3},()=>read('getUint16',2)));out.push({v,t,c:k?'#d14936':'#333d4b'})}return out}
let candy;
const candyModel=async key=>{candy ||= fetch('candybot/geometry.json').then(r=>{if(!r.ok)throw Error('CandyBot');return r.json()});return(await candy).filter(p=>p.assembly===key).map(p=>({v:p.vertices,t:p.triangles,c:p.color}))};
const sources={
 dispenser:()=>candyModel('dispenser'),coin:()=>candyModel('coin'),
 claw:async()=>(await gz('rov-claw/models/final.json.gz')).map((p,i)=>({...p,c:i===0?'#3e4a55':i===4?'#71828d':'#283440'})),
 flash:async()=>{const palette=['#eaeaea','#1a1a1a','#eaeaea','#1a1a1a','#a0a0a0','#7fc8f8','#a5a5a5','#8e44ad','#e3262e','#1f4e99','#a5a5a5','#83bc68','#ff0000','#16a085'];return(await gz('flashlight/models/demo.json.gz')).map((p,i)=>({...p,c:palette[i]}))},
 mom:()=>frameModel('mom'),dad:()=>frameModel('dad'),stand:()=>frameModel('stand')
};
function bind(m){gl.bindBuffer(gl.ARRAY_BUFFER,m.b);for(const [k,i] of [['pos',0],['nor',1],['col',2]]){gl.enableVertexAttribArray(a[k]);gl.vertexAttribPointer(a[k],3,gl.FLOAT,false,36,i*12)}}
function draw(m,center,scale=1,angle=0,alpha=1){bind(m);gl.uniform3fv(u.center,center);gl.uniform1f(u.scale,scale);gl.uniform1f(u.angle,angle);gl.uniform1f(u.alpha,alpha);gl.drawArrays(m.mode,0,m.count)}
function loc(i){let a=projects[i].angle;return[Math.cos(a)*3.5,Math.sin(a)*3.5,.04]}
function project(p,w,h){let x=p[0]*Math.cos(yaw)-p[1]*Math.sin(yaw),y=p[0]*Math.sin(yaw)+p[1]*Math.cos(yaw),ny=y*Math.sin(pitch)+p[2]*Math.cos(pitch),z=-y*Math.cos(pitch)+p[2]*Math.sin(pitch),d=13-z;return[w/2+x*3.6*zoom*Math.min(1,w/h/1.25)*h/(2*d),h/2-ny*3.6*zoom*Math.min(1,w/h/1.25)*h/(2*d),d]}
const links=projects.map((p,i)=>{const a=document.createElement('a');a.href=p.url;a.textContent=p.name;a.setAttribute('aria-label','Open '+p.name);a.dataset.index=i;labels.append(a);return a});
function render(){let w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;let dpr=Math.min(1.75,devicePixelRatio||1),W=Math.round(w*dpr),H=Math.round(h*dpr);if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(prog);gl.uniform1f(u.worldYaw,yaw);gl.uniform1f(u.worldPitch,pitch);gl.uniform1f(u.aspect,w/h);gl.uniform1f(u.zoom,zoom*Math.min(1,w/h/1.25));
 gl.depthMask(false);draw(grid,[0,0,0],1,0,.27);draw(track,[0,0,0],1,0,.75);gl.depthMask(true);
 draw(hub,[0,0,0],1,.25,1);
 hit=[];projects.forEach((p,i)=>{const c=loc(i),m=meshes[p.key];if(m)draw(m,c,focus===i?2.48:1.72,-p.angle+.4);const [x,y,d]=project([c[0],c[1],c[2]-1.22],w,h);links[i].style.left=x+'px';links[i].style.top=y+'px';links[i].style.zIndex=String(Math.round(50-d));links[i].classList.toggle('selected',focus===i);links[i].hidden=!m||x<24||x>w-24||y<16||y>h-12;const center=project(c,w,h);hit.push({i,x:center[0],y:center[1],d:center[2]})});
}
function schedule(){if(!frame&&visible)frame=requestAnimationFrame(tick)}
function tick(t){frame=0;let dt=last?Math.min(.04,(t-last)/1000):0;last=t;if(auto&&!drag)yaw+=dt*.16;render();if(auto&&visible)schedule()}
function state(){pause.textContent=auto?'Pause orbit':'Play orbit';pause.setAttribute('aria-pressed',String(!auto))}
function turn(i){focus=i;auto=false;yaw=-projects[i].angle+Math.PI*1.5;state();render()}
cards.forEach((b,i)=>b.addEventListener('click',()=>turn(i)));
pause.onclick=()=>{auto=!auto;state();schedule()};reset.onclick=()=>{yaw=-.9;pitch=.58;zoom=1;focus=-1;render()};
canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,originX:e.clientX,originY:e.clientY};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(!drag)return;auto=false;state();yaw+=(e.clientX-drag.x)*.008;pitch=Math.max(.06,Math.min(1.02,pitch+(e.clientY-drag.y)*.006));drag.x=e.clientX;drag.y=e.clientY;render()});
canvas.addEventListener('pointerup',e=>{if(!drag)return;if(Math.hypot(e.clientX-drag.originX,e.clientY-drag.originY)<7){const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,nearest=hit.slice().sort((a,b)=>Math.hypot(x-a.x,y-a.y)-Math.hypot(x-b.x,y-b.y))[0];if(nearest&&Math.hypot(x-nearest.x,y-nearest.y)<65&&meshes[projects[nearest.i].key])location.href=projects[nearest.i].url}drag=null});
canvas.addEventListener('pointercancel',()=>drag=null);
canvas.addEventListener('wheel',e=>{if(!e.ctrlKey&&!canvas.matches(':focus'))return;e.preventDefault();zoom=Math.max(.65,Math.min(1.6,zoom*Math.exp(-e.deltaY*.001)));render()},{passive:false});
canvas.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();auto=false;state();yaw+=e.key==='ArrowLeft'?-.17:.17;render()}if(e.key==='+'||e.key==='-'){zoom=Math.max(.65,Math.min(1.6,zoom*(e.key==='+'?1.1:.91)));render()}});
let loaded=false;
new ResizeObserver(render).observe(canvas);new IntersectionObserver(([e])=>{visible=e.isIntersecting;last=0;if(visible){load();render();schedule()}else if(frame){cancelAnimationFrame(frame);frame=0}}).observe(root);
window.addEventListener('rb-motion',()=>{auto=!window.rbPaused&&!matchMedia("(prefers-reduced-motion: reduce)").matches;state();schedule()});state();
function load(){if(loaded)return;loaded=true;Promise.allSettled(projects.map(async p=>{meshes[p.key]=prep(await sources[p.key]());ready++;status.textContent='Loaded '+ready+' of '+projects.length+' CAD models';render()})).then(()=>{status.textContent=ready===projects.length?'Drag to explore · Select any model to open its project':ready+' CAD models loaded · Project links remain available';render();schedule()})}
})();
