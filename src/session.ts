import { fresh, record, stages, type Options, type Input, type Save } from './content'
import { World, dt, type Cue } from './world'
import type { Device } from './scene'

export type Screen =
  'title' | 'chapters' | 'options' | 'brief' | 'play' | 'pause' | 'failed' | 'won' | 'ending' | 'credits'
export const options: [keyof Options, string, string][] = [
  ['music', 'Music', 'Plucked strings, flutes and percussion'],
  ['fx', 'Sound effects', 'Impacts, coins and menu chimes'],
  ['motion', 'Extra motion', 'Camera shake, drifting leaves and screen flashes'],
  ['dialogue', 'Dialogue', 'Show the story before each chapter'],
  ['assist', 'Extra help', 'Eight hearts, slower chase and flight. Applies on chapter start.'],
]
export class Session {
  screen: Screen = 'title'
  parent: Screen = 'title'
  choice = 0
  device: Device = 'keys'
  level = 0
  dialogue = 0
  clock = 0
  elapsed = 0
  accumulator = 0
  world = new World(0)
  cues: Cue[] = []
  dirty = false
  fullscreen = false
  canFullscreen = false
  muted = false
  storage = true
  constructor(public save: Save = fresh()) {}
  get stage() {
    return stages[this.level]
  }
  get unlocked() {
    const i = this.save.best.findIndex((x) => !x)
    return i < 0 ? 4 : i
  }
  get complete() {
    return !!this.save.best[4]
  }
  get resume() {
    return !this.complete && this.unlocked > 0
  }
  get text() {
    return this.stage.briefing[this.dialogue] ?? this.stage.briefing[0]
  }
  get rows(): string[] {
    switch (this.screen) {
      case 'title':
        return [
          this.resume ? 'Continue' : this.complete ? 'Play again' : 'Begin heist',
          'Chapters',
          'Options',
        ]
      case 'chapters':
        return [...stages.map((s) => s.name), 'Back']
      case 'pause':
        return ['Resume', 'Options', 'Restart chapter', 'Title screen']
      case 'options':
        return [...options.map((o) => o[1]), 'Back']
      case 'brief':
        return ['Next', 'Skip']
      case 'failed':
        return [
          this.world.checkpoint < 0 ? 'Try again' : 'From checkpoint',
          'Restart chapter',
          'Title screen',
        ]
      case 'won':
        return [this.level === 4 ? 'See the dawn' : 'Next chapter', 'Replay', 'Chapters']
      case 'ending':
        return ['Credits', 'Title screen']
      case 'credits':
        return ['Title screen']
      default:
        return []
    }
  }
  show(screen: Screen, choice = 0) {
    this.screen = screen
    this.choice = choice
    this.elapsed = 0
    this.accumulator = 0
  }
  get track() {
    if (
      this.screen === 'title' ||
      this.screen === 'chapters' ||
      (this.screen === 'options' && this.parent === 'title')
    )
      return -1
    if (this.screen === 'credits' || this.screen === 'ending' || this.screen === 'won') return 5
    return this.level
  }
  step(seconds: number, input: Input) {
    const delta = Math.min(0.09, seconds)
    this.elapsed += delta
    this.clock += delta
    if (this.screen === 'won' && this.elapsed < 1.2) this.world.updateParticles(delta * 0.48)
    if (this.screen !== 'play') return
    this.accumulator += delta
    const w = this.world
    while (this.accumulator >= dt && !w.dead && !w.done) {
      w.tick(input)
      this.accumulator -= dt
    }
    this.cues.push(...w.cues)
    w.cues.length = 0
    if (w.dead) this.show('failed')
    if (w.done) {
      record(this.save, this.level, w.stats)
      this.dirty = true
      this.show('won')
    }
  }
  begin(i: number, story = true) {
    this.level = i
    this.dialogue = 0
    this.world = new World(i, this.save.options.assist)
    this.show(story && this.save.options.dialogue ? 'brief' : 'play')
  }
  select(n: number) {
    if (n < 0 || n === this.choice) return
    if (this.screen === 'chapters' && n > this.unlocked && n !== 5) return
    this.choice = n
    this.cues.push('move')
  }
  nav(dir: number) {
    if (this.screen === 'play' || this.screen === 'brief') return
    let i = this.choice
    do {
      i = (i + dir + this.rows.length) % this.rows.length
    } while (this.screen === 'chapters' && i > this.unlocked && i !== 5)
    this.select(i)
  }
  back() {
    switch (this.screen) {
      case 'play':
        this.show('pause')
        break
      case 'pause':
        this.show('play')
        break
      case 'brief':
        this.show('play')
        break
      case 'options':
        this.show(this.parent, this.parent === 'pause' ? 1 : 2)
        break
      case 'chapters':
        this.show('title', 1)
        break
      case 'won':
        if (this.level === 4) this.show('ending')
        else this.show('chapters', this.level)
        break
      case 'title':
        return
      default:
        this.show('title')
    }
    this.cues.push('back')
  }
  activate(n = this.choice) {
    if (n === 90) {
      this.muted = !this.muted
      this.cues.push('select')
      return
    }
    if (n === 91) {
      this.fullscreen = true
      return
    }
    if (n === 92) {
      this.back()
      return
    }
    if (n < 0 || n >= this.rows.length) return
    if (
      (this.screen === 'failed' && this.elapsed < 0.38) ||
      (this.screen === 'won' && this.elapsed < 0.84)
    )
      return
    this.cues.push('select')
    switch (this.screen) {
      case 'title':
        if (n === 0) this.begin(this.resume ? this.unlocked : 0)
        if (n === 1) this.show('chapters', this.unlocked)
        if (n === 2) {
          this.parent = 'title'
          this.show('options')
        }
        break
      case 'chapters':
        if (n === 5) this.back()
        else if (n <= this.unlocked) this.begin(n)
        break
      case 'brief':
        if (n === 1 || this.dialogue + 1 === this.stage.briefing.length) this.show('play')
        else {
          this.dialogue++
          this.elapsed = 0
          this.cues.pop()
          this.cues.push('talk')
        }
        break
      case 'pause':
        if (n === 0) this.show('play')
        if (n === 1) {
          this.parent = 'pause'
          this.show('options')
        }
        if (n === 2) this.begin(this.level, false)
        if (n === 3) this.show('title')
        break
      case 'options':
        if (n === options.length) {
          this.back()
          break
        }
        {
          const key = options[n][0]
          this.save.options[key] = !this.save.options[key]
          this.dirty = true
        }
        break
      case 'failed':
        if (n === 0) {
          this.world.respawn()
          this.show('play')
        }
        if (n === 1) this.begin(this.level, false)
        if (n === 2) this.show('title')
        break
      case 'won':
        if (n === 0) {
          if (this.level === 4) this.show('ending')
          else this.begin(this.level + 1)
        }
        if (n === 1) this.begin(this.level, false)
        if (n === 2) this.show('chapters', this.level)
        break
      case 'ending':
        this.show(n === 0 ? 'credits' : 'title')
        break
      case 'credits':
        this.show('title')
    }
  }
}
