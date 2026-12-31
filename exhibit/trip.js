// Home: one CAD model stays beside the text. It turns, comes together and is swapped as you scroll.
(() => {
const box = document.querySelector('.trip-cad')
if (!box) return
const {Viewer, MODELS, pose, read} = window.CAD, canvas = box.querySelector('canvas'), label = box.querySelector('p')
const stops = [...document.querySelectorAll('.waypoint[data-model]')]
let viewer
try { viewer = new Viewer(canvas) } catch { box.hidden = true; return }
const loaded = new Map()
let shown = null, spin = 0, last = 0, set = 0, near = 0, visible = false, frame = 0
function load(key) {
  if (!loaded.has(key)) { loaded.set(key, null); read(key).then(raw => {
    const parts = raw.map(p => viewer.part(p)), box3 = [0, 1, 2].map(k => [Math.min(...parts.map(p => p.box[k][0])), Math.max(...parts.map(p => p.box[k][1]))])
    // Each part moves straight out from the middle of the model.
    for (const p of parts) p.out = p.box.map((b, k) => ((b[0] + b[1]) - (box3[k][0] + box3[k][1])) / 2 * 1.5)
    loaded.set(key, parts); wake()
  }).catch(() => loaded.delete(key)) }
  return loaded.get(key)
}
function draw(t) {
  frame = 0
  if (!visible || document.hidden) return
  const dt = last ? Math.min(.05, (t - last) / 1000) : 0; last = t
  // Which project is beside the model now, and how far through it is (-1 above, 0 centred, 1 below).
  let best = 0, p = 9
  stops.forEach((s, i) => { const r = s.getBoundingClientRect(), d = (innerHeight / 2 - r.top - r.height / 2) / (r.height / 2 + 40); if (Math.abs(d) < Math.abs(p)) { best = i; p = d } })
  if (best === 0) p = Math.max(p, 0)
  if (best === stops.length - 1) p = Math.min(p, 0)
  p = Math.max(-1, Math.min(1, p))
  const still = window.rbPaused, stop = stops[best], key = stop.dataset.model
  if (still) p = 0
  if (stops[best + 1]) load(stops[best + 1].dataset.model)
  const parts = load(key)
  if (parts) {
    if (shown !== key) { shown = key; for (const q of parts) q.at = pose('z', 0); viewer.show(parts, MODELS[key].yaw, MODELS[key].pitch); near = p; set = viewer.yaw; label.textContent = stop.dataset.name; spin = 0 }
    near += (p - near) * (still ? 1 : Math.min(1, dt * 9))
    spin += viewer.yaw - set + (still ? 0 : dt * .22)
    const apart = Math.max(0, Math.abs(near) - .3) / .7, ease = apart * apart
    for (const q of parts) q.at = pose('z', 0, [0, 0, 0], q.out.map(x => x * ease))
    set = viewer.yaw = MODELS[key].yaw + near * 2.2 + spin
    viewer.dust = still ? 0 : Math.max(0, Math.min(1,(Math.abs(near)-.61)/.27))
    viewer.zoom = 1 - .55 * ease
    viewer.draw()
  }
  if (!still && parts) wake()
}
function wake() { if (!frame && visible) frame = requestAnimationFrame(draw) }
new IntersectionObserver(([e]) => { visible = e.isIntersecting; last = 0; wake() }).observe(box)
document.addEventListener('visibilitychange',wake)
for (const type of ['scroll', 'resize', 'rb-motion']) addEventListener(type, wake, {passive: true})
for (const type of ['pointermove', 'keydown']) canvas.addEventListener(type, wake)
})()
