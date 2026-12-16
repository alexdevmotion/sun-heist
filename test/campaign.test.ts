import { test } from 'node:test'
import assert from 'node:assert/strict'
import { dt, World } from '../src/world'
import { neutral, readSave, record, fresh, stages } from '../src/content'
import { Session } from '../src/session'
import { pilot } from '../tools/driver'

test('campaign from title to credits, using only gameplay inputs', () => {
  const g = new Session()
  g.activate()
  for (let n = 0; n < stages.length; n++) {
    assert.equal(g.level, n)
    assert.equal(String(g.screen), 'brief')
    for (const line of stages[n].briefing) {
      assert.deepEqual(g.text, line)
      g.activate()
    }
    assert.equal(String(g.screen), 'play')
    const controller = pilot(),
      w = g.world
    let phases = 0
    for (let i = 0; i < 120 * 105 && g.screen === 'play'; i++) {
      g.step(dt, controller(w))
      if (w.boss.wards.length) phases |= 1 << w.boss.phase
      g.cues.length = 0
    }
    assert.equal(String(g.screen), 'won', stages[n].name + ' at ' + w.p.x)
    assert.equal(w.dead, false)
    if (n === 1 || n === 3) {
      assert.equal(w.letters, 15)
      assert.equal(w.coins, w.total)
    }
    if (n === 2) assert.equal(w.seals, 3)
    if (n === 3) assert.equal(w.eagle.hp, 0)
    if (n === 4) {
      assert.equal(w.boss.hp, 0)
      assert.equal(phases, 12)
    }
    assert.ok(g.save.best[n])
    assert.equal(g.unlocked, Math.min(n + 1, 4))
    const restored = new Session(readSave(JSON.stringify(g.save)))
    assert.equal(restored.unlocked, g.unlocked)
    for (let i = 0; i < 62; i++) g.step(1 / 60, neutral())
    g.activate()
  }
  assert.equal(String(g.screen), 'ending')
  g.activate()
  assert.equal(String(g.screen), 'credits')
  g.activate()
  assert.equal(String(g.screen), 'title')
  assert.ok(g.complete)
})

test('there are four distinct FREE letters, and all checkpoint landings have a floor', () => {
  for (let i = 0; i < 5; i++) {
    const w = new World(i)
    const letters = w.route.items.filter((t) => t.kind === 'letter')
    assert.deepEqual(
      letters.map((t) => t.id),
      [0, 1, 2, 3],
    )
    for (const [j] of w.route.flags.entries()) {
      w.checkpoint = j
      w.respawn()
      if (i !== 3) assert.ok(w.p.ground)
      assert.equal(w.p.hp, 5)
      assert.equal(w.started, false)
    }
  }
})
test('chapter lock, pause, help setting, restart, and progress on replay', () => {
  const g = new Session()
  g.activate(1)
  g.activate(4)
  assert.equal(String(g.screen), 'chapters')
  g.back()
  g.activate(2)
  g.activate(4)
  g.back()
  g.activate(0)
  g.back()
  assert.equal(g.world.maxHp, 8)
  g.step(0.067, { ...neutral(), x: 1 })
  g.back()
  const x = g.world.p.x
  for (let i = 0; i < 50; i++) g.step(0.03, { ...neutral(), x: 1 })
  assert.equal(g.world.p.x, x)
  g.activate(2)
  assert.equal(g.world.time, 0)
  const s = fresh()
  record(s, 0, { time: 32.7, hits: 4, coins: 21, letters: 3 })
  record(s, 0, { time: 35, hits: 1, coins: 10, letters: 12 })
  assert.deepEqual(s.best[0], { time: 32.7, hits: 1, coins: 21, letters: 15 })
  assert.deepEqual(readSave('{bad'), fresh())
  assert.deepEqual(readSave('{"best":[{"time":-1}],"options":{"music":"yes"}}'), fresh())
})
test('two jumps, no third, held jump rises higher, dash cooldown', () => {
  const w = new World(0),
    j = { ...neutral(), jump: true }
  w.tick(j)
  assert.ok(w.p.vy < 0)
  const v = w.p.vy
  w.tick(neutral())
  assert.ok(w.p.vy > v)
  w.tick(j)
  assert.equal(w.p.air, false)
  w.tick(neutral())
  const v2 = w.p.vy
  w.tick(j)
  assert.ok(w.p.vy > v2)
  const dash = { ...neutral(), dash: true }
  w.tick(dash)
  assert.ok(w.p.dash > 0)
  for (let i = 0; i < 25; i++) w.tick(neutral())
  w.tick(dash)
  assert.equal(w.p.dash, 0)
})
test('a late jump remains possible just beyond the edge', () => {
  const w = new World(0)
  const run = { ...neutral(), x: 1 }
  while (w.p.ground) w.tick(run)
  for (let i = 0; i < 6; i++) w.tick(run)
  w.tick({ ...run, jump: true })
  assert.ok(w.p.air && w.p.vy < 0)
})
test('fall, checkpoint, and retry do not duplicate coins', () => {
  const w = new World(0),
    drive = pilot()
  for (let i = 0; i < 1200 && w.checkpoint < 0; i++) w.tick(drive(w))
  assert.ok(w.checkpoint >= 0)
  for (let i = 0; i < 600 && !w.dead; i++) w.tick({ ...neutral(), x: 1, attack: true })
  assert.ok(w.dead)
  const bank = w.coins
  w.respawn()
  assert.ok(w.p.ground)
  assert.equal(w.coins, bank)
  assert.equal(w.p.x, w.route.flags[0].x)
  assert.equal(w.p.inv, 2)
})
test('archive gate stays closed until every seal breaks', () => {
  const w = new World(2)
  w.p.x = w.route.length - 200
  w.p.y = 595
  w.tick({ ...neutral(), attack: true })
  assert.equal(w.done, false)
  assert.equal(w.missing.length, 3)
})
test('boar catches a stationary courier only after play begins', () => {
  const w = new World(1)
  for (let i = 0; i < 400; i++) w.tick(neutral())
  assert.equal(w.time, 0)
  w.tick({ ...neutral(), attack: true })
  for (let i = 0; i < 400; i++) w.tick(neutral())
  assert.ok(w.dead)
})

