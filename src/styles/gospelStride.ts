import type { Style } from '../engine/patterns'

/**
 * Stride behind a choir: bass on one and three, rolled chords on two and four.
 *
 * The comping is extended to ninths and the organ pad to sevenths, so a plain
 * triad from the left hand still comes back with the harmonic weight the style
 * needs. The small roll on each chord is what makes it sound played rather than
 * stamped.
 */
export const gospelStride: Style = {
  id: 'gospel-stride',
  name: 'Gospel Stride',
  description: 'Rolling bass, rolled ninth chords on the backbeat, organ underneath.',
  meter: [4, 4],
  bars: 2,
  defaultTempo: 92,
  tempoRange: [66, 132],
  swing: 0.2,
  humanise: 0.45,
  tracks: [
    {
      role: 'bass', channel: 3, program: 0, low: 28, high: 55, gain: 1.0,
      variants: [
        [
          { at: 0, dur: 0.45, vel: 0.76, tone: 0 },
          { at: 2, dur: 0.45, vel: 0.66, tone: 2 },
          { at: 3.5, dur: 0.3, vel: 0.56, step: 6 },
          { at: 4, dur: 0.45, vel: 0.74, tone: 0 },
          { at: 6, dur: 0.45, vel: 0.66, tone: 2 },
          { at: 7.5, dur: 0.3, vel: 0.58, step: 6 },
        ],
        // Rolling: continuous quarters walking the chord and back.
        [
          { at: 0, dur: 0.45, vel: 0.76, tone: 0 },
          { at: 1, dur: 0.45, vel: 0.58, step: 2 },
          { at: 2, dur: 0.45, vel: 0.66, tone: 2 },
          { at: 3, dur: 0.45, vel: 0.58, step: 5 },
          { at: 4, dur: 0.45, vel: 0.74, tone: 0 },
          { at: 5, dur: 0.45, vel: 0.58, step: 2 },
          { at: 6, dur: 0.45, vel: 0.66, tone: 2 },
          { at: 7, dur: 0.45, vel: 0.60, step: 6 },
        ],
      ],
    },
    {
      role: 'comp', channel: 4, program: 0, low: 50, high: 74, gain: 0.85, extend: 'ninth',
      variants: [
        [
          { at: 1, dur: 0.8, vel: 0.56, chord: true, roll: 0.03 },
          { at: 3, dur: 0.8, vel: 0.52, chord: true, roll: 0.03 },
          { at: 5, dur: 0.8, vel: 0.56, chord: true, roll: 0.03 },
          { at: 7, dur: 0.9, vel: 0.54, chord: true, roll: 0.045 },
        ],
        [
          { at: 1, dur: 0.6, vel: 0.56, chord: true, roll: 0.03 },
          { at: 2.5, dur: 0.35, vel: 0.44, chord: true },
          { at: 3, dur: 0.8, vel: 0.52, chord: true, roll: 0.03 },
          { at: 5, dur: 0.6, vel: 0.56, chord: true, roll: 0.03 },
          { at: 6.5, dur: 0.35, vel: 0.44, chord: true },
          { at: 7, dur: 0.9, vel: 0.54, chord: true, roll: 0.045 },
        ],
      ],
    },
    {
      role: 'pad', channel: 6, program: 9, low: 48, high: 72, gain: 0.45, extend: 'seventh',
      variants: [[
        { at: 0, dur: 3.9, vel: 0.40, chord: true },
        { at: 4, dur: 3.9, vel: 0.38, chord: true },
      ]],
    },
  ],
}
