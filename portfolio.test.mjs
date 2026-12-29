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
test('project reel has four MP4 files and native playback',()=>{
 assert.match(html,/<video controls muted playsinline/)
 for(const f of ['rov-claw/assets/testing','candybot/assets/demo','flashlight/assets/showcase','frames/assets/showcase']){
  const data=fs.readFileSync(f+'.mp4')
  assert.equal(data.toString('ascii',4,8),'ftyp')
  assert.ok(data.includes('moov')&&data.includes('mdat'))
 }
})
test('project gallery leads with photos and opens project pages',()=>{
 const gallery=html.slice(html.indexOf('function galleryPhoto'),html.indexOf('// Counts reflect'))
 for(const f of ['claw.jpg','printed.jpg','flashlight-actual.webp','IMG_2439.jpg'])assert.ok(gallery.includes(f))
 assert.match(gallery,/link\(p.path/)
 assert.doesNotMatch(gallery,/canvas|\.mesh|\.json.gz/)
})
