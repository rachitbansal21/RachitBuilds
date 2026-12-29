'use strict';
(()=>{
 const q=id=>document.getElementById(id),canvas=q('model'),status=q('cad-status'),slider=q('flap-position'),demo=q('demo');
 let gl=canvas.getContext('webgl',{antialias:true,alpha:true}),meshes=[],program,loc={},view='assembled',yaw=2.36,pitch=.91,zoom=1,angle=0,anim=0,drag=null,frame=0;
 const pivot=[65.079840528,14.698617561];
 const vertex=`attribute vec3 position,normal;uniform vec2 swivel,orbit,elev,fit,offset;uniform vec3 shift;varying vec3 n;
 void main(){vec2 hinge=vec2(65.079840528,14.698617561);vec2 v=position.yz-hinge;v=vec2(v.x*swivel.x-v.y*swivel.y,v.x*swivel.y+v.y*swivel.x)+hinge;
 vec3 p=vec3(position.x,v)+shift;float x=p.x*orbit.x-p.y*orbit.y;float y=p.x*orbit.y+p.y*orbit.x;gl_Position=vec4((x-offset.x)*fit.x,(y*elev.y+p.z*elev.x-offset.y)*fit.y,(y*elev.x-p.z*elev.y)/260.,1.);
 vec3 nn=vec3(normal.x,normal.y*swivel.x-normal.z*swivel.y,normal.y*swivel.y+normal.z*swivel.x);float nx=nn.x*orbit.x-nn.y*orbit.y;float ny=nn.x*orbit.y+nn.y*orbit.x;n=vec3(nx,ny*elev.y+nn.z*elev.x,-ny*elev.x+nn.z*elev.y);}`;
 const fragment=`precision mediump float;uniform vec3 color;varying vec3 n;void main(){vec3 N=normalize(n);if(!gl_FrontFacing)N=-N;vec3 L=normalize(vec3(-.6,.85,.5));float diffuse=max(0.,dot(N,L));float bounce=.44+.22*(N.y*.5+.5);vec3 R=reflect(vec3(0.,0.,-1.),N);float shine=.17*smoothstep(.75,.98,dot(R,normalize(vec3(-.55,.6,.6))));float rim=.075*pow(1.-abs(N.z),3.);gl_FragColor=vec4(color*(bounce+.8*diffuse)+shine+rim,1.);}`;
 function shader(t,src){const sh=gl.createShader(t);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh}
 function buffer(arr){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(arr),gl.STATIC_DRAW);return b}
 function mesh(part){const faces=[],adj=part.v.map(()=>[]),pos=[],norm=[];for(const t of part.t){const [a,b,c]=t.map(i=>part.v[i]),u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],len=Math.hypot(...n);if(len<1e-8)continue;const unit=n.map(x=>x/len);faces.push([t,unit]);t.forEach(i=>adj[i].push(unit))}
 for(const [t,n] of faces)for(const i of t){const s=[0,0,0];for(const m of adj[i])if(m.reduce((v,x,k)=>v+x*n[k],0)>.88)m.forEach((x,k)=>s[k]+=x);const len=Math.hypot(...s)||1;pos.push(...part.v[i]);norm.push(...s.map(x=>x/len))}
 const bounds=[0,1,2].map(k=>part.v.reduce(([lo,hi],v)=>[Math.min(lo,v[k]),Math.max(hi,v[k])],[Infinity,-Infinity]));return {bounds,p:buffer(pos),n:buffer(norm),count:pos.length/3,color:part.c.slice(1).match(/../g).map(x=>parseInt(x,16)/255)}}
 function attr(name,b){gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(loc[name]);gl.vertexAttribPointer(loc[name],3,gl.FLOAT,false,0,0)}
 function draw(){frame=0;if(!meshes.length||canvas.hidden)return;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;const d=Math.min(2.5,devicePixelRatio||1);canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);
 const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
 const shifts=view==='exploded'?[[0,-13,-15],[0,52,5],[-36,-12,63]]:view==='inside'?[[0,0,-9],[0,0,-9],[-76,0,28]]:[[0,0,0],[0,0,0],[0,0,0]];
 const ext=[Infinity,Infinity,-Infinity,-Infinity];
 meshes.forEach((m,i)=>{const a=i===1?-angle*Math.PI/180:0,ca=Math.cos(a),sa=Math.sin(a);for(const x of m.bounds[0])for(const y of m.bounds[1])for(const z of m.bounds[2]){
  const py=(y-pivot[0])*ca-(z-pivot[1])*sa+pivot[0]+shifts[i][1],pz=(y-pivot[0])*sa+(z-pivot[1])*ca+pivot[1]+shifts[i][2],px=x+shifts[i][0];
  const sx=px*cy-py*sy,sv=(px*sy+py*cy)*sp+pz*cp;
  ext[0]=Math.min(ext[0],sx);ext[1]=Math.min(ext[1],sv);ext[2]=Math.max(ext[2],sx);ext[3]=Math.max(ext[3],sv)
 }});
 const scale=.82*Math.min(w/(ext[2]-ext[0]),h/(ext[3]-ext[1]))*zoom;
 gl.uniform2f(loc.fit,2*scale/w,2*scale/h);gl.uniform2f(loc.offset,(ext[0]+ext[2])/2,(ext[1]+ext[3])/2);gl.uniform2f(loc.orbit,cy,sy);gl.uniform2f(loc.elev,cp,sp);
 meshes.forEach((m,i)=>{const a=i===1?-angle*Math.PI/180:0;gl.uniform2f(loc.swivel,Math.cos(a),Math.sin(a));gl.uniform3fv(loc.shift,shifts[i]);gl.uniform3fv(loc.color,m.color);attr('position',m.p);attr('normal',m.n);gl.drawArrays(gl.TRIANGLES,0,m.count)})}
 function invalidate(){if(!frame)frame=requestAnimationFrame(draw)}
 function setAngle(n){angle=n;slider.value=n;q('angle').textContent=n===0?'Closed':Math.round(n)+'° inward';invalidate()}
 function select(next){view=next;document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));invalidate()}
 document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>select(b.dataset.view));
 slider.oninput=()=>{cancelAnimationFrame(anim);setAngle(+slider.value)};
 demo.onclick=()=>{cancelAnimationFrame(anim);select('inside');if(matchMedia('(prefers-reduced-motion: reduce)').matches){setAngle(angle?0:55);return}const start=performance.now();function step(t){const p=Math.min(1,(t-start)/1900),a=p<.45?p/.45:Math.max(0,(1-p)/.55);setAngle(55*a*a*(3-2*a));if(p<1)anim=requestAnimationFrame(step)}anim=requestAnimationFrame(step)};
 function resizeZoom(f){zoom=Math.max(.65,Math.min(2.8,zoom*f));invalidate()}
 q('zoom-in').onclick=()=>resizeZoom(1.18);q('zoom-out').onclick=()=>resizeZoom(1/1.18);
 q('reset').onclick=()=>{cancelAnimationFrame(anim);yaw=2.36;pitch=.91;zoom=1;setAngle(0);select('assembled')};
 canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{if(!drag)return;yaw+=(e.clientX-drag[0])*.01;pitch=Math.max(-1.4,Math.min(1.55,pitch+(e.clientY-drag[1])*.01));drag=[e.clientX,e.clientY];invalidate()};
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>drag=null;
 canvas.addEventListener('wheel',e=>{if(document.activeElement!==canvas)return;e.preventDefault();resizeZoom(Math.exp(-e.deltaY*.001))},{passive:false});
 canvas.onkeydown=e=>{if(e.key==='ArrowLeft')yaw-=.15;else if(e.key==='ArrowRight')yaw+=.15;else if(e.key==='ArrowUp')pitch=Math.min(1.55,pitch+.1);else if(e.key==='ArrowDown')pitch=Math.max(-1.4,pitch-.1);else if(e.key==='+')resizeZoom(1.18);else if(e.key==='-')resizeZoom(1/1.18);else return;e.preventDefault();invalidate()};
 new ResizeObserver(invalidate).observe(canvas);
 const controls=[...document.querySelectorAll('[data-view]'),q('zoom-in'),q('zoom-out'),q('reset'),slider,demo];controls.forEach(b=>b.disabled=true);
 (async()=>{try{if(!gl)throw Error('WebGL unavailable');program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));for(const a of ['position','normal'])loc[a]=gl.getAttribLocation(program,a);for(const u of ['swivel','orbit','elev','fit','offset','shift','color'])loc[u]=gl.getUniformLocation(program,u);gl.enable(gl.DEPTH_TEST);meshes=(await readCAD('mouse')).map(mesh);canvas.hidden=false;q('cad-fallback').hidden=true;controls.forEach(b=>b.disabled=false);status.textContent='Drag to rotate · Focus the model and scroll to zoom · Three original CAD parts';invalidate()}catch(e){console.warn(e);status.textContent='3D viewing unavailable. The original photo and CAD downloads are still available.'}})();
})();
