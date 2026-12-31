// Runs the five Arduino sketches on Rachit's own wiring diagrams, and moves the
// claw and the mousetrap. The .ino files are read as they are; see ../sketch.js.
(() => {
'use strict'
const {Board} = window.Sketch, {Viewer, pose, lathe} = window.CAD
const NS = 'http://www.w3.org/2000/svg'
const el = (tag, attrs, parent) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); parent?.append(n); return n }
const sections = [...document.querySelectorAll('.demo')], still = matchMedia('(prefers-reduced-motion: reduce)')
let active = null

/* ---------- sound: a square wave, like a piezo buzzer ---------- */
let audio, osc, gain
function wake() {
  if (!audio) {
    audio = new AudioContext(); osc = audio.createOscillator(); gain = audio.createGain(); const soft = audio.createBiquadFilter()
    osc.type = 'square'; soft.type = 'lowpass'; soft.frequency.value = 2600; gain.gain.value = 0
    osc.connect(soft); soft.connect(gain); gain.connect(audio.destination); osc.start()
  }
  if (audio.state === 'suspended') audio.resume()
}
function buzz(hz) {
  if (!audio) return
  const t = audio.currentTime
  if (hz) osc.frequency.setValueAtTime(hz, t)
  gain.gain.setTargetAtTime(hz ? .05 : 0, t, .004)
}
document.addEventListener('pointerdown', wake); document.addEventListener('keydown', wake)

/* ---------- the wiring picture ---------- */
function picture(box, file, w, h, label) {
  const svg = el('svg', {viewBox: `0 0 ${w} ${h}`, role: 'group', 'aria-label': label}, box.querySelector('.stage'))
  const href = '../' + file; el('image', {href, width: w, height: h}, svg)
  return {svg,
    // Cut a round piece out of the same picture so it can turn on its own.
    disc(x, y, r) {
      const id = 'c' + Math.round(x) + '_' + Math.round(y)
      const clip = el('clipPath', {id}, svg); el('circle', {cx: x, cy: y, r}, clip)
      const g = el('g', {}, svg), inner = el('g', {'clip-path': `url(#${id})`}, g); el('image', {href, width: w, height: h}, inner)
      return deg => g.setAttribute('transform', `rotate(${deg} ${x} ${y})`)
    },
    glow(x, y, r) {
      const id = 'g' + Math.round(x) + '_' + Math.round(y), grad = el('radialGradient', {id}, svg)
      const stops = [[0, 1], [.35, .75], [1, 0]].map(([offset, o]) => el('stop', {offset, 'stop-opacity': o}, grad))
      const c = el('circle', {cx: x, cy: y, r, fill: `url(#${id})`, 'pointer-events': 'none'}, svg)
      return (red, green, blue) => {
        const top = Math.max(red, green, blue), k = top ? 255 / top : 0
        for (const s of stops) s.setAttribute('stop-color', `rgb(${red*k|0},${green*k|0},${blue*k|0})`)
        c.setAttribute('opacity', top ? .25 + .75 * Math.pow(top / 255, .6) : 0)
      }
    },
    // Sound rings around the buzzer.
    rings(x, y, r) {
      const g = el('g', {fill: 'none', stroke: '#17191c', 'stroke-width': 4, 'pointer-events': 'none'}, svg)
      for (const d of [12, 26]) el('circle', {cx: x, cy: y, r: r + d}, g)
      return on => g.setAttribute('opacity', on ? .75 : 0)
    },
    hot(x, y, w, h, label) { return el('rect', {x, y, width: w, height: h, fill: 'transparent', 'data-hot': '', tabindex: 0, role: 'button', 'aria-label': label}, svg) },
    slider(x, y, w, h, nub) {
      el('rect', {x, y, width: w, height: h, fill: '#26282a'}, svg)
      const n = el('rect', {y: y + 1, width: nub, height: h - 2, fill: '#c9cdd0'}, svg)
      return right => n.setAttribute('x', right ? x + w - nub - 1 : x + 1)
    }
  }
}
const press = (node, f) => { node.addEventListener('click', f); node.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f() } }) }
const level = v => v ? 'HIGH' : 'LOW'
const power = v => (v || 0) + ' of 255'