test('all twenty letters are reachable through movement alone', () => {
  for (const level of [0, 1, 2, 3, 4]) {
    const w = new World(level),
      ctrl = pilot(),
      p = w.p
    let inAir = 0
    // Leave the main route to take the higher platforms in the port and library.
    const jumps =
      level === 0
        ? [1640, 1945, 3030, 3420, 6100, 6560, 7600, 7890, 8280, 8770]
        : [297, 615, 1000, 1900, 2170, 4260, 4540, 5010, 8260, 8650, 9490, 9720, 10000]
    for (let i = 0; i < 120 * 90 && !w.dead && !w.done && w.letters !== 15; i++) {
      const u = ctrl(w)
      if (p.ground) inAir = 0
      else inAir++
      if (w.arena) {
        const target = w.route.items.find((a) => a.kind === 'letter' && !a.taken)!
        u.x = Math.abs(p.x - target.x) < 39 ? 0 : Math.sign(target.x - p.x)
        u.jump = p.ground ? !w.prev.jump : inAir < 34 || inAir > 41
      } else if (level === 0 || level === 2) {
        if (jumps.some((a) => p.x > a && p.x < a + 60) && p.ground) u.jump = true
        const second = level === 0 ? [3160, 6240, 7750, 8450] : [2310, 2740, 5100]
        if (
          inAir >= 31 &&
          inAir < 67 &&
          second.some((a) => Math.abs(p.x - a) < (level === 0 ? 93 : 119))
        )
          u.jump = inAir >= 36
        if (level === 2 && p.x > 2870 && p.x < 2920) u.dash = true
        if (level === 2 && p.x > 1750 && p.x < 2600) u.attack = true
      }
      w.tick(u)
      w.cues.length = 0
    }
    assert.equal(w.letters, 15, 'Missing letter in ' + stages[level].name)
    assert.equal(w.p.hp, w.maxHp)
  }
})

test('shields absorb one hit and do not stack', () => {
  const w = new World(1)
  const drive = pilot()
  for (let n = 0; n < 120 * 38 && w.coins < 61; n++) w.tick(drive(w))
  assert.ok(w.shield)
  w.bolts.push({ x: w.p.x, y: w.p.y - 46, vx: 0, vy: 0, r: 25, kind: 'tax', life: 1 })
  w.p.swing = 0
  w.tick(neutral())
  assert.equal(w.shield, false)
  assert.equal(w.p.hp, 5)
  assert.equal(w.hits, 0)
})
test('the flight checkpoint restarts the bank fight with a fresh boss', () => {
  const w = new World(3)
  w.checkpoint = w.route.flags.length - 1
  w.hits = 1
  w.eagle.hp = 1
  w.respawn()
  assert.ok(w.blockade)
  assert.equal(w.eagle.hp, 18)
  assert.ok(w.p.inv > 0)
  const drive = pilot()
  for (let i = 0; i < 45 * 120 && !w.dead && !w.done; i++) w.tick(drive(w))
  assert.ok(w.done)
})
