import { W, H, clamp, neutral, type Input } from './content'
import type { Session } from './session'
import { buttons, type UI } from './ui'

type Point = { x: number; y: number }
const up = ['KeyW', 'ArrowUp'],
  down = ['KeyS', 'ArrowDown'],
  right = ['KeyD', 'ArrowRight'],
  left = ['KeyA', 'ArrowLeft']
const jump = ['Space', 'KeyK', 'KeyZ'],
  attack = ['KeyJ', 'KeyX'],
  dash = ['ShiftLeft', 'ShiftRight', 'KeyL', 'KeyC']
const back = ['Escape', 'KeyP'],
  enter = ['Enter', 'NumpadEnter']
const all = [
  ...up,
  ...down,
  ...left,
  ...right,
  ...jump,
  ...attack,
  ...dash,
  ...back,
  ...enter,
  'KeyF',
  'KeyM',
]
export class Controls {
  keys = new Set<string>()
  touches = new Map<number, Point>()
  previous = new Set<string>()
  private padInput = neutral()
  private waitForRelease = false
  private gamepadsAvailable = true
  private pointer: Point = { x: -99, y: -99 }
  private stickyJump = false
  private stickyDash = false
  constructor(
    private canvas: HTMLCanvasElement,
    private g: Session,
    private ui: UI,
    private unlock: () => void,
  ) {
    if (matchMedia('(pointer:coarse)').matches) g.device = 'touch'
    document.addEventListener('keydown', (e) => {
      if (e.altKey || e.metaKey || e.ctrlKey || !all.includes(e.code)) return
      e.preventDefault()
      if (e.repeat) return
      this.unlock()
      g.device = 'keys'
      canvas.style.cursor = 'none'
      const key = e.code
      if (key === 'KeyM') g.activate(90)
      else if (key === 'KeyF') g.activate(91)
      else if (back.includes(key)) g.back()
      else if (g.screen !== 'play') {
        if (up.includes(key) || left.includes(key)) g.nav(-1)
        else if (down.includes(key) || right.includes(key)) g.nav(1)
        else if (enter.includes(key) || jump.includes(key) || attack.includes(key)) g.activate()
      } else {
        this.keys.add(key)
        if (jump.includes(key) || up.includes(key)) this.stickyJump = true
        if (dash.includes(key)) this.stickyDash = true
      }
      this.fullscreen()
    })
    document.addEventListener('keyup', (e) => this.keys.delete(e.code))
    canvas.addEventListener('contextmenu', (e) => e.preventDefault())
    canvas.addEventListener('pointermove', (e) => {
      const p = this.pos(e)
      if (e.pointerType === 'touch') {
        if (this.touches.has(e.pointerId)) this.touches.set(e.pointerId, p)
        return
      }
      this.pointer = p
      const item = this.ui.at(p.x, p.y)
      ui.hover = item
      canvas.style.cursor = item >= 0 ? 'pointer' : g.screen === 'play' ? 'none' : 'default'
      if (item >= 0 && item < g.rows.length && g.screen !== 'brief') g.select(item)
    })
    canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return
      e.preventDefault()
      this.unlock()
      const touch = e.pointerType === 'touch'
      if (touch) g.device = 'touch'
      const p = this.pos(e),
        item = this.ui.at(p.x, p.y)
      if (g.screen === 'play' && item < 0) {
        if (!touch) return
        this.touches.set(e.pointerId, p)
        canvas.setPointerCapture(e.pointerId)
        const u = this.touchInput()
        if (u.jump) this.stickyJump = true
        if (u.dash) this.stickyDash = true
      } else if (item >= 0) {
        g.activate(item)
        this.fullscreen()
      }
    })
    const release = (e: PointerEvent) => this.touches.delete(e.pointerId)
    canvas.addEventListener('pointerup', release)
    canvas.addEventListener('pointercancel', release)
    canvas.addEventListener('lostpointercapture', release)
    window.addEventListener('blur', () => this.pause())
    window.addEventListener('gamepaddisconnected', () => {
      if (g.device === 'pad') this.pause()
    })
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.pause()
    })
    window.addEventListener('resize', () => {
      if (g.device === 'touch' && innerHeight > innerWidth) this.pause()
    })
  }
  pause() {
    if (this.g.screen === 'play') this.g.back()
    this.reset()
  }
  reset() {
    this.keys.clear()
    this.touches.clear()
    this.stickyJump = this.stickyDash = false
    this.canvas.style.cursor =
      this.g.screen === 'play'
        ? 'none'
        : this.ui.at(this.pointer.x, this.pointer.y) >= 0
          ? 'pointer'
          : 'default'
  }
  private fullscreen() {
    const g = this.g
    if (!g.fullscreen) return
    g.fullscreen = false
    if (!g.canFullscreen) return
    const req = document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen()
    req?.catch(() => {
      g.canFullscreen = false
    })
  }
  private pos(e: PointerEvent) {
    const b = this.canvas.getBoundingClientRect()
    return { x: ((e.clientX - b.left) * W) / b.width, y: ((e.clientY - b.top) * H) / b.height }
  }
  private touchInput() {
    const u = neutral()
    for (const p of this.touches.values()) {
      if (p.x < 457 && p.y > 270) {
        const axis = (v: number) => (Math.abs(v) < 17 ? 0 : clamp(v / 55, -1, 1))
        u.x = axis(p.x - 149)
        u.y = axis(p.y - 575)
      }
      for (const b of buttons) {
        if (this.g.world.flight && b.key === 'jump') continue
        const x = b.key === 'attack' && this.g.world.flight ? 1163 : b.x
        if (Math.hypot(p.x - x, p.y - b.y) < b.r + 21) u[b.key] = true
      }
    }
    return u
  }
  pollPad() {
    if (!this.gamepadsAvailable) return
    let pad: Gamepad | null | undefined
    try {
      pad = navigator.getGamepads?.()?.find(Boolean)
    } catch {
      this.gamepadsAvailable = false
      return
    }
    if (!pad) {
      this.padInput = neutral()
      this.previous.clear()
      return
    }
    const pressed = (i: number) => !!pad.buttons[i]?.pressed
    const axis = (v: number) => (Math.abs(v) > 0.23 ? Math.sign(v) * Math.min(1, Math.abs(v) * 1.3) : 0)
    const x = +pressed(15) - +pressed(14) || axis(pad.axes[0])
    const y = +pressed(13) - +pressed(12) || axis(pad.axes[1])
    const held = new Set<string>()
    if (x > 0.5 || y > 0.5) held.add('next')
    if (x < -0.5 || y < -0.5) held.add('prev')
    if (pressed(0)) held.add('accept')
    if (pressed(1)) held.add('back')
    if (pressed(9)) held.add('menu')
    if (pressed(2) || pressed(5)) held.add('action')
    const g = this.g,
      screen = g.screen
    for (const k of held)
      if (!this.previous.has(k)) {
        this.unlock()
        g.device = 'pad'
        if (k === 'menu' || (k === 'back' && g.screen !== 'play')) g.back()
        else if (g.screen !== 'play') {
          if (k === 'accept') g.activate()
          if (k === 'next' || k === 'prev') g.nav(k === 'next' ? 1 : -1)
        }
      }
    if (screen !== 'play' && g.screen === 'play') this.waitForRelease = true
    if (!pressed(0) && !pressed(1) && !pressed(9)) this.waitForRelease = false
    this.previous = held
    this.padInput = this.waitForRelease
      ? neutral()
      : { x, y, jump: pressed(0), attack: pressed(2), dash: pressed(1) || pressed(5) }
  }
  read(): Input {
    const has = (a: string[]) => a.some((k) => this.keys.has(k))
    const g = this.g
    const u =
      g.device === 'pad'
        ? { ...this.padInput }
        : g.device === 'touch'
          ? this.touchInput()
          : {
              x: +has(right) - +has(left),
              y: +has(down) - +has(up),
              jump: has(jump) || has(up),
              attack: has(attack),
              dash: has(dash),
            }
    u.jump ||= this.stickyJump
    u.dash ||= this.stickyDash
    return u
  }
  consumed() {
    this.stickyJump = this.stickyDash = false
  }
}
