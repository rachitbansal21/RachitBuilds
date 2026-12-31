// CAD print preview. Dimensions are normalized for display; this is not a slicer.
(()=>{
const base=new URL('..',document.currentScript.src);
const entries=[
 ['CandyBot dispenser','candybot/','dispenser','candybot/assets/IMG_2443.jpg'],
 ['Mom frame','frames/','mom','frames/assets/printed.jpg'],
 ['Coin holder','candybot/','coin','candybot/assets/IMG_2442.jpg'],
 ['Dad frame','frames/','dad','frames/assets/dad.jpg'],
 ['ROV claw','rov-claw/','claw','rov-claw/assets/claw.jpg'],
 ['WALL-E flashlight','flashlight/','flash','flashlight/assets/flashlight-actual.webp'],
 ['Humane mousetrap','mousetrap/','mouse','mousetrap/assets/prototype.webp']
];
async function geometry(key){
 const hex=c=>'#'+c.map(x=>Math.round(x*255).toString(16).padStart(2,'0')).join('');
 return (await readCAD(key)).map(p=>({vertices:p.v,triangles:p.t,color:Array.isArray(p.c)?hex(p.c):p.c}))
}
function renderer(canvas){
 const gl=canvas.getContext('webgl',{antialias:true,alpha:true});
 if(!gl)throw Error('WebGL unavailable');
 const program=gl.createProgram();
 function add(type,s){const sh=gl.createShader(type);gl.shaderSource(sh,s);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));gl.attachShader(program,sh)}
 add(gl.VERTEX_SHADER,`attribute vec3 pos,norm,rgb;
 uniform vec2 turn,tilt,fit; uniform vec3 headOffset; uniform float verticalOffset;
 varying vec3 N,C;
 varying float h;
 vec3 orbit(vec3 v){
 float x=v.x*turn.x-v.y*turn.y;
 float y=v.x*turn.y+v.y*turn.x;
 return vec3(x,v.z*tilt.x+y*tilt.y,-y*tilt.x+v.z*tilt.y);
 }
 void main(){
 vec3 p=orbit(pos+headOffset);
 gl_Position=vec4(p.xy*fit+vec2(0.,verticalOffset),-p.z*.43,1.);
 N=orbit(norm); C=rgb;h=pos.z;
 }`);
 add(gl.FRAGMENT_SHADER,`precision highp float;
 varying vec3 N,C;varying float h;uniform float level,pass,dotSize,reveal;
 void main(){
 if(pass>1.5&&pass<2.5){gl_FragColor=vec4(.20,.25,.30,.18);return;}
 if(pass>.5&&pass<1.5){if(h<=level)discard;gl_FragColor=vec4(.16,.21,.25,.44);return;}
 // Dotted silhouette of the unprinted mesh, disappearing at each layer.
 if(pass<.5&&h>level){
   if(dotSize<1.)discard;
   vec2 coord=fract(gl_FragCoord.xy/dotSize)-.5;
   float d=length(coord);
   if(d>.41)discard;
   gl_FragColor=vec4(.08,.39,.81,reveal*(.56*(1.-smoothstep(.06,.22,d))+.12*(1.-smoothstep(.1,.41,d))));
   return;
 }
 vec3 n=normalize(N);if(n.z<0.)n=-n;
 float light=.52+.52*max(0.,dot(n,normalize(vec3(-.46,.7,.78))))+.12*max(0.,dot(n,normalize(vec3(.9,.2,-.1))));
 float shine=pow(max(0.,dot(n,normalize(vec3(-.25,.38,1.)))),20.);
 vec3 col=C*light+vec3(.03+.16*shine);
 if(pass<.5)col*=1.-.054*smoothstep(.65,1.,fract(h*76.));
 if(pass<.5&&level-h<.009&&level<1.)col=vec3(.18,.58,1.);
 gl_FragColor=vec4(col,1.);
 }`);
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 const u=Object.fromEntries(['level','dotSize','reveal','turn','tilt','fit','pass','headOffset','verticalOffset'].map(k=>[k,gl.getUniformLocation(program,k)]));
 const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 ['pos','norm','rgb'].forEach((k,i)=>{const a=gl.getAttribLocation(program,k);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,36,i*12)});
 let count,edges,grid,height,scale,headStart,headCount,sections=[],headPos=null;
 const nozzleMode=!!canvas.closest('[data-nozzle]');
 // A generic compact FDM printhead, metal hotend and brass nozzle, modeled in three dimensions.
 function makeHead(){
  const data=[];
  const tri=(a,b,c,col)=>{let x=b.map((v,i)=>v-a[i]),y=c.map((v,i)=>v-a[i]),n=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]],l=Math.hypot(...n)||1;for(const p of [a,b,c])data.push(...p,...n.map(v=>v/l),...col)};
  const box=(cx,cy,cz,w,d,h,col)=>{let v=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]].map(q=>[cx+q[0]*w/2,cy+q[1]*d/2,cz+q[2]*h/2]);for(let f of [[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]]){tri(v[f[0]],v[f[1]],v[f[2]],col);tri(v[f[0]],v[f[2]],v[f[3]],col)}};
  const ring=(z1,z2,r1,r2,c,n=32,axis='z',origin=[0,0,0])=>{const v=(r,a,z)=>axis==='y'?[origin[0]+r*Math.cos(a),origin[1]+z,origin[2]+r*Math.sin(a)]:[origin[0]+r*Math.cos(a),origin[1]+r*Math.sin(a),origin[2]+z];for(let i=0;i<n;i++){let a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n;let p=v(r1,a,z1),q=v(r1,b,z1),r=v(r2,a,z2),s=v(r2,b,z2);tri(p,q,r,c);tri(q,s,r,c);tri(v(0,0,z1),q,p,c);tri(v(0,0,z2),r,s,c)}};
  box(0,0,.40,.48,.39,.36,[.16,.18,.19]);
  box(0,-.205,.40,.39,.045,.28,[.28,.30,.32]);
  box(0,0,.60,.48,.39,.045,[.68,.71,.72]);
  box(0,0,.20,.20,.20,.085,[.59,.61,.63]);
  box(0,0,.125,.125,.13,.075,[.40,.42,.43]);
  ring(.015,.105,.016,.057,[.78,.48,.13],24);
  ring(-.035,.015,.009,.016,[.79,.50,.19],20);
  ring(-.035,0,.104,.104,[.065,.075,.08],32,'y',[0,-.23,.405]);
  ring(-.041,-.035,.087,.087,[.25,.27,.28],32,'y',[0,-.23,.405]);
  for(let i=0;i<9;i++){let a=i*Math.PI*2/9;box(Math.cos(a)*.045,-.277,.405+Math.sin(a)*.045,.025,.016,.025,[.06,.07,.08])}
  box(-.15,-.235,.52,.055,.012,.018,[.85,.35,.12]);return data
 }
 function set(groups){
  const lo=[Infinity,Infinity,Infinity],hi=lo.map(()=>-Infinity);
  for(const g of groups)for(const p of g.vertices)p.forEach((x,i)=>{lo[i]=Math.min(lo[i],x);hi[i]=Math.max(hi[i],x)});
  scale=2/Math.max(...hi.map((x,i)=>x-lo[i]));height=(hi[2]-lo[2])*scale;
  const data=[],lines=[],zero=[0,0,0]; sections=Array.from({length:64},()=>[]); headPos=null;
  for(const g of groups){
   const pts=g.vertices.map(p=>p.map((x,i)=>(x-(hi[i]+lo[i])/2)*scale));
   const col=g.color.slice(1).match(/../g).map(x=>parseInt(x,16)/255);
   const seen=new Map();
   for(const ids of g.triangles){
    const [a,b,c]=ids.map(i=>pts[i]),v=b.map((x,i)=>x-a[i]),w=c.map((x,i)=>x-a[i]);
    const n=[v[1]*w[2]-v[2]*w[1],v[2]*w[0]-v[0]*w[2],v[0]*w[1]-v[1]*w[0]],len=Math.hypot(...n);
    if(!len)continue;
    const normal=n.map(x=>x/len);
    for(const p of [a,b,c])data.push(...p,...normal,...col);
    if(nozzleMode&&height>0.001){
     let low=Math.max(0,Math.ceil((Math.min(a[2],b[2],c[2])/height+.5)*63)),high=Math.min(63,Math.floor((Math.max(a[2],b[2],c[2])/height+.5)*63));
     for(let k=low;k<=high;k++){let z=(k/63-.5)*height,points=[];for(let [p,q] of [[a,b],[b,c],[c,a]])if((p[2]<=z&&q[2]>z)||(q[2]<=z&&p[2]>z)){let t=(z-p[2])/(q[2]-p[2]);points.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}if(points.length)sections[k].push(points[0])}
    }
    for(let j=0;j<3;j++){
     let x=ids[j],y=ids[(j+1)%3],k=Math.min(x,y)*65536+Math.max(x,y);
     const prev=seen.get(k);
     if(!prev)seen.set(k,{x,y,normal});
     else if(prev.normal){if(Math.abs(prev.normal.reduce((s,e,i)=>s+e*normal[i],0))>.984)seen.delete(k);else prev.normal=null}
    }
   }
   for(const {x,y} of seen.values())lines.push(...pts[x],...zero,...zero,...pts[y],...zero,...zero);
  }
  count=data.length/9;edges=lines.length/9;
  const plate=[],r=nozzleMode?.78:.91,z=-height/2-.018;
  for(let i=-8;i<=8;i++){let t=r*i/8;for(const p of [[-r,t,z],[r,t,z],[t,-r,z],[t,r,z]])plate.push(...p,...zero,...zero)}
  grid=plate.length/9;
  sections=sections.map(a=>a.sort((p,q)=>Math.atan2(p[1],p[0])-Math.atan2(q[1],q[0])));
  let head=nozzleMode?makeHead():[];headStart=count+edges+grid;headCount=head.length/9;
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data.concat(lines,plate,head)),gl.STATIC_DRAW)
 }
 function draw(angle,pitch,level,settle=1){
  if(!count)return;
  const d=Math.min(3,Math.max(2,devicePixelRatio||1)),w=Math.round(canvas.clientWidth*d),h=Math.round(canvas.clientHeight*d);
  if(!w||!h)return;
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  // Center the active stack and nozzle together, then settle on the finished part.
  const stack=height*level,head=.68*(1-settle);
  const s=nozzleMode?Math.min(h*.49,h*.84/(Math.max(1,stack+head)+.54),w*.36):Math.min(h*.385,w*.35);
  const centered=(height-stack)*Math.cos(pitch)-head;
  gl.uniform1f(u.reveal,1-Math.min(1,level/.23));gl.uniform1f(u.dotSize,nozzleMode && level<.23?d*6.5:0);
  gl.uniform3f(u.headOffset,0,0,0);
  gl.uniform1f(u.verticalOffset,nozzleMode?centered*s/h+.06:.025);
  gl.uniform2f(u.turn,Math.cos(angle),Math.sin(angle));gl.uniform2f(u.tilt,Math.cos(pitch),Math.sin(pitch));
  gl.uniform2f(u.fit,2*s/w,2*s/h);gl.uniform1f(u.level,level>=1?2:(level-.5)*height);
  gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  gl.disable(gl.DEPTH_TEST);gl.uniform1f(u.pass,2);gl.drawArrays(gl.LINES,count+edges,grid);
  gl.enable(gl.DEPTH_TEST);gl.uniform1f(u.pass,0);
  if(nozzleMode&&level<.23){
   // Draw the matrix first, then discard it wherever a real layer has been printed.
   gl.drawArrays(gl.TRIANGLES,0,count);gl.clear(gl.DEPTH_BUFFER_BIT);gl.uniform1f(u.dotSize,0);
  }
  gl.drawArrays(gl.TRIANGLES,0,count);
  if(level<1&&!canvas.closest('[data-showcase]')&&!nozzleMode){gl.uniform1f(u.pass,1);gl.drawArrays(gl.LINES,count,edges)}
  if(nozzleMode&&headCount&&settle<1){
   let k=Math.min(63,Math.round(level*63)),points=sections[k],cycle=level*16;
   let pos=points&&points.length?points[Math.min(points.length-1,Math.floor((cycle%1)*points.length))]:[0,0];
   if(level>=1)pos=[(headPos?.[0]||0)+.16*settle,0];
   let target=[pos[0],pos[1],(Math.min(1,level)-.5)*height+.043+settle*1.25];
   headPos=headPos?headPos.map((v,i)=>i===2?target[i]:v+(target[i]-v)*.38):target;
   gl.uniform3fv(u.headOffset,headPos);gl.uniform1f(u.pass,3);gl.drawArrays(gl.TRIANGLES,headStart,headCount);gl.uniform3f(u.headOffset,0,0,0);
  }
 }
 return {set,draw}
}
function mount(root){
 const q=s=>root.querySelector(s),start=Number(root.dataset.print)||0,ids=root.dataset.only?root.dataset.only.split(',').map(Number):entries.map((_,i)=>i);
 root.innerHTML=`<div class="print-stage"><canvas tabindex="0" aria-label="3D print preview. Drag or use arrow keys to rotate."></canvas><img hidden alt=""><div class="print-info"><a></a><span>Drag to rotate</span></div><div class="print-value"></div></div>
 <div class="print-bar"><button class="print-run" type="button"></button><input type="range" min="0" max="100" value="0" aria-label="Print progress"><button type="button" class="print-replay">Replay</button></div>
 <div class="print-options" role="group" aria-label="Select a CAD model"></div>`;
 const showcase=root.hasAttribute('data-showcase')||root.hasAttribute('data-nozzle');
 if(showcase){
  q('.print-value').hidden=true;q('input').hidden=true;q('.print-replay').hidden=true;
  q('.print-info span').textContent='';
  if(!root.hasAttribute("data-nozzle"))root.append(q('.print-info'));
 }
 const layers=document.createElement('output');
 if(root.hasAttribute('data-nozzle')){layers.className='layer-count';layers.setAttribute('aria-hidden','true');q('.print-info').append(layers)}
 const canvas=q('canvas'),slider=q('input'),run=q('.print-run'),replay=q('.print-replay'),value=q('.print-value'),name=q('a'),photo=q('img');
 let viewer,idx=start,progress=0,angle=-.58,pitch=.29,playing=!window.rbPaused,visible=false,ready=false,elapsed=0,last=0,frame=0,serial=0,drag=null;
 try{viewer=renderer(canvas)}catch{}
 function controls(){run.textContent=showcase?(playing?'Ⅱ':'▶'):(playing?'Pause':'Play');run.setAttribute('aria-label',playing?'Pause print':'Play print')}
 function paint(){
  const per=Math.round(progress*100);
  if(layers.isConnected){
   const label=viewer?'Layer '+Math.max(1,Math.ceil(progress*160))+' / 160':'CAD render';
   if(layers.textContent!==label)layers.textContent=label
  }
  slider.value=per;value.textContent=ready?per+'%':'Loading CAD…';
  slider.style.setProperty('--amount',per+'%');
  if(ready&&viewer){
   const finish=progress<1?0:window.rbPaused||!playing?1:Math.max(0,Math.min(1,(elapsed-6200)/550));
   viewer.draw(angle,pitch,root.hasAttribute('data-nozzle')?Math.floor(progress*160)/160:progress,finish*finish*(3-2*finish))
  }
  if(!viewer&&!showcase)photo.style.clipPath='inset('+(100-per)+'% 0 0)';
 }
 function schedule(){if(document.documentElement.classList.contains("printing"))return;if(!frame&&playing&&ready&&visible&&!root.hidden)frame=requestAnimationFrame(tick)}
 function tick(t){
  frame=0;if(document.documentElement.classList.contains('printing'))return;if(!playing||!visible||!ready||root.hidden)return;
  const dt=last?Math.min(240,t-last):0;last=t;elapsed+=dt;
  progress=Math.min(1,elapsed/(root.hasAttribute("data-nozzle")?6200:4300));
  angle+=dt*(root.hasAttribute("data-nozzle")?(progress<1?0:.00018):(progress<1?.00012:.00014));
  paint();
  if(elapsed>(root.hasAttribute("data-nozzle")?10800:10200)){select(ids[(ids.indexOf(idx)+1)%ids.length]);return}
  schedule()
 }
 function play(state){playing=state;last=0;controls();schedule()}
 async function select(i){
  idx=i;const ticket=++serial;ready=false;elapsed=0;progress=playing?(root.hasAttribute('data-nozzle')?0:(showcase ? .08 : 0)):1;angle=root.hasAttribute('data-nozzle')?[-.58,-.3,-.58,-.3,-.56,-.95][i]:-.58;pitch=i===4?.58:.29;last=0;if(showcase&&playing&&!root.hasAttribute('data-nozzle'))elapsed=344;
  const [label,url,key,src]=entries[i];name.textContent=label;name.href=new URL(url,base);
  for(const b of q('.print-options').children)b.setAttribute('aria-pressed',String(+b.dataset.id===idx));
  canvas.setAttribute('aria-label',label+' 3D print preview. Drag or use arrow keys to rotate.');
  value.textContent='Loading CAD…';
  try{viewer ||= renderer(canvas);const groups=await geometry(key);if(ticket!==serial)return;viewer.set(groups);canvas.hidden=false;photo.hidden=true;q('.print-info span').textContent='Drag to rotate'}catch{if(ticket!==serial)return;viewer=null}
  if(!viewer){photo.src=new URL(src,base);photo.alt=label;photo.hidden=false;canvas.hidden=true;q('.print-info span').textContent='3D unavailable · photo'}
  ready=true;paint();schedule()
 }
 for(const i of ids){const b=document.createElement('button');b.type='button';b.textContent=entries[i][0];b.title=entries[i][0];b.dataset.id=i;b.onclick=()=>{play(!window.rbPaused);select(i)};q('.print-options').append(b)}
 run.onclick=()=>{if(!playing&&progress===1)elapsed=root.hasAttribute('data-nozzle')?6750:4300;play(!playing)};
 replay.onclick=()=>{progress=elapsed=0;paint();play(true)};
 slider.oninput=()=>{play(false);progress=+slider.value/100;elapsed=progress*4300;paint()};
 canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{if(!drag)return;if(playing)play(false);angle+=(e.clientX-drag[0])*.012;pitch=Math.max(-1.2,Math.min(1.2,pitch+(e.clientY-drag[1])*.009));drag=[e.clientX,e.clientY];paint()};
 canvas.onlostpointercapture=()=>drag=null;
 canvas.addEventListener('pointercancel',()=>drag=null);
 canvas.onkeydown=e=>{if(e.key===' '){e.preventDefault();run.click()}if(e.key.startsWith('Arrow')){e.preventDefault();play(false);angle+=e.key==='ArrowRight'?.14:e.key==='ArrowLeft'?-.14:0;pitch=Math.max(-1.2,Math.min(1.2,pitch+(e.key==='ArrowUp'?.1:e.key==='ArrowDown'?-.1:0)));paint()}};
 new ResizeObserver(paint).observe(canvas);
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;last=0;schedule()}).observe(root);
 new MutationObserver(()=>{last=0;schedule()}).observe(root,{attributes:true,attributeFilter:['hidden']});
 window.addEventListener('rb-motion',()=>play(!window.rbPaused));
 window.addEventListener('rb-loaded',()=>{if(root.hasAttribute('data-nozzle')){last=0;schedule()}});
 controls();select(start)
}
document.querySelectorAll('[data-print]').forEach(mount);
const story=document.querySelector('.inside');
if(story){
 const view=story.querySelector('[data-story-print]'),img=story.querySelector('img'),cap=story.querySelector('figcaption'),tools=story.querySelector('.rb-media-buttons');
 const canvas=document.createElement('canvas');canvas.setAttribute('role','img');view.append(canvas);
 let index=0,engine,token=0,raf=0,step=0;
 const active=()=>Array.from(story.querySelectorAll('.rb-steps button')).findIndex(b=>b.getAttribute('aria-pressed')==='true');
 function selectView(mode){
  const n=++token;cancelAnimationFrame(raf);
  index=active();
  tools.hidden=index===2;view.hidden=index===2||mode==='photo';img.hidden=index===2||mode!=='photo';
  for(const b of tools.children)b.setAttribute('aria-pressed',String(b.dataset.stageView===mode));
  if(index===2)return;
  if(mode==='photo'){cap.textContent=img.alt;return}
  const label=index===0?'Coin holder':'Dispenser';
  cap.textContent=label+(mode==='drawing'?' · CAD drawing':' · Layer preview');
  canvas.setAttribute('aria-label',cap.textContent);
  try{engine ||= renderer(canvas)}catch{tools.hidden=true;selectView('photo');tools.hidden=true;return}
  geometry(index===0?'coin':'dispenser').then(groups=>{
   if(token!==n)return;
   engine.set(groups);step=mode==='drawing'?0:1;
   if(mode==='drawing'||window.rbPaused){engine.draw(-.54,.25,step);return}
   let start;
   function advance(t){
    if(n!==token)return;
    start??=t;step=Math.min(1,(t-start)/3400);
    engine.draw(-.54,.25,step);
    if(step<1&&!window.rbPaused)raf=requestAnimationFrame(advance)
   }
   raf=requestAnimationFrame(advance)
  }).catch(()=>{if(n===token)selectView('photo')})
 }
 new ResizeObserver(()=>{if(engine&&!view.hidden)engine.draw(-.54,.25,step)}).observe(canvas);
 for(const b of tools.children)b.onclick=()=>selectView(b.dataset.stageView);
 story.querySelectorAll('.rb-steps button').forEach((b,i)=>b.addEventListener('click',()=>selectView(['drawing','print','photo'][i])));
}
})();


