// Loads Rachit's exported CAD and draws it the way a CAD program does: flat
// shaded plastic with the part edges on top. No libraries.
(() => {
'use strict'
const base = new URL('.', document.currentScript.src).href
const cache = new Map()
const MODELS = {
  claw: {file: 'rov-claw/models/final.json.gz', color: '#2b3036', yaw: 2.84, pitch: 1.03},
  'claw-early': {file: 'rov-claw/models/earlier.json.gz', color: '#2b3036', yaw: 2.84, pitch: 1.03},
  flashlight: {file: 'flashlight/models/demo.json.gz', yaw: .64, pitch: .72},
  'flashlight-inside': {file: 'flashlight/models/interior.json.gz', yaw: .64, pitch: .88},
  'flashlight-dock': {file: 'flashlight/models/dock.json.gz', yaw: .8, pitch: .64},
  'flashlight-complete': {file: 'flashlight/models/complete.json.gz', yaw: .7, pitch: -.4},
  'flashlight-final': {file: 'flashlight/models/final.json.gz', yaw: .67, pitch: .6},
  mousetrap: {file: 'mousetrap/models/assembly.json.gz', yaw: 2.36, pitch: .91},
  dispenser: {candy: 'dispenser', yaw: .32, pitch: .16},
  coin: {candy: 'coin', yaw: .4, pitch: .16},
  mom: {mesh: 'mom', yaw: .18, pitch: .1},
  dad: {mesh: 'dad', yaw: .18, pitch: .1},
  stand: {mesh: 'stand', yaw: .65, pitch: .42}
}

async function get(path) {
  const r = await fetch(base + path)
  if (!r.ok) throw Error('Could not load ' + path)
  return r
}
async function read(key) {
  const m = MODELS[key]
  if (m.candy) {
    const all = await (await get('candybot/geometry.json')).json()
    return all.filter(p => p.assembly === m.candy)
      .map(p => ({name: p.name, v: p.vertices, t: p.triangles, c: p.color, explode: p.explode}))
  }
  if (m.mesh) {
    const d = new DataView(await (await get('frames/models/' + m.mesh + '.mesh')).arrayBuffer())
    let o = 0
    const take = (type, size) => { const v = d[type](o, true); o += size; return v }
    return Array.from({length: take('getUint32', 4)}, (_, k) => {
      const nv = take('getUint32', 4), nt = take('getUint32', 4)
      const v = Array.from({length: nv}, () => [0, 0, 0].map(() => take('getInt16', 2) / 100))
      const t = Array.from({length: nt}, () => [0, 0, 0].map(() => take('getUint16', 2)))
      return {v, t, c: key === 'stand' ? '#3b3f45' : k ? '#d32a22' : '#25282c'}
    })
  }
  const body = (await get(m.file)).body.pipeThrough(new DecompressionStream('gzip'))
  return (await new Response(body).json()).map(p => ({...p, c: p.c || m.color}))
}
function readCAD(key) {
  if (!cache.has(key)) cache.set(key, read(key).catch(e => { cache.delete(key); throw e }))
  return cache.get(key)
}

const rgb = c => typeof c === 'string' ? [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255) : c.slice(0, 3)
const REST = [1,0,0, 0,1,0, 0,0,1, 0,0,0]
// Turn about one axis through `pivot`, then slide by `shift`.
function pose(axis, angle, pivot = [0, 0, 0], shift = [0, 0, 0]) {
  const c = Math.cos(angle), s = Math.sin(angle)
  const r = axis === 'x' ? [1,0,0, 0,c,-s, 0,s,c] : axis === 'y' ? [c,0,s, 0,1,0, -s,0,c] : [c,-s,0, s,c,0, 0,0,1]
  const move = [0, 1, 2].map(i => pivot[i] + shift[i] - (r[i*3]*pivot[0] + r[i*3+1]*pivot[1] + r[i*3+2]*pivot[2]))
  return [...r, ...move]
}
const apply = (m, p) => [0, 1, 2].map(i => m[i*3]*p[0] + m[i*3+1]*p[1] + m[i*3+2]*p[2] + m[9+i])

function lathe(profile, n = 32) {
  const v = [], t = []
  for (const [r, y] of profile) for (let k = 0; k < n; k++) v.push([r*Math.cos(2*Math.PI*k/n), y, r*Math.sin(2*Math.PI*k/n)])
  for (let i = 0; i < profile.length - 1; i++) for (let k = 0; k < n; k++) {
    const j = (k + 1) % n, a = i*n
    t.push([a+k, a+n+j, a+j], [a+k, a+n+k, a+n+j])
  }
  return {v, t}
}

// Smooth normals inside a surface, and a line wherever two faces meet at a corner.
function build(part) {
  const ids = new Map(), at = part.v.map(p => {
    const k = p.map(x => Math.round(x * 200)).join()
    if (!ids.has(k)) ids.set(k, ids.size)
    return ids.get(k)
  })
  const near = Array.from({length: ids.size}, () => []), faces = []
  for (const t of part.t) {
    const [a, b, c] = t.map(i => part.v[i]), u = b.map((x, i) => x - a[i]), w = c.map((x, i) => x - a[i])
    const n = [u[1]*w[2]-u[2]*w[1], u[2]*w[0]-u[0]*w[2], u[0]*w[1]-u[1]*w[0]], l = Math.hypot(...n)
    if (l < 1e-9) continue
    const unit = n.map(x => x / l)
    faces.push([t, unit]); t.forEach(i => near[at[i]].push(unit))
  }
  const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2]
  const pos = [], norm = [], lines = [], seen = new Map()
  for (const [t, n] of faces) {
    for (const i of t) {
      const s = [0, 0, 0]
      for (const m of near[at[i]]) if (dot(m, n) > .85) for (let k = 0; k < 3; k++) s[k] += m[k]
      const l = Math.hypot(...s) || 1
      pos.push(...part.v[i]); norm.push(s[0]/l, s[1]/l, s[2]/l)
    }
    for (let k = 0; k < 3; k++) {
      const i = t[k], j = t[(k+1)%3], a = at[i], b = at[j], key = a < b ? a + '_' + b : b + '_' + a
      const other = seen.get(key)
      if (!other) seen.set(key, {n, i, j, drawn: false})
      else if (!other.drawn && Math.abs(dot(other.n, n)) < .86) { other.drawn = true; lines.push(...part.v[i], ...part.v[j]) }
    }
  }
  const box = [0, 1, 2].map(k => part.v.reduce(([lo, hi], p) => [Math.min(lo, p[k]), Math.max(hi, p[k])], [Infinity, -Infinity]))
  return {pos, norm, lines, box}
}

const VS = `attribute vec3 position,normal;uniform mat3 spin;uniform vec3 move,middle;uniform vec2 orbit,tilt,fit;uniform float depth,lift,dust;varying vec3 n;varying vec2 uv;
vec3 view(vec3 p){float x=p.x*orbit.x-p.y*orbit.y,y=p.x*orbit.y+p.y*orbit.x;return vec3(x,y*tilt.y+p.z*tilt.x,y*tilt.x-p.z*tilt.y);}
void main(){uv=vec2((position.x+70.79)/139.7,(22.03-position.z)/88.9);vec3 p=view(position*spin+move)-middle;n=view(normal*spin);
 if(dust>0.){
   float seed=dot(position,vec3(.23,1.53,.67));
   p.xy+=vec2(sin(seed*51.3),cos(seed*67.1))*depth*.21*dust;
   gl_PointSize=3.3;
 }
 gl_Position=vec4(p.xy*fit,p.z/depth-lift,1.);}`
const FS = `precision mediump float;uniform vec3 color;uniform float alpha,mode;uniform sampler2D photo;varying vec3 n;varying vec2 uv;
void main(){if(mode>2.5){gl_FragColor=vec4(.10,.36,.74,alpha);return;}if(mode>1.5){gl_FragColor=texture2D(photo,uv);return;}if(mode>.5){gl_FragColor=vec4(color,alpha);return;}
vec3 N=normalize(n);if(N.z>0.)N=-N;float light=.64+.17*N.y+.4*max(0.,dot(N,normalize(vec3(-.45,.6,-.7))));gl_FragColor=vec4(color*light+.03,alpha);}`

class Viewer {
  constructor(canvas) {
    this.canvas = canvas; this.parts = []; this.yaw = this.home = 0; this.pitch = 0; this.zoom = 1; this.seen = false
    const gl = this.gl = canvas.getContext('webgl', {antialias: true, alpha: true, preserveDrawingBuffer: true})
    if (!gl) throw Error('This browser cannot show 3D models.')
    const program = gl.createProgram()
    for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s))
      gl.attachShader(program, s)
    }
    gl.linkProgram(program); gl.useProgram(program)
    this.u = {}; for (const k of ['spin','move','middle','orbit','tilt','fit','depth','lift','dust','color','alpha','mode']) this.u[k] = gl.getUniformLocation(program, k)
    this.a = {position: gl.getAttribLocation(program, 'position'), normal: gl.getAttribLocation(program, 'normal')}
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
    this.listen()
    new ResizeObserver(() => this.redraw()).observe(canvas)
    new IntersectionObserver(([e]) => { this.seen = e.isIntersecting; this.redraw() }).observe(canvas)
  }
  buffer(data) { const gl = this.gl, b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); return b }
  part(raw) {
    const m = build(raw)
    return {name: raw.name, explode: raw.explode, color: rgb(raw.c), alpha: raw.a ?? (raw.c.length === 4 ? raw.c[3] : 1), box: m.box, at: REST, hidden: false,
      pos: this.buffer(m.pos), norm: this.buffer(m.norm), n: m.pos.length / 3, lines: this.buffer(m.lines), ln: m.lines.length / 3}
  }
  free(parts) { for (const p of parts) for (const k of ['pos', 'norm', 'lines']) this.gl.deleteBuffer(p[k]) }
  show(parts, yaw, pitch) { this.parts = parts; this.home = [yaw, pitch]; this.reset() }
  reset() { [this.yaw, this.pitch] = this.home; this.zoom = 1; this.frame() }
  corners(p) { const [x, y, z] = p.box, out = []; for (const a of x) for (const b of y) for (const c of z) out.push(apply(p.at, [a, b, c])); return out }
  look(p) {
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw), e = Math.cos(this.pitch), f = Math.sin(this.pitch)
    const x = p[0]*c - p[1]*s, y = p[0]*s + p[1]*c
    return [x, y*f + p[2]*e, y*e - p[2]*f]
  }
  // Centre and size the view on whatever is showing now.
  frame() {
    const pts = this.parts.filter(p => !p.hidden).flatMap(p => this.corners(p))
    if (!pts.length) return
    const lo = [0, 1, 2].map(k => Math.min(...pts.map(p => p[k]))), hi = [0, 1, 2].map(k => Math.max(...pts.map(p => p[k])))
    this.pivot = lo.map((x, i) => (x + hi[i]) / 2); this.size = Math.hypot(...hi.map((x, i) => x - lo[i]))
    const seen = pts.map(p => this.look(p))
    this.span = [0, 1].map(k => Math.max(...seen.map(p => p[k])) - Math.min(...seen.map(p => p[k])))
    const mid = this.look(this.pivot)
    this.offset = [0, 1].map(k => (Math.max(...seen.map(p => p[k])) + Math.min(...seen.map(p => p[k]))) / 2 - mid[k])
    this.redraw()
  }
  redraw() {
    if (this.waiting) return
    const r = this.canvas.getBoundingClientRect()
    if (!this.seen && !(r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight)) return
    this.waiting = true; requestAnimationFrame(() => { this.waiting = false; this.draw() })
  }
  draw() {
    const {gl, canvas, u} = this, w = canvas.clientWidth, h = canvas.clientHeight
    if (!w || !h || !this.parts.length) return
    const d = Math.min(2, devicePixelRatio || 1), W = Math.round(w*d), H = Math.round(h*d)
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H }
    gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    const scale = .84 * Math.min(w / this.span[0], h / this.span[1]) * this.zoom, mid = this.look(this.pivot)
    gl.uniform3f(u.middle, mid[0] + this.offset[0], mid[1] + this.offset[1], mid[2])
    gl.uniform2f(u.orbit, Math.cos(this.yaw), Math.sin(this.yaw)); gl.uniform2f(u.tilt, Math.cos(this.pitch), Math.sin(this.pitch))
    gl.uniform2f(u.fit, 2*scale/w, 2*scale/h); gl.uniform1f(u.depth, this.size * 1.5)
    const solid = this.parts.filter(p => !p.hidden && p.alpha >= 1), clear = this.parts.filter(p => !p.hidden && p.alpha < 1)
    gl.disable(gl.BLEND); for (const p of solid) this.paint(p)
    gl.enable(gl.BLEND); gl.depthMask(false); for (const p of clear) this.paint(p); gl.depthMask(true)
  }
  paint(p) {
    const {gl, u} = this
    gl.uniformMatrix3fv(u.spin, false, p.at.slice(0, 9)); gl.uniform3fv(u.move, p.at.slice(9))
    const bind = (loc, b) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0) }
    bind(this.a.position, p.pos); bind(this.a.normal, p.norm)
    gl.uniform3fv(u.color, p.color); gl.uniform1f(u.alpha, p.alpha); gl.uniform1f(u.mode, p.photo ? 2 : 0); gl.uniform1f(u.lift, 0)
    // Only the pinned timeline uses point rendering, at a change of project.
    const dust=this.dust||0
    if(dust<.96) {
      gl.uniform1f(u.dust,0)
      if(dust>0) { gl.enable(gl.BLEND); gl.uniform1f(u.alpha,p.alpha*(1-dust)) }
      gl.drawArrays(gl.TRIANGLES, 0, p.n)
    }
    if(dust>0) {
      gl.enable(gl.BLEND)
      gl.uniform1f(u.dust,dust)
      gl.uniform1f(u.mode,3)
      gl.uniform1f(u.alpha,.58*dust)
      gl.drawArrays(gl.POINTS,0,p.n)
      gl.uniform1f(u.dust,0)
      if(dust>.16)return
    }
    if (p.photo || !p.ln) return
    const dark = p.color[0]*.3 + p.color[1]*.6 + p.color[2]*.1 < .22
    gl.uniform3fv(u.color, p.color.map(x => dark ? x*.6 + .34 : x*.38)); gl.uniform1f(u.mode, 1); gl.uniform1f(u.lift, .0012); gl.uniform1f(u.alpha, Math.max(.5, p.alpha))
    bind(this.a.position, p.lines); gl.disableVertexAttribArray(this.a.normal); gl.drawArrays(gl.LINES, 0, p.ln)
  }
  turn(dx, dy) { this.yaw += dx; this.pitch = Math.max(-1.55, Math.min(1.55, this.pitch + dy)); this.redraw() }
  scale(f) { this.zoom = Math.max(.6, Math.min(4, this.zoom * f)); this.redraw() }
  listen() {
    const c = this.canvas; let last = null
    c.addEventListener('pointerdown', e => { last = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId) })
    c.addEventListener('pointermove', e => { if (last) { this.turn((e.clientX - last[0]) * .01, (e.clientY - last[1]) * .01); last = [e.clientX, e.clientY] } })
    for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) c.addEventListener(k, () => { last = null })
    // Only zoom once the model has been clicked, so the page still scrolls past it.
    c.addEventListener('wheel', e => { if (document.activeElement === c) { e.preventDefault(); this.scale(Math.exp(-e.deltaY * .001)) } }, {passive: false})
    c.addEventListener('keydown', e => {
      const move = {ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, -.12], ArrowDown: [0, .12]}[e.key]
      if (move) this.turn(...move); else if (e.key === '+' || e.key === '=') this.scale(1.15); else if (e.key === '-') this.scale(1/1.15); else return
      e.preventDefault()
    })
  }
}

