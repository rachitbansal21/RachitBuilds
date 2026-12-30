'use strict';
const $=id=>document.getElementById(id),canvas=$('cad');
const gl=canvas.getContext('webgl',{antialias:true,alpha:true,preserveDrawingBuffer:true});
let parts=[],mode='dispenser',yaw=Math.PI+.32,pitch=.16,zoom=1,wire=false,spin=false,expl=0,wheel=0,slider=0,held=0,count=0,busy=false,moving=false,last=0,dirty=true,drag=null,isolate=false;
const defaults={dispenser:[Math.PI+.32,.16],coin:[Math.PI+.4,.16]},travel=18;
const machine=$('machine'),pen=machine.getContext('2d');
let dropping=null,returning=null,sweet=null,pulse=0,detected=false,returned=0;
const TAU=Math.PI*2,yellow='#ffd138',shade='#b87904',metal='#c3ccd4',black='#191e23',white='#f5f4ef',fire='#ff6e39';
function box(x,y,w,h,fill,r=2){
 pen.fillStyle=fill;pen.beginPath();pen.roundRect(x,y,w,h,r);pen.fill()
}
function disk(x,y,r,fill){
 pen.beginPath();pen.arc(x,y,r,0,TAU);pen.fillStyle=fill;pen.fill()
}
function path(points,stroke,width=1,fill=null){
 pen.beginPath();for(const [x,y] of points)pen.lineTo(x,y);
 if(fill){pen.closePath();pen.fillStyle=fill;pen.fill()}
 pen.lineWidth=width;pen.strokeStyle=stroke;pen.stroke()
}
function label(text,x,y,color=white,size=15){
 pen.font='bold '+size+'px monospace';pen.textAlign='center';pen.fillStyle=color;pen.fillText(text,x,y)
}
function coin(x,y,rotation=0){
 pen.save();pen.translate(x,y);pen.rotate(rotation);disk(0,0,18,'#6b7888');disk(-1,-2,17,white);disk(-1,-2,15,metal);label('25',-1,3,'#3e4e61',16);pen.restore()
}
function ball(x,y){
 disk(x,y,12,'#9d2a19');disk(x,y-2,11,fire);disk(x-4,y-6,3,'#ffd7b7')
}
// A single, depth-tested product scene using the original CAD, not a photo overlay.
const PALETTE=[[.86,.105,.065],[.13,.46,.83],[.16,.60,.22],[.95,.66,.055],[.88,.29,.025],[.40,.19,.095]];
const pockets=Array.from({length:8},(_,i)=>i%PALETTE.length);
let fallingCandy=null,feedingCandy=null,tray=[],nextCandy=2;
const demoOrbit=Math.PI+.065,demoPitch=.24,demoScale=2.42,DX=91,DZ=4,CX=-91,CZ=-26;
const sceneMeshes={};
function profileMesh(key,profile,N=48){
 if(sceneMeshes[key])return sceneMeshes[key];
 const pos=[],norm=[];
 function v(i,j){let [r,y]=profile[i],a=j*TAU/N;return [r*Math.cos(a),y,r*Math.sin(a)]}
 for(let i=0;i<profile.length-1;i++)for(let j=0;j<N;j++){
  const a=v(i,j),b=v(i+1,j),c=v(i+1,j+1),d=v(i,j+1);
  for(const tri of [[a,c,b],[a,d,c]]){let u=tri[1].map((q,k)=>q-tri[0][k]),v=tri[2].map((q,k)=>q-tri[0][k]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
   for(const p of tri){pos.push(...p);let nn=key==='candy'?[p[0]/25,p[1]/10,p[2]/25]:n,l=Math.hypot(...nn)||1;norm.push(...nn.map(q=>q/l))}
  }
 }
 return sceneMeshes[key]={pos:buffer(pos),norm:buffer(norm),count:pos.length/3}
}
function cubeMesh(key,w,d,h){
 if(sceneMeshes[key])return sceneMeshes[key];const pos=[],norm=[];
 const v=[[-w/2,-d/2,-h/2],[w/2,-d/2,-h/2],[w/2,d/2,-h/2],[-w/2,d/2,-h/2],[-w/2,-d/2,h/2],[w/2,-d/2,h/2],[w/2,d/2,h/2],[-w/2,d/2,h/2]];
 for(const [a,b,c,e,n] of [[0,3,2,1,[0,0,-1]],[4,5,6,7,[0,0,1]],[0,1,5,4,[0,-1,0]],[3,7,6,2,[0,1,0]],[0,4,7,3,[-1,0,0]],[1,2,6,5,[1,0,0]]])for(const i of [a,b,c,a,c,e]){pos.push(...v[i]);norm.push(...n)}
 return sceneMeshes[key]={pos:buffer(pos),norm:buffer(norm),count:pos.length/3}
}
function cutaway(){
 const w=machine.clientWidth;if(!w)return;
 const W=Math.round(w*Math.min(2,devicePixelRatio||1)),H=Math.round(W*.56);
 if(machine.width!==W||machine.height!==H){machine.width=W;machine.height=H}
 pen.setTransform(W/1000,0,0,H/560,0,0);pen.clearRect(0,0,1000,560);
 const project=(x,y,z)=>{let u=x*Math.cos(demoOrbit)-y*Math.sin(demoOrbit),v=x*Math.sin(demoOrbit)+y*Math.cos(demoOrbit);return [500-u*demoScale,280-(z*Math.cos(demoPitch)-v*Math.sin(demoPitch))*demoScale]};
 function shadow(x,y,rx,ry){pen.save();pen.translate(x,y);pen.scale(rx,ry);let g=pen.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'#3b342732');g.addColorStop(1,'#3b342700');disk(0,0,1,g);pen.restore()}
 shadow(280,505,94,12);shadow(500,510,130,12);shadow(720,510,118,15);
 // Jumper leads follow the real prototype layout and sit behind the mechanics.
 const colors=['#b34d35','#353e41','#bd9426','#396b95','#4c8060','#a75141'];
 for(let i=0;i<10;i++){
  const x=455+i*9,side=i%2===0?0:1,ex=side?710:298,ey=side?342+i*4:355+i*5;
  pen.beginPath();pen.moveTo(x,449);pen.bezierCurveTo(x+(side?70:-70),320-i*4,ex+(side?-55:55),ey-58,ex,ey);pen.lineWidth=2.4;pen.strokeStyle=colors[i%colors.length];pen.stroke();
 }
 if(!gl||!parts.length){
  pen.fillStyle='#444';pen.font='16px system-ui';pen.textAlign='center';pen.fillText('Loading the original CAD model…',500,280);return
 }
 if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
 gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);
 gl.uniform2f(loc.orbit,Math.cos(demoOrbit),Math.sin(demoOrbit));gl.uniform2f(loc.pitch,Math.cos(demoPitch),Math.sin(demoPitch));gl.uniform2f(loc.fit,2*demoScale/1000,2*demoScale/560);gl.uniform1f(loc.lines,0);
 function render(m,color,shift,turn=0,axis=[0,0,0]){gl.uniform3fv(loc.shift,shift);gl.uniform3fv(loc.axis,axis);gl.uniform2f(loc.turn,Math.cos(turn),Math.sin(turn));gl.uniform3fv(loc.color,color);attr('position',m.pos);attr('normal',m.norm);gl.drawArrays(gl.TRIANGLES,0,m.count)}
 for(const p of parts){const isCoin=p.assembly==='coin';render(p.mesh,p.rgb,isCoin?[CX,p.name==='Release slider'?-slider:0,CZ]:[DX,0,DZ],p.axis?wheel:0,p.axis||[0,0,0])}
 const candy=profileMesh('candy',Array.from({length:21},(_,i)=>[5.15*Math.sin(i*Math.PI/20),-3.15*Math.cos(i*Math.PI/20)]),40);
 const quarter=profileMesh('quarter',[[0,-.7],[10.4,-.7],[11.6,-.65],[12,-.3],[12,.3],[11.6,.65],[10.4,.7],[0,.7]],80);
 const hub=profileMesh('hub',[[0,-1.3],[8.5,-1.3],[9.4,-.5],[9.4,1.3],[8.3,2.1],[0,2.1]],48);
 const hole=profileMesh('hole',[[0,-.5],[5.4,-.5],[5.4,.6],[0,.6]],40);
 render(hub,[.76,.77,.75],[DX,5.7,DZ]);render(hole,[.19,.20,.20],[DX,3.7,DZ]);
 const drawCandy=(x,y,z,k)=>render(candy,PALETTE[k%PALETTE.length],[DX+x,y,DZ+z]);
 for(let k=0;k<8;k++){
  if(pockets[k]===null)continue;
  const a=k*TAU/8+TAU/16-wheel;
  drawCandy(29*Math.cos(a),10.7,29*Math.sin(a),pockets[k]);
 }
 // A loaded hopper, with the front wall naturally obscuring candies inside.
 for(let i=0;i<5;i++)drawCandy(-19+i*9.5,15.3,94+(i%3)*1.5,(nextCandy+i)%6);
 if(feedingCandy){const f=feedingCandy;drawCandy(f.x,10.7,95-66*f.t*f.t,f.color)}
 if(fallingCandy){const f=fallingCandy;drawCandy(f.x*(1-f.t),10.7-20*f.t,-29-59*f.t*f.t,f.color)}
 for(let i=0;i<tray.length;i++){const t=tray[i];drawCandy(t.x,-12+t.y,-86+t.z,t.color)}
 if(dropping!==null)render(quarter,[.64,.67,.70],[CX,13,CZ+98-50*dropping*dropping]);
 if(returning!==null)render(quarter,[.65,.68,.71],[CX,-22,CZ-23-33*returning*returning]);
 else if(returned)render(quarter,[.65,.68,.71],[CX,-25,CZ-53]);
 // Arduino and blue LCD are modeled as separate hardware, low between the two mechanisms.
 const cub=(key,w,d,h,x,y,z,c)=>render(cubeMesh(key,w,d,h),c,[x,y,z]);
 cub('pcb',59,42,2,0,2,-79,[.045,.29,.35]);
 cub('usb',13,14,10,22,1,-73,[.63,.66,.65]);
 cub('chip',21,9,4,-2,5,-75,[.075,.082,.088]);
 for(let k=0;k<14;k++){cub('pin',2,3,4,-25+k*3.6,-17,-75,[.12,.13,.14]);cub('pin',2,3,4,-25+k*3.6,17,-75,[.12,.13,.14])}
 cub('lcdpcb',73,3.6,24,0,-32,-76,[.035,.29,.21]);
 cub('lcdcase',67,5,19,0,-35,-76,[.065,.08,.09]);
 cub('lcdglass',59,1,13,0,-38,-76,[.025,.24,.83]);
 pen.drawImage(canvas,0,0,1000,560);
 // Project the LCD characters onto the screen plane, keeping its text readable.
 const [lx,ly]=project(0,-39,-76);pen.save();pen.translate(lx,ly);pen.rotate(.016);pen.fillStyle='#a6e7ff';pen.font='bold 13px monospace';pen.textAlign='center';pen.textBaseline='middle';pen.shadowColor='#9fe2ff';pen.shadowBlur=3;pen.fillText($('lcd').textContent,lx-lx,0,137);pen.restore();
}

