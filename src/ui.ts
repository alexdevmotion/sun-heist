import { H, W, clamp, stages, numerals, timeString, type Input } from './content'
import { Scene } from './scene'
import { gold, bone, ink, aqua, red, display, font, body } from './paint'
import { Session, options } from './session'

type Target = { x: number; y: number; w: number; h: number; id: number }
export const buttons = [
  { x: 1163, y: 586, r: 64, key: 'jump', label: 'JUMP' },
  { x: 1004, y: 608, r: 52, key: 'attack', label: 'STRIKE' },
  { x: 1061, y: 475, r: 47, key: 'dash', label: 'DASH' },
] as const
const poses = [
  [4, 1, 5, 0],
  [5, 1, 4],
  [3, 5, 2],
  [4, 3, 5],
  [6, 3, 7],
]
export class UI extends Scene {
  targets: Target[] = []
  hover = -1
  private region(id: number, x: number, y: number, w: number, h: number) {
    this.targets.push({ id, x: x - w / 2, y: y - h / 2, w, h })
  }
  at(x: number, y: number) {
    return this.targets.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h)?.id ?? -1
  }
  draw(g: Session, u: Input) {
    const c = this.c,
      t = g.save.options.motion ? g.clock : 0
    this.targets.length = 0
    c.save()
    c.imageSmoothingEnabled = true
    this.rect(0, 0, W, H, ink)
    switch (g.screen) {
      case 'title':
        this.title(g, t)
        break
      case 'chapters':
        this.chapters(g, t)
        break
      case 'options':
        this.settings(g, t)
        break
      case 'brief':
        this.briefing(g, t)
        break
      case 'play':
        this.world(g.world, g.clock, g.save.options.motion, g.device)
        this.region(92, 1233, 48, 76, 80)
        if (g.device === 'touch') this.touch(g, u)
        break
      case 'ending':
        this.ending(g, t)
        break
      case 'credits':
        this.credits(g, t)
        break
      default:
        this.world(g.world, g.clock, g.save.options.motion, g.device, false)
        if (g.screen === 'won') {
          const f = clamp((g.elapsed - 0.52) / 0.36, 0, 1)
          if (t > 0 && g.elapsed < 0.4)
            this.rect(0, 0, W, H, 'rgba(255,235,167,' + (0.4 - g.elapsed) + ')')
          c.globalAlpha = f
          if (!f) break
        }
        this.rect(0, 0, W, H, '#03141eca')
        this.vignette(0.8)
        if (g.screen === 'pause') this.pause(g, t)
        else this.result(g, t)
    }
    c.restore()
  }
  private choice(
    g: Session,
    i: number,
    x: number,
    y: number,
    w: number,
    h: number,
    t: number,
    title?: string,
  ) {
    const active = i === g.choice,
      label = title ?? g.rows[i]
    if (active) {
      this.brush(x, y + 3, w + 4, h + 1, '#481c17')
      this.brush(x, y, w, h, this.grad(x, y - h * 0.6, x, y + h * 0.6, '#fa572b', '#e13218', '#a91a15'))
      const off = 4 * Math.sin(t * 5)
      for (const d of [-1, 1]) {
        const u = x + d * (w * 0.5 - 51 + off)
        this.poly([u + d * 9, y - 7, u - d * 6, y, u + d * 9, y + 7, u + d * 4, y], gold)
        this.diamond(u + d * 13, y, 3, bone)
      }
    }
    const size = active ? 28 : 25
    this.text(label.toUpperCase(), x, y + 3, size, '#071722', 'center', display, w - 136, 1.3)
    this.text(
      label.toUpperCase(),
      x,
      y,
      size,
      active ? '#fff5d8' : '#ffe6b4',
      'center',
      display,
      w - 136,
      1.3,
    )
    this.region(i, x, y, w, h + 6)
  }
  private footer(g: Session, x = 48) {
    if (g.device === 'touch') return
    let start = x
    const pad = g.device === 'pad'
    const keys = pad ? ['D-PAD', 'A', 'B'] : ['W  S', 'ENTER', 'ESC']
    const labels = ['Navigate', 'Select', 'Back']
    for (let i = 0; i < (g.screen === 'title' ? 2 : 3); i++) {
      const w = keys[i].length * 9 + 17
      this.c.strokeStyle = '#e3ba78'
      this.c.lineWidth = 1.2
      this.c.beginPath()
      this.c.roundRect(start, 660, w, 27, 5)
      this.c.stroke()
      this.text(keys[i], start + w / 2, 673, 16, bone)
      this.text(labels[i], start + w + 10, 673, 20, '#f3dbb3', 'left')
      start += w + this.c.measureText(labels[i]).width + 38
    }
  }
  private quick(g: Session) {
    const c = this.c
    for (const i of [90, 91]) {
      if (!g.canFullscreen && i === 91) continue
      const x = 1226 - (i === 90 && g.canFullscreen ? 61 : 0),
        y = 668
      this.dot(x, y, 23, this.hover === i ? '#942b18' : '#051e26df', '#e3b764', 1.6)
      this.region(i, x, y, 55, 55)
      c.save()
      c.translate(x, y)
      if (i === 90) {
        this.poly([-12, -4, -7, -4, -1, -10, -1, 10, -7, 4, -12, 4], bone)
        if (g.muted || (!g.save.options.music && !g.save.options.fx)) {
          this.line(4, -5, 12, 5, bone, 2)
          this.line(4, 5, 12, -5, bone, 2)
        } else
          for (const r of [6, 11]) {
            c.beginPath()
            c.arc(-1, 0, r, -0.91, 0.91)
            c.strokeStyle = bone
            c.lineWidth = 2
            c.stroke()
          }
      } else
        for (const dx of [1, -1])
          for (const dy of [1, -1]) {
            this.line(dx * 10, dy * 9, dx * 3, dy * 9, bone, 2)
            this.line(dx * 9, dy * 9, dx * 9, dy * 3, bone, 2)
          }
      c.restore()
    }
  }
  private title(g: Session, t: number) {
    this.image('cover', 0, 0, W, H)
    this.rect(0, 0, 622, H, this.grad(0, 0, 622, 0, '#02151b3f', '#02151b26', '#02151b00'))
    this.rect(0, 372, 735, 348, this.grad(0, 372, 0, 720, '#06131a00', '#03192257', '#03151eb3'))
    this.rect(0, 565, W, 155, this.grad(0, 565, 0, 720, '#03141b00', '#04141893'))
    this.vignette(0.31)
    if (t) {
      this.motes(t, 41, 1.05)
      this.glow(687, 191, 69 + Math.sin(t * 2.7) * 12, '#ffb51556')
      this.star(666, 180, 13 + Math.sin(t * 3) * 6, '#fff6b8')
    }
    const x = 313
    this.image('logo', x - 214, 32, 428, 343)
    if (t)
      for (let i = 0; i < 4; i++) {
        const phase = (t * 0.68 + i * 1.6) % 6
        if (phase < 0.66)
          this.star(
            [179, 452, 216, 490][i],
            [101, 116, 302, 249][i],
            Math.sin(phase * 4.76) * 12,
            '#ffffff',
          )
      }
    for (let i = 0; i < 3; i++) this.choice(g, i, x, 436 + i * 66, 371, 56, t)
    this.rule(x, 615, 213)
    this.footer(g)
    this.quick(g)
    if (!g.storage) this.text('Progress is available for this session only.', 643, 679, 18, bone)
  }
  private backdrop(t: number, key: 'cover' | 'library' | 'dawn' = 'cover') {
    this.image(key, 0, 0, W, H)
    this.rect(0, 0, W, H, '#041923db')
    this.vignette(0.77)
    if (t) this.motes(t, 24)
  }
  private heading(label: string, sub: string) {
    this.text(sub.toUpperCase(), 640, 58, 21, gold, 'center', font, 950, 4)
    this.text(label, 640, 113, 55, bone, 'center', display, 1150)
    this.rule(640, 163, 420)
  }
  private chapters(g: Session, t: number) {
    this.backdrop(t, 'library')
    this.heading('Chapters', 'The courier’s route')
    const c = this.c
    for (let i = 0; i < 5; i++) {
      const x = 164 + 238 * i,
        sel = g.choice === i,
        y = sel ? 346 : 356,
        locked = i > g.unlocked,
        best = g.save.best[i]
      if (sel) this.glow(x, y, 207, '#fda31c50')
      c.save()
      c.translate(x, y)
      const border = sel ? gold : locked ? '#75624d' : '#ac7840'
      this.poly(
        [-109, -142, -96, -155, 96, -155, 109, -142, 109, 142, 96, 155, -96, 155, -109, 142],
        ink,
        border,
        sel ? 3 : 1.6,
      )
      c.clip()
      this.image(stages[i].id, -[351, 371, 170, 423, 315][i], -172, 635, 318)
      this.rect(
        -111,
        -160,
        222,
        320,
        this.grad(0, -95, 0, 144, '#02151b22', '#02151b44', '#02151bf8', '#031721'),
      )
      if (locked) this.rect(-111, -160, 222, 320, '#071626ab')
      this.dot(0, -113, 23, ink, border, 2)
      this.text(numerals[i], 0, -113, 21, bone, 'center', display)
      this.text(stages[i].name, 0, 57, 23, locked ? '#bcaa94' : bone, 'center', display, 195)
      if (best) {
        this.text(timeString(best.time) + '    /    ' + best.coins + ' coins', 0, 94, 20, gold)
        for (let j = 0; j < 4; j++)
          this.text(
            'FREE'[j],
            -36 + j * 24,
            125,
            19,
            best.letters & (1 << j) ? gold : '#756655',
            'center',
            display,
          )
      } else
        this.text(
          locked ? 'LOCKED' : 'PLAY',
          0,
          111,
          19,
          locked ? '#aab0a6' : gold,
          'center',
          font,
          155,
          2,
        )
      c.restore()
      if (!locked) this.region(i, x, y, 219, 315)
    }
    if (g.choice < 5) this.text(stages[g.choice].goal, 640, 548, 27, bone, 'center', body)
    this.choice(g, 5, 640, 612, 270, 46, t)
    this.footer(g)
  }
  private settings(g: Session, t: number) {
    this.backdrop(t)
    this.heading('Options', 'Courier handbook')
    let i = 0
    for (const [key, name] of options) {
      const y = 224 + i * 65,
        active = g.choice === i
      if (active) this.brush(337, y, 501, 53, '#bf301c')
      this.text(name, 143, y, 26, bone, 'left', font, 315)
      this.text(g.save.options[key] ? 'ON' : 'OFF', 534, y, 23, active ? bone : gold, 'right')
      this.region(i, 337, y, 493, 58)
      i++
    }
    this.line(633, 197, 633, 502, '#aa8c5a', 1)
    const pad = g.device === 'pad',
      touch = g.device === 'touch'
    const bindings = pad
      ? ['STICK', 'A', 'X', 'B', 'DOWN + A', 'MENU']
      : touch
        ? ['LEFT STICK', 'JUMP', 'STRIKE', 'DASH', 'DOWN + JUMP', 'II']
        : [
            'W A S D   /   ARROWS',
            'SPACE   /   K',
            'J   /   X',
            'SHIFT   /   L',
            'DOWN + JUMP',
            'ESC   /   P',
          ]
    const names = [
      'Move or fly',
      'Jump twice',
      'Hold to strike or fire',
      'Dash',
      'Drop through ledge',
      'Pause',
    ]
    this.text('Controls', 709, 222, 29, gold, 'left', display)
    for (let j = 0; j < bindings.length; j++) {
      this.text(bindings[j], 710, 274 + j * 41, 20, aqua, 'left', font, 177, 1)
      this.text(names[j], 1162, 274 + j * 41, 23, bone, 'right', font, 242)
    }
    this.text(
      options[g.choice]?.[2] ?? 'Settings save automatically on this device.',
      640,
      543,
      25,
      bone,
      'center',
      body,
    )
    this.choice(g, 5, 640, 608, 298, 48, t)
    this.footer(g)
    this.quick(g)
  }
  private briefing(g: Session, t: number) {
    const [speaker, line] = g.text,
      kora = speaker === 'Kora'
    const h = g.stage
    this.image(h.id, 0, -13, W, H + 21)
    this.vignette(0.52)
    const left = kora ? 0 : W
    this.rect(0, 0, W, H, this.grad(left, 0, W - left, 0, '#021221af', '#0319220c'))
    this.rect(0, 0, W, 251, this.grad(0, 0, 0, 251, '#031724e8', '#05152400'))
    if (t) this.motes(t, 26)
    this.text(
      'CHAPTER  ' + numerals[g.level] + '     /     ' + h.region.toUpperCase(),
      66,
      58,
      22,
      gold,
      'left',
      font,
      860,
      3,
    )
    this.text(h.name, 62, 120, 59, bone, 'left', display, 1100)
    this.brush(1170, 57, 165, 44, '#031922db')
    this.text(
      g.device === 'pad' ? 'B   SKIP' : g.device === 'touch' ? 'SKIP' : 'ESC   SKIP',
      1170,
      56,
      20,
      g.choice === 1 ? gold : bone,
      'center',
      font,
      120,
      1.5,
    )
    this.region(1, 1170, 57, 171, 56)
    const slide = t ? Math.pow(1 - clamp(g.elapsed * 4.7, 0, 1), 3) * 132 : 0
    const face = poses[g.level][g.dialogue]
    const owl = speaker === 'Pip'
    const xx = kora ? 290 - slide : 979 + slide
    this.sprite('faces', face, xx, 536 + (owl ? Math.sin(t * 4) * 6 : 0), owl ? 317 : 393, owl ? -1 : 1)
    this.rect(0, 508, W, 212, this.grad(0, 508, 0, 720, '#052532', '#031721'))
    this.line(0, 508, W, 508, '#c38b44', 4)
    this.line(0, 516, W, 516, '#c38b4459', 1)
    this.brush(212, 509, 363, 57, '#ac2615')
    this.text(speaker.toUpperCase(), 212, 508, 27, bone, 'center', display, 263)
    this.text(line, 78, 597, 38, bone, 'left', body, 1119)
    for (let i = 0; i < h.briefing.length; i++)
      this.diamond(86 + i * 24, 667, 6, i <= g.dialogue ? gold : '#42646d')
    const enter = g.device === 'touch' ? 'TAP' : g.device === 'pad' ? 'A' : 'ENTER'
    this.text(
      enter + '    ' + (g.dialogue === h.briefing.length - 1 ? 'BEGIN' : 'NEXT'),
      1161,
      666,
      21,
      gold,
      'right',
      font,
      310,
      1.6,
    )
    this.poly([1180, 657, 1194, 666, 1180, 675], gold)
    this.region(0, 640, 360, W, H)
  }
  private pause(g: Session, t: number) {
    this.heading('Paused', g.stage.name)
    this.text(g.world.goal, 640, 207, 29, bone, 'center', body)
    for (let i = 0; i < 4; i++) this.choice(g, i, 640, 300 + i * 70, 469, 57, t)
    this.rule(640, 576, 245)
    this.text(
      g.world.shield
        ? 'Pip’s shield is charged.'
        : g.world.arena
          ? 'Strike the red seals when the shield appears.'
          : 'Every 30 coins, Pip can shield you from one hit.',
      640,
      617,
      23,
      aqua,
      'center',
      body,
    )
    this.quick(g)
    this.footer(g)
  }
  private result(g: Session, t: number) {
    const ok = g.screen === 'won',
      s = g.world
    if (ok && t) this.motes(t, 80, 2)
    this.heading(
      ok ? 'Delivered' : 'Delivery failed',
      'Chapter  ' + numerals[g.level] + '    /    ' + g.stage.name,
    )
    const lines = [
      'The sea has declined your delivery.',
      'The boar has filed for damages.',
      'Even the floor has loopholes.',
      'Cloud storage is full.',
      'Your appeal has been monetized.',
    ]
    this.text(ok ? g.stage.verdict : lines[g.level], 640, 218, 34, bone, 'center', body, 1140)
    if (ok) {
      this.sprite('sprites', 10, 398, 303, 43, 1, 0.5, 0.5)
      this.text(s.coins + ' / ' + s.total, 433, 304, 29, gold, 'left')
      for (let i = 0; i < 4; i++)
        this.text(
          'FREE'[i],
          590 + i * 32,
          304,
          31,
          s.letters & (1 << i) ? gold : '#71685c',
          'center',
          display,
        )
      this.text(timeString(s.time), 841, 304, 31, gold)
      if (!s.hits) this.text('FLAWLESS DELIVERY', 640, 355, 19, aqua, 'center', font, 458, 3)
    } else {
      this.sprite('faces', 5, 640, 376, 126)
    }
    for (let i = 0; i < 3; i++) this.choice(g, i, 640, 436 + i * 71, 476, 57, t)
    this.footer(g)
  }
  private ending(g: Session, t: number) {
    this.image('dawn', 0, 0, W, H)
    this.rect(0, 0, 805, H, this.grad(0, 0, 805, 0, '#00161bb3', '#00161b96', '#00161b00'))
    if (t) this.motes(t, 28)
    this.sun(303, 103, 54)
    this.text('Daylight', 303, 209, 65, bone, 'center', display)
    this.text('for all', 303, 280, 65, gold, 'center', display)
    this.rule(303, 344, 334)
    this.text('The sun rose on time the next day.', 303, 395, 29, bone, 'center', body)
    this.text('So did the price of shade.', 303, 438, 29, bone, 'center', body)
    for (let i = 0; i < 2; i++) this.choice(g, i, 303, 552 + i * 65, 423, 53, t)
  }
  private credits(g: Session, t: number) {
    this.backdrop(t, 'dawn')
    this.image('logo', 512, 28, 256, 205)
    this.text('Kora and Pip will return', 640, 276, 37, gold, 'center', display)
    this.text('as soon as their leave request is approved.', 640, 321, 29, bone, 'center', body)
    this.rule(640, 372, 346)
    this.text('An original adventure for Alex', 640, 418, 27, bone, 'center', body)
    this.text(
      'GAME, CODE & SCORE    /    CODEX        •        ART    /    OPENAI IMAGE GENERATION',
      640,
      464,
      19,
      gold,
      'center',
      font,
      1130,
      1.6,
    )
    this.text(
      'TYPE    /    CINZEL, BARLOW CONDENSED & ALEGREYA',
      640,
      501,
      18,
      bone,
      'center',
      font,
      1104,
      1.4,
    )
    this.choice(g, 0, 640, 619, 419, 57, t)
  }
  private touch(g: Session, u: Input) {
    const c = this.c
    c.save()
    c.globalAlpha = 0.76
    this.dot(149, 575, 94, ink, gold, 2)
    this.dot(149 + u.x * 51, 575 + u.y * 51, 39, '#ac9168', bone, 2)
    for (const b of buttons) {
      if (g.world.flight && b.key === 'jump') continue
      const x = g.world.flight && b.key === 'attack' ? 1163 : b.x
      this.dot(x, b.y, b.r, u[b.key] ? red : ink, gold, 3)
      this.text(g.world.flight && b.key === 'attack' ? 'FIRE' : b.label, x, b.y, 23, bone)
    }
    c.restore()
  }
}
