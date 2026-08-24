import type { Style } from '../engine/patterns'

/**
 * A fingerpicked accompaniment: alternating thumb in the bass, steady broken
 * chord above it.
 *
 * No comping and no pad — the whole point is to leave the middle of the mix
 * empty for a voice or an acoustic instrument.
 */
export const slowFolk: Style = {
  id: 'slow-folk',
  name: 'Slow Folk',
  description: 'Fingerpicked broken chords over an alternating bass. Stays out of the way.',
  meter: [4, 4],
  bars: 2,
  defaultTempo: 72,
  tempoRange: [52, 104],
  swing: 0,
  humanise: 0.35,
  tracks: [
    {
      role: 'bass', channel: 3, program: 1, low: 33, high: 55, gain: 0.8,
      variants: [
        [
          { at: 0, dur: 0.9, vel: 0.66, tone: 0 },
          { at: 2, dur: 0.9, vel: 0.56, tone: 2 },
          { at: 4, dur: 0.9, vel: 0.64, tone: 0 },
          { at: 6, dur: 0.9, vel: 0.56, tone: 2 },
        ],
        [
          { at: 0, dur: 0.9, vel: 0.66, tone: 0 },
          { at: 2, dur: 0.9, vel: 0.56, tone: 2 },
          { at: 4, dur: 0.9, vel: 0.64, tone: 0 },
          { at: 5, dur: 0.45, vel: 0.50, tone: 2 },
          { at: 6, dur: 1.8, vel: 0.58, tone: 0 },
        ],
      ],
    },
    {
      role: 'arp', channel: 5, program: 0, low: 55, high: 79, gain: 0.7,
      variants: [
        [
          { at: 0, dur: 0.9, vel: 0.48, tone: 1 },
          { at: 0.5, dur: 0.45, vel: 0.38, tone: 2 },
          { at: 1, dur: 0.45, vel: 0.44, tone: 3 },
          { at: 1.5, dur: 0.45, vel: 0.38, tone: 2 },
          { at: 2, dur: 0.45, vel: 0.46, tone: 1 },
          { at: 2.5, dur: 0.45, vel: 0.38, tone: 2 },
          { at: 3, dur: 0.45, vel: 0.44, tone: 3 },
          { at: 3.5, dur: 0.45, vel: 0.36, tone: 2 },
          { at: 4, dur: 0.9, vel: 0.48, tone: 1 },
          { at: 4.5, dur: 0.45, vel: 0.38, tone: 2 },
          { at: 5, dur: 0.45, vel: 0.44, tone: 3 },
          { at: 5.5, dur: 0.45, vel: 0.38, tone: 2 },
          { at: 6, dur: 0.45, vel: 0.46, tone: 3 },
          { at: 6.5, dur: 0.45, vel: 0.38, tone: 2 },
          { at: 7, dur: 0.9, vel: 0.44, tone: 1 },
        ],
        [
          { at: 0, dur: 0.9, vel: 0.48, tone: 2 },
          { at: 0.5, dur: 0.45, vel: 0.38, tone: 3 },
          { at: 1, dur: 0.45, vel: 0.44, tone: 1 },
          { at: 1.5, dur: 0.45, vel: 0.38, tone: 3 },
          { at: 2, dur: 0.45, vel: 0.46, tone: 2 },
          { at: 2.5, dur: 0.45, vel: 0.38, tone: 3 },
          { at: 3, dur: 0.9, vel: 0.44, tone: 4 },
          { at: 4, dur: 0.9, vel: 0.48, tone: 2 },
          { at: 4.5, dur: 0.45, vel: 0.38, tone: 3 },
          { at: 5, dur: 0.45, vel: 0.44, tone: 1 },
          { at: 5.5, dur: 0.45, vel: 0.38, tone: 3 },
          { at: 6, dur: 0.9, vel: 0.46, tone: 2 },
          { at: 7, dur: 0.9, vel: 0.42, tone: 1 },
        ],
      ],
    },
  ],
}
