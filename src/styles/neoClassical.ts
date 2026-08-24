import type { Style } from '../engine/patterns'

/**
 * Repetitive arpeggio figures over held roots.
 *
 * Deliberately the only style with a single variant per track and low
 * humanisation. The point is that it does not develop — variation would
 * undermine exactly the hypnotic steadiness the style is for.
 */
export const neoClassical: Style = {
  id: 'neo-classical',
  name: 'Neo-Classical Minimalism',
  description: 'One figure, repeated without variation. Steady on purpose.',
  meter: [4, 4],
  bars: 2,
  defaultTempo: 96,
  tempoRange: [66, 132],
  swing: 0,
  humanise: 0.12,
  tracks: [
    {
      role: 'bass', channel: 3, program: 1, low: 28, high: 52, gain: 0.7,
      variants: [[
        { at: 0, dur: 3.8, vel: 0.58, tone: 0 },
        { at: 4, dur: 3.8, vel: 0.54, tone: 0 },
      ]],
    },
    {
      role: 'arp', channel: 5, program: 0, low: 60, high: 88, gain: 0.85,
      variants: [[
        { at: 0, dur: 0.48, vel: 0.52, tone: 0 },
        { at: 0.5, dur: 0.48, vel: 0.42, tone: 2 },
        { at: 1, dur: 0.48, vel: 0.46, tone: 1 },
        { at: 1.5, dur: 0.48, vel: 0.42, tone: 3 },
        { at: 2, dur: 0.48, vel: 0.48, tone: 2 },
        { at: 2.5, dur: 0.48, vel: 0.42, tone: 4 },
        { at: 3, dur: 0.48, vel: 0.46, tone: 3 },
        { at: 3.5, dur: 0.48, vel: 0.42, tone: 2 },
        { at: 4, dur: 0.48, vel: 0.52, tone: 0 },
        { at: 4.5, dur: 0.48, vel: 0.42, tone: 2 },
        { at: 5, dur: 0.48, vel: 0.46, tone: 1 },
        { at: 5.5, dur: 0.48, vel: 0.42, tone: 3 },
        { at: 6, dur: 0.48, vel: 0.48, tone: 2 },
        { at: 6.5, dur: 0.48, vel: 0.42, tone: 4 },
        { at: 7, dur: 0.48, vel: 0.46, tone: 3 },
        { at: 7.5, dur: 0.48, vel: 0.42, tone: 2 },
      ]],
    },
  ],
}
