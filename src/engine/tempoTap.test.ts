import { describe, expect, it } from 'vitest'
import { foldTempo, TempoTap } from './tempoTap'

/** Feed onsets spaced `gap` ms apart, with optional jitter. */
function play(gap: number, count: number, jitter = 0): TempoTap {
  const tap = new TempoTap()
  let t = 1000
  for (let i = 0; i < count; i++) {
    tap.add(t)
    t += gap + (jitter ? (i % 2 ? jitter : -jitter) : 0)
  }
  return tap
}

describe('tempo estimation', () => {
  it('needs a few onsets before it will guess', () => {
    expect(play(500, 2).estimate).toBeNull()
    expect(play(500, 3).estimate).toBeNull()
    expect(play(500, 4).estimate).not.toBeNull()
  })

  it('reads a steady pulse exactly', () => {
    expect(play(500, 8).estimate!.bpm).toBe(120)
    expect(play(750, 8).estimate!.bpm).toBe(80)
  })

  it('tolerates a human amount of unevenness', () => {
    const est = play(500, 10, 18).estimate!
    expect(est.bpm).toBeGreaterThanOrEqual(117)
    expect(est.bpm).toBeLessThanOrEqual(123)
  })

  it('is less confident the more uneven the playing', () => {
    expect(play(500, 10, 2).estimate!.confidence)
      .toBeGreaterThan(play(500, 10, 40).estimate!.confidence)
  })

  it('ignores a single fumbled note', () => {
    const tap = new TempoTap()
    let t = 1000
    for (const gap of [500, 500, 500, 260, 740, 500, 500, 500]) {
      tap.add(t)
      t += gap
    }
    expect(tap.estimate!.bpm).toBe(120)
  })

  it('starts over after a long gap', () => {
    const tap = new TempoTap()
    ;[0, 500, 1000, 1500].forEach((t) => tap.add(t))
    expect(tap.estimate).not.toBeNull()
    tap.add(9000)
    expect(tap.count).toBe(1)
    expect(tap.estimate).toBeNull()
  })

  it('folds fast and slow playing into a countable range', () => {
    expect(foldTempo(300)).toBe(150)
    expect(foldTempo(40)).toBe(80)
    expect(foldTempo(120)).toBe(120)
    // Sixteenths at 140 read as 280 raw, which folds back to the real tempo.
    expect(play(60000 / 280, 8).estimate!.bpm).toBe(140)
  })

  it('resets on demand', () => {
    const tap = play(500, 8)
    tap.reset()
    expect(tap.count).toBe(0)
    expect(tap.estimate).toBeNull()
  })
})
