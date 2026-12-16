import { clamp, mix, W, H, neutral, stages, type Input, type RecordEntry } from './content'
import { makeRoute, type Platform, type Enemy } from './routes'

export type Cue =
  | 'move'
  | 'select'
  | 'back'
  | 'coin'
  | 'heart'
  | 'seal'
  | 'jump'
  | 'air'
  | 'dash'
  | 'strike'
  | 'hit'
  | 'hurt'
  | 'charge'
  | 'cast'
  | 'shot'
  | 'boom'
  | 'clear'
  | 'flag'
  | 'loss'
  | 'talk'
type Particle = {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  max: number
  size: number
  color: string
  kind: 'spark' | 'dust' | 'ring' | 'trail'
}
type Bolt = {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  kind: 'sun' | 'tax' | 'wave' | 'rain'
  life: number
}
export const dt = 1 / 120
export const dashCD = 0.76
const abs = Math.abs
const near = (x: number, y: number, rx: number, ry: number) => abs(x) < rx && abs(y) < ry
function hero(x: number, y: number, hp: number) {
  return {
    x,
    y,
    hp,
    vx: 0,
    vy: 0,
    dir: 1,
    air: true,
    coyote: 0.12,
    buffer: 0,
    ground: null as Platform | null,
    inv: 0,
    stagger: 0,
    dash: 0,
    cool: 0,
    swing: 0,
    combo: 0,
    chain: 0,
    seq: 0,
    run: 0,
    land: 0,
    fallThrough: 0,
  }
}
function eagle() {
  return { x: 0, y: 356, hp: 18, wait: 2.2, age: 0, turn: 0, flash: 0, charge: 0, target: 0 }
}
function boss() {
  return {
    x: 956,
    y: 394,
    hp: 24,
    wait: 1.75,
    turn: 0,
    pattern: 0,
    warning: 0,
    stun: 0,
    wards: [] as { x: number; y: number }[],
    phase: 1,
    seq: -1,
    rain: [] as number[],
    casting: 0,
  }
}
export class World {
  route
  p
  maxHp
  foes: Enemy[]
  eagle = eagle()
  boss = boss()
  cam = 0
  lift = 0
  time = 0
  started = false
  done = false
  dead = false
  freeze = 0
  shake = 0
  flash = 0
  chase = -190
  checkpoint = -1
  coins = 0
  shield = false
  hits = 0
  kills = 0
  letters = 0
  seals = 0
  bestX = 0
  prev = neutral()
  bolts: Bolt[] = []
  particles: Particle[] = []
  cues: Cue[] = []
  toast = ''
  toastTime = 0
  owl = { x: 72, y: 396 }
  rng = 7301
  constructor(
    public level: number,
    public assist = false,
  ) {
    this.route = makeRoute(level)
    this.foes = this.route.foes
    this.maxHp = assist ? 8 : 5
    this.p = hero(0, 0, this.maxHp)
    this.respawn()
  }
  get flight() {
    return this.level === 3
  }
  get blockade() {
    return this.flight && this.cam >= this.route.length - W
  }
  get arena() {
    return this.level === 4
  }
  get total() {
    return this.route.items.filter((t) => t.kind === 'coin').length
  }
  get stats(): RecordEntry {
    return { time: this.time, hits: this.hits, coins: this.coins, letters: this.letters }
  }
  get missing() {
    return this.route.items.filter((i) => i.kind === 'seal' && !i.taken)
  }
  get goal() {
    return this.blockade
      ? 'Bring down the flying bank'
      : this.level === 2
        ? this.seals === 3
          ? 'Reach the east gate'
          : 'Break the wax seals   ' + this.seals + ' / 3'
        : stages[this.level].goal
  }
  get progress() {
    return this.arena
      ? 1 - this.boss.hp / 24
      : this.flight
        ? this.cam / (this.route.length - W)
        : this.p.x / (this.route.length - 165)
  }
  respawn() {
    const f = this.route.flags[this.checkpoint]
    const x = f?.x ?? (this.level === 1 ? 334 : 222)
    const y = f?.y ?? (this.flight ? 370 : this.route.tiles[0].y)
    this.p = hero(x, y, this.maxHp)
    if (!this.flight)
      this.p.ground =
        this.route.tiles.find((t) => t.kind === 'floor' && x >= t.x && x < t.x + t.w) ?? null
    this.owl = { x: x - 83, y: y - 135 }
    this.lift = 0
    this.cam = clamp(x - (this.flight ? 260 : 365), 0, this.route.length - W)
    this.chase = x - 357
    this.boss = boss()
    this.eagle = eagle()
    this.bolts = []
    this.particles = []
    this.shake = this.flash = this.freeze = 0
    this.toastTime = 0
    this.dead = this.started = false
    this.prev = neutral()
    if (this.hits > 0) {
      this.p.inv = 2
      if (this.arena) for (const item of this.route.items) if (item.kind === 'heart') item.taken = false
    }
  }
  pop(text: string, duration = 1.8) {
    this.toast = text
    this.toastTime = duration
  }
  random() {
    this.rng = (Math.imul(this.rng, 1664525) + 1013904223) >>> 0
    return this.rng / 4294967296
  }
  burst(x: number, y: number, color: string, n = 10, speed = 210, kind: Particle['kind'] = 'spark') {
    for (let i = 0; i < n; i++) {
      const a = this.random() * Math.PI * 2,
        v = (0.26 + this.random()) * speed,
        life = 0.18 + this.random() * 0.32
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 40,
        life,
        max: life,
        size: 3 + this.random() * 6,
        color,
        kind,
      })
    }
  }
  ring(x: number, y: number, size: number, color = '#ffdf77') {
    this.particles.push({ x, y, vx: 0, vy: 0, life: 0.32, max: 0.32, size, color, kind: 'ring' })
  }
  updateParticles(delta: number) {
    this.particles = this.particles.filter((q) => {
      q.life -= delta
      q.x += delta * q.vx
      q.y += delta * q.vy
      if (q.kind === 'spark') q.vy += delta * 440
      return q.life > 0
    })
  }
  impact(n: number) {
    this.shake = Math.max(n, this.shake)
    this.freeze = Math.max(this.freeze, n * 0.005)
  }
  tick(input: Input) {
    if (this.done || this.dead) return
    if (this.freeze > 0) {
      this.freeze -= dt
      return
    }
    if (!this.started) {
      if (!input.x && !input.y && !input.jump && !input.dash && !input.attack) return
      this.started = true
    }
    this.time += dt
    this.shake = Math.max(0, this.shake - dt * 33)
    this.flash = Math.max(0, this.flash - dt)
    this.toastTime -= dt
    this.updateParticles(dt)
    const p = this.p
    for (const k of [
      'dash',
      'cool',
      'stagger',
      'swing',
      'inv',
      'chain',
      'land',
      'fallThrough',
      'buffer',
      'coyote',
    ] as const)
      p[k] = Math.max(0, p[k] - dt)
    if (input.x && p.dash <= 0 && !this.flight && p.stagger <= 0) p.dir = Math.sign(input.x)
    if (input.dash && !this.prev.dash && p.cool <= 0 && p.stagger <= 0) {
      p.dash = 0.156
      p.cool = dashCD
      p.vy = 0
      p.seq++
      p.swing = 0
      this.cues.push('dash')
      this.ring(p.x, p.y - 48, 55, '#8efaff')
    }
    if (input.attack && p.swing <= 0 && p.dash <= 0 && p.stagger <= 0) {
      p.combo = p.chain > 0 ? (p.combo + 1) % 3 : 0
      p.swing = this.flight ? 0.165 : 0.29
      p.chain = 0.59
      p.seq++
      if (this.flight) {
        this.bolt(p.x + 58, p.y - 44, 1190, 0, 13, 'sun')
        this.cues.push('shot')
      } else this.cues.push('strike')
    }
    if (this.flight) this.fly(input)
    else this.move(input)
    if (p.dash > 0) this.burst(p.x - p.dir * 40, p.y - 39, '#9bfff8', 2, 90, 'trail')
    if (!this.flight) this.lift = mix(this.lift, clamp(237 - p.y, 0, 143), 0.113)
    this.prev = { ...input }
    this.bestX = Math.max(this.bestX, p.x)
    this.owl.x = mix(this.owl.x, p.x - p.dir * 82, 0.042)
    this.owl.y = mix(this.owl.y, p.y - (this.flight ? 67 : 134) + Math.cos(this.time * 5) * 13, 0.05)
    if (p.y > H + 122) {
      this.hurt(true)
      return
    }
    this.pickups()
    for (const e of this.foes)
      if (e.hp > 0 && e.x > this.cam - 280 && e.x < this.cam + W + 130) this.actEnemy(e)
    if (this.arena) this.actBoss()
    if (this.done) return
    this.projectiles()
    for (const h of this.route.hazards) {
      if (
        near(
          p.x - h.x - h.w / 2,
          p.y - (this.flight ? 44 : 23) - h.y,
          h.w / 2 + 12,
          this.flight ? 53 : 29,
        )
      )
        this.hurt()
    }
    if (this.level === 1) {
      this.chase = Math.max(
        this.chase + (this.assist ? 204 : 316) * dt,
        p.x - 378 + Math.sin(this.time * 1.52) * 44,
      )
      if (this.chase > p.x - 95) this.hurt(true)
    }
    if (!this.flight && !this.arena) {
      const wanted = p.x - (this.level === 1 ? 443 : 368) - Math.min(p.vx, 0) * 0.32
      this.cam = mix(this.cam, clamp(wanted, 0, this.route.length - W), 0.058)
      if (p.x > this.route.length - 205 && !this.dead) {
        if (this.level === 2 && this.seals < 3) {
          if (this.toastTime <= 0) this.pop('Gate sealed. Follow the red marker back.')
        } else if (p.y > 390) this.finish()
      }
    }
    if (this.blockade && !this.dead) this.actEagle()
  }
  private move(input: Input) {
    const p = this.p
    for (const t of this.route.tiles)
      if (t.kind === 'lift') {
        const before = t.y
        t.y = t.base + 58 * Math.sin(this.time * t.speed)
        if (p.ground === t) p.y += t.y - before
      }
    if (p.ground) {
      p.coyote = 0.105
      p.air = true
    }
    if (input.jump && !this.prev.jump) p.buffer = 0.125
    if (p.buffer > 0 && p.stagger <= 0 && p.dash <= 0) {
      if (input.y > 0.5 && p.ground && p.ground.kind !== 'floor') {
        p.fallThrough = 0.145
        p.ground = null
        p.buffer = p.coyote = 0
        p.y += 6
      } else if (p.coyote > 0 || p.air) {
        const first = p.coyote > 0
        p.vy = first ? -879 : -813
        p.buffer = 0
        p.coyote = 0
        p.ground = null
        if (!first) {
          p.air = false
          this.ring(p.x, p.y, 51)
        }
        this.cues.push(first ? 'jump' : 'air')
        this.burst(p.x, p.y, first ? '#fff5cd' : '#ffce38', 8, 115, 'dust')
      }
    }
    if (!input.jump && this.prev.jump && p.vy < -395) p.vy = -395
    if (p.dash > 0) {
      p.vx = p.dir * 1060
      p.vy = 0
    } else {
      if (p.stagger <= 0) {
        const target = input.x * 424
        const rate = p.ground ? 4190 : 2750
        p.vx += clamp(target - p.vx, -rate * dt, rate * dt)
        if (abs(p.vx) > 460) p.vx = 460 * Math.sign(p.vx)
      }
      p.vy = Math.min(1170, p.vy + 2190 * dt)
    }
    p.x = clamp(p.x + dt * p.vx, 34, this.route.length - 34)
    const old = p.y,
      was = p.ground
    p.y += dt * p.vy
    p.ground = null
    if (p.y < 98) {
      p.y = 98
      p.vy = Math.max(0, p.vy)
    }
    if (p.vy >= 0)
      for (const t of this.route.tiles) {
        if (
          p.x < t.x - 13 ||
          p.x > t.x + t.w + 13 ||
          old > t.y + 2 ||
          p.y < t.y ||
          (p.fallThrough > 0 && t.kind !== 'floor')
        )
          continue
        if (!was && p.vy > 310) {
          this.burst(p.x, p.y, '#ffecb9', 6, 113, 'dust')
          p.land = 0.095
        }
        p.ground = t
        p.y = t.y
        p.vy = 0
        p.air = true
      }
    if (p.ground) {
      p.run += (abs(p.vx) * dt) / 28
      if (abs(p.vx) > 300 && this.random() < 0.14)
        this.burst(p.x - p.dir * 19, p.y - 6, '#ffe9ba', 1, 44, 'dust')
    }
  }
  private fly(u: Input) {
    const p = this.p
    const c = this.blockade ? 0 : this.assist ? 260 : 335
    this.cam = Math.min(this.route.length - W, this.cam + c * dt)
    p.vx = mix(p.vx, u.x * 439, 0.09)
    p.vy = mix(p.vy, u.y * 440, 0.09)
    p.x = clamp(p.x + (c + (p.dash > 0 ? 1040 : p.vx)) * dt, this.cam + 65, this.cam + W - 95)
    if (this.blockade) p.x = Math.min(p.x, this.cam + 794)
    p.y = clamp(p.y + p.vy * dt, 144, 678)
    if (this.random() < 0.42) this.burst(p.x - 49, p.y - 39, '#fff7b0', 1, 65, 'trail')
  }
  private pickups() {
    const p = this.p
    for (let i = this.checkpoint + 1; i < this.route.flags.length; i++) {
      const f = this.route.flags[i]
      if (p.x >= f.x) {
        this.checkpoint = i
        this.pop('Checkpoint  ·  Receipt saved')
        this.cues.push('flag')
        this.ring(f.x, f.y - 102, 112)
      }
    }
    for (const t of this.route.items) {
      if (t.taken) continue
      const dx = t.x - p.x,
        dy = t.y - (p.y - 48)
      const seal = t.kind === 'seal'
      if (seal) {
        if (!near(dx, dy, 116, 100) || !(p.swing > 0 || p.dash > 0)) {
          if (near(dx, dy, 107, 94) && this.toastTime < 0) this.pop('Strike the wax seal', 1)
          continue
        }
      } else if (!near(dx, dy, this.flight ? 57 : 43, this.flight ? 57 : 67)) continue
      if (t.kind === 'heart' && p.hp === this.maxHp) continue
      t.taken = true
      if (t.kind === 'coin') {
        this.coins++
        this.cues.push('coin')
        if (this.coins % 30 === 0 && !this.shield) {
          this.shield = true
          this.pop('Pip’s shield  ·  Next hit covered')
          this.cues.push('flag')
          this.ring(this.owl.x, this.owl.y, 111, '#62fff3')
        }
      }
      if (t.kind === 'heart') {
        p.hp++
        this.cues.push('heart')
      }
      if (t.kind === 'letter') {
        this.letters |= 1 << t.id
        this.cues.push('seal')
        if (this.letters === 15) {
          p.hp = this.maxHp
          this.pop('FREE  ·  Full health restored')
        }
      }
      if (seal) {
        this.seals++
        this.cues.push('seal')
        this.impact(6)
        this.pop(['', 'Privacy waived', 'Soul unbundled', 'Deed annulled  ·  Gate open'][this.seals])
      }
      this.burst(t.x, t.y, seal ? '#ec453d' : '#ffe05c', t.kind === 'coin' ? 6 : 23)
      this.ring(t.x, t.y, t.kind === 'coin' ? 36 : 84)
    }
  }
  private actEnemy(e: Enemy) {
    const p = this.p,
      bird = e.kind === 'harpy',
      pig = e.kind === 'boar'
    e.stun -= dt
    e.wait -= dt
    if (e.stun <= 0) {
      const speed = bird ? 72 : pig ? 174 : 85
      if (e.max > e.min) {
        e.x += e.dir * speed * dt
        if (e.x < e.min || e.x > e.max) {
          e.dir *= -1
          e.x = clamp(e.x, e.min, e.max)
        }
      } else e.x -= 56 * dt
      if (bird) {
        e.y = e.base + Math.sin(this.time * 3 + e.id) * 42
        if (
          e.wait <= 0 &&
          abs(p.x - e.x) < (this.flight ? 670 : 795) &&
          (!this.flight || p.x + 155 < e.x)
        ) {
          this.aim(e.x, e.y - 40, 0, this.flight ? 293 : 270)
          e.wait = this.flight ? 3.5 : 2.2
        }
      }
    }
    const dx = e.x - p.x,
      dy = e.y - 44 - (p.y - 50)
    const stomp = !this.flight && p.vy > 70 && abs(dx) < 47 && dy > 48 && dy < 91
    const striking =
      !this.flight && p.swing > 0.035 && p.swing < 0.259 && dx * p.dir > -44 && near(dx, dy, 137, 97)
    if ((stomp || striking || (p.dash > 0 && near(dx, dy, 91, 82))) && (stomp || e.attack !== p.seq)) {
      e.attack = p.seq
      this.damage(e, p.dash > 0 || stomp ? 2 : 1)
      if (stomp) {
        p.vy = -644
        p.air = true
        p.ground = null
      }
    } else if (e.stun <= 0 && near(dx, dy, pig ? 59 : 45, 62)) this.hurt()
  }
  private damage(e: Enemy, amount: number) {
    e.hp -= amount
    e.stun = 0.38
    this.cues.push('hit')
    this.impact(this.flight ? 1 : 5)
    this.burst(e.x, e.y - 46, '#ffb534', 16, 252)
    this.ring(e.x, e.y - 45, 72)
    if (e.hp <= 0) {
      this.kills++
      this.burst(e.x, e.y - 46, '#ffefe5', 9, 210, 'dust')
    }
  }
  private bolt(x: number, y: number, vx: number, vy: number, r: number, kind: Bolt['kind']) {
    this.bolts.push({ x, y, vx, vy, r, kind, life: 5 })
  }
  private aim(x: number, y: number, angle: number, speed: number) {
    const a = Math.atan2(this.p.y - 48 - y, this.p.x - x) + angle
    this.bolt(x, y, Math.cos(a) * speed, Math.sin(a) * speed, 16, 'tax')
  }
  private projectiles() {
    const p = this.p
    this.bolts = this.bolts.filter((b) => {
      b.x += b.vx * dt
      b.y += b.vy * dt
      b.life -= dt
      if (b.life <= 0 || b.x < this.cam - 144 || b.x > this.cam + W + 140 || b.y > H + 16 || b.y < -110)
        return false
      if (b.kind === 'sun') {
        const bird = this.eagle
        if (this.blockade && bird.age > 0.4 && near(b.x - bird.x, b.y - bird.y, 83, 56)) {
          bird.hp--
          bird.flash = 0.102
          this.burst(b.x, b.y, '#ffa33e', 13, 190)
          this.ring(b.x, b.y, 48)
          this.cues.push('hit')
          if (bird.hp === 9) this.pop('“That’s our entire branch network!”')
          return false
        }
        for (const e of this.foes)
          if (e.hp > 0 && near(e.x - b.x, e.y - 45 - b.y, 60, 55)) {
            this.damage(e, 1)
            return false
          }
      } else {
        if (b.kind === 'tax' && this.flight) {
          const counter = this.bolts.find((a) => a.kind === 'sun' && near(b.x - a.x, b.y - a.y, 30, 30))
          if (counter) {
            this.burst(b.x, b.y, '#fff0ad', 5)
            return false
          }
        }
        if (
          b.kind === 'tax' &&
          !this.flight &&
          p.swing > 0 &&
          near(p.x - b.x, p.y - 49 - b.y, 114, 89)
        ) {
          this.burst(b.x, b.y, '#fff2a1')
          this.cues.push('hit')
          return false
        }
        if (near(p.x - b.x, p.y - 46 - b.y, 20 + b.r, (this.flight ? 20 : 35) + b.r)) {
          this.hurt()
          return false
        }
      }
      return true
    })
  }
  private actEagle() {
    const b = this.eagle
    if (b.hp <= 0) {
      this.finish()
      return
    }
    if (!b.age) {
      this.pop('A hostile branch of the bank! Aim for its heart.', 2.6)
      this.cues.push('charge')
    }
    b.age += dt
    b.wait -= dt
    b.flash -= dt
    b.x = this.cam + 993 + clamp(1 - b.age, 0, 1) * 390 + 38 * Math.sin(b.age * 1.76)
    if (b.charge > 0) {
      b.charge -= dt
      if (b.charge <= 0) {
        this.cues.push('cast')
        for (let j = -1; j <= 1; j++) {
          const a = b.target + j * 0.34,
            v = b.hp > 9 ? 285 : 354
          this.bolt(b.x - 94, b.y - 8, Math.cos(a) * v, Math.sin(a) * v, 20, 'tax')
        }
        b.turn++
        b.wait = b.hp > 9 ? 1.32 : 1.04
      }
    } else {
      b.y = mix(b.y, 370 + Math.sin(b.age * 1.46) * 151, 0.034)
      if (b.wait <= 0) {
        b.target = Math.atan2(this.p.y - 44 - b.y, this.p.x - b.x + 94)
        b.charge = 0.72
        this.cues.push('charge')
      }
    }
  }
  private actBoss() {
    const b = this.boss,
      p = this.p
    b.stun -= dt
    b.casting -= dt
    const dx = b.x - p.x,
      dy = b.y - p.y + 52
    const shield = b.wards.length > 0
    if (shield) {
      b.wards = b.wards.filter((ward) => {
        if (!near(ward.x - p.x, ward.y - p.y + 52, 111, 102) || !(p.swing > 0 || p.dash > 0)) return true
        this.cues.push('seal')
        this.burst(ward.x, ward.y, '#ff5531', 24, 320)
        this.ring(ward.x, ward.y, 124)
        this.impact(5)
        return false
      })
      if (!b.wards.length) {
        b.wait = 0.43
        b.warning = 0
        b.stun = 0.38
        this.pop('Liability shield revoked', 1.25)
        this.ring(b.x, b.y, 250, '#78fff0')
        this.cues.push('boom')
      }
    }
    if (
      !shield &&
      b.stun <= 0 &&
      b.seq !== p.seq &&
      near(dx, dy, 206, 173) &&
      ((p.swing > 0.028 && p.swing < 0.265 && dx * p.dir >= -88) || p.dash > 0)
    ) {
      b.seq = p.seq
      b.stun = 0.405
      b.hp = Math.max(24 - 8 * b.phase, b.hp - (p.dash > 0 || p.combo === 2 ? 2 : 1))
      this.impact(8)
      this.cues.push('hit')
      this.burst(b.x - Math.sign(dx) * 70, b.y, '#ffe897', 22, 327)
      this.ring(b.x, b.y, 142)
      if (b.hp <= 0) {
        b.hp = 0
        this.finish()
        return
      }
      if (b.hp === 24 - 8 * b.phase) {
        b.phase++
        b.wards = [
          { x: 286, y: 360 },
          { x: 994, y: 360 },
        ]
        if (b.phase === 3) b.wards.push({ x: 640, y: 543 })
        this.pop(b.phase === 2 ? '“I am a limited liability deity!”' : '“Get Legal on the line!”', 1.75)
        this.bolts = []
        b.wait = 0.7
        b.warning = 0
        b.casting = 0
        b.turn = b.phase === 2 ? 1 : 2
        this.cues.push('charge')
        this.ring(b.x, b.y, 214)
      }
    }
    if (b.warning > 0) {
      b.warning -= dt
      if (b.warning <= 0) {
        b.casting = 0.64
        if (b.pattern === 0) {
          for (let j = -2; j <= 2; j++) this.aim(b.x, b.y - 46, j * 0.34, b.phase === 1 ? 350 : 406)
          this.cues.push('cast')
        } else if (b.pattern === 1) {
          for (const d of [-1, 1]) this.bolt(b.x, 564, 550 * d, 0, 35, 'wave')
          this.cues.push('boom')
          this.impact(6)
        } else {
          for (const x of b.rain) this.bolt(x, -30, 0, 620, 31, 'rain')
          this.cues.push('cast')
        }
        b.wait = b.phase === 1 ? 1.45 : b.phase === 2 ? 1.13 : 0.94
        b.turn++
      }
    } else if ((b.wait -= dt) <= 0) {
      b.pattern = b.turn % 3
      b.warning = b.phase === 1 ? 1.05 : 0.91
      b.rain = Array.from({ length: 7 }, (_, i) => p.x + 228 * (i - 3)).filter((x) => x > 0 && x < W)

      this.cues.push('charge')
    }
    if (b.warning <= 0 && b.casting <= 0) {
      b.x = mix(b.x, b.wards.length ? 640 : [958, 322, 647, 340, 938, 661][b.turn % 6], 0.021)
      b.y = mix(
        b.y,
        b.wards.length ? 247 : [401, 373, 256][b.turn % 3] + Math.sin(this.time * 2.9) * 25,
        0.046,
      )
    }
  }
  private hurt(fatal = false) {
    const p = this.p
    if (this.dead || this.done || (!fatal && (p.inv > 0 || p.dash > 0))) return
    if (this.shield && !fatal) {
      this.shield = false
      p.inv = 1.35
      this.cues.push('air')
      this.burst(p.x, p.y - 60, '#66ffeb', 22, 249)
      this.ring(p.x, p.y - 60, 144, '#78efff')
      this.pop('Insurance claim approved', 1.25)
      return
    }
    p.hp = fatal ? 0 : p.hp - 1
    this.hits++
    this.flash = 0.25
    this.impact(7)
    this.burst(p.x, p.y - 53, '#ff5743')
    if (p.hp <= 0) {
      this.dead = true
      this.cues.push('loss')
      return
    }
    if (!this.flight) {
      p.vy = -314
      p.vx = -p.dir * 162
      p.ground = null
    }
    p.stagger = 0.18
    p.inv = this.assist ? 2.1 : 1.32
    this.cues.push('hurt')
  }
  private finish() {
    this.done = true
    this.cues.push('clear')
    this.bolts = []
    this.shake = 0
    this.flash = 0
    this.p.inv = 0
    if (this.arena || this.blockade) {
      const target = this.arena ? this.boss : this.eagle
      this.burst(target.x, target.y, '#ffb932', 75, 560)
      this.ring(target.x, target.y, 298)
      this.cues.push('boom')
    }
    this.burst(this.p.x, this.p.y - 80, '#ffd353', 48, 440)
    this.ring(this.p.x, this.p.y - 80, 163)
  }
}