/* ---------- each project ---------- */
const KITS = {
  'rgb-led'(box, board) {
    const p = picture(box, 'rgb-led/assets/circuit-diagram.webp', 1159, 969, 'Wiring diagram with a working LED, switch and knobs')
    const left = p.disc(900, 208, 37), right = p.disc(1003, 208, 37), nub = p.slider(551, 240, 36, 18, 16), light = p.glow(724, 140, 86)
    const sw = box.querySelector('[data-switch]'), knobs = Object.fromEntries([...box.querySelectorAll('[data-in]')].map(i => [i.dataset.in, i]))
    let on = true
    const flip = () => { on = !on; sw.setAttribute('aria-pressed', String(on)); sw.textContent = on ? 'Switch is on' : 'Switch is off' }
    sw.onclick = flip; press(p.hot(535, 228, 70, 60, 'Power switch'), flip)
    board.inputs = {6: () => !on, 14: () => +knobs[14].value, 16: () => +knobs[16].value}
    return {pins: [['A0', 'Left knob', () => knobs[14].value + ' of 1023'], ['A2', 'Right knob', () => knobs[16].value + ' of 1023'], ['6', 'Switch', () => level(!on)], ['9', 'LED red', b => power(b.out[9])], ['3', 'LED green', b => power(b.out[3])], ['11', 'LED blue', b => power(b.out[11])]],
      draw(b) { left(knobs[14].value / 1023 * 270); right(knobs[16].value / 1023 * 270); nub(!on); light(b.out[9] || 0, b.out[3] || 0, b.out[11] || 0) }}
  },
  lumaflow(box, board) {
    const p = picture(box, 'lumaflow/assets/circuit-diagram.webp', 793, 693, 'Wiring diagram with a working motor, light sensor, LED and buzzer')
    const gear = p.disc(172, 169, 22), light = p.glow(370, 98, 52), rings = p.rings(651, 64, 60)
    const shade = el('circle', {cx: 539, cy: 97, r: 19, fill: '#17191c', 'pointer-events': 'none'}, p.svg)
    const range = box.querySelector('[data-in]'), cover = box.querySelector('[data-cover]')
    let before = 700, turn = 0
    const put = on => { if (on) { before = Math.max(300, +range.value); range.value = 90 } else range.value = before; sync() }
    const sync = () => { const c = range.value < 300; cover.setAttribute('aria-pressed', String(c)); cover.textContent = c ? 'Take your hand away' : 'Cover it with your hand' }
    const toggle = () => put(range.value >= 300)
    range.oninput = sync; cover.onclick = toggle; press(p.hot(512, 70, 54, 60, 'Light sensor. Press to cover it.'), toggle)
    board.inputs = {14: () => +range.value}
    return {pins: [['A0', 'Light sensor', () => range.value + ' of 1023'], ['6', 'Motor', b => power(b.out[6])], ['12', 'LED red', b => level(b.out[12])], ['9', 'LED green', b => level(b.out[9])], ['2', 'Buzzer', b => level(b.out[2])]],
      // An active buzzer makes its own tone, around 2300 Hz.
      hz: b => b.out[2] ? 2300 : 0,
      draw(b, dt) { turn += (b.out[6] || 0) / 255 * dt * (window.rbPaused ? 0 : still.matches ? 90 : 900); gear(turn % 360); light(b.out[12] || 0, b.out[9] || 0, 0); rings(b.out[2]); shade.setAttribute('opacity', (1 - range.value / 1023) * .8) }}
  },
  'jingle-bell-piano'(box, board) {
    const p = picture(box, 'jingle-bell-piano/assets/circuit-diagram.webp', 831, 713, 'Wiring diagram with working buttons, switch and buzzer')
    const PINS = [12, 10, 8, 6, 4], X = [370, 432, 494, 557, 619], held = new Map(), caps = {}, keys = {}
    const rings = p.rings(721, 171, 66), nub = p.slider(698, 242, 30, 13, 13), sw = box.querySelector('[data-switch]')
    const hold = (pin, who, on) => { const s = held.get(pin) || held.set(pin, new Set()).get(pin); on ? s.add(who) : s.delete(who) }
    const down = pin => !!held.get(pin)?.size
    const wire = (node, pin) => {
      node.addEventListener('pointerdown', e => { e.preventDefault(); node.setPointerCapture(e.pointerId); hold(pin, e.pointerId, true) })
      for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) node.addEventListener(k, e => hold(pin, e.pointerId, false))
      node.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); hold(pin, 'key', true) } })
      for (const k of ['keyup', 'blur']) node.addEventListener(k, () => hold(pin, 'key', false))
    }
    PINS.forEach((pin, i) => {
      caps[pin] = el('circle', {cx: X[i], cy: 241, r: 12, fill: '#ffcf2b', 'pointer-events': 'none'}, p.svg)
      wire(p.hot(X[i] - 24, 217, 48, 50, 'Button ' + (i + 1)), pin); wire(keys[pin] = box.querySelector(`[data-pin="${pin}"]`), pin)
    })
    addEventListener('keydown', e => { const pin = PINS[e.key - 1]; if (pin && active?.box === box && !e.metaKey && !e.ctrlKey) hold(pin, 'num', true) })
    addEventListener('keyup', e => { const pin = PINS[e.key - 1]; if (pin) hold(pin, 'num', false) })
    addEventListener('blur', () => held.clear())
    let song = false
    const flip = () => { song = !song; sw.setAttribute('aria-pressed', String(song)); sw.textContent = song ? 'Jingle Bells is on' : 'Jingle Bells is off' }
    sw.onclick = flip; press(p.hot(685, 232, 56, 34, 'Jingle Bells switch'), flip)
    board.inputs = {2: () => !song}; for (const pin of PINS) board.inputs[pin] = () => !down(pin)
    const names = ['Button E', 'Button G', 'Button C', 'Button D', 'Button F']
    return {pins: [...PINS.map((pin, i) => [String(pin), names[i], () => down(pin) ? 'LOW, pressed' : 'HIGH']), ['2', 'Switch', () => song ? 'LOW, on' : 'HIGH'], ['3', 'Buzzer', b => b.tones ? b.tones.hz + ' Hz' : 'quiet']],
      hz: b => b.tones?.hz,
      draw(b) { for (const pin of PINS) { caps[pin].setAttribute('opacity', down(pin) ? 1 : 0); keys[pin].classList.toggle('down', down(pin)) } nub(song); rings(b.tones) }}
  },
  'ultrasonic-scale'(box, board) {
    const p = picture(box, 'ultrasonic-scale/assets/circuit-diagram.webp', 901, 582, 'Wiring diagram with a working distance sensor and buzzer')
    const rings = p.rings(239, 162, 52), range = box.querySelector('[data-hand]'), cm = box.querySelector('[data-cm]'), note = box.querySelector('[data-note]')
    const pings = [0, 1, 2].map(() => el('circle', {cx: 115, cy: 65, fill: 'none', stroke: '#1c5c8c', 'stroke-width': 3, 'pointer-events': 'none'}, p.svg))
    const back = [0, 1, 2].map(() => el('circle', {cx: 243, cy: 65, fill: 'none', stroke: '#c4161f', 'stroke-width': 3, 'pointer-events': 'none'}, p.svg))
    const NAMES = {523: 'C5', 494: 'B4', 440: 'A4', 392: 'G4', 349: 'F4', 330: 'E4', 294: 'D4', 262: 'C4'}
    let t = 0
    // The HC-SR04 raises ECHO for 58 microseconds per centimetre, starting about 460 after the trigger ends.
    board.inputs = {3: b => { const after = b.now - (b.edges[2] ?? -1e9); return after > 460 && after < 460 + range.value * 58 }}
    return {pins: [['2', 'Sensor TRIG', () => 'one ping per loop'], ['3', 'Sensor ECHO', () => 'high for ' + range.value * 58 + ' µs'], ['8', 'Buzzer', b => b.tones ? b.tones.hz + ' Hz' : 'quiet']],
      hz: b => b.tones?.hz,
      draw(b, dt) {
        cm.textContent = range.value + ' cm'; const n = b.tones ? NAMES[b.tones.hz] : ''; if (note.textContent !== (n || 'Quiet')) note.textContent = n || 'Quiet'
        rings(b.tones); t = window.rbPaused || still.matches ? .4 : (t + dt * .9) % 1
        pings.forEach((c, i) => { const k = (t + i / 3) % 1; c.setAttribute('r', 38 + k * 34); c.setAttribute('opacity', (1 - k) * .8) })
        back.forEach((c, i) => { const k = (t + i / 3) % 1; c.setAttribute('r', 72 - k * 34); c.setAttribute('opacity', k * .8) })
      }}
  },
  candybot(box, board) {
    const stage = box.querySelector('.stage'), canvas = document.createElement('canvas'), rows = box.querySelectorAll('.lcd span')
    canvas.tabIndex = 0; canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'CandyBot, drawn from the CAD files. Drag to turn it.'); stage.append(canvas)
    const say = box.querySelector('[data-say]'), drop = box.querySelector('[data-do=coin]'), slide = box.querySelector('[data-do=slider]')
    const COIN = [-88, 0, -26], WHEEL = [30, 0, 4], COLOURS = ['#b3261e', '#1e63b3', '#2b8a3e', '#e8a013', '#d9540b', '#5b3420']
    let view, wheel, slider, candies = [], quarter, returnedCoin, tray = [], drops = 0, hear = 0, held = 0, returned = 0, given = 0, pulled = 0, pull = 0, fall = null, release = null, clock = 0
    const count = n => n + (n === 1 ? ' quarter' : ' quarters')
    const coinPose = (z, angle = 0) => pose('x', angle, [0, 0, 0], [COIN[0], 0, COIN[2] + z])
    const updateControls = b => {
      drop.disabled = fall !== null || release !== null || !!pulled || b.now < hear || b.sleep - b.now > 5000
      slide.disabled = fall !== null || release !== null
    }
    try { view = new Viewer(canvas) } catch (e) { say.textContent = e.message + ' The code still runs.' }
    if (view) Promise.all([window.CAD.read('coin'), window.CAD.read('dispenser')]).then(([a, b]) => {
      const add = (raw, home) => { const p = view.part(raw); p.home = home; p.at = pose('z', 0, [0, 0, 0], home); return p }
      const coin = a.map(p => add(p, COIN)), disp = b.map(p => add(p, WHEEL))
      slider = coin.find(p => p.name === 'Release slider'); wheel = disp.find(p => p.name === 'Ferris wheel')
      view.show([...coin, ...disp], .13, .2)
      const sweet = lathe(Array.from({length: 11}, (_, i) => [5.6*Math.sin(i*Math.PI/10), -3.4*Math.cos(i*Math.PI/10)]), 20)
      candies = Array.from({length: 8}, (_, k) => { const p = add({...sweet, c: COLOURS[k % 6]}, WHEEL); p.ln = 0; p.angle = k*Math.PI/4 + Math.PI/8; return p })
      const coinMesh = {...lathe([[0, -.9], [12, -.9], [12, .9], [0, .9]], 48), c: '#a9b0b6'}
      quarter = add(coinMesh, COIN); quarter.hidden = true
      returnedCoin = add(coinMesh, COIN); returnedCoin.at = coinPose(-100, 1.15)
      tray = Array.from({length: 6}, (_, k) => { const p = add({...sweet, c: COLOURS[k]}, WHEEL); p.ln = 0; p.hidden = true; return p })
      view.parts = [...view.parts, ...candies, ...tray, quarter, returnedCoin]
      // Include the return area under the housing in the camera framing.
      view.frame(); returnedCoin.hidden = returned === 0; view.redraw()
    }).catch(() => { say.textContent = 'The 3D model did not load, but the code still runs.' })
    drop.onclick = () => {
      if (drop.disabled || fall !== null || release !== null || pulled) return
      fall = 0; drop.disabled = true; slide.disabled = true
    }
    slide.onclick = () => {
      if (fall !== null || release !== null) return
      pulled = pulled ? 0 : 1
      slide.textContent = pulled ? 'Push the slider back' : 'Pull the slider'
      if (pulled) {
        say.textContent = held ? 'Slider out. Push it back to return ' + count(held) + '.' : 'Slider out. No quarters inside yet.'
      } else if (held) {
        release = 0; drop.disabled = true; slide.disabled = true
        say.textContent = 'Returning ' + count(held) + ' through the opening.'
      } else say.textContent = 'Slider closed. Ready for a quarter.'
      updateControls(board)
    }
    board.inputs = {7: b => b.now < hear}
    return {pins: [['7', 'Sound sensor', b => b.now < hear ? 'HIGH, heard a clink' : 'LOW'], ['A1 to A4', 'Motor', b => Math.round(b.shaft * 2048) + ' steps, ' + Math.round(b.shaft * 360) + '°'], ['', 'Quarters inside', () => held], ['', 'Quarters returned', () => returned], ['', 'Candies given', () => given]],
      draw(b, dt) {
        b.lcd?.forEach((s, i) => { if (rows[i].textContent !== s) rows[i].textContent = s })
        clock += dt
        if (quarter) quarter.hidden = fall === null && release === null
        if (fall !== null) {
          fall += dt / .45
          if (quarter) quarter.at = coinPose(96 - 102 * Math.min(1, fall) ** 2)
          if (fall >= 1) { fall = null; if (quarter) quarter.hidden = true; held++; hear = b.now + 30000; say.textContent = 'Clink. The sensor heard it and pin 7 went HIGH.' }
        }
        if (release !== null) {
          // The quarter clears the gate, falls through the chute, and settles below it.
          release += dt / 1.05
          const f = Math.min(1, release), z = -6 - 94 * f * f
          if (quarter) { quarter.hidden = false; quarter.at = coinPose(z, f > .72 ? 1.15 * (f - .72) / .28 : 0) }
          if (f >= 1) {
            held--; returned++; if (returnedCoin) returnedCoin.hidden = false
            if (held) release = 0
            else { release = null; if (quarter) quarter.hidden = true; say.textContent = 'Returned ' + count(returned) + ' in total. Ready for another quarter.' }
          }
        }
        const busy = b.move && b.now < b.move.from + b.move.us, turned = b.shaft, pocket = Math.round(turned * 8)
        updateControls(b)
        if (!busy && pocket > given) {
          given = pocket; if (release === null && !pulled) say.textContent = 'One pocket, one candy. ' + count(held)[0].toUpperCase() + count(held).slice(1) + ' inside.'
        }
        if (!view || !wheel) return
        const a = turned * 2 * Math.PI
        wheel.at = pose('y', a, [0, 12, 0], WHEEL)
        for (const p of candies) {
          // The wheel carries each candy down to the opening at the bottom, where it drops into the tray.
          const at = (p.angle - a) / (2*Math.PI), low = Math.floor(at - .75), high = Math.floor(at - .25)
          if (p.low !== undefined && low < p.low && !p.hidden) { p.hidden = true; const c = tray[drops++ % tray.length]; c.color = p.color; c.t0 = clock; c.hidden = false }
          // Going past the hopper at the top fills the pocket again.
          if (p.high !== undefined && high < p.high && p.hidden) { p.hidden = false; p.color = tray[drops % tray.length].color }
          p.low = low; p.high = high
          p.at = pose('y', 0, [0, 0, 0], [WHEEL[0] + 29*Math.cos(p.angle - a), 10.7, WHEEL[2] + 29*Math.sin(p.angle - a)])
        }
        tray.forEach((c, i) => { if (!c.hidden) { const f = Math.min(1, (clock - c.t0) / .4); c.at = pose('y', 0, [0, 0, 0], [WHEEL[0] + (i % 3 - 1)*13*f, 10.7 - 24*f - (i > 2 ? 9*f : 0), WHEEL[2] - 29 - 58*f*f]) } })
        // Keep the gate open until the last returning coin has cleared it.
        const gate = release !== null && (held > 1 || release < .48) ? 1 : pulled
        pull += (gate - pull) * Math.min(1, dt * 9)
        if (slider) slider.at = pose('z', 0, [0, 0, 0], [COIN[0], -18 * pull, COIN[2]])
        view.redraw()
      }}
  }
}

