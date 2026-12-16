import { test } from 'node:test'
import assert from 'node:assert/strict'
import { OfflineAudioContext } from 'node-web-audio-api'
import { AudioEngine } from '../src/audio'
import type { Cue } from '../src/world'

test('seven scores and all effects render finite, audible samples', async () => {
  const rate = 22050
  const ctx = new OfflineAudioContext(1, rate * 16, rate)
  const engine = new AudioEngine()
  engine.setup(ctx as unknown as globalThis.OfflineAudioContext)
  for (let i = -1; i <= 5; i++) {
    engine.track = i
    engine.beat = 0
    let t = (i + 1) * 2
    while (t < (i + 2) * 2) t += engine.schedule(t)
  }
  const events: Cue[] = [
    'move',
    'select',
    'back',
    'coin',
    'heart',
    'seal',
    'jump',
    'air',
    'dash',
    'strike',
    'hit',
    'hurt',
    'charge',
    'cast',
    'shot',
    'boom',
    'clear',
    'flag',
    'loss',
    'talk',
  ]
  events.forEach((v, i) => engine.sound(v, 14 + 0.07 * i))
  const buf = await ctx.startRendering()
  const music = buf.getChannelData(0)
  for (let i = 0; i < 16; i++) {
    const samples = music.slice(rate * i, rate * (i + 1))
    assert.ok(samples.every(Number.isFinite))
    assert.ok(samples.some((x) => Math.abs(x) > 0.01))
    assert.ok(samples.every((x) => Math.abs(x) < 1))
  }
})
