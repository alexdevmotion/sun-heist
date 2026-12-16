import { art, ctx, snap } from './draw'
import { UI } from '../src/ui'
import { Session, type Screen } from '../src/session'
import { neutral } from '../src/content'

const g = new Session(),
  ui = new UI(ctx, art)
g.clock = 1.6
g.canFullscreen = true
for (const screen of [
  'title',
  'chapters',
  'options',
  'brief',
  'pause',
  'play',
  'won',
  'failed',
  'ending',
  'credits',
] as Screen[]) {
  g.show(screen)
  g.elapsed = 1.45
  ui.draw(g, neutral())
  snap(screen)
}
for (let i = 0; i < 5; i++) {
  g.begin(i)
  g.elapsed = 1.4
  ui.draw(g, neutral())
  snap('brief-' + i)
  g.show('play')
  ui.draw(g, neutral())
  snap('stage-' + g.stage.id)
}

// Generate repository stills from the actual game, including intermediate action.
const { default: sharp } = await import('sharp')
const { pilot } = await import('./driver')
const { dt } = await import('../src/world')
const { canvas } = await import('./draw')
const { mkdirSync } = await import('node:fs')
mkdirSync('docs/stills', { recursive: true })
await sharp('.tmp/title.png').webp({ quality: 91 }).toFile('docs/stills/title.webp')
for (const [chapter, seconds] of [
  [0, 2.95],
  [1, 3.21],
  [2, 2.34],
  [3, 66.1],
  [4, 1.94],
]) {
  g.begin(chapter, false)
  const controller = pilot()
  let u = neutral()
  while (g.world.time < seconds && !g.world.dead && !g.world.done) {
    u = controller(g.world)
    g.step(dt, u)
  }
  ui.draw(g, u)
  await sharp(canvas.toBuffer('image/png'))
    .webp({ quality: 88 })
    .toFile('docs/stills/' + g.stage.id + '.webp')
}
