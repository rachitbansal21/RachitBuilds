// Puts the visitor's photo in the slot of the CAD frame. The photo never leaves the page.
(() => {
const $ = id => document.getElementById(id), box = $('frame-cad')
let view, parts = [], sheet, photo = null, texture
const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16) / 255)
const paper = document.createElement('canvas'), pen = paper.getContext('2d'); paper.width = 1540; paper.height = 980
function colours() { if (parts[0]) parts[0].color = hex($('base').value); if (parts[1]) parts[1].color = hex($('detail').value); view?.redraw() }
function place() {
  if (!view) return
  const on = photo && parts.length > 1
  if (on) {
    const f = Math.min(1540 / photo.width, 980 / photo.height) * $('zoom').value / 100
    pen.fillStyle = '#fff'; pen.fillRect(0, 0, 1540, 980); pen.drawImage(photo, (1540 - f*photo.width) / 2, (980 - f*photo.height) / 2, f*photo.width, f*photo.height)
    const gl = view.gl; texture ||= gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, texture)
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paper)
    sheet ||= {...view.part({v: [[-70.79,-.48,22.03], [-70.79,-.48,-66.87], [68.91,-.48,22.03], [68.91,-.48,-66.87]], t: [[0,1,2], [2,1,3]], c: '#ffffff'}), photo: true}
  }
  view.parts = on ? [...parts, sheet] : parts
  $('remove').hidden = $('zoom-box').hidden = !on; view.redraw()
}
const face = (yaw, pitch = 0) => { view.yaw = yaw; view.pitch = pitch; view.redraw() }
box.addEventListener('cad', ({detail}) => {
  view = detail.viewer; parts = detail.parts
  const stand = detail.key === 'stand'
  $('choose').disabled = $('detail').disabled = stand
  if (!stand) colours()
  place()
})
box.querySelector('[data-face=front]').onclick = () => view && face(0)
box.querySelector('[data-face=back]').onclick = () => view && face(Math.PI)
$('base').oninput = $('detail').oninput = colours
$('choose').onclick = () => $('photo').click()
$('photo').onchange = async e => {
  const file = e.target.files[0]; if (!file) return
  const url = URL.createObjectURL(file), img = new Image(); img.src = url
  try { await img.decode(); photo = img; $('zoom').value = 100; place(); face(0); $('photo-note').textContent = 'Only you can see this photo. It is never uploaded.' }
  catch { $('photo-note').textContent = 'That file did not open. Try a JPG, PNG or WebP.' }
  finally { URL.revokeObjectURL(url); e.target.value = '' }
}
$('zoom').oninput = place
$('remove').onclick = () => { photo = null; place() }
$('save').onclick = () => {
  if (!view) return
  view.draw(); const out = document.createElement('canvas'), c = out.getContext('2d'); out.width = view.canvas.width; out.height = view.canvas.height
  c.fillStyle = '#e8ebee'; c.fillRect(0, 0, out.width, out.height); c.drawImage(view.canvas, 0, 0)
  const a = document.createElement('a'); a.href = out.toDataURL('image/png'); a.download = 'christmas-frame.png'; a.click()
}
})()
