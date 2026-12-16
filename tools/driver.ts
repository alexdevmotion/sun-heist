import { World, dt } from '../src/world'
import { neutral, clamp } from '../src/content'

// Deterministic playtester. Only reads the level and returns controller inputs.
export function pilot() {
  let inAir = 0
  return function input(w: World) {
    const u = neutral(),
      p = w.p
    u.attack = true
    u.x = 1
    if (w.flight) {
      u.x = 0
      const goal = w.route.items.find((a) => !a.taken && a.x > p.x + 50 && a.kind !== 'heart')
      if (goal) u.y = Math.abs(goal.y + 44 - p.y) < 17 ? 0 : Math.sign(goal.y + 44 - p.y)
      if (w.blockade) u.y = clamp((w.eagle.y + 44 - p.y) / 60, -1, 1)
    } else if (w.arena) {
      const b = w.boss
      const goal =
        b.wards.reduce(
          (best, a) => (Math.abs(a.x - p.x) < Math.abs(best.x - p.x) ? a : best),
          b.wards[0],
        ) ?? b
      u.x = Math.abs(goal.x - p.x) < 63 ? 0 : Math.sign(goal.x - p.x)
      u.jump =
        !!(
          p.ground &&
          (goal.y < p.y - 166 || w.bolts.some((b) => b.kind === 'wave' && Math.abs(b.x - p.x) < 155))
        ) ||
        (!p.ground && p.vy < 0)
      if (b.warning > 0.1 && b.pattern === 2) u.x = p.x > 640 ? -1 : 1
    } else {
      if (p.ground) inAir = 0
      else inAir += dt
      const edge = p.ground ? p.ground.x + p.ground.w - p.x : Infinity
      const spike = w.route.hazards.find((h) => h.x > p.x - 40 && h.x < p.x + 123)
      u.jump = !!(p.ground && (edge < 25 || spike)) || (inAir > 0 && inAir < 0.42)
      u.attack =
        w.foes.some((e) => e.hp > 0 && e.x > p.x - 77 && e.x < p.x + 169) ||
        w.missing.some((a) => Math.abs(a.x - p.x) < 146)
      if (w.level === 0 && p.x > 8500 && p.x < 8660) u.jump = true
      if (w.level === 2) {
        const x = p.x
        if (p.ground && [298, 615, 1000, 9400, 9635, 10000].some((j) => x >= j && x <= j + 71))
          u.jump = true
      }
    }
    return u
  }
}

if (process.argv[1].endsWith('driver.ts'))
  for (let l = 0; l < 5; l++) {
    const w = new World(l),
      controller = pilot()
    for (let i = 0; i < 120 * 140; i++) {
      w.tick(controller(w))
      if (
        w.cues.includes('hurt') ||
        w.cues.includes('loss') ||
        w.cues.includes('seal') ||
        w.dead ||
        (w.arena && w.cues.includes('hit'))
      )
        console.log(
          l,
          w.time.toFixed(2),
          ~~w.p.x,
          ~~w.p.y,
          w.cues,
          w.p.hp,
          w.letters,
          w.seals,
          w.boss.hp,
        )
      w.cues.length = 0
      if (w.done || w.dead || w.p.x > w.route.length - 36) break
    }
    console.log(l, {
      x: w.p.x,
      time: w.time,
      hp: w.p.hp,
      kills: w.kills,
      boss: w.boss.hp,
      coins: w.coins,
      total: w.total,
      seals: w.seals,
      letters: w.letters,
      done: w.done,
    })
  }
