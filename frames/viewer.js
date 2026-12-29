'use strict';
const $=x=>document.getElementById(x),canvas=$('canvas'),gl=canvas.getContext('webgl',{antialias:true,alpha:true});
let mode='mom',angle=Math.PI+.18,pitch=.10,zoom=1,spin=false,wire=false,stand=false,sep=0,dirty=true,last=0,drag=null,models={};
const names={mom:'Mom frame',dad:'Dad frame',stand:'Stand'};
const descriptions={mom:'Engraved rear message, antler silhouette and raised Christmas ornamentation. Drag to inspect the actual model.',dad:'The Dad version uses its own ornate raised lettering. Rotate it to see the back message.',stand:'Separate printed support. Inspect the stand from any angle.'};
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
let loc={},program;
if(gl){
 const vert=`attribute vec3 position;attribute vec3 normal;uniform vec2 orbit;uniform vec2 pitch;uniform vec2 fit;uniform vec3 shift;varying vec3 n;varying vec2 texcoord;
 void main(){texcoord=vec2((position.x+70.79)/139.70,(22.03-position.z)/88.90);vec3 p=position+shift;float x=p.x*orbit.x-p.y*orbit.y;float y=p.x*orbit.y+p.y*orbit.x;gl_Position=vec4(-x*fit.x,(p.z*pitch.x-y*pitch.y)*fit.y,-(y*pitch.x+p.z*pitch.y)/800.,1.);
 float nx=normal.x*orbit.x-normal.y*orbit.y;float ny=normal.x*orbit.y+normal.y*orbit.x;n=vec3(-nx,normal.z*pitch.x-ny*pitch.y,ny*pitch.x+normal.z*pitch.y);}`;
 const frag=`precision mediump float;uniform vec3 color;uniform float lines;varying vec3 n;varying vec2 texcoord;
 uniform sampler2D printImage;uniform float usePicture;
 vec3 studioLight(vec3 surface,vec3 paint){vec3 n=normalize(surface);if(!gl_FrontFacing)n=-n;
    vec3 L=normalize(vec3(-.55,.83,.66)),V=vec3(0.,0.,1.);
    float key=max(dot(n,L),0.),edge=pow(1.-abs(n.z),3.);
    vec3 R=reflect(-V,n);
    float softbox=smoothstep(.64,.95,dot(R,normalize(vec3(-.72,.6,.42))));
    float strip=smoothstep(.935,.993,dot(R,normalize(vec3(.9,.25,.4))));
    vec3 fill=mix(vec3(.23,.24,.27),vec3(.75,.82,.90),n.y*.5+.5);
    vec3 shaded=paint*(fill+.62*key+.12*max(0.,n.z))+.19*softbox+.28*strip+.12*edge;
return shaded;}
void main(){if(usePicture>0.5){gl_FragColor=texture2D(printImage,texcoord);return;}gl_FragColor=vec4(mix(studioLight(n,color),vec3(.93,.88,.68),lines),1.);}`;
 const make=(t,s)=>{let sh=gl.createShader(t);gl.shaderSource(sh,s);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh};
 program=gl.createProgram();gl.attachShader(program,make(gl.VERTEX_SHADER,vert));gl.attachShader(program,make(gl.FRAGMENT_SHADER,frag));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);for(const a of ['position','normal'])loc[a]=gl.getAttribLocation(program,a);for(const a of ['orbit','pitch','fit','shift','color','lines','usePicture'])loc[a]=gl.getUniformLocation(program,a);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL)
}
function buffer(a){let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.STATIC_DRAW);return b}
async function load(name){if(models[name])return models[name];const r=await fetch('models/'+name+'.mesh');if(!r.ok)throw Error('Model unavailable');const data=new DataView(await r.arrayBuffer());let off=0;const read=()=>{let v=data.getUint32(off,true);off+=4;return v};const groups=read(),out=[];for(let g=0;g<groups;g++){let np=read(),nt=read(),vertices=[];for(let i=0;i<np;i++){const p=[];for(let j=0;j<3;j++){p.push(data.getInt16(off,true)/100);off+=2}vertices.push(p)}const pos=[],norm=[],edges=[],en=[];for(let i=0;i<nt;i++){const t=[];for(let j=0;j<3;j++){t.push(vertices[data.getUint16(off,true)]);off+=2}const [a,b,c]=t,u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1,N=n.map(x=>x/l);for(const p of t){pos.push(...p);norm.push(...N)}for(const p of [a,b,b,c,c,a]){edges.push(...p);en.push(...N)}}out.push({pos:buffer(pos),norm:buffer(norm),edges:buffer(edges),en:buffer(en),count:pos.length/3,edgeCount:edges.length/3})}models[name]=out;invalidate();return out}
function attr(n,b){gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(loc[n]);gl.vertexAttribPointer(loc[n],3,gl.FLOAT,false,0,0)}
function draw(){if(!gl||!canvas.clientWidth||!canvas.clientHeight)return;const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(2,devicePixelRatio||1);if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);let scale=Math.min(w,h)*zoom/(mode==='stand'?172:stand?245:222);gl.uniform2f(loc.orbit,Math.cos(angle),Math.sin(angle));gl.uniform2f(loc.pitch,Math.cos(pitch),Math.sin(pitch));gl.uniform2f(loc.fit,2*scale/w,2*scale/h);gl.uniform1f(loc.lines,wire?1:0);
 const render=(name,shift)=>{(models[name]||[]).forEach((m,i)=>{gl.uniform3fv(loc.shift,shift);gl.uniform3fv(loc.color,i===1?hex($('detail').value):hex($('base').value));attr('position',wire?m.edges:m.pos);attr('normal',wire?m.en:m.norm);gl.drawArrays(wire?gl.LINES:gl.TRIANGLES,0,wire?m.edgeCount:m.count)})};
 render(mode,mode==='stand'?[0,-35,-41]:[0,0,0]);if(mode!=='stand'&&models[mode]&&!wire&&picture)drawPrint();if(stand&&mode!=='stand')render('stand',[0,-35+sep*65,-105]);}
