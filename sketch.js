// Runs an Arduino sketch in the browser. It reads the same .ino file that goes
// on the board, so changing the sketch changes the demonstration.
// Covers the part of C++ these sketches use: int and float variables, functions,
// if/else, for, while, and the Arduino, Stepper and LiquidCrystal calls below.
(root => {
'use strict'
const TYPES = new Set(['int', 'float', 'void', 'long', 'bool', 'byte', 'unsigned', 'const'])
const WAITS = new Set(['delay', 'delayMicroseconds'])
const CONSTANTS = {HIGH: 1, LOW: 0, INPUT: 0, OUTPUT: 1, INPUT_PULLUP: 2, true: 1, false: 0, A0: 14, A1: 15, A2: 16, A3: 17, A4: 18, A5: 19}

function tokens(src) {
  const out = [], re = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|#[^\n]*|"(?:\\.|[^"\\])*"|\d+\.\d*|\d+|[A-Za-z_]\w*|\+\+|--|[-+*/%<>=!]=|&&|\|\||[-+*/%<>=!(){}\[\];,.]|(\s)|(.)/g
  let m, line = 1
  while ((m = re.exec(src))) {
    if (m[2]) throw Error('Line ' + line + ': cannot read ' + m[2])
    if (!m[1] && !/^(\/\/|\/\*|#)/.test(m[0])) out.push({s: m[0], line})
    line += m[0].split('\n').length - 1
  }
  return out
}

// Turns the sketch into a JavaScript generator that pauses at every statement.
function compile(src) {
  const toks = tokens(src); let i = 0
  const scopes = [new Map()], functions = new Set(), objects = new Set()
  for (let k = 0; k + 2 < toks.length; k++) if (TYPES.has(toks[k].s) && /^\w+$/.test(toks[k+1].s) && toks[k+2].s === '(') functions.add(toks[k+1].s)
  const peek = (n = 0) => toks[i+n]?.s
  const next = () => toks[i++]
  const need = s => { const t = next(); if (t?.s !== s) throw Error('Line ' + (t?.line ?? '?') + ': expected ' + s + ' but found ' + t?.s); return t }
  const kind = name => { for (let k = scopes.length; k--;) if (scopes[k].has(name)) return scopes[k].get(name) }
  const store = (type, code) => type === 'float' ? code : '$int(' + code + ')'

  const LEVELS = [['||'], ['&&'], ['==', '!='], ['<', '>', '<=', '>='], ['+', '-'], ['*', '/', '%']]
  function binary(level = 0) {
    if (level === LEVELS.length) return unary()
    let a = binary(level + 1)
    while (LEVELS[level].includes(peek())) {
      const op = next().s, b = binary(level + 1), float = a.t === 'float' || b.t === 'float'
      let code = '(' + a.c + op + b.c + ')'
      if (op === '/' && !float) code = 'Math.trunc' + code
      if (level < 4) code = '(+' + (level < 2 ? '!!' : '') + code + ')'
      a = {c: code, t: level < 4 ? 'int' : float ? 'float' : 'int'}
    }
    return a
  }
  function args() { need('('); const out = []; while (peek() !== ')') { out.push(expression()); if (peek() === ',') next() } need(')'); return out }
  function unary() {
    if (peek() === '-') { next(); const e = unary(); return {c: '(-' + e.c + ')', t: e.t} }
    if (peek() === '!') { next(); return {c: '(+!' + unary().c + ')', t: 'int'} }
    if (peek() === '(') { next(); const e = expression(); need(')'); return e }
    const t = next(), s = t.s
    if (/^\d/.test(s)) return {c: s, t: s.includes('.') ? 'float' : 'int'}
    if (s[0] === '"') return {c: s, t: 'text'}
    if (peek() === '.') { next(); const method = next().s; return {c: '(yield* $call(' + (objects.has(s) ? s : '$.' + s) + ',"' + method + '",[' + args().map(a => a.c) + ']))', t: 'int'} }
    if (peek() === '(') {
      const list = args().map(a => a.c)
      if (functions.has(s)) return {c: '(yield* ' + s + '(' + list + '))', t: 'int'}
      if (WAITS.has(s)) return {c: '(yield* $wait(' + list + (s === 'delay' ? ',1000' : ',1') + '))', t: 'int'}
      return {c: '$.' + s + '(' + list + ')', t: 'int'}
    }
    if (s in CONSTANTS) return {c: String(CONSTANTS[s]), t: 'int'}
    if (!kind(s)) throw Error('Line ' + t.line + ': ' + s + ' is not defined')
    return {c: s, t: kind(s)}
  }
  function expression() {
    const name = peek(), op = peek(1)
    if (kind(name) && ['=', '+=', '-=', '*=', '/='].includes(op)) {
      i += 2; const e = expression(), type = kind(name)
      const value = op === '=' ? e.c : op === '/=' && type !== 'float' && e.t !== 'float' ? 'Math.trunc(' + name + '/' + e.c + ')' : name + op[0] + e.c
      return {c: '(' + name + '=' + store(type, value) + ')', t: type}
    }
    if (kind(name) && (op === '++' || op === '--')) { i += 2; return {c: '(' + name + '=' + store(kind(name), name + op[0] + '1') + ')', t: kind(name)} }
    return binary()
  }
  function declare() {
    let type = 'int'; while (TYPES.has(peek())) { const s = next().s; if (s === 'float') type = 'float' }
    const out = []
    do {
      const name = next().s; scopes.at(-1).set(name, type)
      let value = '0'; if (peek() === '=') { next(); value = expression().c }
      out.push(name + '=' + store(type, value))
    } while (peek() === ',' && next())
    return 'let ' + out.join(',')
  }
  function block() { need('{'); scopes.push(new Map()); let out = '{'; while (peek() !== '}') out += statement(); next(); scopes.pop(); return out + '}' }
  function statement() {
    const {s, line} = toks[i], step = 'yield ' + line + ';'
    if (s === '{') return block()
    if (s === ';') { next(); return '' }
    if (s === 'if') {
      next(); need('('); const test = expression().c; need(')')
      let out = step + 'if(' + test + '){' + statement() + '}'
      if (peek() === 'else') { next(); out += 'else{' + statement() + '}' }
      return out
    }
    if (s === 'while') { next(); need('('); const test = expression().c; need(')'); return 'while((yield ' + line + ',' + test + ')){' + statement() + '}' }
    if (s === 'for') {
      next(); need('('); scopes.push(new Map())
      const first = peek() === ';' ? '' : TYPES.has(peek()) ? declare() : expression().c; need(';')
      const test = peek() === ';' ? '1' : expression().c; need(';')
      const after = peek() === ')' ? '' : expression().c; need(')')
      const body = statement(); scopes.pop()
      return '{' + first + ';for(;(yield ' + line + ',' + test + ');' + after + '){' + body + '}}'
    }
    if (s === 'return') { next(); const e = peek() === ';' ? '' : expression().c; need(';'); return step + 'return ' + e + ';' }
    if (TYPES.has(s)) { const d = declare(); need(';'); return step + d + ';' }
    const e = expression().c; need(';'); return step + e + ';'
  }
  let out = ''
  while (i < toks.length) {
    if (!TYPES.has(peek())) {
      const type = next().s, name = next().s, list = args().map(a => a.c); need(';')
      objects.add(name); out += 'const ' + name + '=$.make("' + type + '",[' + list + ']);'
    } else if (peek(2) === '(') {
      next(); const name = next().s; need('('); scopes.push(new Map()); const names = []
      while (peek() !== ')') { let type = 'int'; while (TYPES.has(peek())) if (next().s === 'float') type = 'float'; names.push(peek()); scopes.at(-1).set(next().s, type); if (peek() === ',') next() }
      need(')'); out += 'function* ' + name + '(' + names + ')' + block(); scopes.pop()
    } else { out += declare() + ';'; need(';') }
  }
  return new Function('$', '$int', '$wait', '$call', '"use strict";' + out + 'return {setup,loop}')
}

// The board: pins, clock, buzzer, serial port, LCD and stepper. Time is in microseconds.
class Board {
  constructor(src) { this.make_ = compile(src); this.inputs = {}; this.reset() }
  reset() {
    this.now = 0; this.sleep = 0; this.modes = {}; this.out = {}; this.tones = null; this.serial = []; this.line = 0
    this.lines = new Set(); this.steps = 0; this.lcd = null; this.edges = {}
    const wait = function* (n, unit) { yield {us: Math.max(0, n) * unit} }
    const call = function* (target, method, list) { const r = target[method](...list); if (r?.us) yield r; return 0 }
    const app = this.make_(this, x => (x << 16) >> 16, wait, call)
    this.program = (function* () { yield* app.setup(); while (true) { yield* app.loop(); yield {us: 4, end: true} } })()
  }
  // Run the sketch for this many microseconds of board time.
  run(us) {
    const end = this.now + us
    while (this.now < end) {
      if (this.sleep > this.now) { this.now = Math.min(this.sleep, end); if (this.sleep > this.now) break; continue }
      const {value} = this.program.next()
      if (typeof value === 'number') { this.line = value; this.lines.add(value); this.now += 1 }
      else this.sleep = this.now + (value.end ? Math.max(4, 400 - (this.now - (this.began || 0))) : value.us)
      if (value.end) this.began = this.sleep
    }
  }
  pinMode(pin, mode) { this.modes[pin] = mode }
  digitalWrite(pin, v) { v = v ? 255 : 0; if (this.out[pin] && !v) this.edges[pin] = this.now; this.out[pin] = v; this.now += 4 }
  analogWrite(pin, v) { this.out[pin] = Math.max(0, Math.min(255, Math.trunc(v))); this.now += 6 }
  digitalRead(pin) { this.now += 4; const f = this.inputs[pin]; const v = f ? f(this) : undefined; return v === undefined ? (this.modes[pin] === 2 ? 1 : 0) : +!!v }
  analogRead(pin) { this.now += 112; return Math.max(0, Math.min(1023, Math.round(this.inputs[pin < 14 ? pin + 14 : pin]?.(this) ?? 0))) }
  tone(pin, hz) { this.tones = {pin, hz} }
  noTone() { this.tones = null }
  get Serial() {
    const board = this, print = s => { board.serial.push(String(s)); if (board.serial.length > 60) board.serial.shift(); return {us: (String(s).length + 2) * 1042} }
    return {begin() {}, println: print, print}
  }
  make(type, list) {
    const board = this
    if (type === 'Stepper') { let rpm = 1; return {setSpeed(n) { rpm = n }, step(n) { board.move = {from: board.now, steps: n, us: Math.abs(n) * 60e6 / list[0] / rpm, base: board.steps, turn: list[0]}; board.steps += n; return {us: board.move.us} }} }
    if (type === 'LiquidCrystal') {
      let row = 0, col = 0; const clear = () => { board.lcd = [' '.repeat(16), ' '.repeat(16)]; row = col = 0 }; clear()
      return {begin() { clear() }, clear() { clear(); return {us: 2000} }, setCursor(c, r) { col = c; row = Math.min(1, r) },
        print(s) { s = String(s); const old = board.lcd[row]; board.lcd[row] = (old.slice(0, col) + s + old.slice(col + s.length)).slice(0, 16); col += s.length; return {us: s.length * 60} }}
    }
    throw Error('The demonstration does not know the ' + type + ' library')
  }
  // Where the motor shaft is right now, in turns.
  get shaft() { const m = this.move; if (!m) return 0; const p = Math.min(1, (this.now - m.from) / m.us); return (m.base + m.steps * p) / m.turn }
}
root.Sketch = {Board, compile}
})(typeof window === 'undefined' ? globalThis : window)
