import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { writeFileSync, mkdirSync } from 'node:fs'
import { OfflineAudioContext } from 'node-web-audio-api'
import { art, ctx, canvas } from './draw'
import { Session } from '../src/session'
import { UI } from '../src/ui'
import { AudioEngine } from '../src/audio'
import { neutral } from '../src/content'
import { dt, type Cue } from '../src/world'
import { pilot } from './driver'

// Record deterministic runs of the game at its native logical resolution.
// Cuts use the simulation clock, and all actions come from the same playtester
// used in the regression suite. No AI video or external audio files.
const fps = 30,
  sampleRate = 48000
const ui = new UI(ctx, art),
  game = new Session()
const events: { at: number; cue: Cue }[] = []
let frame = 0
mkdirSync('dist', { recursive: true })
const ffmpeg = spawn(
  'ffmpeg',
  [
    '-hide_banner',
    '-loglevel',
    'error',
    '-y',
    '-f',
    'rawvideo',
    '-pix_fmt',
    'rgba',
    '-s',
    '1280x720',
    '-r',
    String(fps),
    '-i',
    '-',
    '-an',
    '-vcodec',
    'libx264',
    '-preset',
    'veryfast',
    '-threads',
    '4',
    '-crf',
    '17',
    '-pix_fmt',
    'yuv420p',
    '.tmp/footage.mp4',
  ],
  { stdio: ['pipe', 'inherit', 'inherit'] },
)
async function capture(length: number, draw: (n: number) => void, first = false, last = false) {
  const count = Math.round(length * fps)
  for (let n = 0; n < count; n++) {
    draw(n)
    const f = Math.min(1, n / (first ? 11 : 3), (count - n) / (last ? 18 : 4))
    if (f < 1) ui.rect(0, 0, 1280, 720, 'rgba(3,14,20,' + (1 - f) + ')')
    const pixels = canvas.data()
    if (!ffmpeg.stdin.write(pixels)) await once(ffmpeg.stdin, 'drain')
    frame++
  }
  console.log((frame / fps).toFixed(2) + ' s rendered')
}
function add(cue: Cue) {
  events.push({ at: frame / fps, cue })
}
function still() {
  game.clock += 1 / fps
  game.elapsed += 1 / fps
  ui.draw(game, neutral())
}
await capture(2.5, still, true)
game.begin(0)
for (const [i, duration] of [3.1, 1.9, 2.4, 2.3].entries()) {
  game.dialogue = i
  game.elapsed = 0
  add('talk')
  await capture(duration, still)
}
const actionStart = frame / fps
for (const [chapter, start, duration] of [
  [0, 0.5, 3.8],
  [1, 1.6, 4.2],
  [2, 0.45, 3.1],
  [3, 5.25, 3.4],
  [3, 65, 3.6],
  [4, 1.15, 4.6],
]) {
  game.begin(chapter, false)
  const ctrl = pilot(),
    w = game.world
  while (w.time < start && !w.done && !w.dead) {
    game.step(dt, ctrl(w))
    game.cues.length = 0
  }
  add('dash')
  await capture(duration, () => {
    let u = neutral()
    for (let j = 0; j < 120 / fps; j++) {
      if (w.dead || w.done) throw new Error('Clip extends beyond play')
      u = ctrl(w)
      game.step(dt, u)
      for (const cue of game.cues) add(cue)
      game.cues.length = 0
    }
    ui.draw(game, u)
  })
}
const titleAt = frame / fps
add('clear')
await capture(
  3.2,
  () => {
    ui.image('cover', 0, 0, 1280, 720)
    ui.vignette(0.33)
    ui.motes(frame / fps, 44)
    ui.image('logo', 57, 99, 516, 413)
    ui.rule(312, 564, 295)
    ui.text('TAKE BACK THE SUN', 312, 612, 27, '#ffe3a2', 'center', 'Barlow', 500, 5)
  },
  false,
  true,
)
ffmpeg.stdin.end()
const [code] = await once(ffmpeg, 'exit')
if (code !== 0) throw new Error('ffmpeg exited ' + code)
const total = frame / fps
const context = new OfflineAudioContext(2, Math.ceil(total * sampleRate), sampleRate)
const engine = new AudioEngine()
engine.setup(context as unknown as globalThis.OfflineAudioContext)
engine.fx.gain.value = 0.64
engine.music.gain.value = 0.97
engine.master.gain.setValueAtTime(0.68, total - 1.6)
engine.master.gain.linearRampToValueAtTime(0, total - 0.16)
for (const [start, end, track] of [
  [0, actionStart, -1],
  [actionStart, titleAt, 1],
  [titleAt, total, 5],
]) {
  engine.track = track
  engine.beat = 0
  for (let t = start; t < end; t += engine.schedule(t)) {}
}
for (const { cue, at } of events) engine.sound(cue, at)
const audio = await context.startRendering()
writeFileSync('.tmp/sound.f32', Buffer.from(audio.getChannelData(0).buffer))
const mux = spawn(
  'ffmpeg',
  [
    '-y',
    '-hide_banner',
    '-loglevel',
    'error',
    '-i',
    '.tmp/footage.mp4',
    '-f',
    'f32le',
    '-ar',
    String(sampleRate),
    '-ac',
    '1',
    '-i',
    '.tmp/sound.f32',
    '-c:v',
    'copy',
    '-af',
    'loudnorm=I=-16:TP=-1.5:LRA=10',
    '-c:a',
    'aac',
    '-b:a',
    '160k',
    '-ar',
    '48000',
    '-movflags',
    '+faststart',
    '-shortest',
    'dist/Sun-Heist.mp4',
  ],
  { stdio: 'inherit' },
)
const [status] = await once(mux, 'exit')
if (status !== 0) throw new Error('audio mux failed')
