import assert from 'node:assert/strict'
import test from 'node:test'
import fs from 'node:fs'
import vm from 'node:vm'
const read=file=>fs.readFileSync(file,'utf8')
const html=read('index.html')
test('main navigation and retired exhibits',()=>{
 for(const target of ['models','projects','contact','about','experience']) assert.equal(html.split('id="'+target+'"').length,2)
 assert.doesNotMatch(html,/earth-textures|cad-lab|model-rail|gears-lab/)
 for(const part of ['mom','dad','stand'])assert.ok(html.includes('frames/?part='+part+'#cad'))
})
const context={window:{},document:{currentScript:{src:'https://example.org/cad.js'}},Response,DecompressionStream,URL,fetch:async url=>new Response(fs.readFileSync(new URL(url).pathname.slice(1)))}
vm.runInNewContext(read('cad.js'),context)
for(const key of ['claw','flash','dispenser','coin','mom','dad','stand'])test(key+' loads valid CAD',async()=>{
 const parts=await context.window.readCAD(key)
 assert.ok(parts.length)
 for(const p of parts){assert.ok(p.v.length&&p.t.length&&p.c);assert.ok(p.t.every(f=>f.every(i=>i>=0&&i<p.v.length)))}
})
test('CAD loading can recover from a network error',async()=>{
 const app={...context,window:{},fetch:async()=>{throw Error('offline')}}
 vm.runInNewContext(read('cad.js'),app)
 await assert.rejects(app.window.readCAD('coin'))
 app.fetch=context.fetch
 assert.ok((await app.window.readCAD('coin')).length)
})
test('three rendered project films with chapters, no camera footage',()=>{
 assert.match(html,/<video muted playsinline loop/)
 assert.doesNotMatch(html,/<video[^>]*\bcontrols\b/)
 assert.match(html,/id="film-pause"/)
 assert.match(html,/dive-hd.mp4/)
 assert.match(read('media.js'),/dive-4k/)
 assert.doesNotMatch(html,/assets\/(testing|demo|showcase)\.mp4|data-clip="frames"/)
 assert.deepEqual([...html.matchAll(/data-seek="(\d+)"/g)].map(m=>+m[1]),[0,5,10,15])
 for(const f of ['rov-claw','candybot','flashlight']){
  const data=fs.readFileSync(f+'/assets/'+(f==='rov-claw'?'dive-hd':'mobile')+'.mp4')
  assert.equal(data.toString('ascii',4,8),'ftyp')
  assert.ok(data.indexOf('moov')>0&&data.indexOf('moov')<data.indexOf('mdat'))
  assert.ok(fs.statSync(f+'/assets/'+(f==='rov-claw'?'dive':'poster')+'.webp').size>0)
 }
})
test('project gallery leads with real photos linked to full projects',()=>{
 const gallery=html.slice(html.indexOf('const builds=['),html.indexOf('function render(){'))
 const covers=[...gallery.matchAll(/path:'([^']+)',cover:'([^']+)',alt:'([^']+)'/g)]
 assert.equal(covers.length,9)
 for(const [,path,cover] of covers){
  assert.ok(fs.statSync(path+'assets/'+cover).size>0)
  // Outside rgb-led, product.webp is a CAD render, not a photo.
  if(path!=='rgb-led/')assert.notEqual(cover,'product.webp')
 }
 assert.match(gallery,/link\(p.path/)
 assert.doesNotMatch(gallery,/canvas|\.mesh|\.json.gz/)
})
test('the five-second opening plays once per visit and can be replayed',()=>{
 assert.match(html,/Rachit Bansal Portfolio/)
 assert.match(html,/data-nozzle/)
 assert.doesNotMatch(html,/id="printer"/)
 const js=read('studio-motion.js')
 assert.match(js,/if\(!seen&&!location.hash&&!window.rbPaused\)start/)
 assert.match(js,/ms<5000/)
 assert.match(js,/Skip|skip.onclick/)
 assert.match(js,/replay.onclick/)
})
test('swiping and random selection are both wired up',()=>{
 assert.match(html,/data-random/)
 const js=read('kinetic.js')
 assert.match(js,/select\(target-Math.sign\(dx\)\)/)
 assert.match(js,/random.onclick/)
 assert.match(js,/Math.random\(\)\*\(items.length-1\)/)
})
test('home anchors, navigation and accessibility controls have unique targets',()=>{
 const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1])
 assert.equal(ids.length,new Set(ids).size)
 for(const [,id] of html.matchAll(/href="#([^"]+)"/g))assert.ok(ids.includes(id),id)
})
test('site scripts parse',()=>{
 for(const [,file] of html.matchAll(/<script [^>]*src="([^"?]+)/g))new vm.Script(read(file),{filename:file})
 for(const [,code] of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(code)
})
test('the workbench moves one model per swipe and keeps taps and cancellation separate',async()=>{
 const source=read('kinetic.js')
 const code=source.slice(source.indexOf('for(const box of document.querySelectorAll(\'.bench\'))'),source.indexOf('// Parametric hard-surface'))
 const canvas={addEventListener(){},classList:{contains:()=>false},clientWidth:350,setPointerCapture(){}}
 const controls={canvas,a:{},'[data-prev]':{},'[data-next]':{},'[data-split]':{},'[data-random]':{}}
 const box={querySelector:key=>controls[key],wake(){}}
 let loaded
 vm.runInNewContext(code,{
  document:{querySelectorAll:()=>[box]},engine:()=>({}),loadAll:async()=>{},
  active:(_,run)=>loaded=run(),items:Array.from({length:7},(_,i)=>({url:String(i)})),
  clamp:(v,l,h)=>Math.max(l,Math.min(h,v))
 })
 await loaded
 const point=x=>({clientX:x,clientY:25,isPrimary:true})
 function swipe(x,y){
  canvas.onpointerdown(point(x));canvas.onpointermove(point(y));canvas.onpointerup(point(y))
 }
 assert.equal(controls.a.href,'2')
 swipe(42,240);assert.equal(controls.a.href,'1')
 swipe(250,50);assert.equal(controls.a.href,'2')
 canvas.onpointerdown(point(250));canvas.onpointermove(point(150));canvas.onpointercancel()
 assert.equal(controls.a.href,'2')
 for(let i=0;i<20;i++){
  const last=controls.a.href
  controls['[data-random]'].onclick()
  assert.notEqual(controls.a.href,last)
 }
})
test('all three 4K editions have mobile counterparts and fast-start headers',()=>{
 assert.match(html,/Video quality/)
 for(const name of ['rov-claw','flashlight','candybot']){
  for(const [mode,w,h] of [['mobile',1280,720],['motion',3840,2160]]){
   const file=fs.openSync(name+'/assets/'+(name==='rov-claw'?(mode==='mobile'?'dive-hd':'dive-4k'):mode)+'.mp4','r')
   const data=Buffer.alloc(65536)
   fs.readSync(file,data);fs.closeSync(file)
   const track=data.indexOf('avc1',50)
   assert.ok(track>0)
   assert.ok(data.indexOf('moov')<data.indexOf('mdat'))
   assert.equal(data.readUInt16BE(track+28),w)
   assert.equal(data.readUInt16BE(track+30),h)
  }
 }
})
test('the reel plays in view, respects a manual pause, and keeps the task when changing quality',()=>{
 const handlers={},triggers={},button={},quality={},label={},link={},title={},desc={}
 const clips=['claw','flash','candy'].map(clip=>({dataset:{clip},setAttribute(){}}))
 const chapters={children:[0,5,10,15].map(seek=>({dataset:{seek},setAttribute(){}}))}
 const player={
  paused:true,readyState:4,currentTime:0,setAttribute(){},
  addEventListener(name,fn){handlers[name]=fn},
  play(){this.paused=false;handlers.play();return Promise.resolve()},
  pause(){this.paused=true;handlers.pause()},
  load(){this.paused=true;this.currentTime=0;this.onloadedmetadata();this.oncanplay()}
 }
 const movies={hidden:false,querySelector:s=>({video:player,select:quality,'.chapters':chapters,'#film-pause':button,a:link,strong:title,p:desc})[s]}
 const film={dataset:{}},toggle={setAttribute(){}}
 const reel={querySelector:s=>({'#movies':movies,'#film':film,'#switch-view':toggle})[s],querySelectorAll:()=>clips,closest:()=>({hidden:false})}
 const doc={hidden:false,querySelector:s=>s==='#reel'?reel:{addEventListener(){}},querySelectorAll:()=>[],addEventListener(){}}
 const win={rbPaused:false,addEventListener:(name,fn)=>triggers[name]=fn}
 let observe
 vm.runInNewContext(read('media.js'),{document:doc,window:win,matchMedia:()=>({matches:false}),navigator:{},IntersectionObserver:class{constructor(fn){observe=fn}observe(){}}})
 assert.ok(player.paused)
 observe([{isIntersecting:true}])
 assert.equal(player.src,'rov-claw/assets/dive-hd.mp4?v=54')
 assert.ok(!player.paused)
 chapters.children[2].onclick()
 quality.value='motion';quality.onchange()
 assert.equal(player.currentTime,10)
 assert.equal(player.src,'rov-claw/assets/dive-4k.mp4?v=54')
 quality.value='mobile';quality.onchange()
 button.onclick()
 observe([{isIntersecting:false}]);observe([{isIntersecting:true}])
 assert.ok(player.paused)
 button.onclick()
 assert.ok(!player.paused)
 clips[1].onclick()
 assert.equal(player.src,'flashlight/assets/mobile.mp4')
 assert.equal(chapters.hidden,true)
 win.rbPaused=true;triggers['rb-motion']()
 assert.ok(player.paused)
 clips[2].onclick()
 assert.ok(player.paused)
 assert.equal(player.src,'candybot/assets/mobile.mp4')
})

