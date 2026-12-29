(()=>{
const view=document.querySelector('[data-wiring-view]');if(!view)return;
let img=view.querySelector('img'),scale=1,x=0,y=0,drag=null;
const reset=()=>{scale=1;x=y=0;render()};
function render(){let maxX=view.clientWidth*(scale-1)/2,maxY=view.clientHeight*(scale-1)/2;x=Math.max(-maxX,Math.min(maxX,x));y=Math.max(-maxY,Math.min(maxY,y));img.style.transform=`translate(${x}px,${y}px) scale(${scale})`;view.style.cursor=scale>1?'grab':'zoom-in';view.parentElement.querySelector('[data-wiring-level]').textContent=Math.round(scale*100)+'%'}
function zoom(n){scale=Math.max(1,Math.min(4,scale*n));render()}
view.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY};view.setPointerCapture(e.pointerId);if(scale>1)view.style.cursor='grabbing'});
view.addEventListener('pointermove',e=>{if(!drag)return;x+=e.clientX-drag.x;y+=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;render()});
view.addEventListener('pointerup',e=>{if(drag&&Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)<5){if(scale<=1)zoom(2);else reset()}drag=null;render()});
view.addEventListener('pointercancel',()=>drag=null);
view.addEventListener('wheel',e=>{if(!view.matches(':focus'))return;e.preventDefault();zoom(Math.exp(-e.deltaY*.0015))},{passive:false});
view.addEventListener('keydown',e=>{if(e.key==='+'||e.key==='=')zoom(1.25);else if(e.key==='-')zoom(.8);else if(e.key==='Escape')reset();else if(e.key.startsWith('Arrow')){e.preventDefault();x+=(e.key==='ArrowRight'?25:e.key==='ArrowLeft'?-25:0);y+=(e.key==='ArrowDown'?25:e.key==='ArrowUp'?-25:0);render()}});
const panel=view.parentElement;panel.querySelector('[data-wiring-in]').onclick=()=>zoom(1.25);panel.querySelector('[data-wiring-out]').onclick=()=>zoom(.8);panel.querySelector('[data-wiring-reset]').onclick=reset;
reset();
})();
