import type { Style } from '../engine/patterns'

/**
 * A floating backdrop: sustained ninth chords, one deep bass note every two
 * bars, and a right hand that moves only occasionally.
 *
 * Four bars long, so it evolves rather than loops audibly at this tempo.
 */
export const ambientTextures: Style = {
  id: 'ambient-textures',
  name: 'Ambient Textures',
  description: 'Sustained ninths over sparse deep bass. Nothing hurries.',
  meter: [4, 4],
  bars: 4,
  defaultTempo: 64,
  tempoRange: [44, 88],
  swing: 0,
  humanise: 0.55,
  tracks: [
    {
      role: 'bass', channel: 3, program: 1, low: 24, high: 45, gain: 0.75,
      variants: [
        [
          { at: 0, dur: 7.6, vel: 0.62, tone: 0 },
          { at: 8, dur: 7.6, vel: 0.56, tone: 0 },
        ],
        [
          { at: 0, dur: 7.6, vel: 0.62, tone: 0 },
          { at: 8, dur: 7.6, vel: 0.54, tone: 2 },
        ],
      ],
    },
    {
      role: 'pad', channel: 6, program: 7, low: 48, high: 76, gain: 0.8, extend: 'ninth',
      variants: [
        [
          { at: 0, dur: 7.8, vel: 0.44, chord: true, roll: 0.06 },
          { at: 8, dur: 7.8, vel: 0.40, chord: true, roll: 0.06 },
        ],
        [
          { at: 0, dur: 15.6, vel: 0.42, chord: true, roll: 0.08 },
        ],
      ],
    },
    {
      role: 'arp', channel: 5, program: 2, low: 67, high: 91, gain: 0.55,
      variants: [
        [
          { at: 0, dur: 1.4, vel: 0.40, tone: 0 },
          { at: 1.5, dur: 1.4, vel: 0.34, tone: 2 },
          { at: 3, dur: 1.8, vel: 0.36, tone: 1 },
          { at: 5.5, dur: 1.4, vel: 0.32, tone: 3 },
          { at: 8, dur: 1.4, vel: 0.38, tone: 2 },
          { at: 10, dur: 1.8, vel: 0.32, tone: 1 },
          { at: 13, dur: 2.4, vel: 0.34, tone: 0 },
        ],
        [
          { at: 1, dur: 1.8, vel: 0.38, tone: 3 },
          { at: 4, dur: 1.4, vel: 0.34, tone: 2 },
          { at: 6.5, dur: 1.8, vel: 0.36, tone: 1 },
          { at: 9, dur: 1.4, vel: 0.32, tone: 2 },
          { at: 12, dur: 2.8, vel: 0.34, tone: 0 },
        ],
      ],
    },
  ],
}
