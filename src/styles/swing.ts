import type { Style } from '../engine/patterns'

/**
 * Medium swing: walking bass and syncopated comping, no drums to lean on.
 *
 * The comping is extended to sevenths, so a plain triad in the left hand still
 * comes back as the harmony the style expects, and one variant is deliberately
 * near-empty — a soloist needs bars that are not being talked over.
 *
 * With no percussion available the groove has to come from articulation — the
 * bass walks in near-detached quarters, the comping lands off the beat and
 * stays short. Both matter more here than the notes do.
 */
export const swing: Style = {
  id: 'swing',
  name: 'Jazz Swing',
  description: 'Walking bass and syncopated seventh comping, with room left for a soloist.',
  meter: [4, 4],
  bars: 2,
  defaultTempo: 132,
  tempoRange: [90, 200],
  swing: 0.85,
  humanise: 0.45,
  tracks: [
    {
      role: 'bass', channel: 3, program: 1, low: 28, high: 52, gain: 0.95,
      variants: [
        // Root, third, fifth, sixth — the plainest walking shape there is.
        [
          { at: 0, dur: 0.85, vel: 0.70, tone: 0 },
          { at: 1, dur: 0.85, vel: 0.62, step: 2 },
          { at: 2, dur: 0.85, vel: 0.66, tone: 2 },
          { at: 3, dur: 0.85, vel: 0.62, step: 5 },
          { at: 4, dur: 0.85, vel: 0.70, tone: 0 },
          { at: 5, dur: 0.85, vel: 0.62, step: 2 },
          { at: 6, dur: 0.85, vel: 0.66, tone: 2 },
          { at: 7, dur: 0.85, vel: 0.64, step: 6 },
        ],
        // Descending approach into the next cycle.
        [
          { at: 0, dur: 0.85, vel: 0.70, tone: 0 },
          { at: 1, dur: 0.85, vel: 0.62, tone: 2 },
          { at: 2, dur: 0.85, vel: 0.66, step: 5 },
          { at: 3, dur: 0.85, vel: 0.62, tone: 2 },
          { at: 4, dur: 0.85, vel: 0.70, step: 4 },
          { at: 5, dur: 0.85, vel: 0.62, step: 3 },
          { at: 6, dur: 0.85, vel: 0.66, step: 2 },
          { at: 7, dur: 0.85, vel: 0.64, step: 1 },
        ],
      ],
    },
    {
      role: 'comp', channel: 4, program: 3, low: 52, high: 74, gain: 0.92, extend: 'seventh',
      variants: [
        [
          { at: 1.5, dur: 0.3, vel: 0.52, chord: true },
          { at: 3.5, dur: 0.3, vel: 0.46, chord: true },
          { at: 5.5, dur: 0.3, vel: 0.50, chord: true },
          { at: 7, dur: 0.5, vel: 0.44, chord: true },
        ],
        [
          { at: 0.5, dur: 0.3, vel: 0.48, chord: true },
          { at: 2, dur: 0.4, vel: 0.52, chord: true },
          { at: 4.5, dur: 0.3, vel: 0.48, chord: true },
          { at: 6.5, dur: 0.4, vel: 0.46, chord: true },
        ],
        [
          { at: 1.5, dur: 0.3, vel: 0.50, chord: true },
          { at: 2.5, dur: 0.3, vel: 0.44, chord: true },
          { at: 5, dur: 0.4, vel: 0.50, chord: true },
          { at: 6.5, dur: 0.3, vel: 0.44, chord: true },
        ],
        // Lay out. Two chords in two bars, so the soloist has the floor.
        [
          { at: 1.5, dur: 0.4, vel: 0.46, chord: true },
          { at: 6, dur: 0.6, vel: 0.42, chord: true },
        ],
      ],
    },
  ],
}
