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
function cutaway(){
 const w=machine.clientWidth;if(!w)return;
 const W=Math.round(w*Math.min(2,devicePixelRatio||1)),H=Math.round(W*560/1000);
 if(machine.width!==W||machine.height!==H){machine.width=W;machine.height=H}
 pen.setTransform(W/1000,0,0,H/560,0,0);pen.clearRect(0,0,1000,560);
 const ink='#343b40',gold='#e8b943',edge='#9c7426',paper='#f5f3ee';
 function rect(x,y,w,h,c,r=4,stroke=ink){box(x,y,w,h,c,r);pen.strokeStyle=stroke;pen.lineWidth=1.4;pen.stroke()}
 function txt(t,x,y,size=13,c=ink,align='center'){pen.font=size+'px system-ui,sans-serif';pen.textAlign=align;pen.fillStyle=c;pen.fillText(t,x,y)}
 function line(p,c=ink,width=1.5){path(p,c,width)}
 function part(x,y,w,h){rect(x+9,y-9,w,h,'#b78b30',5,edge);rect(x,y,w,h,gold,5,edge)}
 function candy(x,y,k){const colors=['#a83b32','#356b83','#46734a','#b87828'];pen.save();pen.translate(x,y);pen.scale(1,.87);disk(0,2,12,'#0002');disk(0,0,11,colors[k%4]);pen.strokeStyle='#0003';pen.lineWidth=1;pen.stroke();pen.beginPath();pen.ellipse(-3,-4,4,2,-.4,0,TAU);pen.fillStyle='#ffffff65';pen.fill();pen.restore()}
 function quarter(x,y){disk(x,y+2,17,'#0002');disk(x,y,16,'#b9c0c3');pen.strokeStyle='#747d82';pen.lineWidth=1.5;pen.stroke();disk(x,y,12,'#d9ddde');txt('25¢',x,y+4,10,'#535e65')}
 txt('01  /  COIN HOLDER',170,45,14);txt('02  /  CONTROLLER',500,45,14);txt('03  /  DISPENSER',818,45,14);
 line([[45,485],[955,485]],'#c8c5bc',1);
 // Open-front coin channel, with a fixed guide and movable release.
 part(95,112,150,320);rect(113,130,114,272,'#e9e6dc',3,edge);
 rect(135,130,70,233,'#f9f8f4',2,'#b6b4ab');
 rect(137,104,66,13,'#3d4244',3);line([[170,76],[170,98]],'#8d9292',1);
 for(let k=0;k<Math.min(held,5);k++)quarter(170,345-k*32);
 if(dropping!==null)quarter(170,79+266*dropping*dropping);
 const shift=slider/travel*60;
 rect(114-shift,366,110,12,'#aeb7b9',2);rect(98-shift,359,23,26,gold,3,edge);
 rect(107,403,126,25,'#c4a052',3,edge);
 if(returning!==null)quarter(170,382+66*returning*returning);else if(returned)quarter(170,450);
 txt('Release slider',170,512,13);
 // Central electronics, independently drawn, no photo overlay.
 line([[245,270],[300,270],[300,339],[375,339]],'#9c5d43',2);
 line([[625,339],[682,339],[682,292],[714,292]],'#9c5d43',2);
 rect(375,268,250,151,'#346d79',8,'#244a54');
 rect(386,290,40,44,'#b9c3c6',3);rect(455,318,70,25,'#263238',3);
 for(let k=0;k<12;k++){rect(435+k*13,280,8,8,'#d5c6a1',1,'#293b3e');rect(435+k*13,399,8,8,'#d5c6a1',1,'#293b3e')}
 txt('ARDUINO',500,377,17,'#e7f0ed');disk(603,301,5,pulse>0?'#a8f178':'#294e42');
 rect(355,148,290,92,'#416c57',5,'#2e4d40');rect(367,160,266,68,'#263b36',4);rect(379,172,242,44,'#b9d8ad',2,'#6c9275');
 pen.font='19px monospace';pen.textAlign='center';pen.fillStyle='#263e2c';pen.fillText($('lcd').textContent,500,200,230);
 line([[500,240],[500,268]],'#7e8279',2);txt('Sound-triggered control',500,512,13);
 // Hopper and eight radial pockets, shown as an open engineering view.
 const cx=818,cy=292,R=108;
 path([[735,104],[901,104],[873,184],[763,184]],edge,1.5,gold);
 path([[751,117],[885,117],[861,172],[775,172]],edge,1.2,'#f8e5a8');
 for(let k=0;k<5;k++)candy(780+k*18,137+(k%2)*18,k);
 disk(cx+7,cy-6,R+9,'#ad8131');disk(cx,cy,R+9,gold);disk(cx,cy,R,'#f4df9e');pen.strokeStyle=edge;pen.lineWidth=2;pen.stroke();
 pen.save();pen.translate(cx,cy);pen.rotate(wheel);
 for(let k=0;k<8;k++){pen.save();pen.rotate(k*TAU/8);rect(-5,-R,10,R-17,gold,1,edge);pen.restore()}
 // Candy centers are exactly halfway between adjacent radial dividers.
 for(let k=0;k<8;k++){const a=k*TAU/8+TAU/16-Math.PI/2;const bottom=Math.sin(a+wheel)>.91;if(!bottom||sweet===null&&count===0)candy(77*Math.cos(a),77*Math.sin(a),k)}
 disk(0,0,19,'#b38a39');disk(0,0,10,'#707b80');disk(0,0,4,'#d8dcdd');pen.restore();
 // Fixed outlet and collection tray.
 path([[790,400],[846,400],[840,440],[796,440]],edge,1.5,gold);
 rect(764,451,108,23,'#c4a052',3,edge);
 if(sweet!==null)candy(818,405+49*sweet*sweet,count);else if(count)candy(818,453,count-1);
 txt('45° per dispense',818,512,13);
}

