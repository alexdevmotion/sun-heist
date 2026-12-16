import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import assert from 'node:assert/strict'
import { GlobalFonts, createCanvas, loadImage } from '@napi-rs/canvas'

// Exercise the actual packed entry point with no network or asset paths.
// The hosts below only implement the DOM surfaces the game consumes.
const html = readFileSync('dist/Sun-Heist.html', 'utf8')
const script = html.match(/<script>([\s\S]+?)<\/script>/)[1]
const listeners = {}
const addEventListener = (name, fn) => (listeners[name] ??= []).push(fn)
const fire = (name, event = {}) => listeners[name].forEach((fn) => fn(event))
const surface = createCanvas(1280, 720)
const canvas = {
  getContext: () => surface.getContext('2d'),
  style: {},
  clientWidth: 1280,
  addEventListener,
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }),
  setPointerCapture() {},
}
const status = {},
  loading = {},
  progress = { value: 0 }
const document = {
  addEventListener,
  hidden: false,
  querySelector: (name) => (name === 'canvas' ? canvas : progress),
  getElementById: (name) => (name === 'status' ? status : loading),
  fonts: { add: () => {} },
}
let frame
const data = new Map()
const sandbox = {
  document,
  window: { addEventListener },
  navigator: {},
  performance: { now: () => 0 },
  console,
  matchMedia: () => ({ matches: false }),
  devicePixelRatio: 1,
  localStorage: { getItem: (k) => data.get(k), setItem: (k, v) => data.set(k, v) },
  requestAnimationFrame: (fn) => {
    frame = fn
  },
  Image: class {
    async decode() {
      assert.match(this.src, /^data:image\/webp;base64,/)
      return loadImage(Buffer.from(this.src.split(',')[1], 'base64'))
    }
  },
  FontFace: class {
    constructor(name, src) {
      this.name = name
      this.src = src
    }
    async load() {
      const bytes = Buffer.from(this.src.split(',')[1].slice(0, -1), 'base64')
      assert.ok(GlobalFonts.register(bytes, this.name))
      return this
    }
  },
}
const cached = new Map()
const context = canvas.getContext()
const draw = context.drawImage.bind(context)
context.drawImage = (img, ...args) => draw(cached.get(img), ...args)
const original = sandbox.Image.prototype.decode
sandbox.Image.prototype.decode = async function () {
  cached.set(this, await original.call(this))
}
runInNewContext(script, sandbox)
for (let i = 0; i < 200 && !frame; i++) await new Promise((r) => setTimeout(r, 25))
assert.ok(loading.hidden, loading.textContent)
assert.equal(cached.size, 17)
assert.equal(progress.value, 20)
let ms = 0
const step = (count = 1) => {
  while (count--) frame((ms += 1000 / 60))
}
const key = (code) => {
  fire('keydown', { code, preventDefault() {} })
  step()
  fire('keyup', { code })
}
const tap = (x, y) => {
  const event = {
    pointerId: 1,
    pointerType: 'touch',
    clientX: x,
    clientY: y,
    button: 0,
    preventDefault() {},
  }
  fire('pointerdown', event)
  step()
  fire('pointerup', event)
}
assert.match(status.textContent, /Begin heist/)
key('Enter')
assert.match(status.textContent, /Kora/)
key('Escape')
assert.match(status.textContent, /invoice/)
fire('keydown', { code: 'KeyD', preventDefault() {} })
step(15)
key('Space')
step(15)
key('Space')
step(12)
fire('blur')
step()
assert.match(status.textContent, /Resume/)
key('ArrowDown')
key('Enter')
assert.match(status.textContent, /Music/)
key('Enter')
assert.equal(JSON.parse(data.get('sun-heist.v1')).options.music, false)
key('Escape')
key('Escape')
assert.match(status.textContent, /invoice/)
tap(1233, 48)
tap(640, 510)
tap(313, 502)
assert.match(status.textContent, /chapters/)
tap(154, 320)
tap(1172, 57)
assert.match(status.textContent, /invoice/)
tap(1163, 586)
step(7)
fire('blur')
step()
tap(640, 510)
const pad = { axes: [0, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false })) }
sandbox.navigator.getGamepads = () => [pad]
function press(i) {
  pad.buttons[i].pressed = true
  step()
  pad.buttons[i].pressed = false
  step()
}
press(13)
assert.match(status.textContent, /Chapters/)
press(0)
assert.match(status.textContent, /chapters/)
press(1)
press(12)
press(0)
assert.match(status.textContent, /Kora/)
press(1)
assert.match(status.textContent, /invoice/)
press(9)
assert.match(status.textContent, /Resume/)
sandbox.navigator.getGamepads = () => {
  throw new Error('unavailable')
}
step()
key('Escape')
assert.match(status.textContent, /invoice/)
console.log(
  'Packed game passed startup, font and sprite decoding, keyboard, touch, simulated gamepad, pause, options and save checks.',
)
