// Extra controls for the CAD viewers on the project pages.
(() => {
const {pose} = window.CAD
// How far each part moves when the model is pulled apart.
const APART = {mousetrap: [[0, -13, -15], [0, 52, 5], [-36, -12, 63]]}
for (const box of document.querySelectorAll('[data-cad]')) box.addEventListener('cad', ({detail: {key, viewer, parts}}) => {
  const slide = box.querySelector('[data-explode]'), shell = box.querySelector('[data-shell]')
  if (slide) {
    const moves = parts.map((p, i) => APART[key]?.[i] || p.explode || [0, 0, 0])
    const set = () => { parts.forEach((p, i) => { p.at = pose('z', 0, [0, 0, 0], moves[i].map(x => x * slide.value / 100)) }); viewer.frame() }
    slide.oninput = set; if (slide.value > 0) set()
  }
  if (shell) {
    const red = parts.filter(p => p.color[0] > .7 && p.color[1] < .1)
    const set = () => { for (const p of red) p.hidden = shell.checked && red.length < parts.length; viewer.redraw() }
    shell.closest('label').hidden = !red.length
    shell.onchange = set; set()
  }
})
})()