// <figure data-cad="key:Label|key:Label"> becomes a viewer with a button per model.
async function mount(box) {
  const list = box.dataset.cad.split('|').map(s => s.split(':')), canvas = box.querySelector('canvas'), say = box.querySelector('[role=status]')
  const picker = box.querySelector('.pick'), link = box.querySelector('a[data-open]')
  let viewer
  try { viewer = new Viewer(canvas) } catch (e) { say.textContent = e.message; box.classList.add('no-3d'); return }
  let current = [], turn = 0
  async function open(key, button) {
    const mine = ++turn
    say.textContent = 'Loading the model…'
    if (picker) for (const b of picker.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b === button))
    if (link && button) { link.href = button.dataset.href; link.textContent = button.dataset.open }
    try {
      const raw = await readCAD(key); if (mine !== turn) return
      viewer.free(current); current = raw.map(p => viewer.part(p))
      viewer.show(current, MODELS[key].yaw, MODELS[key].pitch)
      canvas.setAttribute('aria-label', '3D model: ' + (button ? button.textContent.trim() : list[0][1]) + '. Drag or use the arrow keys to turn it, plus and minus to zoom.')
      say.textContent = 'Drag to turn it. Click it first to zoom with the scroll wheel.'
      box.dispatchEvent(new CustomEvent('cad', {detail: {key, viewer, parts: current}}))
    } catch (e) { if (mine === turn) say.textContent = 'The model did not load. Reload the page to try again.' }
  }
  if (picker) for (const b of picker.querySelectorAll('button')) b.onclick = () => open(b.dataset.key, b)
  box.querySelector('[data-reset]')?.addEventListener('click', () => viewer.reset())
  box.querySelector('[data-in]')?.addEventListener('click', () => viewer.scale(1.2))
  box.querySelector('[data-out]')?.addEventListener('click', () => viewer.scale(1/1.2))
  const wanted = new URLSearchParams(location.search).get('part')
  const first = picker && (picker.querySelector('[data-key="' + (list.some(([k]) => k === wanted) ? wanted : list[0][0]) + '"]'))
  // Load near the viewport, including direct hash links and tabs revealed after mount.
  let started = false, observer
  const loadFirst = () => {
    if (started) return
    started = true; observer?.disconnect()
    for (const event of ['scroll','resize','hashchange']) window.removeEventListener(event, check)
    box.removeEventListener('pointerdown', loadFirst)
    open(first ? first.dataset.key : list[0][0], first)
  }
  const check = () => {
    if (started || !box.getClientRects().length) return
    const r = box.getBoundingClientRect()
    if (r.width > 0 && r.height > 0 && r.bottom >= -300 && r.top <= innerHeight + 300) loadFirst()
  }
  observer = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) loadFirst() }, {rootMargin:'300px'})
  observer.observe(box)
  for (const event of ['scroll','resize','hashchange']) window.addEventListener(event, check, {passive:true})
  box.addEventListener('pointerdown', loadFirst, {once:true})
  requestAnimationFrame(check)
}
window.CAD = {read: readCAD, Viewer, pose, lathe, MODELS, REST}
for (const box of document.querySelectorAll('[data-cad]')) mount(box)
})()
