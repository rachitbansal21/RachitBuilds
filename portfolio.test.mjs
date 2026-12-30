// Run with: node --test portfolio.test.mjs
import assert from 'node:assert/strict'
import test from 'node:test'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import './sketch.js'

const read = file => fs.readFileSync(file, 'utf8')
const projects = ['candybot', 'rov-claw', 'flashlight', 'frames', 'mousetrap', 'rgb-led', 'lumaflow', 'jingle-bell-piano', 'ultrasonic-scale']
const pages = ['index.html', 'projects/index.html', 'models/index.html', 'experience/index.html', 'about/index.html', 'feedback/index.html', 'demonstration/index.html', 'resume/index.html', ...projects.map(p => p + '/index.html')]

test('every link, picture, script and anchor exists', () => {
  for (const page of pages) {
    const html = read(page)
    for (const [, url] of html.matchAll(/(?:href|src|poster|data-src)="([^"]+)"/g)) {
      if (/^(https?:|mailto:|tel:|data:)/.test(url)) continue
      const [, file, hash] = url.match(/^([^?#]*)(?:\?[^#]*)?(?:#(.*))?$/)
      let target = file ? path.join(path.dirname(page), file) : page
      if (fs.existsSync(target) && fs.statSync(target).isDirectory()) target = path.join(target, 'index.html')
      assert.ok(fs.existsSync(target), `${page} links to ${url}`)
      if (hash) assert.ok(read(target).includes(`id="${hash}"`), `${page} links to missing ${url}`)
    }
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1])
    assert.equal(new Set(ids).size, ids.length, page + ' repeats an id')
    assert.equal(html.match(/<h1/g).length, 1, page)
    assert.doesNotMatch(html, /<img(?![^>]*\salt=)/, page)
  }
})

test('the share picture of every page exists', () => {
  for (const page of pages) for (const [, file] of read(page).matchAll(/content="https:\/\/rachitbansal21\.github\.io\/RachitBuilds\/([^"]+\.jpg)"/g)) assert.ok(fs.existsSync(file), page + ' ' + file)
})

test('the simulations live only on the Demonstration page', () => {
  const demo = read('demonstration/index.html')
  for (const id of ['candybot', 'rgb-led', 'lumaflow', 'jingle-bell-piano', 'ultrasonic-scale', 'rov-claw', 'mousetrap']) assert.ok(demo.includes(`id="${id}"`), id)
  for (const page of pages) if (!page.startsWith('demonstration')) assert.doesNotMatch(read(page), /sketch\.js|demo\.js/, page)
})

const context = {window: {}, document: {currentScript: {src: 'https://example.org/cad.js'}, querySelectorAll: () => [], addEventListener() {}}, Response, DecompressionStream, URL, addEventListener() {}, matchMedia: () => ({matches: false, addEventListener() {}}),
  fetch: async url => new Response(fs.readFileSync(new URL(url).pathname.slice(1)))}
vm.runInNewContext(read('cad.js'), context)
for (const key of Object.keys(context.window.CAD.MODELS)) test(key + ' loads as valid CAD', async () => {
  const parts = await context.window.CAD.read(key)
  assert.ok(parts.length)
  for (const p of parts) assert.ok(p.v.length && p.t.length && p.t.every(f => f.every(i => i >= 0 && i < p.v.length)))
})

const board = file => new globalThis.Sketch.Board(read(file))

test('CandyBot: one quarter turns the wheel one pocket', () => {
  const b = board('candybot/CandyBot.ino'); let sound = 0
  b.inputs[7] = () => sound
  b.run(1e5); assert.match(b.lcd.join(''), /Insert quarter/)
  sound = 1; b.run(2e4); sound = 0; b.run(3e5); assert.match(b.lcd.join(''), /Enjoy your candy/)
  b.run(2e6); assert.equal(Math.abs(b.shaft), .125)
})

test('LumaFlow: bright runs the motor, dark sounds the alarm', () => {
  const b = board('lumaflow/controller.ino'); let light = 700
  b.inputs[14] = () => light
  b.run(1e6); const bright = JSON.stringify(b.out); assert.match(bright, /175/)
  light = 100; b.run(3e5); assert.doesNotMatch(JSON.stringify(b.out), /175/)
})

test('Piano: each key plays its own note, and the song plays by itself', () => {
  const b = board('jingle-bell-piano/piano.ino'), down = {}, heard = new Set()
  for (const pin of [12, 10, 8, 6, 4, 2]) b.inputs[pin] = () => !down[pin]
  b.run(1e5); assert.ok(!b.tones?.hz)
  for (const pin of [12, 10, 8, 6, 4]) { down[pin] = 1; b.run(1e5); heard.add(b.tones.hz); down[pin] = 0; b.run(1e5) }
  assert.equal(heard.size, 5)
  down[2] = 1; b.run(1e5); down[2] = 0
  const song = []; for (let i = 0; i < 800; i++) { b.run(25e3); const hz = b.tones?.hz || 0; if (song.at(-1) !== hz) song.push(hz) }
  assert.ok(song.filter(Boolean).length > 10)
})

test('Ultrasonic Scale: the note drops with distance, then stops', () => {
  const b = board('ultrasonic-scale/scale.ino'); let cm = 3
  b.inputs[3] = x => { const t = x.now - (x.edges[2] ?? -1e9); return t > 460 && t < 460 + cm * 58 }
  const hz = []; for (cm of [3, 14, 26, 39, 70]) { b.run(3e5); hz.push(b.tones?.hz || 0) }
  assert.equal(hz.at(-1), 0)
  for (let i = 1; i < hz.length; i++) assert.ok(hz[i] < hz[i - 1], hz.join())
})

test('RGB Transformations: the switch turns the light off', () => {
  const b = board('rgb-led/rgb-controller.ino'); let on = 1
  b.inputs = {6: () => !on, 14: () => 700, 16: () => 300}
  const lit = () => Object.values(b.out).some(v => v > 0)
  b.run(2e5); assert.ok(lit()); on = 0; b.run(2e5); assert.ok(!lit())
})

test('the Projects page lists every project', () => {
  for (const p of projects) assert.ok(read('projects/index.html').includes(`href="../${p}/"`), p)
})

test('every page links to every section page, and old home page links still land', () => {
  for (const page of pages) for (const dir of ['projects', 'demonstration', 'models', 'experience', 'about', 'feedback'])
    assert.ok(read(page).includes(`${page === 'index.html' ? '' : '../'}${dir}/"`) || page === dir + '/index.html', page + ' ' + dir)
  for (const id of ['projects', 'models', 'experience', 'about', 'contact']) assert.ok(read('index.html').includes(`id="${id}"`), id)
})
