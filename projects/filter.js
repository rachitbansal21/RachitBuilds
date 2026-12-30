// All, 3D models or Arduino.
(() => {
const buttons = [...document.querySelectorAll('[data-filter]')], tiles = [...document.querySelectorAll('.tile')]
for (const b of buttons) b.onclick = () => {
  const f = b.dataset.filter
  buttons.forEach(x => x.setAttribute('aria-pressed', String(x === b)))
  for (const t of tiles) t.hidden = f === 'arduino' && !t.querySelector('a[href="../candybot/"]')
  document.getElementById('circuits').hidden = f === 'cad'
  document.getElementById('vex').hidden = f !== 'all'
  window.ScrollTrigger?.refresh()
}
})()