/* ---------- running a sketch ---------- */
const colour = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/(\/\/.*$)|("[^"]*")|\b(int|float|void|if|else|for|return|HIGH|LOW|INPUT_PULLUP|INPUT|OUTPUT)\b|\b(\d+(?:\.\d+)?)\b/g, (m, c, q, k) => c ? `<i>${c}</i>` : q ? `<u>${q}</u>` : k ? `<b>${k}</b>` : `<u>${m}</u>`)
async function start(box) {
  const text = (await (await fetch(box.dataset.sketch)).text()).trimEnd(), lines = box.querySelector('.lines')
  lines.innerHTML = text.split('\n').map(s => '<div>' + colour(s) + '</div>').join('')
  const board = new Board(text), kit = KITS[box.id](box, board), body = box.querySelector('.pins tbody'), sound = box.querySelector('[data-sound]'), serial = box.querySelector('.serial output')
  const cells = kit.pins.map(([pin, part]) => { const r = body.insertRow(); r.insertCell().textContent = pin; r.insertCell().textContent = part; return r.insertCell() })
  let last = 0, marked = 0, before = new Set()
  return {box, stop() { last = 0; buzz(0) },
    tick(t) {
      const dt = last ? Math.min(.1, (t - last) / 1000) : 0; last = t
      board.run(dt * 1e6); kit.draw(board, dt)
      buzz(sound?.checked ? kit.hz?.(board) : 0)
      kit.pins.forEach(([, , f], i) => { const s = String(f(board)); if (cells[i].textContent !== s) cells[i].textContent = s })
      if (serial && board.serial.length) serial.textContent = board.serial.slice(-5).join('\n')
      if (t - marked < 120) return
      marked = t
      const now = new Set([...board.lines, board.line]); board.lines.clear()
      for (const n of before) if (!now.has(n)) lines.children[n - 1]?.classList.remove('on')
      for (const n of now) if (!before.has(n)) lines.children[n - 1]?.classList.add('on')
      // Keep the running line in view inside its own box, unless someone is reading it.
      const spot = lines.children[board.line - 1]
      if (!window.rbPaused && spot && !lines.matches(':hover,:focus-within') && (spot.offsetTop < lines.scrollTop || spot.offsetTop > lines.scrollTop + lines.clientHeight - 40)) lines.scrollTop = spot.offsetTop - 90
      before = now
    }}
}

