import { W, H, clamp, stages } from './content'
import { Paint, gold, bone, ink, aqua, red, display, font, heroAnchor, moveAnchor } from './paint'
import { World, dashCD } from './world'

const bgWidth = 1660
const mod = (n: number, d: number) => ((n % d) + d) % d
const sin = Math.sin
const abs = Math.abs
export type Device = 'keys' | 'touch' | 'pad'

export class Scene extends Paint {
  world(s: World, clock: number, motion: boolean, device: Device, hud = true) {
    const { c } = this,
      { cam, level } = s
    const t = motion ? clock : 0,
      j = motion ? s.shake : 0
    c.save()
    c.translate(j * sin(t * 467), j * sin(t * 172))
    const shift = level === 4 ? 0.5 : cam / (s.route.length - W)
    this.image(stages[level].id, -(bgWidth - W) * shift - 6, -37, bgWidth + 12, 830)
    if (level === 0 || level === 3) this.birds(t, cam, level === 3)
    if (level === 0) {
      for (let i = 0; i < 42; i++) {
        const x = mod(i * 66 - cam * 0.29, W)
        this.rect(x, 558 + (i % 11) * 14, 8 + 14 * (1 + sin(i + t * 2)), 1.6, '#ffe99b77')
      }
    }
    if (level === 3) this.wind(t, cam)
    this.rect(
      -10,
      68,
      W + 20,
      H,
      this.grad(0, 200, 0, H, '#03172900', level === 3 ? '#1d45711a' : '#0a1a323d', '#040d2072'),
    )
    if (level < 3) this.parallax(s)
    this.vignette(0.28)
    if (motion) this.motes(t, 29, level === 3 ? 4 : 0.75, cam)
    c.save()
    c.translate(-Math.floor(cam), Math.round(s.lift))
    this.land(s, t)
    for (const e of s.foes) {
      if (e.x < cam - 100 || e.x > cam + W + 100 || e.hp <= 0) continue
      const bird = e.kind === 'harpy',
        pig = e.kind === 'boar'
      const i = bird ? 2 : pig ? 6 : 4,
        frame = Math.floor(clock * (bird ? 6 : 8)) % 2
      c.save()
      if (e.stun > 0) c.globalAlpha = 0.6
      if (!bird) this.ellipse(e.x, e.y, 44, 7, '#1a0e20aa')
      if (bird) this.glow(e.x, e.y - 42, 81, '#7c164085')
      this.sprite(
        'sprites',
        i + frame,
        e.x,
        e.y - (bird ? 0 : 3 * frame),
        bird ? 96 : pig ? 83 : 94,
        bird ? (s.p.x > e.x ? -1 : 1) : -e.dir,
        0.5,
        1,
        bird ? 107 : pig ? 115 : 83,
      )
      if (pig && e.hp === 1) this.star(e.x, e.y - 90, 9)
      c.restore()
    }
    if (s.flight)
      for (let i = 0; i < 6; i++)
        this.sprite(
          'details',
          i % 2 ? 0 : 2,
          mod(i * 472 - cam * 0.72, 2832) - 390,
          837 + sin(i * 4) * 51,
          261,
        )
    if (level === 1) {
      const x = s.chase
      const floor = s.route.tiles
      const floorIndex = Math.max(
        0,
        floor.findLastIndex((z) => z.x < x + 76),
      )
      const ground = floor[floorIndex],
        next = floor[floorIndex + 1]
      const q = next
        ? clamp((x - ground.x - ground.w + 76) / (next.x - ground.x - ground.w + 152), 0, 1)
        : 0
      const y =
        ground.y + (next ? next.y - ground.y : 0) * q - sin(q * Math.PI) * 99 + sin(clock * 26) * 7
      this.glow(x, y - 98, 224, '#ff401788')
      this.sprite('sprites', 6 + (Math.floor(clock * 10) % 2), x, y, 205, -1)
      if (s.started && motion) {
        for (let i = 0; i < 13; i++)
          this.ellipse(
            x - 110 - ((i * 44 + clock * 435) % 240),
            y - 23 - (i % 5) * 15,
            38,
            27,
            '#f9d59755',
          )
      }
    }
    if (s.arena && s.boss.hp > 0) this.drawBoss(s, clock)
    if (s.blockade && s.eagle.hp > 0) this.drawEagle(s, clock)
    this.treasure(s, t)
    this.glow(s.p.x, s.p.y - 61, 102, '#fff0b752')
    this.hero(s, clock)
    this.particles(s)
    for (const b of s.bolts) {
      const x = b.x,
        y = b.y,
        r = b.r,
        friendly = b.kind === 'sun',
        col = friendly ? '#ffbf18' : '#e61544'
      this.glow(x, y, r * 3.1, col + 'ca')
      c.save()
      c.translate(x, y)
      c.rotate(Math.atan2(b.vy, b.vx))
      this.poly([-r * 3, 0, 0, r, 0, -r], col)
      this.dot(0, 0, r, col, ink, 2.4)
      this.dot(0, 0, r * 0.72, bone)
      this.star(0, 0, r * 0.57, col)
      c.restore()
    }
    c.restore()
    if (level < 2 && motion) {
      for (let i = 0; i < 4; i++) {
        const x = mod(510 + i * 913 - cam * 1.25, 3652) - 240
        if (x > W + 300) continue
        this.sprite('scenery', i % 2 ? 2 : 1, x, 933 + (i % 2) * 45, i % 2 ? 353 : 266)
      }
    }
    c.restore()
    if (s.flash > 0 && motion) {
      const g = c.createRadialGradient(640, 350, 240, 640, 350, 730)
      g.addColorStop(0, '#ff160000')
      g.addColorStop(1, '#ff2510ba')
      c.save()
      c.globalAlpha = s.flash * 3
      this.rect(0, 0, W, H, g)
      c.restore()
    }
    if (hud) this.hud(s, device, t)
  }
  private birds(t: number, cam: number, flight: boolean) {
    const c = this.c
    for (let i = 0; i < 9; i++) {
      const x = mod(483 + i * 57 + t * 41 - cam * 0.17, 1720) - 110,
        y = 117 + sin(i * 3.3 + t * 0.42) * 32 + 18 * Math.cos(i)
      const wing = (4 + 2 * sin(i)) * sin(i + t * 6)
      c.beginPath()
      c.moveTo(x - 9, y - wing)
      c.quadraticCurveTo(x - 3, y - wing - 1, x, y + 1)
      c.quadraticCurveTo(x + 2, y - wing - 1, x + 8, y - wing)
      c.lineWidth = 1.6
      c.strokeStyle = flight ? '#135268' : '#16303c'
      c.stroke()
    }
  }
  private wind(t: number, cam: number) {
    const c = this.c
    for (let i = 0; i < 21; i++) {
      const x = mod(331 * i - cam * (i % 2 ? 0.45 : 1.54) - t * 131, 1640) - 190,
        y = 32 + mod(i * 197, 661)
      this.poly([x - 98, y + 1, x, y - 1, x + 79, y], i % 2 ? '#ffffff90' : '#fffffe50')
    }
    for (let i = 0; i < 5; i++) {
      const x = mod(i * 686 - cam * 0.28 + 550, 3430) - 340
      this.sprite('details', i % 2 === 0 ? 1 : 0, x, 454 + 137 * sin(i * 7), 161 + 30 * sin(i))
    }
    c.save()
    c.globalAlpha = 0.26
    for (let i = 0; i < 8; i++) {
      const x = mod(i * 345 - cam * 0.39, 2760) - 318
      this.glow(x, 465 + sin(i * 2) * 155, 178, '#ffffffaa')
    }
    c.restore()
  }
  private parallax(s: World) {
    const c = this.c
    // Far colonnade rolls behind the walkable layer.
    c.save()
    c.globalAlpha = s.level === 2 ? 0.13 : 0.16
    for (let i = 0; i < 6; i++) {
      const x = mod(367 * i - s.cam * 0.47 + 190, 2202) - 360
      const h = 159 + 104 * (sin(i * 70) + 1)
      this.sprite('scenery', s.level === 2 ? 0 : i % 3, x, 737, h)
    }
    c.restore()
  }
  private land(s: World, t: number) {
    const { cam, level, route } = s,
      c = this.c
    const on = (x: number, r = 310) => x > cam - r && x < cam + W + r
    for (const d of route.decor)
      if (on(d.x)) {
        if (d.index === 5 || d.index === 6) this.glow(d.x, d.y - d.h * 0.59, d.h * 0.85, '#ffb22b8c')
        if (level === 2 && d.index === 0) this.sprite('details', 7, d.x + 48, d.y + 3, 285)
        else this.sprite('scenery', d.index, d.x, d.y + 3, d.h)
        if (d.index === 5) {
          this.glow(d.x, d.y - 102, 89, s.level === 2 && s.seals !== 3 ? '#f00b2cb4' : '#ffc94caf')
          this.sun(
            d.x,
            d.y - 128,
            32 + sin(t * 3) * 3,
            s.level === 2 && s.seals !== 3 ? '#fe594c' : gold,
          )
        }
      }
    for (const f of route.flags) {
      if (!on(f.x) || s.flight) continue
      const active = s.checkpoint >= route.flags.indexOf(f)
      this.sprite('scenery', 6, f.x, f.y, 134)
      this.glow(f.x, f.y - 109, 107, active ? '#51ffeccc' : '#ffb1278c')
      this.diamond(f.x, f.y - 157, 17, ink)
      this.diamond(f.x, f.y - 157, 12, active ? aqua : gold)
      if (active) this.star(f.x, f.y - 157, 8)
    }
    for (const l of route.tiles) {
      if (l.x + l.w < cam - 60 || l.x > cam + W + 60) continue
      if (l.kind === 'floor') {
        this.rect(l.x + 2, l.y + 15, l.w - 4, H - l.y, '#101524')
        const dark = level >= 2
        // Repeat sections of the foundation vertically below its ornamental rim.
        const ht = dark ? 124 : 153
        for (let y = l.y + ht - 6; y < 740; y += 71) {
          c.drawImage(
            this.art.ground,
            60,
            dark ? 618 : 177,
            2050,
            dark ? 76 : 78,
            l.x + 8,
            y,
            l.w - 16,
            77,
          )
        }
        this.sprite('ground', dark ? 2 : 0, l.x - 2, l.y - 2, ht, 1, 0, 0, l.w + 4)
        this.rect(
          l.x + 3,
          l.y + 38,
          l.w - 6,
          Math.max(1, H - l.y - 32),
          this.grad(0, l.y + 37, 0, H, '#03142100', '#05101d98'),
        )
        this.line(l.x + 9, l.y + 2, l.x + l.w - 9, l.y + 2, '#ffeca4', 2)
      } else {
        if (l.kind === 'lift') {
          for (let j = 0; j < 7; j++) this.diamond(l.x + l.w / 2, l.base - 65 + j * 22, 4, '#a4ffe8ad')
          this.glow(l.x + l.w / 2, l.y + 9, 74, '#39fff990')
        }
        // Keep both wings and the sun medallion proportionate on short ledges.
        const img = this.art.ground,
          w = l.w
        c.drawImage(img, 36, 336, 318, 122, l.x, l.y, 52, 37)
        c.drawImage(img, 353, 336, 395, 102, l.x + 51, l.y, w / 2 - 76, 32)
        c.drawImage(img, 948, 336, 278, 145, l.x + w / 2 - 26, l.y, 52, 44)
        c.drawImage(img, 1430, 336, 380, 102, l.x + w / 2 + 25, l.y, w / 2 - 76, 32)
        c.drawImage(img, 1811, 336, 325, 122, l.x + w - 52, l.y, 52, 37)
      }
    }
    for (const h of route.hazards)
      if (on(h.x)) {
        if (s.flight) {
          c.save()
          c.translate(h.x + h.w / 2, h.y)
          c.rotate(t * 1.47)
          this.glow(0, 0, 84, '#ee2810ae')

          this.sprite('details', 4, 0, 0, 112, 1, 0.5, 0.5)
          c.restore()
        } else {
          this.glow(h.x + h.w / 2, h.y - 8, h.w * 0.8, '#ff220086')
          this.sprite('details', 5, h.x, h.y + 10, 64, 1, 0, 1, h.w)
        }
      }
  }
  private treasure(s: World, t: number) {
    for (const it of s.route.items) {
      if (it.taken || it.x < s.cam - 55 || it.x > s.cam + W + 55) continue
      const x = it.x,
        y = it.y + 5 * sin(t * 3 + x / 93),
        phase = t * 3 + x * 0.01
      if (it.kind === 'coin') {
        this.glow(x, y, 36, '#ffbf18ce')
        this.sprite('sprites', 10, x, y, 40, 1, 0.5, 0.5, 34 * (0.78 + 0.22 * sin(phase)))
        if (sin(phase) > 0.68) this.star(x - 7, y - 10, 6)
      } else if (it.kind === 'letter') {
        this.glow(x, y, 67, '#fff181cc')
        this.diamond(x, y, 38, ink, 34)
        this.diamond(x, y, 35, gold, 31)
        this.diamond(x, y, 32, '#17373b', 28)
        this.text('FREE'[it.id], x, y + 1, 36, bone, 'center', display)
        this.star(x + 22, y - 12, 7)
      } else if (it.kind === 'heart') {
        this.glow(x, y, 43, '#ff653fb0')
        this.sprite('sprites', 11, x, y, 49, 1, 0.5, 0.5)
      } else {
        this.glow(x, y, 80, '#fb2655cc')
        for (const d of [-1, 1])
          this.poly([x, y, x + 29 * d, y + 51, x + 10 * d, y + 44, x, y + 59], red, ink, 2)
        this.dot(x, y, 41, '#8e1623', ink, 3)
        this.dot(x, y, 35, '#d72d21', '#fe9975', 2)
        this.sun(x, y, 29, bone, '#a11226')
      }
    }
  }
  private drawEagle(s: World, t: number) {
    const b = s.eagle,
      c = this.c
    const frame = b.charge > 0 ? 1 : Math.floor(t * 4) % 2
    if (b.charge > 0) {
      c.save()
      c.globalAlpha = 0.6 + 0.33 * sin(t * 24)
      for (let j = -1; j <= 1; j++) {
        const a = b.target + j * 0.34
        this.line(
          b.x - 94,
          b.y - 8,
          b.x - 94 + Math.cos(a) * 1100,
          b.y - 8 + Math.sin(a) * 1100,
          '#ff3141',
          3,
        )
      }
      c.restore()
    }
    this.glow(b.x, b.y, 218, '#ffcc6bb0')
    c.save()
    if (b.flash > 0) c.globalAlpha = 0.7
    this.sprite('eagle', frame, b.x, b.y, 328, 1, 0.28, 0.62)
    c.restore()
    this.glow(b.x, b.y, 74, b.charge > 0 ? '#ff1624ff' : '#ff421194')
    this.star(b.x, b.y, 11 + Math.sin(7 * t) * 5, '#ffec9e')
  }
  private drawBoss(s: World, t: number) {
    const { c } = this,
      b = s.boss,
      { x, y } = b
    const ready = b.warning > 0
    if (ready) {
      c.save()
      c.globalAlpha = 0.64 + sin(28 * t) * 0.2
      if (b.pattern === 2)
        for (const rx of b.rain) {
          this.rect(rx - 29, 0, 58, 600, '#ff244365')
          this.line(rx, 0, rx, 594, '#ffd381', 2)
          this.diamond(rx, 578, 13, red)
        }
      if (b.pattern === 1) this.rect(0, 521, W, 79, this.grad(0, 521, 0, 600, '#ff141500', '#ff1d1b'))
      if (b.pattern === 0) {
        const a = Math.atan2(s.p.y - 48 - y + 46, s.p.x - x)
        for (let i = -2; i <= 2; i++)
          this.line(
            x,
            y - 46,
            x + Math.cos(a + 0.34 * i) * 717,
            y - 46 + Math.sin(a + 0.34 * i) * 717,
            '#fff0c8',
            2,
          )
      }
      c.restore()
    }
    if (b.wards.length) {
      for (const ward of b.wards) {
        this.line(x, y, ward.x, ward.y, '#782344', 7)
        this.line(x, y, ward.x, ward.y, gold, 2)
      }
    }
    this.glow(x, y, 252, b.phase >= 2 ? '#ff1525ef' : '#ffc155df')
    this.ellipse(x, 599, 129, 12, '#20122187')
    c.save()
    if (b.stun > 0 && Math.floor(t * 22) % 2) c.globalAlpha = 0.62
    this.sprite('sprites', ready || b.casting > 0 ? 9 : 8, x, y, 264, s.p.x < x ? -1 : 1, 0.5, 0.5)
    this.sprite('details', 6, x, y + 107, 116, 1, 0.5, 0, 339)
    if (b.wards.length) {
      this.dot(x, y, 158, '#6c13316e', gold, 3)
      this.dot(x, y, 165, '#21091d1a', '#ff9055', 1)
      for (let i = 0; i < 16; i++) {
        const a = t + (i * Math.PI) / 8
        this.diamond(x + Math.cos(a) * 162, y + Math.sin(a) * 162, 7, gold)
      }
      for (const ward of b.wards) {
        this.glow(ward.x, ward.y, 103, '#ff2639df')
        this.dot(ward.x, ward.y, 39, '#a41227', ink, 3)
        this.dot(ward.x, ward.y, 34, '#d72d21', '#fe9975', 3)
        this.sun(ward.x, ward.y, 28, bone, '#a11226')
        this.poly(
          [ward.x - 10, ward.y - 68, ward.x + 10, ward.y - 68, ward.x, ward.y - 51 + sin(t * 5) * 4],
          gold,
          ink,
          1,
        )
      }
    }
    if (ready) {
      this.glow(x, y - 89, 77, '#ff3713fb')
      this.star(x, y - 89, 23)
    }
    c.restore()
  }
  private hero(s: World, t: number) {
    const c = this.c,
      p = s.p,
      { x, y, dir } = p
    if (p.ground) this.ellipse(x, y, 44, 7, '#20121aa8')
    c.save()
    if (p.inv > 0 && Math.floor(t * 15) % 2) c.globalAlpha = 0.54
    const flying = s.flight,
      dash = p.dash > 0,
      hit = p.stagger > 0,
      attack = p.swing > 0 && !flying
    if (dash || flying) {
      const l = dash ? 221 : 140
      for (let i = 0; i < 4; i++) {
        const yy = y - 63 + i * 13
        this.poly(
          [x, yy - 5, x - l * dir * (0.8 + sin(i + t * 18) * 0.22), yy, x, yy + 5],
          dash ? '#aafff8cc' : '#ffeba36e',
        )
      }
    }
    let m = -1
    if (s.done && !s.flight) m = 7
    else if (hit) m = 4
    else if (flying) m = 6
    else if (dash) m = 5
    else if (attack) m = p.swing > 0.24 ? 0 : 1 + p.combo
    if (m >= 0) {
      const heights = [135, 130, 141, 146, 134, 106, 82, 141]
      this.sprite('moves', m, x, y - (flying ? 3 : 0), heights[m], dir, moveAnchor[m], 1)
    } else {
      const running = abs(p.vx) > 26
      const f = !p.ground ? (p.vy < -160 ? 9 : p.vy > 245 ? 11 : 10) : 8
      const h = f === 10 ? 104 : f === 11 ? 125 : f === 8 ? 138 + sin(t * 4) * 1.6 : 134
      if (running && p.ground) {
        const frame = Math.floor(p.run) % 8
        const ax = [0.5, 0.57, 0.6, 0.587, 0.5, 0.57, 0.6, 0.587][frame]
        this.sprite(
          'sprint',
          frame,
          x,
          y - (frame % 4 === 0 ? 10 : 0),
          [120, 130, 126, 133][frame % 4],
          dir,
          ax,
          1,
        )
      } else this.sprite('runner', f, x, y, h - (p.land > 0 ? 5 : 0), dir, heroAnchor[f], 1)
    }
    if (attack && p.swing < 0.248) {
      const q = 1 - p.swing / 0.248
      c.save()
      c.translate(x, y - 62)
      c.scale(dir, 1)
      if (p.combo === 2) c.scale(1, -1)
      c.rotate(-1.12 + q * 2)
      c.globalAlpha = clamp((1 - q) * 1.9, 0, 1)
      for (let i = 0; i < 3; i++) {
        const r = 125 - i * 14
        c.beginPath()
        c.arc(0, 0, r, -1, 1)
        c.quadraticCurveTo(r + 1 - i * 7, 0, r * Math.cos(1), -r * Math.sin(1))
        c.fillStyle = [bone, gold, '#ff6e13'][i]
        c.fill()
      }
      c.restore()
    }
    c.restore()
    if (s.shield) {
      const sy = y - (s.flight ? 46 : 65)
      this.dot(x, sy, 76 + Math.sin(4 * t) * 2, '#60fff414', '#84faffb8', 1.8)
      this.star(x - 54, sy - 54, 7, aqua)
      this.glow(s.owl.x, s.owl.y, 66, '#65ffe5ce')
    }
    const wing = Math.floor(t * 6) % 2
    this.sprite('sprites', wing, s.owl.x, s.owl.y + sin(t * 5) * 5, wing ? 48 : 59, p.dir, 0.5, 0.5, 69)
  }
  private particles(s: World) {
    const c = this.c
    c.save()
    for (const q of s.particles) {
      const k = q.life / q.max
      c.globalAlpha = k
      if (q.kind === 'ring') this.dot(q.x, q.y, (1 - k) * q.size, '#00000000', q.color, 5 * k)
      else if (q.kind === 'spark') this.star(q.x, q.y, q.size * k, q.color)
      else if (q.kind === 'trail') this.ellipse(q.x, q.y, q.size * 3, q.size * 0.5, q.color)
      else this.dot(q.x, q.y, q.size, q.color)
    }
    c.restore()
  }
  private hud(s: World, device: Device, t: number) {
    const { p } = s
    this.rect(0, 0, W, 149, this.grad(0, 0, 0, 149, '#031222a1', '#05111c00'))
    const wi = s.maxHp * 34 + 58
    this.brush(69 + wi / 2, 58, wi + 31, 65, '#031724e8')
    this.portrait('Kora', 66, 58, 37)
    for (let i = 0; i < s.maxHp; i++) this.heart(126 + i * 34, 46, 15, i < p.hp)
    this.bar(113, 70, 34 * s.maxHp - 6, 9, 1 - p.cool / dashCD, p.cool > 0 ? '#279eaa' : aqua)
    this.diamond(111, 74, 7, gold)
    this.brush(1110, 49, 220, 53, '#071823de')
    this.sprite('sprites', 10, 1035, 48, 38, 1, 0.5, 0.5)
    this.text(String(s.coins).padStart(2, '0'), 1058, 48, 27, bone, 'left')
    if (!s.arena) this.bar(1025, 71, 60, 5, s.shield ? 1 : (s.coins % 30) / 30, s.shield ? aqua : gold)
    this.line(1095, 35, 1095, 62, '#d7ad60aa')
    for (let i = 0; i < 4; i++)
      this.text(
        'FREE'[i],
        1117 + i * 22,
        49,
        23,
        s.letters & (1 << i) ? gold : '#837c70',
        'center',
        display,
      )
    this.dot(1233, 48, 24, '#091c27df', '#e3b65e', 1.5)
    for (let i = 0; i < 2; i++) this.rect(1226 + 9 * i, 40, 5, 16, bone)
    if (s.blockade) {
      this.brush(640, 55, 518, 78, '#140f21e8')
      this.text('THE FLYING BANK', 640, 40, 21, gold, 'center', display)
      this.bar(436, 62, 408, 13, s.eagle.hp / 18, '#ff582b')
    } else if (s.arena) {
      this.brush(640, 55, 518, 78, '#140f21e8')
      this.text(
        s.boss.wards.length ? 'BREAK THE WAX SEALS' : 'MIDAS MAJOR',
        640,
        40,
        21,
        gold,
        'center',
        display,
      )
      this.bar(436, 62, 408, 13, s.boss.hp / 24, this.grad(436, 0, 844, 0, '#e81039', '#fe8f41'))
      for (const x of [572, 708]) this.rect(x, 62, 2, 13, '#160d1e')
      if (s.boss.warning > 0) {
        this.brush(640, 122, 378, 41, '#8e1732ec')
        this.text(
          ['DIVIDEND   /   DEFLECT', 'MARKET CRASH   /   JUMP', 'GOLD RUSH   /   DODGE'][s.boss.pattern],
          640,
          122,
          21,
          bone,
          'center',
          font,
          308,
          2,
        )
      }
    } else {
      this.brush(640, 48, 354, 56, '#031621bc')
      this.text(s.goal.toUpperCase(), 640, 43, 20, bone, 'center', font, 289, 1.3)
      this.line(509, 64, 771, 64, '#ac9867', 1)
      this.line(509, 64, 509 + 262 * s.progress, 64, gold, 2)
      this.diamond(509 + 262 * s.progress, 64, 5, gold)
    }
    if (s.level === 2 && s.missing.length) {
      const n = s.missing[0],
        dx = n.x - s.cam
      const x = clamp(dx, 46, W - 46),
        d = dx > x ? 1 : -1
      if (dx !== x) {
        this.dot(x, 195, 20, '#a91e28', gold, 2)
        this.poly([x - 7 * d, 186, x + 9 * d, 195, x - 7 * d, 204], bone)
      } else this.poly([x - 8, 113, x + 8, 113, x, 126 + sin(5 * t) * 5], gold, ink, 1)
    }
    const hint = this.hint(s, device)
    if (s.toastTime > 0 || hint) {
      const msg = s.toastTime > 0 ? s.toast : hint
      const y = device === 'touch' ? 128 : 659
      const w = clamp(msg.length * 11.4 + 105, 363, 1040)
      this.brush(640, y, w, 51, '#031521e8')
      this.diamond(640 - w * 0.5 + 38, y, 5, gold)
      this.diamond(640 + w * 0.5 - 38, y, 5, gold)
      this.text(msg, 640, y - 1, 24, bone, 'center', font, w - 99, 0.4)
    }
  }
  private hint(s: World, d: Device) {
    const [move, jump, strike, dash] =
      d === 'pad'
        ? ['Stick', 'A', 'X', 'B']
        : d === 'touch'
          ? ['Left stick', 'Jump', 'Strike', 'Dash']
          : ['A / D', 'Space', 'J', 'Shift']
    if (!s.started) {
      if (s.blockade) return 'Aim for the red jewel     /     Hold ' + strike + ' to fire'
      if (s.flight)
        return (
          (d === 'keys' ? 'W A S D' : move) +
          '   Fly      /      Hold ' +
          strike +
          '   Fire      /      ' +
          dash +
          '   Dash'
        )
      if (s.arena)
        return (
          'Move to begin    /    Hold ' + strike + ' near Midas    /    ' + dash + ' through attacks'
        )
      if (s.level === 1)
        return (
          'Run right to start    /    ' + jump + ' twice to double jump    /    ' + dash + ' to escape'
        )
      if (s.level === 2) return 'Climb to each seal and use ' + strike + ' to break it'
      return (
        move +
        '   Move      /      ' +
        jump +
        '   Jump twice      /      ' +
        strike +
        '   Strike      /      ' +
        dash +
        '   Dash'
      )
    }
    if (s.level === 0) {
      if (s.bestX < 690) return move + '   Move       /       ' + jump + '   Jump again in the air'
      if (s.bestX < 1140) return 'Hold ' + strike + ' for a combo, or jump on a clerk'
      if (s.bestX < 1750) return jump + ' twice   /   Double jump across the gap'
      if (s.bestX < 2440) return 'Collect F R E E on the high route to refill your hearts'
      if (s.bestX < 3140) return dash + '   Dash through the boar'
      if (s.bestX < 4180) return 'Every 30 coins, Pip can shield you from one hit'
    }
    if (s.arena && s.boss.wards.length) return 'Strike the red seals to break his shield'
    if (s.level === 2 && s.time < 4) return 'Break all three seals to open the gate'
    if (s.level === 1 && s.time < 3) return 'Don’t let the boar catch you!'
    return ''
  }
}