test('mousetrap CAD and prototype page are connected to project and model collections',async()=>{
 const parts=await context.window.readCAD('mouse')
 assert.deepEqual(parts.map(p=>p.name),['Enclosure','One-way flap','Removable lid'])
 for(const p of parts){assert.ok(p.v.length&&p.t.length);assert.ok(p.t.every(t=>t.every(i=>i>=0&&i<p.v.length)))}
 for(const path of ['assets/product.webp','assets/open.webp','assets/lid.webp','assets/flap.webp','models/assembly.step','models/case.stl','models/flap.stl','models/lid.stl'])
  assert.ok(fs.statSync('mousetrap/'+path).size>0)
 const page=read('mousetrap/index.html')
 assert.match(page,/have not tested it with an actual mouse yet/)
 assert.match(page,/data-view="exploded"/)
 assert.match(html,/title:'Humane mousetrap'/)
 assert.match(html,/href="mousetrap\/#cad" data-model-card/)
 assert.match(read('kinetic.js'),/key:'mouse'/)
 assert.match(read('kinetic.js'),/n%items.length/)
 assert.match(read('print.js'),/'mousetrap\/','mouse'/)
 new vm.Script(read('mousetrap/viewer.js'))
})

test('all ROV claw printed parts share the same material, and the mousetrap page shows the real prototype',async()=>{
 const parts=await context.window.readCAD('claw')
 assert.equal(new Set(parts.map(p=>p.c)).size,1)
 assert.equal(parts[0].c,'#202831')
 assert.match(read('rov-claw/viewer.js'),/const clawColor=\[32\/255,40\/255,49\/255\]/)
 assert.doesNotMatch(read('rov-claw/viewer.js'),/finalColors/)
 assert.notDeepEqual(fs.readFileSync('mousetrap/assets/product.webp'),fs.readFileSync('mousetrap/assets/prototype.webp'))
 assert.match(read('mousetrap/index.html'),/src="assets\/prototype.webp"/)
})
test('RGB controller is linked under Arduino and keeps actual circuit photography',()=>{
 assert.match(html,/title:'RGB Transformations'/)
 assert.match(html,/\['candybot\/','rgb-led\/','lumaflow\/','jingle-bell-piano\/','ultrasonic-scale\/'\]\.includes/)
 assert.match(html,/filter==='3D Modeling'&&\['rgb-led\/'/)
 const page=read('rgb-led/index.html')
 assert.match(page,/photo|prototype/)
 assert.doesNotMatch(page,/<video[^>]*\bcontrols\b/)
 for(const file of ['product.webp','wide.webp','board.webp','controls.webp','demo.mp4'])assert.ok(fs.statSync('rgb-led/assets/'+file).size>0)
 const context={module:{exports:{}}}
 vm.runInNewContext(read('rgb-led/controller.js'),context)
 const {ledColor}=context.module.exports
 assert.equal(ledColor(true,50,0).join(','),'110,0,128')
 assert.equal(ledColor(true,100,100).join(','),'220,255,255')
 assert.equal(ledColor(false,100,100).join(','),'0,0,0')
})

test('every local link, image and script on every page points to a real file',()=>{
 const pages=['index.html',...fs.readdirSync('.').filter(d=>fs.existsSync(d+'/index.html')).map(d=>d+'/index.html')]
 assert.equal(pages.length,10)
 for(const page of pages){
  const text=read(page),dir=page.includes('/')?page.split('/')[0]+'/':''
  for(const [,ref] of text.matchAll(/(?:href|src|poster)="([^"]+)"/g)){
   if(/^(https?:|data:|#)/.test(ref))continue
   const url=new URL(ref,'file:///site/'+dir),path=url.pathname.slice(6)||'.'
   assert.ok(fs.existsSync(path),page+' → '+ref)
   if(url.hash&&path==='.')assert.ok(html.includes('id="'+url.hash.slice(1)+'"'),page+' → '+ref)
  }
  assert.equal(text.split('rel="canonical"').length,2,page)
  const image=text.match(/og:image" content="https:\/\/rachitbansal21\.github\.io\/RachitBuilds\/([^"]+)/)
  assert.ok(fs.existsSync(image[1]),page)
 }
})
test('the code shown on each Arduino page matches the downloadable sketch',()=>{
 for(const [dir,file] of [['lumaflow','controller'],['jingle-bell-piano','piano'],['ultrasonic-scale','scale'],['rgb-led','rgb-controller']]){
  const shown=read(dir+'/index.html').match(/<pre[^>]*><code>([\s\S]*?)<\/code>/)[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&')
  assert.equal(shown.trim(),read(dir+'/'+file+'.ino').trim(),dir)
 }
})