/* ---------- one demonstration at a time ---------- */
const ready = {}
async function open(id, jump) {
  const box = sections.find(s => s.id === id) || sections[0]
  for (const s of sections) s.hidden = s !== box
  for (const a of document.querySelectorAll('.tabs a')) { const on = a.hash === '#' + box.id; on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); if (on) { const row = a.parentElement; row.scrollLeft = a.offsetLeft - row.offsetLeft - 60 } }
  if (jump) { const bar = document.querySelector('.tabs'); if (scrollY > bar.previousElementSibling.offsetHeight + bar.previousElementSibling.offsetTop) scrollTo(0, bar.previousElementSibling.offsetHeight + bar.previousElementSibling.offsetTop) }
  active?.stop(); active = null
  if (!box.dataset.sketch) return
  try { const run = await (ready[box.id] ||= start(box)); if (!box.hidden) active = run }
  catch (e) { delete ready[box.id]; console.error(e); box.querySelector('.lines').textContent = 'The code did not load. Reload the page to try again.' }
}
addEventListener('hashchange', () => open(location.hash.slice(1), true))
for (const a of document.querySelectorAll('.tabs a')) a.onclick = e => { e.preventDefault(); if (location.hash !== a.hash) history.pushState(null, '', a.hash); open(a.hash.slice(1), true) }
addEventListener('popstate', () => open(location.hash.slice(1), true))
document.addEventListener('visibilitychange', () => { if (document.hidden) active?.stop() })
requestAnimationFrame(function loop(t) { if (active && !document.hidden) active.tick(t); requestAnimationFrame(loop) })
open(location.hash.slice(1), false)
if (location.hash) scrollTo(0, document.querySelector('.tabs').offsetTop)

