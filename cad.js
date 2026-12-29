(()=>{const base=new URL('.',document.currentScript.src).href,cache=new Map(),colors=[[0.918, 0.918, 0.918, 1], [0.102, 0.102, 0.102, 1], [0.918, 0.918, 0.918, 1], [0.102, 0.102, 0.102, 1], [0.627, 0.627, 0.627, 1], [0.498, 0.784, 0.973, 1], [0.647, 0.647, 0.647, 1], [0.557, 0.267, 0.678, 1], [0.89, 0.149, 0.18, 1], [0.122, 0.306, 0.6, 1], [0.647, 0.647, 0.647, 1], [0.514, 0.737, 0.408, 1], [1, 0, 0, 1], [0.086, 0.627, 0.522, 1]];
let candy;

async function groups(key){
 if(key==='dispenser'||key==='coin'){
  candy ||= fetch(base+'candybot/geometry.json').then(r=>{if(!r.ok)throw Error('CAD');return r.json()}).catch(err=>{candy=null;throw err});
  return (await candy).filter(p=>p.assembly===key).map(p=>({v:p.vertices,t:p.triangles,c:p.color}));
 }
 if(key==='mouse'){
  const r=await fetch(base+'mousetrap/models/assembly.json.gz');if(!r.ok)throw Error(key);
  return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();
 }
 if(key==='claw'||key==='flash'){
  const r=await fetch(base+(key==='claw'?'rov-claw/models/final.json.gz':'flashlight/models/demo.json.gz'));if(!r.ok)throw Error(key);
  const data=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();
  return data.map((p,i)=>({...p,c:key==='flash'?colors[i].slice(0,3):p.c||(i===4?'#859aa6':'#323b45')}));
 }
 const r=await fetch(base+'frames/models/'+key+'.mesh');if(!r.ok)throw Error(key);
 let d=new DataView(await r.arrayBuffer()),o=0;
 const read=(t,n)=>{let v=d[t](o,true);o+=n;return v};
 const out=[],n=read('getUint32',4);
 for(let k=0;k<n;k++){
  const nv=read('getUint32',4),nt=read('getUint32',4),v=Array.from({length:nv},()=>Array.from({length:3},()=>read('getInt16',2)/100)),t=Array.from({length:nt},()=>Array.from({length:3},()=>read('getUint16',2)));
  out.push({v,t,c:key==='stand'?'#424952':k?'#d94138':'#373b43'});
 }return out;
}
window.readCAD=key=>{if(!cache.has(key))cache.set(key,groups(key).catch(err=>{cache.delete(key);throw err}));return cache.get(key)}
})();