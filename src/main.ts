import { assetNames, type Collection } from './paint'
import { W, H, readSave } from './content'
import { Session } from './session'
import { AudioEngine } from './audio'
import { UI } from './ui'
import { Controls } from './input'
import { dt } from './world'

declare const EMBEDDED: Record<string, string> | undefined
const src = (path: string) => (typeof EMBEDDED === 'undefined' ? './' + path : EMBEDDED[path])
const loading = document.getElementById('loading')!
const progress = document.querySelector('progress')!
const status = document.getElementById('status')!
const canvas = document.querySelector('canvas')!
const key = 'sun-heist.v1'

async function start() {
  const art: Partial<Collection> = {}
  progress.max = assetNames.length + 3
  await Promise.all([
    ...assetNames.map(async (k) => {
      const img = new Image()
      img.src = src('art/' + k + '.webp')
      await img.decode()
      art[k] = img
      progress.value++
    }),
    ...[
      ['Barlow', 'barlow-condensed'],
      ['Cinzel', 'cinzel'],
      ['Alegreya', 'alegreya'],
    ].map(async ([name, file]) => {
      const face = new FontFace(name, 'url(' + src('type/' + file + '.woff2') + ')')
      document.fonts.add(await face.load())
      progress.value++
    }),
  ])
  const c = canvas.getContext('2d', { alpha: false })!
  function resize() {
    const ratio = Math.max(1, Math.min(1.5, (canvas.clientWidth * devicePixelRatio) / W))
    canvas.width = Math.round(W * ratio)
    canvas.height = Math.round(H * ratio)
    c.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0)
  }
  resize()
  window.addEventListener('resize', resize)
  let saved = null,
    storage = true
  try {
    saved = localStorage.getItem(key)
  } catch {
    storage = false
  }
  const g = new Session(readSave(saved))
  g.storage = storage
  if (!saved && matchMedia('(prefers-reduced-motion: reduce)').matches) g.save.options.motion = false
  g.canFullscreen = !!document.fullscreenEnabled
  const audio = new AudioEngine(),
    ui = new UI(c, art as Collection)
  const controls = new Controls(canvas, g, ui, () => {
    try {
      audio.unlock()
    } catch {
      g.muted = true
    }
  })
  let then = performance.now(),
    screen = g.screen,
    lastLabel = ''
  function frame(now: number) {
    const elapsed = Math.max(0, (now - then) / 1000)
    then = now
    controls.pollPad()
    if (screen !== g.screen) {
      if (screen === 'play') controls.reset()
      screen = g.screen
    }
    const u = controls.read()
    if (g.accumulator + elapsed >= dt && g.world.freeze <= 0) controls.consumed()
    g.step(elapsed, u)
    if (g.dirty) {
      try {
        localStorage.setItem(key, JSON.stringify(g.save))
        g.storage = true
      } catch {
        g.storage = false
      }
      g.dirty = false
    }
    audio.update(g)
    ui.draw(g, u)
    const label =
      g.screen === 'brief'
        ? g.text.join('. ')
        : g.screen === 'play'
          ? g.stage.name + '. ' + g.world.goal
          : g.screen + '. ' + g.rows[g.choice]
    if (label !== lastLabel) {
      status.textContent = label
      lastLabel = label
    }
    requestAnimationFrame(frame)
  }
  frame(then)
  loading.hidden = true
}
start().catch((e) => {
  console.error(e)
  loading.textContent = 'Couldn’t load Sun Heist. Reopen the game to retry.'
})
