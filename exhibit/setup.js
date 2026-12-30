// Shared by every page: the Pause animations button, and the CAD loader the 3D scenes use.
(() => {
let saved
try { saved = localStorage.getItem('rb-motion') } catch {}
window.rbPaused = saved ? saved === 'pause' : matchMedia('(prefers-reduced-motion: reduce)').matches
const root = document.documentElement, button = document.createElement('button')
const show = () => { root.classList.toggle('rb-still', window.rbPaused); button.textContent = window.rbPaused ? 'Resume animations' : 'Pause animations' }
button.type = 'button'; button.dataset.motion = ''
button.onclick = () => {
  window.rbPaused = !window.rbPaused
  try { localStorage.setItem('rb-motion', window.rbPaused ? 'pause' : 'play') } catch {}
  show(); dispatchEvent(new Event('rb-motion'))
}
show(); document.querySelector('.end nav')?.append(button)

const names = {flash: 'flashlight', mouse: 'mousetrap'}
const rgb = c => typeof c === 'string' ? [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255) : c.slice(0, 3)
window.readCAD = async key => (await window.CAD.read(names[key] || key)).map(p => ({v: p.v, t: p.t, c: rgb(p.c)}))
})()
