import type { Style } from '../engine/patterns'

/**
 * Twelve-eight feel over 4/4: the boogie bass figure of root, fifth, sixth,
 * fifth, with organ stabs on the backbeat.
 *
 * The bass figure carries the whole groove, so its shuffle and its short note
 * lengths are the parts to tune first if it does not feel right.
 */
export const bluesShuffle: Style = {
  id: 'blues-shuffle',
  name: 'Blues Shuffle',
  description: 'Boogie bass figure and organ backbeat. The most forgiving key to solo in.',
  meter: [4, 4],
  bars: 2,
  defaultTempo: 104,
  tempoRange: [72, 160],
  swing: 0.9,
  humanise: 0.4,
  tracks: [
    {
      role: 'bass', channel: 3, program: 0, low: 28, high: 55, gain: 1.0,
      variants: [
        [
          { at: 0, dur: 0.4, vel: 0.72, tone: 0 },
          { at: 0.5, dur: 0.4, vel: 0.62, tone: 2 },
          { at: 1, dur: 0.4, vel: 0.68, step: 5 },
          { at: 1.5, dur: 0.4, vel: 0.62, tone: 2 },
          { at: 2, dur: 0.4, vel: 0.70, tone: 0 },
          { at: 2.5, dur: 0.4, vel: 0.60, tone: 2 },
          { at: 3, dur: 0.4, vel: 0.68, step: 5 },
          { at: 3.5, dur: 0.4, vel: 0.60, tone: 2 },
          { at: 4, dur: 0.4, vel: 0.72, tone: 0 },
          { at: 4.5, dur: 0.4, vel: 0.62, tone: 2 },
          { at: 5, dur: 0.4, vel: 0.68, step: 5 },
          { at: 5.5, dur: 0.4, vel: 0.62, tone: 2 },
          { at: 6, dur: 0.4, vel: 0.70, tone: 0 },
          { at: 6.5, dur: 0.4, vel: 0.60, tone: 2 },
          { at: 7, dur: 0.4, vel: 0.68, step: 5 },
          { at: 7.5, dur: 0.4, vel: 0.62, tone: 2 },
        ],
        // Flattened seventh on the second bar — the blues inflection.
        [
          { at: 0, dur: 0.4, vel: 0.72, tone: 0 },
          { at: 0.5, dur: 0.4, vel: 0.62, tone: 2 },
          { at: 1, dur: 0.4, vel: 0.68, step: 5 },
          { at: 1.5, dur: 0.4, vel: 0.62, tone: 2 },
          { at: 2, dur: 0.4, vel: 0.70, tone: 0 },
          { at: 2.5, dur: 0.4, vel: 0.60, tone: 2 },
          { at: 3, dur: 0.4, vel: 0.68, step: 6 },
          { at: 3.5, dur: 0.4, vel: 0.60, step: 5 },
          { at: 4, dur: 0.4, vel: 0.72, tone: 0 },
          { at: 4.5, dur: 0.4, vel: 0.62, tone: 2 },
          { at: 5, dur: 0.4, vel: 0.68, step: 5 },
          { at: 5.5, dur: 0.4, vel: 0.62, tone: 2 },
          { at: 6, dur: 0.4, vel: 0.70, step: 6 },
          { at: 6.5, dur: 0.4, vel: 0.60, step: 5 },
          { at: 7, dur: 0.4, vel: 0.68, tone: 2 },
          { at: 7.5, dur: 0.4, vel: 0.62, tone: 0 },
        ],
      ],
    },
    {
      role: 'comp', channel: 4, program: 9, low: 55, high: 76, gain: 0.92,
      variants: [
        [
          { at: 1, dur: 0.35, vel: 0.52, chord: true },
          { at: 3, dur: 0.35, vel: 0.50, chord: true },
          { at: 5, dur: 0.35, vel: 0.52, chord: true },
          { at: 7, dur: 0.35, vel: 0.50, chord: true },
        ],
        [
          { at: 1, dur: 0.35, vel: 0.52, chord: true },
          { at: 2.5, dur: 0.3, vel: 0.42, chord: true },
          { at: 3, dur: 0.35, vel: 0.50, chord: true },
          { at: 5, dur: 0.35, vel: 0.52, chord: true },
          { at: 6.5, dur: 0.3, vel: 0.42, chord: true },
          { at: 7, dur: 0.35, vel: 0.48, chord: true },
        ],
      ],
    },
  ],
}