function modeSet(m){
 mode=m;$('cutaway').hidden=m!=='demo';$('cadstage').hidden=m==='demo';
 [yaw,pitch]=defaults[m]||defaults.dispenser;zoom=1;expl=0;isolate=false;spin=false;$('explode').value=0;$('spin').setAttribute('aria-pressed','false');$('isolate').setAttribute('aria-pressed','false');document.querySelectorAll('.view').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===m)));$('view-label').textContent=!parts.length?'Loading CAD…':({dispenser:'DISPENSER / ORIGINAL STEP',coin:'COIN HOLDER / ORIGINAL STEP'})[m];$('wheel-turn').hidden=m!=='dispenser';$('slider-control').hidden=m!=='coin';$('isolate').hidden=false;invalidate();update()}
let program,loc={};
if(gl){
 const vert=`attribute vec3 position; attribute vec3 normal;
 uniform vec2 orbit; uniform vec2 pitch; uniform vec2 fit; uniform vec3 shift; uniform vec2 turn; uniform vec3 axis; varying vec3 n;
 void main(){vec3 p=position-axis; p=vec3(p.x*turn.x+p.z*turn.y,p.y,-p.x*turn.y+p.z*turn.x)+axis+shift;
 vec3 q=vec3(normal.x*turn.x+normal.z*turn.y,normal.y,-normal.x*turn.y+normal.z*turn.x);
 float x=p.x*orbit.x-p.y*orbit.y; float y=p.x*orbit.y+p.y*orbit.x;
 gl_Position=vec4(-x*fit.x,(p.z*pitch.x-y*pitch.y)*fit.y,-(y*pitch.x+p.z*pitch.y)/800.,1.);
 float nx=q.x*orbit.x-q.y*orbit.y;float ny=q.x*orbit.y+q.y*orbit.x; n=vec3(-nx,q.z*pitch.x-ny*pitch.y,ny*pitch.x+q.z*pitch.y);}`;
 const frag=`precision mediump float; uniform vec3 color; uniform float lines; varying vec3 n;
 vec3 studioLight(vec3 surface,vec3 paint){vec3 n=normalize(surface);if(!gl_FrontFacing)n=-n;
    vec3 L=normalize(vec3(-.55,.83,.66)),V=vec3(0.,0.,1.);
    float key=max(dot(n,L),0.),edge=pow(1.-abs(n.z),3.);
    vec3 R=reflect(-V,n);
    float softbox=smoothstep(.64,.95,dot(R,normalize(vec3(-.72,.6,.42))));
    float strip=smoothstep(.935,.993,dot(R,normalize(vec3(.9,.25,.4))));
    vec3 fill=mix(vec3(.23,.24,.27),vec3(.75,.82,.90),n.y*.5+.5);
    vec3 shaded=paint*(fill+.62*key+.12*max(0.,n.z))+.19*softbox+.28*strip+.12*edge;
return shaded;}
void main(){gl_FragColor=vec4(mix(studioLight(n,color),vec3(1.,.85,.36),lines),1.);}`;
 const compile=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
 program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,vert));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,frag));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 for(const name of ['position','normal'])loc[name]=gl.getAttribLocation(program,name);for(const name of ['orbit','pitch','fit','shift','turn','axis','color','lines'])loc[name]=gl.getUniformLocation(program,name);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
}
function buffer(data){let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);return b}
function prep(part){part.rgb=part.color.match(/\w\w/g).map(x=>parseInt(x,16)/255);if(!gl)return part;const pos=[],norm=[],edges=[],en=[];for(const t of part.triangles){const [a,b,c]=t.map(i=>part.vertices[i]),u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;const normal=n.map(x=>x/l);for(const p of [a,b,c]){pos.push(...p);norm.push(...normal)}for(const p of [a,b,b,c,c,a]){edges.push(...p);en.push(...normal)}}part.mesh={pos:buffer(pos),norm:buffer(norm),edges:buffer(edges),en:buffer(en),count:pos.length/3,edgeCount:edges.length/3};return part}
function attr(name,b){gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(loc[name]);gl.vertexAttribPointer(loc[name],3,gl.FLOAT,false,0,0)}
function draw(){if(mode==='demo'){cutaway();return}let w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(2,devicePixelRatio||1);if(!gl||!w||!h)return;if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);if(!parts.length)return;let active=parts.filter(p=>p.assembly===mode&&(!isolate||p.name==='Ferris wheel'||p.name==='Release slider'));let scale=Math.min(w,h)*({dispenser:isolate?1/100:1/217,coin:isolate?1/60:1/165})[mode]*zoom;gl.uniform2f(loc.orbit,Math.cos(yaw),Math.sin(yaw));gl.uniform2f(loc.pitch,Math.cos(pitch),Math.sin(pitch));gl.uniform2f(loc.fit,2*scale/w,2*scale/h);gl.uniform1f(loc.lines,wire?1:0);
for(const p of active){const m=p.mesh;let translation=p.explode.map(x=>x*expl);if(p.name==='Release slider'){translation[1]-=slider;if(isolate)translation[2]+=19.665}gl.uniform3fv(loc.shift,translation);gl.uniform3fv(loc.axis,p.axis||[0,0,0]);gl.uniform2f(loc.turn,p.axis?Math.cos(wheel):1,p.axis?Math.sin(wheel):0);gl.uniform3fv(loc.color,p.rgb);attr('position',wire?m.edges:m.pos);attr('normal',wire?m.en:m.norm);gl.drawArrays(wire?gl.LINES:gl.TRIANGLES,0,wire?m.edgeCount:m.count)}}
let scheduled=false, onscreen=false;
function wake(){if(!scheduled&&onscreen){scheduled=true;requestAnimationFrame(t=>{scheduled=false;frame(t)})}}
function invalidate(){dirty=true;wake()}
new IntersectionObserver(([e])=>{onscreen=e.isIntersecting;if(onscreen)invalidate()}).observe(document.getElementById("lab"));
function frame(t){let dt=Math.min(.05,(t-last)/1000||0);last=t;if(spin){yaw+=dt*.55;invalidate()}if(dirty){draw();dirty=false}if(spin)wake()}
fetch('geometry.json?v=3').then(r=>{if(!r.ok)throw Error();return r.json()}).then(p=>{if(!gl)throw Error('WebGL unavailable');parts=p.map(prep);modeSet(mode)}).catch(()=>{modeSet('demo');document.querySelectorAll('.view:not([data-view="demo"])').forEach(b=>b.disabled=true);$('sim-log').textContent='3D viewing is unavailable in this browser. You can still run the simulation.'});
new ResizeObserver(()=>{invalidate()}).observe(canvas);new ResizeObserver(()=>invalidate()).observe(machine);wake();
document.querySelectorAll('.view').forEach(b=>b.onclick=()=>modeSet(b.dataset.view));
$('spin').onclick=()=>{spin=!spin;wake();$('spin').setAttribute('aria-pressed',String(spin))};$('wire').onclick=()=>{wire=!wire;$('wire').setAttribute('aria-pressed',String(wire));invalidate()};$('explode').oninput=e=>{expl=+e.target.value/100;invalidate()};$('isolate').onclick=()=>{isolate=!isolate;$('isolate').setAttribute('aria-pressed',String(isolate));invalidate()};$('reset-view').onclick=()=>{modeSet(mode);wire=false;$('wire').setAttribute('aria-pressed','false')};
canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);spin=false;$('spin').setAttribute('aria-pressed','false')};canvas.onpointermove=e=>{if(drag){yaw+=(e.clientX-drag[0])*.012;pitch=Math.max(-1.5,Math.min(1.5,pitch+(e.clientY-drag[1])*.012));drag=[e.clientX,e.clientY];invalidate()}};canvas.onpointerup=canvas.onpointercancel=()=>drag=null;canvas.addEventListener('wheel',e=>{if(document.activeElement!==canvas)return;e.preventDefault();zoom=Math.max(.45,Math.min(3,zoom*Math.exp(-e.deltaY*.001)));invalidate()},{passive:false});canvas.onkeydown=e=>{let keys={ArrowLeft:()=>yaw-=.15,ArrowRight:()=>yaw+=.15,ArrowUp:()=>pitch=Math.max(-1.5,pitch-.15),ArrowDown:()=>pitch=Math.min(1.5,pitch+.15),'+':()=>zoom=Math.min(3,zoom*1.1),'-':()=>zoom=Math.max(.45,zoom/1.1)};if(keys[e.key]){e.preventDefault();keys[e.key]();invalidate()}};
function animate(ms,cb){
 return new Promise(resolve=>{let start=performance.now();
 function step(t){const a=Math.max(0,Math.min(1,(t-start)/ms));cb(a);invalidate();if(a<1)requestAnimationFrame(step);else resolve()}
 requestAnimationFrame(step)})
}
function update(){
 const pct=Math.round(slider/travel*100),locked=busy||moving;
 $('coins').textContent=held;$('count').textContent=count;
 $('angle').textContent=((Math.round(wheel*180/Math.PI)%360)+360)%360+'°';
 for(const id of ['insert','release','wheel-turn','slider-range','restart'])$(id).disabled=locked;
 $('insert').disabled=locked||pct>0;
 $('slider-range').value=pct;$('slider-percent').textContent=pct+'%';$('release').textContent=pct>50?'Push slider in':'Pull slider';
 invalidate()
}
async function moveWheel(paid=false){
 const start=wheel,step=Math.round(start/(Math.PI/4)),out=(6+step)%8,top=(2+step)%8;
 let released=false,refill=pockets[top]===null,color=nextCandy++%PALETTE.length;
 await animate(790,a=>{
  const eased=a*a*(3-2*a);wheel=start+eased*Math.PI/4;
  if(paid&&eased>=.5&&!released){released=true;const k=pockets[out];pockets[out]=null;if(k!==null)fallingCandy={x:0,t:0,color:k};}
  if(fallingCandy)fallingCandy.t=Math.max(0,Math.min(1,(a-.5)*1.6));
  if(refill&&a>.10)feedingCandy={x:0,t:Math.min(1,(a-.1)/.48),color};
  if(refill&&a>=.58){pockets[top]=color;feedingCandy=null;refill=false}
  update();
 });
 wheel=start+Math.PI/4;
 if(fallingCandy){const c=fallingCandy,from=c.t;await animate(230,a=>{c.t=from+(1-from)*a});tray.push({x:((tray.length%3)-1)*8,y:(tray.length%2)*3,z:Math.min(10,Math.floor(tray.length/3)*5),color:c.color});if(tray.length>9)tray.shift();fallingCandy=null}
}
$('wheel-turn').onclick=async()=>{
 if(busy||moving)return;
 moving=true;spin=false;$('spin').setAttribute('aria-pressed','false');update();await moveWheel();moving=false;update();
 $('sim-log').textContent='Manual test. The wheel moved one pocket inside the fixed housing.'
};
async function dispense(){
 if(busy||moving||slider>0)return;
 busy=true;modeSet('demo');update();
 $('sim-log').textContent='Quarter entering the coin holder.';
 await animate(475,a=>dropping=a);dropping=null;held++;
 detected=true;pulse=1;$('pin').textContent='HIGH';$('lcd').textContent='Enjoy your candy';
 $('sim-log').textContent='Quarter detected. Dispensing candy.';
 await moveWheel(true);$('pin').textContent='LOW';pulse=0;count++;update();
 await new Promise(r=>setTimeout(r,620));
 $('lcd').textContent='Insert quarter:';$('sim-log').textContent='Candy dispensed. Pull the slider to collect your quarter.';
 busy=false;update()
}
function setSlider(value){
 slider=value;
 if(slider>=travel-.05&&held){returned+=held;held=0}
 update()
}
$('slider-range').oninput=e=>{
 if(busy||moving)return;
 setSlider(+e.target.value/100*travel);
 $('sim-log').textContent=slider>=travel-.05?'Coins released into the tray.':slider<=.05?'Ready for a quarter.':'The release slider moves by hand.'
};
$('insert').onclick=dispense;
$('release').onclick=async()=>{
 if(busy||moving)return;
 moving=true;if(mode!=='demo'&&mode!=='coin')modeSet('coin');
 const from=slider,to=slider>travel/2?0:travel,coins=held;
 update();$('sim-log').textContent=to?'Pulling the mechanical release out.':'Pushing the slider in.';
 await animate(540,a=>setSlider(from+(to-from)*a));
 if(to&&coins){const total=returned;returned-=coins;await animate(390,a=>returning=a);returning=null;returned=total}
 moving=false;$('sim-log').textContent=to?'Slider open. Push it back in before dropping another quarter.':'Ready for another quarter.';update()
};


$('restart').onclick=()=>{
 if(busy||moving)return;
 wheel=slider=held=count=returned=pulse=0;detected=false;
 pockets.forEach((_,i)=>pockets[i]=i%PALETTE.length);tray=[];fallingCandy=feedingCandy=null;nextCandy=2;
 $('lcd').textContent='Insert quarter:';$('pin').textContent='LOW';



 $('sim-log').textContent='Ready for a quarter.';modeSet('demo')
};
modeSet('demo');
fetch('CandyBot.ino').then(r=>{if(!r.ok)throw Error();return r.text()}).then(t=>$('code').textContent=t).catch(()=>$('code').textContent='The code could not load here. Use the Arduino sketch download above.');$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('code').textContent);$('copy').textContent='Copied!'}catch{$('copy').textContent='Select and copy the code'}}

