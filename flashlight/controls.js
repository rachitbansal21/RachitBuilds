(() => {
 const panel=document.querySelector('#light-controls'), box=document.querySelector('#model .cad');
 if (!panel || !box) return;
 const masterButton=panel.querySelector('[data-master]'), powerButton=panel.querySelector('[data-power]'), colorButton=panel.querySelector('[data-color]'), brightness=panel.querySelector('[data-brightness]'), status=panel.querySelector('[data-light-status]');
 const colors=[[1,.86,.63],[.25,.61,1],[.59,.28,1],[.26,1,.61]];
 let master=false,power=true,color=0,active=null;
 const {pose}=window.CAD;
 function draw() {
  const lit=master&&power;
  masterButton.setAttribute('aria-pressed',String(master));
  powerButton.setAttribute('aria-pressed',String(lit));
  powerButton.disabled=!master; colorButton.disabled=!master;brightness.disabled=!master;
  status.textContent='Master switch '+(master?'on':'off')+' · LEDs '+(lit?'on':'off');
  if(!active)return;
  const {parts,viewer,original}=active;
  for(const i of [0,2])parts[i].color=lit?colors[color].map(x=>x*(.25+.75*Number(brightness.value)/100)):original[i].slice();
  parts[5].at=pose('z',0,[0,0,0],[0,master?1.5:-1.5,0]);
  parts[7].at=pose('x',1.94-4.9*Number(brightness.value)/100,[30.2,3.1,62.45]);
  viewer.redraw();
 }
 function press(i) {
  if(!active)return;
  const current=active,p=current.parts[i];
  p.at=pose('x',0,[0,0,0],[-1.7,0,0]);current.viewer.redraw();
  setTimeout(()=>{if(active===current){p.at=pose('x',0);current.viewer.redraw()}},160);
 }
 masterButton.onclick=()=>{master=!master;draw()};
 powerButton.onclick=()=>{if(master){power=!power;press(13);draw()}};
 colorButton.onclick=()=>{if(master){color=(color+1)%colors.length;press(9);draw()}};
 brightness.oninput=draw;
 box.addEventListener('cad',({detail:{key,viewer,parts}})=>{
  active=key==='flashlight'&&parts.length===14?{viewer,parts,original:parts.map(p=>p.color.slice())}:null;
  panel.hidden=!active;if(active)draw();
 });
})();
