// Scroll animations. Everything is already visible and usable without this file,
// and none of it runs when the visitor asks for reduced motion.
(() => {
const {gsap, ScrollTrigger} = window
if (!gsap || !ScrollTrigger) return
gsap.registerPlugin(ScrollTrigger)
const media = gsap.matchMedia()
media.add('(prefers-reduced-motion: no-preference)', () => {
  const off = []

  // Photos of printed parts build up from the bottom in layers, like the printer made them.
  for (const photo of document.querySelectorAll('.tile > a:first-child, .photos img')) {
    if (photo.getBoundingClientRect().top < innerHeight * .9) { photo.classList.add('print'); continue }
    photo.classList.add('unprinted')
    ScrollTrigger.create({trigger: photo, start: 'clamp(top 80%)', once: true, onEnter() { photo.classList.replace('unprinted', 'print') }})
    off.push(() => photo.classList.remove('unprinted'))
  }

  // A jumper wire runs along each row as it scrolls up.
  for (const row of document.querySelectorAll('.circuits li, .rooms li'))
    gsap.fromTo(row, {'--wire': 0}, {'--wire': 1, ease: 'none', scrollTrigger: {trigger: row, start: 'top 92%', end: 'clamp(bottom 70%)', scrub: .3}})

  // Scrolling puts a pulled-apart model together, or turns a one-piece model to face you.
  for (const box of document.querySelectorAll('[data-cad]')) {
    let trigger, touched = false
    const stop = () => { touched = true; trigger?.kill() }
    const loaded = ({detail: {viewer}}) => {
      if (touched) return
      trigger?.kill()
      const slide = box.querySelector('[data-explode]'), home = viewer.yaw
      // Already on screen when the page opens: turn it once instead of waiting for a scroll.
      const canvas = box.querySelector('canvas'), r = canvas.getBoundingClientRect()
      if (!slide && scrollY < 5 && r.top + r.height / 2 < innerHeight) {
        const spin = gsap.from(viewer, {yaw: home - 1.6, duration: 1.4, ease: 'power2.out', onUpdate: () => viewer.redraw()})
        trigger = {kill: () => spin.kill()}; return
      }
      const pose = ({progress}) => {
        if (slide) { slide.value = Math.round(100 * (1 - progress)); slide.oninput?.() }
        else { viewer.yaw = home - 1.6 * (1 - progress); viewer.redraw() }
      }
      trigger = ScrollTrigger.create({trigger: canvas, start: 'center 95%', end: 'clamp(center 45%)', onUpdate: pose, onRefresh: pose})
    }
    const touch = ['pointerdown', 'keydown']
    box.addEventListener('cad', loaded)
    for (const t of touch) box.addEventListener(t, stop)
    off.push(() => { trigger?.kill(); box.removeEventListener('cad', loaded); for (const t of touch) box.removeEventListener(t, stop) })
  }

  // Table rows are written in from the left, one after another.
  for (const table of document.querySelectorAll('main table')) {
    if (table.getBoundingClientRect().top < innerHeight) continue
    gsap.from(table.rows, {clipPath: 'inset(0 100% 0 0)', duration: .45, ease: 'power2.out', stagger: .06, clearProps: 'clipPath', scrollTrigger: {trigger: table, start: 'clamp(top 85%)', once: true}})
  }

  // Totals count up to their real number.
  for (const cell of document.querySelectorAll('td.n')) {
    const text = cell.textContent, total = +text.match(/\d+/)[0], n = {v: 0}
    gsap.to(n, {v: total, duration: 1.1, ease: 'power1.out', scrollTrigger: {trigger: cell, start: 'clamp(top 95%)', once: true},
      onUpdate: () => { cell.textContent = text.replace(/\d+/, Math.round(n.v)) }})
    off.push(() => { cell.textContent = text })
  }

  // The line beside the school years follows the scroll.
  for (const years of document.querySelectorAll('.years'))
    gsap.fromTo(years, {'--drawn': 0}, {'--drawn': 1, ease: 'none', scrollTrigger: {trigger: years, start: 'clamp(top 75%)', end: 'clamp(bottom 70%)', scrub: .3}})

  // A line prints across the top of the window as you read down the page.
  const line = document.createElement('div')
  line.className = 'progress'; line.setAttribute('aria-hidden', 'true'); document.body.append(line)
  gsap.fromTo(line, {scaleX: 0}, {scaleX: 1, ease: 'none', scrollTrigger: {start: 0, end: 'max', scrub: .2}})
  off.push(() => line.remove())

  return () => { for (const f of off) f() }
})
// Paper gets the finished page.
addEventListener('beforeprint', () => media.revert())
// Measure again when something changes the page height.
let height = 0, later
new ResizeObserver(() => { const h = document.body.offsetHeight; if (h !== height) { height = h; clearTimeout(later); later = setTimeout(() => ScrollTrigger.refresh(), 150) } }).observe(document.body)
})()
