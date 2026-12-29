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