/* ---------- the claw ---------- */
{
  const box = document.getElementById('claw-cad'), stroke = document.getElementById('stroke'), plate = box.querySelector('[data-plate]')
  let view, parts, extra, anim
  // Where each pivot sits in the CAD, solved as two circles that must keep meeting.
  function side(P, M, R, y, sign) {
    const dx = R[0]-P[0], dy = y-P[1], d = Math.hypot(dx, dy), L = Math.hypot(M[0]-P[0], M[1]-P[1]), K = Math.hypot(M[0]-R[0], M[1]-R[1])
    const a = (L*L-K*K+d*d)/(2*d), h = Math.sqrt(Math.max(0, L*L-a*a)), X = [P[0]+a*dx/d+sign*h*dy/d, P[1]+a*dy/d-sign*h*dx/d]
    return {arm: Math.atan2(X[1]-P[1], X[0]-P[0]) - Math.atan2(M[1]-P[1], M[0]-P[0]), link: Math.atan2(X[1]-y, X[0]-R[0]) - Math.atan2(M[1]-R[1], M[0]-R[0]), jaw: [2*(X[0]-M[0]), 2*(X[1]-M[1]), 0]}
  }
  function set() {
    if (!parts) return
    const y = 49 + 20*stroke.value/100, dy = y - 66.18, z = (a, p = [0, 0], s = [0, 0, 0]) => pose('z', a, [...p, 0], s)
    const l = side([10.5, 17.03], [-1.82, 44.57], [19.98, 66.19], y, -1), r = side([42.26, 17.03], [54.54, 44.59], [32.72, 66.18], y, 1)
    const at = {1: z(r.link, [32.72, 66.18], [0, dy, 0]), 2: z(r.arm, [42.26, 17.03]), 4: z(l.link, [19.98, 66.19], [0, dy, 0]), 5: z(l.arm, [10.5, 17.03]), 6: z(r.arm, [42.26, -4.15]), 7: z(0, [0, 0], r.jaw), 8: z(0, [0, 0], l.jaw), 9: z(l.arm, [10.5, -4.15]), 10: z(0, [0, 0], [0, dy, 0])}
    parts.forEach((p, i) => { if (at[i]) p.at = at[i] }); parts[0].hidden = plate.checked
    extra.forEach(p => { p.at = z(0, [0, 0], [26.4, p.y + (p.moves ? dy : 0), 16]) }); view.redraw()
  }
  box.addEventListener('cad', ({detail}) => {
    view = detail.viewer; parts = detail.parts
    const tube = (r0, r1, len, y, c, moves) => Object.assign(view.part({...lathe([[0, 0], [r0, 0], [r1, len], [0, len]], 40), c}), {y, moves})
    // The fixed CAD mounting block starts at y=-6.35. Seat the barrel and flange
    // into it. The plunger reaches the sliding block at y=57.77 + dy.
    extra = [tube(7, 7, 69.8, -76, '#b9c4c6'), tube(2.5, 2.5, 9, -85, '#b9c4c6'), tube(10, 10, 2.3, -8.4, '#b9c4c6'), tube(3, 3, 92, -34, '#8d989b', true), tube(6.5, 6.5, 3, -35, '#3d4547', true)]
    set(); view.parts = [...parts, ...extra]; view.frame()
  })
  stroke.oninput = () => { cancelAnimationFrame(anim); set() }; plate.onchange = set
  for (const b of document.querySelectorAll('[data-stroke]')) b.onclick = () => {
    cancelAnimationFrame(anim); const from = +stroke.value, to = +b.dataset.stroke, t0 = performance.now()
    anim = requestAnimationFrame(function step(t) { const k = window.rbPaused || still.matches ? 1 : Math.min(1, Math.max(0, t - t0) / 700); stroke.value = from + (to - from)*k*k*(3 - 2*k); set(); if (k < 1) anim = requestAnimationFrame(step) })
  }
}
/* ---------- the mousetrap ---------- */
{
  const box = document.getElementById('trap-cad'), flap = document.getElementById('flap'), out = document.getElementById('flap-angle'), lid = box.querySelector('[data-lid]'); let view, parts, anim
  const set = () => { const a = +flap.value; out.textContent = a ? Math.round(a) + '° in' : 'closed'; if (!parts) return; parts[1].at = pose('x', -a*Math.PI/180, [0, 65.08, 14.7]); parts[2].hidden = !lid.checked; view.redraw() }
  box.addEventListener('cad', ({detail}) => { view = detail.viewer; parts = detail.parts; set() })
  flap.oninput = () => { cancelAnimationFrame(anim); set() }; lid.onchange = set
  document.getElementById('enter').onclick = () => {
    cancelAnimationFrame(anim); lid.checked = false; if(window.rbPaused || still.matches){flap.value = +flap.value>0?0:55;set();return} const t0 = performance.now()
    anim = requestAnimationFrame(function step(t) { const p = Math.min(1, Math.max(0, t - t0) / 1900), a = p < .45 ? p/.45 : (1 - p)/.55; flap.value = 55*a*a*(3 - 2*a); set(); if (p < 1) anim = requestAnimationFrame(step) })
  }
}
})()
