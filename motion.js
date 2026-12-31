// Scroll animations. Everything is already visible and usable without this file,
// and none of it runs when the visitor asks for reduced motion.
(() => {
const {gsap, ScrollTrigger} = window
if (!gsap || !ScrollTrigger) return
function start() {
if(window.rbPaused) return
gsap.registerPlugin(ScrollTrigger)
const media = gsap.matchMedia()
media.add('(prefers-reduced-motion: no-preference)', () => {
  const off = []

  // Keep photos visible on the first scroll and at every position.

  // A jumper wire runs along each row as it scrolls up.
  for (const row of document.querySelectorAll('.circuits li, .rooms li'))
    gsap.fromTo(row, {'--wire': 0}, {'--wire': 1, ease: 'none', scrollTrigger: {trigger: row, start: 'top 92%', end: 'clamp(bottom 70%)', scrub: .3}})

  // CAD models remain fully assembled and available from the moment they load.
  // Keep the gentle idle rotation, without binding their orientation to scroll.
  for (const box of document.querySelectorAll('[data-cad]')) {
    let model, touched = false, frame = 0, last = 0
    const stop = () => { touched = true; cancelAnimationFrame(frame); frame = 0 }
    const idle = t => {
      frame = 0
      if (touched || !model) return
      if (model.seen) { model.yaw += last ? Math.min(50, t - last) * .00016 : 0; model.redraw() }
      last = t; frame = requestAnimationFrame(idle)
    }
    const loaded = ({detail: {viewer}}) => {
      model = viewer; last = 0
      if (!touched && box.id !== 'frame-cad' && !frame) frame = requestAnimationFrame(idle)
    }
    const touch = ['pointerdown', 'keydown']
    box.addEventListener('cad', loaded)
    for (const t of touch) box.addEventListener(t, stop)
    off.push(() => { stop(); box.removeEventListener('cad', loaded); for (const t of touch) box.removeEventListener(t, stop) })
  }

  // Totals count up to their real number.
  for (const cell of document.querySelectorAll('td.n')) {
    const text = cell.textContent, total = +text.match(/\d+/)[0], n = {v: 0}
    gsap.to(n, {v: total, duration: 1.1, ease: 'power1.out', scrollTrigger: {trigger: cell, start: 'clamp(top 95%)', once: true},
      onUpdate: () => { cell.textContent = text.replace(/\d+/, Math.round(n.v)) }})
    off.push(() => { cell.textContent = text })
  }

  // Content stays in normal page flow. Subtle pointer feedback is handled in CSS.

  // A line prints across the top of the window as you read down the page.
  const line = document.createElement('div')
  line.className = 'progress'; line.setAttribute('aria-hidden', 'true'); document.body.append(line)
  gsap.fromTo(line, {scaleX: 0}, {scaleX: 1, ease: 'none', scrollTrigger: {start: 0, end: 'max', scrub: .2}})
  off.push(() => line.remove())

  return () => { for (const f of off) f() }
})
// Paper gets the finished page.
return () => media.revert()
}
let stop = start()
addEventListener('rb-motion', () => { stop?.(); stop = start() })
addEventListener('beforeprint', () => stop?.())
addEventListener('afterprint', () => { stop = start() })
// Measure again when something changes the page height.
let height = 0, later
new ResizeObserver(() => { const h = document.body.offsetHeight; if (h !== height) { height = h; clearTimeout(later); later = setTimeout(() => ScrollTrigger.refresh(), 150) } }).observe(document.body)
})()
