import type { Style } from '../engine/patterns'

/**
 * Straight 4/4 behind a vocalist: block chords over a root-and-fifth bass.
 *
 * The arpeggio track is the alternative to the block chords rather than a
 * companion to them — mute one or the other depending on whether the song wants
 * a driving pad or a moving figure. Both at once is dense.
 */
export const popGroove: Style = {
  id: 'pop-groove',
  name: 'Pop Groove',
  description: 'Block chords over a root-and-fifth bass. Mute comp or arp — they are alternatives.',
  meter: [4, 4],
  bars: 2,
  defaultTempo: 100,
  tempoRange: [72, 140],
  swing: 0,
  humanise: 0.3,
  tracks: [
    {
      role: 'bass', channel: 3, program: 1, low: 28, high: 52, gain: 0.95,
      variants: [
        [
          { at: 0, dur: 1.8, vel: 0.74, tone: 0 },
          { at: 2, dur: 1.8, vel: 0.62, tone: 2 },
          { at: 4, dur: 1.8, vel: 0.72, tone: 0 },
          { at: 6, dur: 1.8, vel: 0.60, tone: 2 },
        ],
        [
          { at: 0, dur: 0.9, vel: 0.74, tone: 0 },
          { at: 1.5, dur: 0.4, vel: 0.58, tone: 0 },
          { at: 2, dur: 0.9, vel: 0.66, tone: 2 },
          { at: 3.5, dur: 0.4, vel: 0.56, tone: 0 },
          { at: 4, dur: 0.9, vel: 0.72, tone: 0 },
          { at: 5.5, dur: 0.4, vel: 0.58, tone: 0 },
          { at: 6, dur: 1.8, vel: 0.64, tone: 2 },
        ],
      ],
    },
    {
      role: 'comp', channel: 4, program: 0, low: 52, high: 74, gain: 0.9,
      variants: [
        [
          { at: 0, dur: 0.9, vel: 0.56, chord: true },
          { at: 2, dur: 0.9, vel: 0.50, chord: true },
          { at: 4, dur: 0.9, vel: 0.56, chord: true },
          { at: 6, dur: 1.4, vel: 0.50, chord: true },
        ],
        [
          { at: 0, dur: 0.4, vel: 0.56, chord: true },
          { at: 1.5, dur: 0.4, vel: 0.46, chord: true },
          { at: 2.5, dur: 0.4, vel: 0.50, chord: true },
          { at: 4, dur: 0.4, vel: 0.56, chord: true },
          { at: 5.5, dur: 0.4, vel: 0.46, chord: true },
          { at: 6.5, dur: 0.9, vel: 0.50, chord: true },
        ],
      ],
    },
    {
      role: 'arp', channel: 5, program: 2, low: 64, high: 88, gain: 0.7,
      variants: [
        [
          { at: 0, dur: 0.45, vel: 0.50, tone: 0 },
          { at: 0.5, dur: 0.45, vel: 0.42, tone: 1 },
          { at: 1, dur: 0.45, vel: 0.46, tone: 2 },
          { at: 1.5, dur: 0.45, vel: 0.42, tone: 1 },
          { at: 2, dur: 0.45, vel: 0.48, tone: 3 },
          { at: 2.5, dur: 0.45, vel: 0.42, tone: 2 },
          { at: 3, dur: 0.45, vel: 0.46, tone: 1 },
          { at: 3.5, dur: 0.45, vel: 0.40, tone: 2 },
          { at: 4, dur: 0.45, vel: 0.50, tone: 0 },
          { at: 4.5, dur: 0.45, vel: 0.42, tone: 1 },
          { at: 5, dur: 0.45, vel: 0.46, tone: 2 },
          { at: 5.5, dur: 0.45, vel: 0.42, tone: 3 },
          { at: 6, dur: 0.45, vel: 0.48, tone: 2 },
          { at: 6.5, dur: 0.45, vel: 0.42, tone: 1 },
          { at: 7, dur: 0.9, vel: 0.46, tone: 0 },
        ],
        [
          { at: 0, dur: 0.45, vel: 0.50, tone: 0 },
          { at: 0.5, dur: 0.45, vel: 0.42, tone: 2 },
          { at: 1, dur: 0.45, vel: 0.46, tone: 1 },
          { at: 1.5, dur: 0.45, vel: 0.42, tone: 2 },
          { at: 2, dur: 0.45, vel: 0.48, tone: 0 },
          { at: 2.5, dur: 0.45, vel: 0.42, tone: 2 },
          { at: 3, dur: 0.45, vel: 0.46, tone: 3 },
          { at: 3.5, dur: 0.45, vel: 0.40, tone: 2 },
          { at: 4, dur: 0.45, vel: 0.50, tone: 1 },
          { at: 4.5, dur: 0.45, vel: 0.42, tone: 2 },
          { at: 5, dur: 0.45, vel: 0.46, tone: 3 },
          { at: 5.5, dur: 0.45, vel: 0.42, tone: 2 },
          { at: 6, dur: 0.9, vel: 0.48, tone: 1 },
          { at: 7, dur: 0.9, vel: 0.44, tone: 0 },
        ],
      ],
    },
    {
      role: 'pad', channel: 6, program: 7, low: 48, high: 70, gain: 0.5,
      variants: [[
        { at: 0, dur: 3.9, vel: 0.42, chord: true },
        { at: 4, dur: 3.9, vel: 0.40, chord: true },
      ]],
    },
  ],
}
