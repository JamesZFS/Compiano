import type { Style } from '../engine/patterns'

/**
 * Light, late, and mostly silent.
 *
 * Four bars long because the pauses are the style — a two-bar pattern cannot
 * hold a rest long enough to sound deliberate. The comping is extended to
 * ninths and played softly; the bass states the chord and then gets out of the
 * way.
 */
export const coolJazz: Style = {
  id: 'cool-jazz',
  name: 'Cool Jazz',
  description: 'Soft ninth voicings and long pauses. Leaves most of the bar empty.',
  meter: [4, 4],
  bars: 4,
  defaultTempo: 84,
  tempoRange: [60, 120],
  swing: 0.62,
  humanise: 0.5,
  tracks: [
    {
      role: 'bass', channel: 3, program: 1, low: 28, high: 52, gain: 0.72,
      variants: [
        [
          { at: 0, dur: 1.6, vel: 0.60, tone: 0 },
          { at: 3.5, dur: 0.8, vel: 0.48, tone: 2 },
          { at: 8, dur: 1.6, vel: 0.58, tone: 0 },
          { at: 11.5, dur: 0.8, vel: 0.48, step: 5 },
        ],
        [
          { at: 0, dur: 1.8, vel: 0.60, tone: 0 },
          { at: 4, dur: 0.9, vel: 0.50, step: 4 },
          { at: 8, dur: 1.6, vel: 0.56, tone: 2 },
          { at: 12, dur: 1.8, vel: 0.58, tone: 0 },
        ],
        [
          { at: 0.5, dur: 1.4, vel: 0.58, tone: 0 },
          { at: 6, dur: 1.2, vel: 0.50, tone: 2 },
          { at: 10, dur: 1.4, vel: 0.54, step: 6 },
        ],
      ],
    },
    {
      role: 'comp', channel: 4, program: 3, low: 52, high: 76, gain: 0.7, extend: 'ninth',
      variants: [
        [
          { at: 1.5, dur: 0.6, vel: 0.46, chord: true },
          { at: 6, dur: 0.9, vel: 0.42, chord: true },
          { at: 10.5, dur: 0.6, vel: 0.46, chord: true },
          { at: 13, dur: 1.4, vel: 0.40, chord: true, roll: 0.03 },
        ],
        [
          { at: 0.5, dur: 0.5, vel: 0.44, chord: true },
          { at: 4.5, dur: 0.8, vel: 0.42, chord: true },
          { at: 9, dur: 0.6, vel: 0.46, chord: true },
          { at: 14.5, dur: 1.0, vel: 0.40, chord: true, roll: 0.03 },
        ],
        [
          { at: 2, dur: 1.0, vel: 0.44, chord: true, roll: 0.025 },
          { at: 7.5, dur: 0.5, vel: 0.40, chord: true },
          { at: 12, dur: 1.6, vel: 0.44, chord: true, roll: 0.03 },
        ],
      ],
    },
  ],
}