function modeSet(m){
 mode=m;$('cutaway').hidden=m!=='demo';$('cadstage').hidden=m==='demo';
 [yaw,pitch]=defaults[m]||defaults.dispenser;zoom=1;expl=0;isolate=false;spin=false;$('explode').value=0;$('spin').setAttribute('aria-pressed','false');$('isolate').setAttribute('aria-pressed','false');document.querySelectorAll('.view').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===m)));$('view-label').textContent=!parts.length?'Loading CAD…':({dispenser:'DISPENSER / ORIGINAL STEP',coin:'COIN HOLDER / ORIGINAL STEP'})[m];$('wheel-turn').hidden=m!=='dispenser';$('slider-control').hidden=m!=='coin';$('isolate').hidden=false;dirty=true;update()}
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
 void main(){vec3 norm=normalize(n); float shade=.47+.53*abs(dot(norm,normalize(vec3(-.35,.6,.85)))); gl_FragColor=vec4(mix(color*shade+vec3(.035),vec3(1.,.85,.36),lines),1.);}`;
 const compile=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
 program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,vert));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,frag));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 for(const name of ['position','normal'])loc[name]=gl.getAttribLocation(program,name);for(const name of ['orbit','pitch','fit','shift','turn','axis','color','lines'])loc[name]=gl.getUniformLocation(program,name);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
}
function buffer(data){let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);return b}
function prep(part){part.rgb=part.color.match(/\w\w/g).map(x=>parseInt(x,16)/255);if(!gl)return part;const pos=[],norm=[],edges=[],en=[];for(const t of part.triangles){const [a,b,c]=t.map(i=>part.vertices[i]),u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;const normal=n.map(x=>x/l);for(const p of [a,b,c]){pos.push(...p);norm.push(...normal)}for(const p of [a,b,b,c,c,a]){edges.push(...p);en.push(...normal)}}part.mesh={pos:buffer(pos),norm:buffer(norm),edges:buffer(edges),en:buffer(en),count:pos.length/3,edgeCount:edges.length/3};return part}
function attr(name,b){gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(loc[name]);gl.vertexAttribPointer(loc[name],3,gl.FLOAT,false,0,0)}
function draw(){if(mode==='demo'){cutaway();return}let w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(2,devicePixelRatio||1);if(!gl||!w||!h)return;if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);if(!parts.length)return;let active=parts.filter(p=>p.assembly===mode&&(!isolate||p.name==='Ferris wheel'||p.name==='Release slider'));let scale=Math.min(w,h)*({dispenser:isolate?1/100:1/217,coin:isolate?1/60:1/165})[mode]*zoom;gl.uniform2f(loc.orbit,Math.cos(yaw),Math.sin(yaw));gl.uniform2f(loc.pitch,Math.cos(pitch),Math.sin(pitch));gl.uniform2f(loc.fit,2*scale/w,2*scale/h);gl.uniform1f(loc.lines,wire?1:0);
for(const p of active){const m=p.mesh;let translation=p.explode.map(x=>x*expl);if(p.name==='Release slider'){translation[1]-=slider;if(isolate)translation[2]+=19.665}gl.uniform3fv(loc.shift,translation);gl.uniform3fv(loc.axis,p.axis||[0,0,0]);gl.uniform2f(loc.turn,p.axis?Math.cos(wheel):1,p.axis?Math.sin(wheel):0);gl.uniform3fv(loc.color,p.rgb);attr('position',wire?m.edges:m.pos);attr('normal',wire?m.en:m.norm);gl.drawArrays(wire?gl.LINES:gl.TRIANGLES,0,wire?m.edgeCount:m.count)}}
function frame(t){let dt=Math.min(.05,(t-last)/1000||0);last=t;if(spin){yaw+=dt*.55;dirty=true}if(dirty){draw();dirty=false}requestAnimationFrame(frame)}
fetch('geometry.json?v=3').then(r=>{if(!r.ok)throw Error();return r.json()}).then(p=>{if(!gl)throw Error('WebGL unavailable');parts=p.map(prep);modeSet(mode)}).catch(()=>{modeSet('demo');document.querySelectorAll('.view:not([data-view="demo"])').forEach(b=>b.disabled=true);$('sim-log').textContent='3D viewing is unavailable in this browser. You can still run the simulation.'});
new ResizeObserver(()=>{dirty=true}).observe(canvas);new ResizeObserver(()=>dirty=true).observe(machine);requestAnimationFrame(frame);
document.querySelectorAll('.view').forEach(b=>b.onclick=()=>modeSet(b.dataset.view));
$('spin').onclick=()=>{spin=!spin;$('spin').setAttribute('aria-pressed',String(spin))};$('wire').onclick=()=>{wire=!wire;$('wire').setAttribute('aria-pressed',String(wire));dirty=true};$('explode').oninput=e=>{expl=+e.target.value/100;dirty=true};$('isolate').onclick=()=>{isolate=!isolate;$('isolate').setAttribute('aria-pressed',String(isolate));dirty=true};$('reset-view').onclick=()=>{modeSet(mode);wire=false;$('wire').setAttribute('aria-pressed','false')};
canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);spin=false;$('spin').setAttribute('aria-pressed','false')};canvas.onpointermove=e=>{if(drag){yaw+=(e.clientX-drag[0])*.012;pitch=Math.max(-1.5,Math.min(1.5,pitch+(e.clientY-drag[1])*.012));drag=[e.clientX,e.clientY];dirty=true}};canvas.onpointerup=canvas.onpointercancel=()=>drag=null;canvas.addEventListener('wheel',e=>{if(document.activeElement!==canvas)return;e.preventDefault();zoom=Math.max(.45,Math.min(3,zoom*Math.exp(-e.deltaY*.001)));dirty=true},{passive:false});canvas.onkeydown=e=>{let keys={ArrowLeft:()=>yaw-=.15,ArrowRight:()=>yaw+=.15,ArrowUp:()=>pitch=Math.max(-1.5,pitch-.15),ArrowDown:()=>pitch=Math.min(1.5,pitch+.15),'+':()=>zoom=Math.min(3,zoom*1.1),'-':()=>zoom=Math.max(.45,zoom/1.1)};if(keys[e.key]){e.preventDefault();keys[e.key]();dirty=true}};
function animate(ms,cb){
 return new Promise(resolve=>{let start=performance.now();
 function step(t){const a=Math.max(0,Math.min(1,(t-start)/ms));cb(a);dirty=true;if(a<1)requestAnimationFrame(step);else resolve()}
 requestAnimationFrame(step)})
}
function update(){
 const pct=Math.round(slider/travel*100),locked=busy||moving;
 $('coins').textContent=held;$('count').textContent=count;
 $('angle').textContent=((Math.round(wheel*180/Math.PI)%360)+360)%360+'°';
 for(const id of ['insert','noise','release','wheel-turn','slider-range','restart','strength','threshold'])$(id).disabled=locked;
 $('insert').disabled=locked||pct>0;
 $('slider-range').value=pct;$('slider-percent').textContent=pct+'%';$('release').textContent=pct>50?'Push slider in':'Pull slider';
 dirty=true
}
async function moveWheel(){
 let start=wheel;
 await animate(750,a=>{wheel=start+a*Math.PI/4;update()});
 wheel=Math.round(wheel*4/Math.PI)*Math.PI/4
}
$('wheel-turn').onclick=async()=>{
 if(busy||moving)return;
 moving=true;spin=false;$('spin').setAttribute('aria-pressed','false');update();await moveWheel();moving=false;update();
 $('sim-log').textContent='Manual test. The wheel moved one pocket inside the fixed housing.'
};
async function dispense(coin){
 if(busy||moving)return;
 busy=true;const level=coin?80:+$('strength').value;
 if(mode!=='demo'&&mode!=='dispenser')modeSet('dispenser');
 update();
 if(coin){
  $('sim-log').textContent='The quarter is falling toward the slider.';
  await animate(475,a=>dropping=a);dropping=null;held++
 }
 detected=level>Number($('threshold').value);
 $('level').textContent=(coin?'Clink ':'Clap ')+level;update();
 if(!detected){
  $('sim-log').textContent=coin?'Missed the quarter. Lower the threshold below 80 and try again.':'The clap stayed at or below the threshold. The motor stayed still.';
  await animate(340,a=>pulse=1-a);busy=false;update();return
 }
 pulse=1;$('pin').textContent='HIGH';$('lcd').textContent='Enjoy your candy';
 $('sim-log').textContent=coin?'Clink detected. The motor turns one pocket.':'False trigger! A clap sounded enough like a quarter.';
 await moveWheel();$('pin').textContent='LOW';pulse=0;update();
 await animate(380,a=>sweet=a);sweet=null;count++;update();
 await new Promise(r=>setTimeout(r,620));
 $('lcd').textContent='Insert quarter:';
 $('sim-log').textContent=coin?'One cycle complete. Pull the slider to get your quarter back.':'Candy without a coin! Raise the threshold or try a quieter clap.';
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
$('insert').onclick=()=>dispense(true);$('noise').onclick=()=>dispense(false);
$('release').onclick=async()=>{
 if(busy||moving)return;
 moving=true;if(mode!=='demo'&&mode!=='coin')modeSet('coin');
 const from=slider,to=slider>travel/2?0:travel,coins=held;
 update();$('sim-log').textContent=to?'Pulling the mechanical release out.':'Pushing the slider in.';
 await animate(540,a=>setSlider(from+(to-from)*a));
 if(to&&coins){const total=returned;returned-=coins;await animate(390,a=>returning=a);returning=null;returned=total}
 moving=false;$('sim-log').textContent=to?'Slider open. Push it back in before dropping another quarter.':'Ready for another quarter.';update()
};
$('threshold').oninput=e=>$('threshold-n').textContent=e.target.value;
$('strength').oninput=e=>$('clap-n').textContent=e.target.value;
$('restart').onclick=()=>{
 if(busy||moving)return;
 wheel=slider=held=count=returned=pulse=0;detected=false;
 $('threshold').value=$('threshold-n').textContent=55;
 $('strength').value=$('clap-n').textContent=70;
 $('lcd').textContent='Insert quarter:';$('pin').textContent='LOW';$('level').textContent='—';
 $('sim-log').textContent='Ready for a quarter or a clap.';modeSet('demo')
};
modeSet('demo');
fetch('CandyBot.ino').then(r=>r.text()).then(t=>$('code').textContent=t);$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('code').textContent);$('copy').textContent='Copied!'}catch{$('copy').textContent='Select and copy the code'}}