async function setMode(m){mode=m;$('picture-tools').hidden=m==='stand'||!gl;$('save-frame').disabled=true;angle=m==='stand'?Math.PI+.65:Math.PI+.18;pitch=m==='stand'?.42:.10;zoom=1;spin=false;$('spin').setAttribute('aria-pressed','false');$('model-name').textContent=names[m];$('model-info').textContent=descriptions[m];$('status').textContent='Loading '+names[m]+'…';document.querySelectorAll('.choice').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.mode===m)));$('detail-label').hidden=m==='stand';$('stand-label').hidden=m==='stand';$('separation-label').hidden=m==='stand'||!stand;invalidate();try{if(!gl)throw Error('WebGL unavailable');await load(m);if(mode===m){$('status').textContent=names[m]+' · STL preview';$('save-frame').disabled=false}}catch(e){$('status').textContent='3D preview unavailable; STL downloads remain available.'}}
let scheduled=false, onscreen=false;
function wake(){if(!scheduled&&onscreen){scheduled=true;requestAnimationFrame(t=>{scheduled=false;frame(t)})}}
function invalidate(){dirty=true;wake()}
new IntersectionObserver(([e])=>{onscreen=e.isIntersecting;if(onscreen)invalidate()}).observe(canvas);
function frame(t){let dt=Math.min(.05,(t-last)/1000||0);last=t;if(spin){angle+=dt*.55;invalidate()}if(dirty){draw();dirty=false}if(spin)wake()}
new ResizeObserver(()=>invalidate()).observe(canvas);wake();
document.querySelectorAll('.choice').forEach(x=>x.onclick=()=>setMode(x.dataset.mode));$('front').onclick=()=>{stopSpin();angle=Math.PI;pitch=0;invalidate()};$('back').onclick=()=>{stopSpin();angle=0;pitch=0;invalidate()};$('spin').onclick=()=>{spin=!spin;wake();$('spin').setAttribute('aria-pressed',String(spin))};$('wire').onclick=()=>{wire=!wire;$('wire').setAttribute('aria-pressed',String(wire));invalidate()};$('reset').onclick=()=>{wire=false;$('wire').setAttribute('aria-pressed','false');setMode(mode)};$('base').oninput=$('detail').oninput=()=>invalidate();$('showstand').onchange=async e=>{stand=e.target.checked;$('separation-label').hidden=!stand;invalidate();if(stand){try{await load('stand')}catch{}}};$('separate').oninput=e=>{sep=+e.target.value/100;invalidate()};
canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);spin=false;$('spin').setAttribute('aria-pressed','false')};canvas.onpointermove=e=>{if(drag){angle+=(e.clientX-drag[0])*.012;pitch=Math.max(-1.5,Math.min(1.5,pitch+(e.clientY-drag[1])*.012));drag=[e.clientX,e.clientY];invalidate()}};canvas.onpointerup=canvas.onpointercancel=()=>drag=null;canvas.addEventListener('wheel',e=>{if(document.activeElement!==canvas)return;e.preventDefault();zoom=Math.max(.45,Math.min(3,zoom*Math.exp(-e.deltaY*.001)));invalidate()},{passive:false});canvas.onkeydown=e=>{const f={ArrowLeft:()=>angle-=.15,ArrowRight:()=>angle+=.15,ArrowUp:()=>pitch=Math.max(-1.5,pitch-.15),ArrowDown:()=>pitch=Math.min(1.5,pitch+.15),'+':()=>zoom=Math.min(3,zoom*1.1),'-':()=>zoom=Math.max(.45,zoom/1.1)}[e.key];if(f){e.preventDefault();f();invalidate()}};
// The paper sits in the slot between the two printed parts. Use the same
// projection and depth test for the photo as for the STL triangles.
const sheet=document.createElement('canvas'),paper=sheet.getContext('2d');
sheet.width=1540;sheet.height=980;
let picture=null,texture,quad,normalBuffer;
if(gl){
 texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
 quad=buffer([-70.79,-.48,22.03, -70.79,-.48,-66.87, 68.91,-.48,22.03, 68.91,-.48,-66.87]);
 normalBuffer=buffer([0,-1,0,0,-1,0,0,-1,0,0,-1,0]);
}
function drawPrint(){
 gl.uniform1f(loc.usePicture,1);gl.uniform3fv(loc.shift,[0,0,0]);
 attr('position',quad);attr('normal',normalBuffer);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
 gl.uniform1f(loc.usePicture,0)
}
function stopSpin(){spin=false;$('spin').setAttribute('aria-pressed','false')}
function paint(){
 if(!picture)return;
 const {width:w,height:h}=sheet;
 const fit=Math.min(w/picture.width,h/picture.height)*Number($('magnify').value)/100;
 const W=fit*picture.width,H=fit*picture.height;
 paper.fillStyle='#f7f4ec';paper.fillRect(0,0,w,h);paper.drawImage(picture,(w-W)/2,(h-H)/2,W,H);
 gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sheet);
 invalidate()
}
function putPicture(img,message){
 picture=img;$('picture-options').hidden=!img;$('magnify').value=100;$('photo-message').textContent=message;
 if(img){stopSpin();angle=Math.PI;pitch=0;zoom=1;wire=false;$('wire').setAttribute('aria-pressed','false');paint()}
 invalidate()
}
$('choose-photo').onclick=()=>$('photo-file').click();
$('photo-file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 const url=URL.createObjectURL(file),im=new Image();im.src=url;
 try{await im.decode();putPicture(im,'Only visible in this tab. Zoom in to crop the edges.')}
 catch{$('photo-message').textContent='Could not open that photo. Try a JPG, PNG or WebP.'}
 finally{URL.revokeObjectURL(url);e.target.value=''}
};
$('magnify').oninput=paint;
$('fit-photo').onclick=()=>{$('magnify').value=100;paint()};
$('clear-photo').onclick=()=>{putPicture(null,'Your photo stays in this tab.');paper.clearRect(0,0,sheet.width,sheet.height);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))};
$('sample').onclick=()=>{
 const img=document.createElement('canvas');img.width=1540;img.height=980;
 const c=img.getContext('2d'),sky=c.createLinearGradient(0,0,0,800);
 sky.addColorStop(0,'#7389af');sky.addColorStop(.7,'#f6c4a2');sky.addColorStop(1,'#f5ebe0');
 c.fillStyle=sky;c.fillRect(0,0,1540,980);c.fillStyle='#fff7d7';c.beginPath();c.arc(1020,309,118,0,2*Math.PI);c.fill();
 function polygon(color,points){c.fillStyle=color;c.beginPath();for(const p of points)c.lineTo(...p);c.fill()}
 for(const [x,y,s] of [[990,312,670],[1210,415,830],[400,204,760],[777,393,620]]){
  polygon('#8497af',[[x-s,y+s],[x,y],[x+s,y+s]]);
  polygon('#f4eee6',[[x-s,y+s],[x,y],[x+177,y+177],[x+48,y+122],[x+30,y+173],[x-15,y+98],[x-35,y+192]])
 }
 for(let i=0;i<42;i++){
  const x=i*39,y=590+106*Math.sin(x/404)+62*Math.sin(x/28),h=105+60*Math.cos(x/87);
  c.fillStyle='#315363';c.fillRect(x-4,y,8,300);
  for(let j=0;j<3;j++)polygon('#315363',[[x,y-h+j*36],[x-h*.45,y+56+j*36],[x+h*.45,y+56+j*36]])
 }
 c.fillStyle='#e3ebef';c.beginPath();c.moveTo(0,690);c.bezierCurveTo(560,590,728,930,1540,642);c.lineTo(1540,980);c.lineTo(0,980);c.fill();
 for(let j=0;j<130;j++){c.fillStyle='white';c.beginPath();c.arc((j*523)%1540,(j*j*73)%980,2+j%5,0,2*Math.PI);c.fill()}
 putPicture(img,'Winter landscape sample. You can swap it for your own photo.')
};
$('save-frame').onclick=()=>{
 draw();const snapshot=document.createElement('canvas');snapshot.width=canvas.width;snapshot.height=canvas.height;
 const c=snapshot.getContext('2d');c.fillStyle='#e7e6e3';c.fillRect(0,0,snapshot.width,snapshot.height);c.drawImage(canvas,0,0);
 const a=document.createElement('a');a.href=snapshot.toDataURL('image/png');a.download='RachitBuilds-'+mode+'.png';a.click()
};

const pick=new URLSearchParams(location.search).get('part');setMode(['mom','dad','stand'].includes(pick)?pick:'mom');

