import { H, W, clamp } from './content'

export const assetNames = [
  'cover',
  'logo',
  'port',
  'gorge',
  'library',
  'sky',
  'vault',
  'dawn',
  'runner',
  'moves',
  'sprites',
  'ground',
  'scenery',
  'details',
  'faces',
  'eagle',
  'sprint',
] as const
export type Art = (typeof assetNames)[number]
export type Collection = Record<Art, CanvasImageSource>
export const gold = '#ffcb59',
  bone = '#fff3cf',
  ink = '#061d25',
  red = '#e43a20',
  aqua = '#7be6d6'
export const font = 'Barlow',
  display = 'Cinzel',
  body = 'Alegreya'
export type Color = string | CanvasGradient
export type Rect = [number, number, number, number]
type Sheet =
  'runner' | 'moves' | 'sprites' | 'scenery' | 'ground' | 'details' | 'faces' | 'eagle' | 'sprint'
// Crop to ink and keep the planted foot fixed across animation frames.
const frames: Record<Sheet, Rect[]> = {
  eagle: [
    [0, 0, 882, 887],
    [886, 0, 888, 887],
  ],
  sprint: [
    [21, 11, 454, 393],
    [480, 15, 350, 421],
    [923, 14, 347, 421],
    [1368, 6, 354, 430],
    [18, 452, 459, 375],
    [478, 449, 360, 431],
    [922, 451, 347, 430],
    [1365, 446, 358, 440],
  ],
  details: [
    [0, 32, 445, 392],
    [459, 12, 399, 426],
    [860, 45, 483, 369],
    [1341, 39, 433, 397],
    [6, 447, 427, 414],
    [435, 515, 407, 284],
    [845, 543, 517, 253],
    [1364, 444, 388, 423],
  ],
  faces: [
    [0, 9, 443, 431],
    [454, 12, 422, 427],
    [892, 8, 426, 428],
    [1374, 7, 389, 433],
    [0, 449, 436, 416],
    [451, 514, 368, 343],
    [844, 447, 478, 431],
    [1329, 447, 445, 432],
  ],
  runner: [
    [19, 4, 284, 350],
    [384, 4, 286, 350],
    [759, 3, 277, 352],
    [1121, 3, 249, 351],
    [22, 369, 281, 341],
    [389, 369, 269, 341],
    [748, 369, 286, 333],
    [1104, 369, 338, 333],
    [39, 732, 225, 349],
    [393, 733, 246, 337],
    [745, 750, 337, 255],
    [1099, 738, 305, 330],
  ],
  moves: [
    [30, 51, 373, 379],
    [470, 51, 415, 379],
    [901, 8, 425, 422],
    [1396, 6, 340, 424],
    [28, 473, 336, 398],
    [440, 532, 404, 347],
    [862, 534, 468, 237],
    [1362, 442, 338, 432],
  ],
  sprites: [
    [3, 11, 363, 312],
    [376, 90, 345, 257],
    [737, 13, 351, 347],
    [1096, 52, 349, 309],
    [43, 369, 307, 340],
    [405, 369, 285, 340],
    [732, 407, 352, 271],
    [1091, 408, 355, 274],
    [1, 727, 353, 349],
    [355, 728, 389, 348],
    [748, 725, 314, 343],
    [1138, 734, 258, 335],
  ],
  scenery: [
    [70, 0, 338, 437],
    [445, 0, 429, 437],
    [880, 16, 456, 421],
    [1390, 0, 384, 437],
    [16, 490, 398, 389],
    [446, 443, 419, 435],
    [924, 447, 355, 430],
    [1347, 444, 404, 431],
  ],
  ground: [
    [8, 57, 2156, 207],
    [34, 335, 2103, 148],
    [8, 530, 2155, 172],
  ],
}
export const heroAnchor = [0.64, 0.63, 0.63, 0.58, 0.63, 0.63, 0.65, 0.59, 0.731, 0.609, 0.55, 0.63]
export const moveAnchor = [0.56, 0.548, 0.49, 0.59, 0.585, 0.56, 0.58, 0.66]
export class Paint {
  constructor(
    public c: CanvasRenderingContext2D,
    public art: Collection,
  ) {}
  rect(x: number, y: number, w: number, h: number, color: Color) {
    this.c.fillStyle = color
    this.c.fillRect(x, y, w, h)
  }
  grad(x: number, y: number, u: number, v: number, ...colors: string[]) {
    const g = this.c.createLinearGradient(x, y, u, v)
    colors.forEach((s, i) => g.addColorStop(i / (colors.length - 1), s))
    return g
  }
  glow(x: number, y: number, r: number, color: string) {
    const g = this.c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, color)
    g.addColorStop(1, color.slice(0, 7) + '00')
    this.rect(x - r, y - r, 2 * r, 2 * r, g)
  }
  line(x: number, y: number, x2: number, y2: number, color: Color, width = 1) {
    const c = this.c
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x2, y2)
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  }
  poly(pts: number[], color: Color, outline?: Color, width = 1) {
    const c = this.c
    c.beginPath()
    c.moveTo(pts[0], pts[1])
    for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1])
    c.closePath()
    c.fillStyle = color
    c.fill()
    if (outline) {
      c.strokeStyle = outline
      c.lineWidth = width
      c.stroke()
    }
  }
  ellipse(x: number, y: number, rx: number, ry: number, color: Color, edge?: Color, w = 1) {
    const c = this.c
    c.beginPath()
    c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
    c.fillStyle = color
    c.fill()
    if (edge) {
      c.strokeStyle = edge
      c.lineWidth = w
      c.stroke()
    }
  }
  dot(x: number, y: number, r: number, color: Color, edge?: Color, w = 1) {
    this.ellipse(x, y, r, r, color, edge, w)
  }
  diamond(x: number, y: number, r: number, color: Color, w = r) {
    this.poly([x - w, y, x, y - r, x + w, y, x, y + r], color)
  }
  star(x: number, y: number, r: number, color = bone) {
    this.poly(
      [
        x - r,
        y,
        x - r * 0.17,
        y - r * 0.17,
        x,
        y - 1.42 * r,
        x + r * 0.17,
        y - r * 0.17,
        x + r,
        y,
        x + r * 0.17,
        y + r * 0.17,
        x,
        y + 1.42 * r,
        x - r * 0.17,
        y + r * 0.17,
      ],
      color,
    )
  }
  text(
    s: string,
    x: number,
    y: number,
    size: number,
    color: Color = bone,
    align: CanvasTextAlign = 'center',
    family = font,
    maxWidth = 1400,
    tracking = 0,
  ) {
    const c = this.c
    c.fillStyle = color
    c.textAlign = align
    c.textBaseline = 'middle'
    c.font = 'normal ' + size + 'px ' + family
    if (tracking) c.letterSpacing = tracking + 'px'
    c.fillText(s, x, y, maxWidth)
    if (tracking) c.letterSpacing = '0px'
  }
  image(key: Art, x: number, y: number, w: number, h: number) {
    this.c.drawImage(this.art[key], x, y, w, h)
  }
  sprite(key: Sheet, n: number, x: number, y: number, h: number, dir = 1, ax = 0.5, ay = 1, width = 0) {
    const c = this.c,
      r = frames[key][n],
      w = width || (r[2] / r[3]) * h
    c.save()
    c.translate(x, y)
    if (dir === -1) c.scale(-1, 1)
    c.drawImage(this.art[key], ...r, -ax * w, -ay * h, w, h)
    c.restore()
  }
  // Inked brush band, with short, irregular bristles and pointed ends.
  brush(x: number, y: number, w: number, h: number, color: Color) {
    const a = [
      x - w * 0.5 + 22,
      y - h * 0.51,
      x + w * 0.31,
      y - h * 0.54,
      x + w * 0.48,
      y - h * 0.46,
      x + w * 0.43,
      y - h * 0.4,
      x + w * 0.5,
      y - h * 0.35,
    ]
    for (let i = 0; i < 17; i++)
      a.push(
        x + w * 0.5 - (Math.sin(i * 24 + 1) * 0.5 + 0.5) * 26 - i * 0.65,
        y - h * 0.31 + i * h * 0.048,
      )
    a.push(
      x + w * 0.28,
      y + h * 0.5,
      x - w * 0.49,
      y + h * 0.5,
      x - w * 0.41,
      y + h * 0.41,
      x - w * 0.5,
      y + h * 0.39,
    )
    for (let i = 0; i < 16; i++)
      a.push(x - w * 0.5 + (Math.sin(i * 5.7) * 0.5 + 0.5) * 18 + i * 0.9, y + h * 0.37 - i * h * 0.054)
    this.poly(a, color)
    this.poly(
      [x - w * 0.41, y + h * 0.52, x + w * 0.25, y + h * 0.54, x - w * 0.46, y + h * 0.58],
      color,
    )
    this.poly([x + w * 0.48, y - h * 0.56, x + w * 0.3, y - h * 0.47, x - w * 0.14, y - h * 0.52], color)
  }
  rule(x: number, y: number, w: number, color = gold) {
    for (const d of [-1, 1]) {
      this.line(
        x + d * 10,
        y,
        x + (d * w) / 2,
        y,
        this.grad(x, y, x + (d * w) / 2, y, color, color + '00'),
        1.3,
      )
      this.diamond(x + d * 14, y, 2, color)
    }
    this.diamond(x, y, 5, color)
  }
  sun(x: number, y: number, r: number, color = gold, core: Color = ink) {
    const c = this.c
    c.save()
    c.translate(x, y)
    for (let i = 0; i < 16; i++) {
      c.rotate(Math.PI / 8)
      this.poly([-r * 0.09, -r * 0.63, 0, -r * (i % 2 ? 0.86 : 1.02), r * 0.09, -r * 0.63], color)
    }
    this.dot(0, 0, r * 0.525, core, color, Math.max(1.7, r * 0.1))
    this.dot(0, 0, r * 0.32, color)
    c.restore()
  }
  portrait(name: string, x: number, y: number, r: number) {
    const c = this.c
    c.save()
    this.dot(x, y, r + 5, ink, '#5e341b', 2)
    this.dot(x, y, r + 3, '#d58b39', bone, 1.3)
    this.dot(x, y, r, name === 'Pip' ? '#047377' : name === 'Kora' ? '#ac341c' : '#582545', ink, 2)
    c.clip()
    const [key, u, v, w, h]: [Art, number, number, number, number] =
      name === 'Kora'
        ? ['cover', 887, 18, 390, 390]
        : name === 'Pip'
          ? ['sprites', 31, 81, 213, 213]
          : ['sprites', 78, 724, 194, 194]
    c.drawImage(this.art[key], u, v, w, h, x - r, y - r, 2 * r, 2 * r)
    c.restore()
  }
  vignette(power = 0.48) {
    const g = this.c.createRadialGradient(W / 2, H * 0.49, 244, W / 2, H * 0.51, 773)
    g.addColorStop(0, '#00000000')
    g.addColorStop(1, 'rgba(1,11,19,' + power + ')')
    this.rect(0, 0, W, H, g)
  }
  motes(t: number, n: number, speed = 1, offset = 0) {
    const c = this.c
    c.save()
    for (let i = 0; i < n; i++) {
      const x =
        ((((i * 317.3 - t * (29 + (i % 7) * 9) * speed - offset * (0.2 + (i % 8) / 8)) % 1350) + 1350) %
          1350) -
        35
      const y =
        ((i * 173.7 + Math.sin(i * 13 + t * 1.6) * 32 + t * ((i % 5) * 4 + 10) * speed) % 809) - 38
      const size = (i % 5 === 1 ? 10 : 2.5) + Math.cos(i)
      c.globalAlpha = 0.55 + 0.35 * Math.sin(t * 2.7 + i)
      c.save()
      c.translate(x, y)
      c.rotate(-0.53 + Math.sin(i + t * 2) * 0.94)
      this.poly(
        [-size, 0, -size * 0.1, -size * 0.36, size, 0, size * 0.05, size * 0.23],
        i % 3 === 0 ? '#ff8b23' : '#ffe582',
      )
      c.restore()
    }
    c.restore()
  }
  heart(x: number, y: number, r: number, filled: boolean) {
    const c = this.c
    c.save()
    c.translate(x, y)
    c.scale(r / 15, r / 15)
    c.beginPath()
    c.moveTo(0, 14)
    c.bezierCurveTo(-31, -5, -11, -23, 0, -11)
    c.bezierCurveTo(10, -23, 30, -5, 0, 14)
    c.lineWidth = 4
    c.strokeStyle = '#321c18'
    c.stroke()
    c.lineWidth = 2
    c.strokeStyle = filled ? '#ffd36e' : '#8c7c60'
    c.stroke()
    c.fillStyle = filled ? this.grad(0, -14, 0, 14, '#ff8366', '#f83325', '#8f0c23') : '#19212e'
    c.fill()
    if (filled) this.ellipse(-7, -8, 3, 1.5, bone)
    c.restore()
  }
  bar(x: number, y: number, w: number, h: number, q: number, color: Color) {
    this.rect(x - 1, y - 1, w + 2, h + 2, '#b18c52')
    this.rect(x, y, w, h, '#101722')
    this.rect(x + 1, y + 1, (w - 2) * clamp(q, 0, 1), h - 2, color)
  }
}
