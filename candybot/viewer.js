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
 const scale=Math.min(2,devicePixelRatio||1)*w/640;
 if(machine.width!==Math.round(scale*640)||machine.height!==Math.round(scale*470)){machine.width=Math.round(scale*640);machine.height=Math.round(scale*470)}
 pen.setTransform(scale,0,0,scale,0,0);pen.clearRect(0,0,640,470);
 const grad=pen.createLinearGradient(0,0,640,470);grad.addColorStop(0,'#30363d');grad.addColorStop(1,'#15191e');box(0,0,640,470,grad,0);
 function block(x,y,w,h,d=14){path([[x,y],[x+d,y-d],[x+w+d,y-d],[x+w,y]],'#f5cf61',1,'#ffe18a');path([[x+w,y],[x+w+d,y-d],[x+w+d,y+h-d],[x+w,y+h]],'#986508',1,'#b47a12');box(x,y,w,h,'#eab62e',5)}
 function call(t,x,y){pen.font='12px monospace';pen.textAlign='left';pen.fillStyle='#b8c4ce';pen.fillText(t,x,y)}
 call('01 / OPERATING MODEL',24,28);call('SCHEMATIC • NOT TO SCALE',388,28);
 pen.save();pen.shadowColor='#0009';pen.shadowBlur=22;box(112,390,420,17,'#11151a',8);pen.restore();
 block(118,66,396,318,17);box(132,80,368,290,'#252b31',5);
 block(146,92,116,260,9);box(164,104,79,213,'#171b20',4);
 box(175,100,57,8,'#777f87');call('COIN SLOT',150,57);
 block(150,327,111,25,7);box(165,316,80,20,'#15191e');
 const slide=slider/travel;box(145-36*slide,254,101,9,'#c2cbd0',2);box(136-36*slide,248,23,21,'#eab62e',4);
 if(dropping!==null)coin(203,119+116*dropping*dropping);
 for(let i=0;i<Math.min(held,4);i++)coin(203,235-i*30);
 if(returning!==null)coin(203,260+65*returning*returning);
 else if(returned)coin(204,327,.3);
 const signal=detected&&pulse>0;
 box(245,174,28,47,'#26624e',3);disk(259,185,9,metal);disk(259,185,5,black);disk(259,208,4,signal?'#aaff85':'#35513c');
 path([[273,198],[288,198],[288,113],[316,113]],signal?'#aaff85':'#76838c',2);
 block(303,78,185,61,7);box(312,88,166,41,'#0d2435',3);label($('lcd').textContent,395,113,'#b9f0ff',13);
 path([[331,153],[465,153],[443,204],[354,204]],'#f3ca58',2,'#c18b1c');
 path([[345,158],[451,158],[435,193],[361,193]],'#946411',1,'#38332a');
 for(const [x,y] of [[369,171],[394,174],[421,170]])ball(x,y);
 const cx=398,cy=268;
 disk(cx+7,cy-5,77,'#a56c0b');disk(cx,cy,77,'#f2c44a');disk(cx,cy,67,'#252b31');
 pen.save();pen.translate(cx,cy);pen.rotate(-wheel);
 for(let i=0;i<8;i++){pen.save();pen.rotate(i*TAU/8);box(-4,-64,8,55,'#eab62e',2);pen.restore()}
 disk(0,0,17,'#bfc8ce');disk(0,0,7,'#353e46');pen.restore();
 const step=wheel%(TAU/8);
 for(let i=0;i<4;i++){const a=i*TAU/8+step;ball(cx+Math.sin(a)*48,cy-Math.cos(a)*48)}
 box(380,337,38,23,'#252b31');block(351,361,98,13,6);
 if(sweet!==null)ball(cx+12*sweet,330+22*sweet*sweet);else if(count)ball(410,352);
 call('SENSOR',24,187);path([[79,190],[138,190],[245,190]],'#82909b',1);
 call('SLIDER',24,265);path([[77,268],[110,268],[136-36*slide,258]],'#82909b',1);
 call('WHEEL',548,247);path([[538,250],[490,250],[475,268]],'#82909b',1);
 call('OUTPUT',548,350);path([[538,353],[456,353]],'#82909b',1);
 box(24,411,592,40,'#101419',5);
 call('COINS HELD',38,426);label(String(held),90,443,white,15);
 call('MOTOR ANGLE',236,426);label($('angle').textContent,286,443,white,15);
 call('CYCLES',473,426);label(String(count),501,443,white,15);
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
