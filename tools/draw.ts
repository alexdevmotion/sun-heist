import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas'
import { mkdirSync, writeFileSync } from 'node:fs'
import { assetNames, type Collection } from '../src/paint'
import { Scene } from '../src/scene'
import { World } from '../src/world'
import { stages } from '../src/content'

mkdirSync('.tmp', { recursive: true })
for (const [family, file] of [
  ['Cinzel', 'cinzel'],
  ['Alegreya', 'alegreya'],
  ['Barlow', 'barlow-condensed'],
]) {
  GlobalFonts.registerFromPath('public/type/' + file + '.woff2', family)
}
export const art = Object.fromEntries(
  await Promise.all(assetNames.map(async (k) => [k, await loadImage('public/art/' + k + '.webp')])),
) as Collection
export const canvas = createCanvas(1280, 720)
export const ctx = canvas.getContext('2d') as unknown as CanvasRenderingContext2D
export const snap = (name: string) =>
  writeFileSync('.tmp/' + name + '.png', canvas.toBuffer('image/png'))
const scene = new Scene(ctx, art)
if (process.argv[1].endsWith('draw.ts'))
  for (let i = 0; i < 5; i++) {
    const w = new World(i)
    scene.world(w, 1, true, 'keys')
    snap('stage-' + stages[i].id)
  }
