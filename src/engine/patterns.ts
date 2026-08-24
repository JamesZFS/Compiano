/**
 * The declarative style format.
 *
 * Patterns never name absolute pitches. An event says "the third of whatever
 * chord is in force, an octave down", so one pattern serves every chord the
 * player triggers. Materialising that into notes is the arranger's job.
 */

import type { Extension } from './voicing'

export type TrackRole = 'bass' | 'comp' | 'arp' | 'pad'

export interface PatternEvent {
  /** Beats from the start of the pattern. */
  at: number
  /** Length in beats. Short values are what make a part sound articulated. */
  dur: number
  /** 0-1, scaled by track gain and humanisation before it reaches MIDI. */
  vel: number
  /**
   * Index into the chord's tones: 0 root, 1 third, 2 fifth, 3 seventh.
   * Indices past the end wrap and rise an octave, so 3 on a triad is the root
   * an octave up.
   *
   * Every degree is placed *above* the chord root, which itself sits at the
   * bottom of the track's register — so a figure written as an ascending shape
   * stays ascending on every chord.
   */
  tone?: number
  /**
   * Scale step above the chord root — for the passing and approach notes a
   * walking bass needs, which are by definition not chord tones. Used instead
   * of `tone`.
   *
   * The scale is the chord's, not the key's: where the chord states a degree
   * itself that tone wins, and the key only fills the steps left open. So step
   * 6 over a C7 is B flat, not the B natural the key would offer.
   */
  step?: number
  /** Extra octaves, applied after placement. */
  oct?: number
  /** Voice the whole chord as a block rather than a single note. */
  chord?: boolean
  /**
   * Spread a voiced chord's notes by this many beats each, lowest first — a
   * rolled chord. Small values (0.02-0.05) read as an expressive roll rather
   * than as an arpeggio.
   */
  roll?: number
}

export interface PatternTrack {
  role: TrackRole
  channel: number
  /** Casio Program Change, 0-9. There is no GM set on this instrument. */
  program: number
  /** Register this track is voiced within, as MIDI note numbers. */
  low: number
  high: number
  /** 0-1 multiplier on every velocity in the track. */
  gain: number
  /**
   * Add a seventh, or a seventh and ninth, to chords this track voices — even
   * when the player only stated a triad. Extensions follow the key, so the
   * dominant gets a flat seventh and the tonic a major one.
   */
  extend?: Extension
  /**
   * Interchangeable phrasings. One is chosen per pattern cycle, avoiding an
   * immediate repeat when there is more than one — this is what stops two bars
   * repeating identically for the whole session.
   */
  variants: PatternEvent[][]
}

export interface Style {
  id: string
  name: string
  description: string
  /** Beats per bar, beat unit. Only [3,4] and [4,4] are used so far. */
  meter: [number, number]
  /** Pattern length in bars. */
  bars: number
  defaultTempo: number
  tempoRange: [number, number]
  /**
   * 0 straight, 1 full triplet. Delays every off-beat eighth by
   * `swing / 6` of a beat.
   */
  swing: number
  /** Timing and velocity looseness, 0-1. Zero is machine-exact and sounds it. */
  humanise: number
  tracks: PatternTrack[]
}

/** Total pattern length in beats. */
export const patternBeats = (style: Style): number => style.bars * style.meter[0]

/**
 * Where an event actually falls once swing is applied. Off-beat eighths move
 * later; everything on a beat or a sixteenth subdivision stays put.
 */
export function swungPosition(at: number, swing: number): number {
  if (swing <= 0) return at
  const withinBeat = at - Math.floor(at)
  return Math.abs(withinBeat - 0.5) < 1e-6 ? at + swing / 6 : at
}
