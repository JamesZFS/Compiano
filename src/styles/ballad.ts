import type { Style } from '../engine/patterns'

/**
 * Slow 4/4, straight eighths, sustained. The easiest style to sound good over
 * and the gentlest to improvise against, so it is the sensible default.
 *
 * Programs are a first guess and are meant to be tuned by ear on the
 * instrument — there are only ten to choose from.
 */
export const ballad: Style = {
  id: 'ballad',
  name: 'Ballad',
  description: 'Slow and sustained, with a strings pad. Forgiving to solo over.',
  meter: [4, 4],
  bars: 2,
  defaultTempo: 72,
  tempoRange: [56, 96],
  swing: 0,
  humanise: 0.35,
  tracks: [
    {
      role: 'bass', channel: 3, program: 1, low: 28, high: 52, gain: 0.95,
      variants: [
        [
          { at: 0, dur: 1.8, vel: 0.72, tone: 0 },
          { at: 2, dur: 1.8, vel: 0.58, tone: 2 },
          { at: 4, dur: 1.8, vel: 0.70, tone: 0 },
          { at: 6, dur: 1.8, vel: 0.56, tone: 2 },
        ],
        [
          { at: 0, dur: 3.8, vel: 0.72, tone: 0 },
          { at: 4, dur: 1.8, vel: 0.68, tone: 0 },
          { at: 6, dur: 1.8, vel: 0.56, tone: 2 },
        ],
      ],
    },
    {
      role: 'comp', channel: 4, program: 1, low: 52, high: 76, gain: 0.95,
      variants: [
        [
          { at: 1, dur: 0.9, vel: 0.50, chord: true },
          { at: 2.5, dur: 0.5, vel: 0.42, chord: true },
          { at: 5, dur: 0.9, vel: 0.50, chord: true },
          { at: 6.5, dur: 1.4, vel: 0.45, chord: true },
        ],
        [
          { at: 1.5, dur: 0.9, vel: 0.48, chord: true },
          { at: 3, dur: 0.9, vel: 0.44, chord: true },
          { at: 5, dur: 0.9, vel: 0.50, chord: true },
          { at: 7, dur: 0.9, vel: 0.42, chord: true },
        ],
      ],
    },
    {
      role: 'arp', channel: 5, program: 0, low: 64, high: 91, gain: 0.85,
      variants: [
        [
          { at: 0, dur: 0.45, vel: 0.46, tone: 0 },
          { at: 0.5, dur: 0.45, vel: 0.40, tone: 1 },
          { at: 1, dur: 0.45, vel: 0.44, tone: 2 },
          { at: 1.5, dur: 0.45, vel: 0.40, tone: 3 },
          { at: 2, dur: 0.45, vel: 0.46, tone: 2 },
          { at: 2.5, dur: 0.45, vel: 0.40, tone: 1 },
          { at: 3, dur: 0.45, vel: 0.42, tone: 2 },
          { at: 3.5, dur: 0.45, vel: 0.38, tone: 3 },
          { at: 4, dur: 0.45, vel: 0.46, tone: 0 },
          { at: 4.5, dur: 0.45, vel: 0.40, tone: 2 },
          { at: 5, dur: 0.45, vel: 0.44, tone: 1 },
          { at: 5.5, dur: 0.45, vel: 0.40, tone: 2 },
          { at: 6, dur: 0.45, vel: 0.44, tone: 3 },
          { at: 6.5, dur: 0.45, vel: 0.38, tone: 2 },
          { at: 7, dur: 0.9, vel: 0.42, tone: 1 },
        ],
        [
          { at: 0, dur: 0.9, vel: 0.44, tone: 0 },
          { at: 1, dur: 0.45, vel: 0.40, tone: 2 },
          { at: 1.5, dur: 0.45, vel: 0.38, tone: 3 },
          { at: 2, dur: 0.9, vel: 0.44, tone: 1 },
          { at: 3, dur: 0.9, vel: 0.40, tone: 2 },
          { at: 4, dur: 0.9, vel: 0.44, tone: 3 },
          { at: 5, dur: 0.45, vel: 0.38, tone: 2 },
          { at: 5.5, dur: 0.45, vel: 0.38, tone: 1 },
          { at: 6, dur: 1.8, vel: 0.42, tone: 0 },
        ],
      ],
    },
    {
      role: 'pad', channel: 6, program: 7, low: 48, high: 72, gain: 0.80,
      variants: [
        [
          { at: 0, dur: 3.9, vel: 0.40, chord: true },
          { at: 4, dur: 3.9, vel: 0.38, chord: true },
        ],
      ],
    },
  ],
}
