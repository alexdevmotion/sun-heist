export type Platform = {
  x: number
  y: number
  w: number
  base: number
  kind: 'floor' | 'step' | 'lift'
  speed: number
}
export type Enemy = {
  kind: 'clerk' | 'harpy' | 'boar'
  x: number
  y: number
  base: number
  min: number
  max: number
  dir: number
  hp: number
  stun: number
  wait: number
  id: number
  attack: number
}
export type Treasure = {
  x: number
  y: number
  kind: 'letter' | 'coin' | 'heart' | 'seal'
  id: number
  taken: boolean
}
export type Decor = { x: number; y: number; index: number; h: number }
export type Route = ReturnType<typeof makeRoute>

export function makeRoute(level: number) {
  const tiles: Platform[] = [],
    items: Treasure[] = [],
    foes: Enemy[] = [],
    decor: Decor[] = [],
    flags: { x: number; y: number }[] = []
  const hazards: { x: number; y: number; w: number }[] = []
  let length = 1280,
    letterId = 0
  function platform(x: number, y: number, w: number, kind: Platform['kind'] = 'floor', speed = 0) {
    tiles.push({ x, y, w, kind, base: y, speed })
  }
  function item(x: number, y: number, kind: Treasure['kind'] = 'coin') {
    items.push({ x, y, kind, id: kind === 'letter' ? letterId++ : items.length, taken: false })
  }
  function coins(x: number, y: number, n: number, step = 61, arc = 0) {
    for (let i = 0; i < n; i++) item(x + step * i, y - arc * Math.sin((Math.PI * i) / (n - 1)))
  }
  function enemy(x: number, y: number, kind: Enemy['kind'] = 'clerk', range = 115) {
    foes.push({
      kind,
      x,
      y,
      base: y,
      min: x - range,
      max: x + range,
      dir: -1,
      hp: kind === 'boar' ? 2 : 1,
      stun: 0,
      wait: 1 + (foes.length % 3) * 0.33,
      id: foes.length,
      attack: -1,
    })
  }
  function step(x: number, y: number, w = 245, lift = 0) {
    platform(x, y, w, lift ? 'lift' : 'step', lift)
  }
  function flag(x: number, y: number) {
    flags.push({ x, y })
  }
  function ornament(x: number, y: number, index: number, h: number) {
    decor.push({ x, y, index, h })
  }

  if (level === 0) {
    length = 10800
    // Each gap has a low route. The high rooftops carry the four letters.
    const roads = [
      [0, 565, 1350],
      [1520, 548, 800],
      [2520, 598, 1260],
      [4000, 512, 760],
      [5000, 575, 1180],
      [6400, 525, 660],
      [7250, 600, 1080],
      [8620, 525, 720],
      [9550, 568, 1250],
    ]
    for (const [x, y, w] of roads) platform(x, y, w)
    ornament(24, 565, 0, 490)
    ornament(465, 565, 1, 206)
    ornament(505, 565, 4, 91)
    ornament(922, 565, 3, 308)
    ornament(1720, 548, 2, 330)
    coins(370, 496, 5, 64, 68)
    coins(1220, 475, 7, 67, 125)
    enemy(1040, 565)
    step(1830, 393)
    step(2170, 282)
    coins(1890, 330, 3)
    item(2290, 214, 'letter')
    enemy(2060, 548)
    coins(2370, 427, 4)
    flag(2660, 598)
    enemy(3050, 598, 'boar', 192)
    step(3230, 420, 290)
    coins(3290, 358, 4)
    item(3430, 542, 'heart')
    step(3660, 298)
    item(3785, 235, 'letter')
    enemy(4240, 402, 'harpy', 130)
    coins(4270, 452, 6)
    step(4720, 365, 254, 1.8)
    coins(4760, 263, 4)
    flag(5130, 575)
    enemy(5510, 575)
    enemy(5850, 575)
    step(5420, 362)
    item(5530, 282, 'heart')
    coins(5970, 462, 8, 66, 106)
    step(6450, 366)
    step(6770, 240)
    item(6890, 178, 'letter')
    enemy(6890, 525, 'boar', 120)
    flag(7380, 600)
    step(7650, 443)
    step(8050, 324, 235, 2)
    enemy(7860, 600)
    coins(7700, 378, 3)
    coins(8100, 238, 3)
    enemy(8380, 418, 'harpy', 175)
    item(8140, 535, 'heart')
    step(8600, 302)
    coins(8690, 240, 3)
    step(9060, 217)
    item(9170, 154, 'letter')
    enemy(9110, 525, 'clerk', 150)
    enemy(9870, 568, 'boar', 170)
    coins(10060, 492, 6)
  } else if (level === 1) {
    let x = 0
    // Running sequence. Platforms leave enough runway after every jump.
    const road = [
      [1500, 561, 180],
      [720, 505, 197],
      [840, 562, 240],
      [640, 485, 170],
      [1130, 569, 250],
      [670, 531, 190],
      [800, 475, 213],
      [990, 595, 240],
      [830, 536, 261],
      [760, 596, 240],
      [835, 525, 170],
      [1040, 590, 281],
      [720, 545, 220],
      [840, 481, 254],
    ]
    for (const [i, [width, y, gap]] of road.entries()) {
      platform(x, y, width)
      const end = x + width
      if ([4, 7, 11].includes(i)) {
        flag(x + 110, y)
        item(x + 220, y - 63, 'heart')
      }
      if ([0, 2, 4, 6, 8, 10, 11, 13].includes(i)) {
        hazards.push({ x: end - 437, y, w: 102 })
        coins(end - 510, y - 122, 5, 60, 78)
      }
      if ([1, 5, 8, 12].includes(i)) item(end + gap * 0.5, y - 206, 'letter')
      else coins(end - 55, y - 90, 5, (gap + 110) / 4, 92)
      if ([3, 5, 7, 9, 12].includes(i)) enemy(end - 300, y, 'clerk', 90)
      if ([6, 10, 13].includes(i)) enemy(end - 100, y - 180, 'harpy', 80)
      x = end + gap
    }
    length = x + 1020
    platform(x, 555, 1020)
    coins(x + 150, 490, 7)
  } else if (level === 2) {
    length = 12600
    // Reading room. Climb to the deed, then leap across the stacks.
    platform(0, 595, 1570)
    platform(1770, 556, 1150)
    platform(3160, 595, 840)
    step(440, 440)
    step(855, 334, 250)
    step(1280, 239, 280)
    item(1420, 175, 'seal')
    coins(510, 380, 3)
    coins(920, 247, 3)
    enemy(1030, 595, 'clerk', 225)
    enemy(1850, 350, 'harpy', 205)
    step(1980, 390, 242, 1.6)
    step(2380, 260)
    item(2510, 190, 'letter')
    item(2020, 490, 'heart')
    hazards.push({ x: 2350, y: 556, w: 140 })
    coins(2610, 490, 4)
    coins(2880, 450, 6, 65, 125)
    step(3040, 353, 255)
    enemy(3630, 595, 'clerk', 172)
    // The second seal sits below the coin path, guarded by clockwork boars.
    flag(4105, 595)
    platform(4000, 595, 890)
    platform(5100, 525, 1180)
    platform(6520, 473, 686)
    platform(7470, 595, 530)
    step(4370, 428)
    step(4740, 305, 260, 1.4)
    step(5190, 204, 258)
    coins(4430, 370, 3)
    coins(4820, 222, 3)
    item(5318, 144, 'letter')
    hazards.push({ x: 4580, y: 595, w: 119 })
    enemy(5350, 525, 'boar', 155)
    item(5690, 454, 'seal')
    enemy(6010, 525, 'boar', 169)
    coins(6160, 420, 7, 60, 95)
    step(5950, 325)
    step(6380, 231)
    step(6900, 304, 258, 1.5)
    item(6830, 410, 'heart')
    enemy(6980, 473, 'clerk', 112)
    coins(7130, 418, 6, 72, 98)
    enemy(7620, 329, 'harpy', 129)
    // Final crossing. The upper route takes you to the third seal above a gap.
    flag(8105, 595)
    platform(8000, 595, 1100)
    platform(9350, 556, 931)
    platform(10500, 595, 790)
    platform(11530, 548, 1070)
    step(8410, 422)
    coins(8465, 357, 3)
    step(8834, 279)
    item(8965, 207, 'letter')
    coins(8995, 506, 7, 66, 142)
    enemy(8740, 595, 'boar', 228)
    enemy(9360, 369, 'harpy', 110)
    item(9480, 491, 'heart')
    step(9470, 402)
    step(9825, 299, 246)
    coins(9470, 344, 4)
    coins(9890, 239, 3)
    step(10220, 222, 294)
    item(10372, 162, 'seal')
    hazards.push({ x: 9890, y: 556, w: 152 })
    step(10715, 382, 256, 1.7)
    enemy(10930, 595, 'boar', 198)
    step(11140, 293)
    step(11520, 215)
    item(11640, 150, 'letter')
    coins(11140, 506, 7, 69, 130)
    enemy(11903, 548, 'clerk', 165)
  } else if (level === 3) {
    length = 22800
    for (let i = 0; i < 28; i++) {
      const x = 760 + i * 725,
        y = 350 + Math.sin(i * 1.69) * 166
      for (let j = 0; j < 5; j++) item(x + 58 * j, y + Math.sin(j * 0.72) * 38)
      if ([4, 11, 17, 25].includes(i)) item(x + 327, y, 'letter')
      if ([7, 14, 21].includes(i)) {
        flag(x, 360)
        item(x + 227, y + 26, 'heart')
      }
      enemy(x + 465, clampLane(y + 30), 'harpy', 0)
      if (i >= 5 && i % 3 !== 0) enemy(x + 640, clampLane(y > 350 ? y - 220 : y + 230), 'harpy', 0)
      if (i > 1 && i % 3 !== 1) hazards.push({ x: x + 150, y: y > 359 ? 190 : 532, w: 80 })
    }
    flag(length - 1020, 366)
  } else {
    platform(0, 600, 1280)
    step(182, 430, 233)
    step(870, 430, 233)
    for (const [x, y] of [
      [105, 295],
      [440, 175],
      [840, 175],
      [1175, 295],
    ])
      item(x, y, 'letter')
    coins(534, 464, 4, 70, 94)
    item(78, 536, 'heart')
    item(1205, 536, 'heart')
  }
  if (level < 3) {
    for (const [i, t] of tiles.filter((t) => t.kind === 'floor').entries()) {
      if (i === 0 && level === 0) continue
      const x = t.x + t.w * 0.66
      if (level === 2) {
        ornament(t.x + 40, t.y, 0, 430)
        ornament(t.x + t.w - 138, t.y, 6, 178)
      } else {
        ornament(x, t.y, i % 2 ? 0 : 2, 315 + (i % 3) * 77)
        ornament(x + 110, t.y, i % 3 === 0 ? 4 : 1, i % 3 === 0 ? 85 : 225)
        if (i % 3 === 1) ornament(t.x + 200, t.y, 3, 279)
      }
    }
    ornament(length - 165, tiles.filter((t) => t.kind === 'floor').at(-1)!.y, 5, 310)
  }
  return { length, tiles, items, foes, hazards, decor, flags }
}
const clampLane = (y: number) => Math.min(610, Math.max(168, y))
