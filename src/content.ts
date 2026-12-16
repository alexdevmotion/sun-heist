export const stages = [
  {
    id: 'port',
    name: 'The Paywall',
    region: 'Helios Harbor',
    goal: 'Get the invoice to the gate',
    briefing: [
      ['Pip', 'Bad news, Kora. Olympus just put the sun on a subscription.'],
      ['Kora', 'What happens if we don’t pay?'],
      ['Pip', 'We keep the moon. With ads.'],
      ['Kora', 'Right. Let’s return this invoice in person.'],
    ],
    verdict: 'Your complaint has been filed under “weather”.',
  },
  {
    id: 'gorge',
    name: 'A Running Cost',
    region: 'The Royal Aqueduct',
    goal: 'Outrun the collection boar',
    briefing: [
      ['Pip', 'They’ve sent a collection agent.'],
      ['Kora', 'Is that a fifteen-ton brass pig?'],
      ['Pip', 'With excellent references. Run.'],
    ],
    verdict: 'Your debt has been sold to a smaller pig.',
  },
  {
    id: 'library',
    name: 'Fine Print',
    region: 'Archives of Eternity',
    goal: 'Break the three wax seals',
    briefing: [
      ['Kora', 'The deed to the sun. Who signed this?'],
      ['Pip', 'Everyone. It was in the cookie policy.'],
      ['Kora', 'Let’s see what’s under those three seals.'],
    ],
    verdict: 'You have successfully rejected all cookies.',
  },
  {
    id: 'sky',
    name: 'Air Fare',
    region: 'The Upper Atmosphere',
    goal: 'Fly through the blockade',
    briefing: [
      ['Pip', 'The vault’s in the cloud. Good thing your sandals have wings.'],
      ['Kora', 'I thought those were decorative.'],
      ['Pip', 'So did I. Hold on.'],
    ],
    verdict: 'Your flight arrived early. A penalty will apply.',
  },
  {
    id: 'vault',
    name: 'Hostile Takeover',
    region: 'The Solar Reserve',
    goal: 'Defeat Midas Major',
    briefing: [
      ['Midas Major', 'Before I came along, the sun just sat there. Giving away light.'],
      ['Kora', 'It also grew our food.'],
      ['Midas Major', 'Exactly! Two revenue streams.'],
    ],
    verdict: 'Daylight is back in the public domain.',
  },
] as const
export const numerals = ['I', 'II', 'III', 'IV', 'V']
export type Stage = (typeof stages)[number]
export const W = 1280,
  H = 720
export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))
export const mix = (a: number, b: number, q: number) => a + (b - a) * q
export type Input = { x: number; y: number; jump: boolean; attack: boolean; dash: boolean }
export const neutral = (): Input => ({ x: 0, y: 0, jump: false, attack: false, dash: false })
export type Options = {
  music: boolean
  fx: boolean
  assist: boolean
  motion: boolean
  dialogue: boolean
}
export type RecordEntry = { coins: number; time: number; letters: number; hits: number }
export type Save = { best: (RecordEntry | null)[]; options: Options }
export function fresh(): Save {
  return {
    best: stages.map(() => null),
    options: { music: true, fx: true, assist: false, motion: true, dialogue: true },
  }
}
export function readSave(data: string | null): Save {
  const save = fresh()
  try {
    const obj = JSON.parse(data || 'null')
    for (const k of Object.keys(save.options) as (keyof Options)[]) {
      if (typeof obj?.options?.[k] === 'boolean') save.options[k] = obj.options[k]
    }
    for (let i = 0; i < stages.length; i++) {
      const b = obj?.best?.[i]
      if (!b || ![b.time, b.coins, b.letters, b.hits].every((n) => Number.isFinite(n) && n >= 0)) break
      save.best[i] = { time: b.time, coins: b.coins, letters: b.letters, hits: b.hits }
    }
  } catch {
    /* A damaged save starts a fresh campaign. */
  }
  return save
}
export function record(save: Save, i: number, current: RecordEntry) {
  const best = save.best[i] ?? current
  save.best[i] = {
    coins: Math.max(best.coins, current.coins),
    letters: best.letters | current.letters,
    time: Math.min(best.time, current.time),
    hits: Math.min(best.hits, current.hits),
  }
}
export const timeString = (t: number) =>
  Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0')
