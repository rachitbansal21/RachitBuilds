// Two external spur gears with a common module and a 20° pressure angle.
(()=>{
const get=id=>document.getElementById(id), canvas=get('gears'),ctx=canvas.getContext('2d');
const TAU=2*Math.PI,cos=Math.cos,sin=Math.sin,ink='#23262a',orange='#ff551b',paper='#faf9f5';
const flatten=.81,tilt=-.245;
let phase=.3,on=!matchMedia('(prefers-reduced-motion: reduce)').matches,sign=1,visible=false,drag=null,
    rpm=4,n=16,pair=[],last=0,request=0;
function shape(teeth,r){
 const p=new Path2D(),m=r*2/teeth,base=r*cos(Math.PI/9),root=r-1.23*m,tip=r+m,step=TAU/teeth;
 const inv=radius=>{const a=Math.acos(Math.min(base/radius,1));return Math.tan(a)-a};
 const flank=radius=>step*.243+inv(r)-inv(radius);
 for(let i=0;i<teeth;i++){
  const a=i*step;
  p.arc(0,0,root,a-step/2,a-flank(root)-.014);
  for(let side of [-1,1]){
   for(let j=0;j<=6;j++){
    const radius=base+(tip-base)*(side<0?j:6-j)/6;
    const b=a+side*flank(radius);
    p.lineTo(cos(b)*radius,sin(b)*radius);
   }
  }
  p.arc(0,0,root,a+flank(root)+.014,a+step/2);
 }
 p.closePath();
 const hole=(x,y,rad)=>{p.moveTo(x+rad,y);p.arc(x,y,rad,0,TAU);p.closePath()};
 const holes=teeth>=20?6:4;
 for(let i=0;i<holes;i++){
  let a=TAU*i/holes;
  hole(.547*r*cos(a),.547*r*sin(a),r*(teeth>=20?.166:.15));
 }
 return p
}
function layout(){
 const sum=n+24,space=Math.min(245,sum*6.25),a=space*24/sum,b=space-a;
 const x=300-(space*cos(tilt)+b-a)/2,y=157;
 pair=[[x,y,a,24],[x+space*cos(tilt),y+space*sin(tilt)*flatten,b,n]].map(([x,y,r,t])=>({x,y,r,t,path:shape(t,r)}));
 render()
}
function disk(x,y,r,fill,stroke=ink,lw=1.35){
 ctx.beginPath();ctx.arc(x,y,r,0,TAU);
 if(fill){ctx.fillStyle=fill;ctx.fill()}
 if(stroke){ctx.lineWidth=lw;ctx.strokeStyle=stroke;ctx.stroke()}
}
function line(x,y,u,v,col,lw=1){
 ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.strokeStyle=col;ctx.lineWidth=lw;ctx.stroke()
}
function gear({x,y,r,path,t},a,second,layer){
 ctx.save();ctx.translate(x,y);ctx.scale(1,flatten);ctx.rotate(a);
 const face=second?'#454b52':orange;
 {const depth=layer;
  ctx.save();ctx.translate(depth*sin(a),depth*cos(a));ctx.fillStyle=depth?(second?'#21262c':'#b3360c'):face;
  ctx.strokeStyle=depth===22||!depth?'#17191d':ctx.fillStyle;ctx.lineWidth=depth?2:1.7;
  ctx.fill(path,'evenodd');ctx.stroke(path);ctx.restore()
 }
 if(layer){ctx.restore();return}
 const rim=r*(1-3/t);
 disk(0,0,rim,null,second?'#959ca1':'#922b08',1.25);
 disk(0,0,rim-3,null,second?'#2a2f36':'#ff8754',1);
 for(let i=0;i<t;i++){
  ctx.rotate(TAU/t);
  line(rim+4,0,rim+(i%4===0?12:8),0,second?'#c9cace':'#5d230d',1.4)
 }
 disk(0,0,r*.288,second?'#2c3238':'#c74412');
 ctx.translate(-7*sin(a),-7*cos(a));
 disk(0,0,r*.288,face);
 disk(0,0,r*.22,'#e5e4df');
 disk(0,0,r*.17,'#a1a5ab');
 disk(0,0,r*.128,ink);
 ctx.beginPath();
 for(let i=0;i<6;i++)ctx.lineTo(.114*r*cos(i*TAU/6),.114*r*sin(i*TAU/6));
 ctx.closePath();ctx.fillStyle=paper;ctx.fill();ctx.stroke();
 disk(rim-9,0,3.6,second?orange:paper,ink);
 ctx.restore()
}
function render(){
 const k=canvas.width/600;
 ctx.setTransform(k,0,0,k,0,0);ctx.clearRect(0,0,600,316);
 for(let x=12;x<600;x+=18)for(let y=12;y<308;y+=18){
  ctx.fillStyle='rgba(73,73,68,'+(.26*Math.min(1,x/60,(600-x)/60,y/38,(312-y)/38))+')';
  ctx.fillRect(x,y,1.6,1.6)
 }
 for(let g of pair){
  ctx.save();ctx.translate(g.x,g.y+24);ctx.scale(1,flatten);
  disk(0,0,g.r+11,'#181d2320',null);ctx.restore();
  line(g.x,15,g.x,298,'#85878988');line(g.x-g.r-34,g.y,g.x+g.r+34,g.y,'#85878988')
 }
 for(let depth=22;depth>=0;depth-=2){
  gear(pair[0],tilt+phase,false,depth);
  gear(pair[1],tilt+Math.PI+Math.PI/n-phase*24/n,true,depth);
 }
 ctx.font='bold 14px monospace';ctx.fillStyle='#414448';
 ctx.fillText('24T',26,46);ctx.fillText(n+'T',546,244);
 line(26,53,77,53,ink);line(77,53,113,89,ink);
 line(510,251,574,251,ink);line(510,251,480,221,ink);
 ctx.font='17px monospace';ctx.fillText('↔ Drag to turn',365,289)
}
function tick(t){
 request=0;if(!visible||!on)return;
 if(last)phase+=sign*rpm*TAU*Math.min(64,t-last)/60000;
 last=t;render();request=requestAnimationFrame(tick)
}
function controls(){
 const b=get('play'),label=on?'Pause gears':'Play gears';
 b.classList.toggle('stopped',!on);b.title=label;b.setAttribute('aria-label',label);
 get('direction').textContent=sign===1?'↺':'↻';
 get('rpm').textContent=on?rpm+' → '+ +(rpm*24/n).toFixed(1)+' rpm':'Paused';
 if(visible&&on&&!request){last=0;request=requestAnimationFrame(tick)}
}
new IntersectionObserver(([e])=>{visible=e.isIntersecting;controls()}).observe(canvas);
new ResizeObserver(()=>{
 canvas.width=Math.round(canvas.clientWidth*Math.min(devicePixelRatio||1,2.5));
 canvas.height=Math.round(canvas.width/1.92);layout()
}).observe(canvas);
get('play').onclick=()=>{on=!on;controls()};
get('direction').onclick=()=>{sign*=-1;on=true;controls()};
get('speed').oninput=e=>{rpm=+e.target.value;on=true;controls()};
get('ratio').onchange=e=>{n=+e.target.value;layout();controls()};
const polar=(e,g)=>{
 const rect=canvas.getBoundingClientRect(),x=(e.clientX-rect.left)*600/rect.width-g.x,y=((e.clientY-rect.top)*600/rect.width-g.y)/flatten;
 return {a:Math.atan2(y,x),r:Math.hypot(x,y)}
};
canvas.onpointerdown=e=>{
 const i=pair.findIndex(g=>polar(e,g).r<=g.r+14);if(i<0)return;
 drag={i,prev:polar(e,pair[i]).a};canvas.setPointerCapture(e.pointerId);on=false;controls()
};
canvas.onpointermove=e=>{
 if(!drag)return;const {a,r}=polar(e,pair[drag.i]),delta=a-drag.prev;
 if(r>10)phase+=Math.atan2(sin(delta),cos(delta))*(drag.i?-n/24:1);
 drag.prev=a;render()
};
canvas.onlostpointercapture=()=>drag=null;
canvas.onkeydown=e=>{
 if(e.key===' '){e.preventDefault();get('play').click()}
 if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();on=false;phase+=(e.key==='ArrowLeft'?-1:1)*TAU/24;controls();render()}
};
layout();controls();
})();
