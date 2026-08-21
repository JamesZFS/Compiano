import { describe, expect, it } from 'vitest'
import { toAudioSeconds } from './toneOutput'

describe('scheduling across two clocks', () => {
  // The audio clock starts whenever the context does; performance.now() started
  // at page load. Nothing may be assumed about the gap between them.
  const AUDIO_NOW = 12.5
  const PERF_NOW = 840_000

  it('plays an untimed message immediately', () => {
    expect(toAudioSeconds(undefined, AUDIO_NOW, PERF_NOW)).toBe(AUDIO_NOW)
  })

  it('preserves the delay of a scheduled message', () => {
    expect(toAudioSeconds(PERF_NOW + 250, AUDIO_NOW, PERF_NOW)).toBeCloseTo(AUDIO_NOW + 0.25)
    expect(toAudioSeconds(PERF_NOW + 80, AUDIO_NOW, PERF_NOW)).toBeCloseTo(AUDIO_NOW + 0.08)
  })

  it('never schedules into the past', () => {
    expect(toAudioSeconds(PERF_NOW - 500, AUDIO_NOW, PERF_NOW)).toBe(AUDIO_NOW)
  })

  it('keeps the spacing of a run of notes', () => {
    // A scale sent as one burst must come out evenly spaced, which is the whole
    // point of honouring timestamps.
    const times = [0, 220, 440, 660].map((ms) => toAudioSeconds(PERF_NOW + ms, AUDIO_NOW, PERF_NOW))
    const gaps = times.slice(1).map((t, i) => t - times[i])
    for (const gap of gaps) expect(gap).toBeCloseTo(0.22)
  })

  it('is unaffected by how far apart the two clocks are', () => {
    const a = toAudioSeconds(PERF_NOW + 100, 0.001, PERF_NOW)
    const b = toAudioSeconds(PERF_NOW + 100, 9999, PERF_NOW)
    expect(a - 0.001).toBeCloseTo(b - 9999)
  })
})
