/** Pitch primitives. Everything here is pure and MIDI-agnostic. */

/** 0-11, C through B. */
export type PitchClass = number

export const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
export const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']

/** Positive modulo — JS `%` keeps the sign of the dividend, which is never what we want here. */
export const mod12 = (n: number): PitchClass => ((n % 12) + 12) % 12

export const pitchClass = (note: number): PitchClass => mod12(note)

export const octaveOf = (note: number): number => Math.floor(note / 12) - 1

/** MIDI 60 is C4, matching the Casio manual's convention. */
export const noteName = (note: number, flats = false): string =>
  `${(flats ? FLAT_NAMES : SHARP_NAMES)[pitchClass(note)]}${octaveOf(note)}`

export const pitchClassName = (pc: PitchClass, flats = false): string =>
  (flats ? FLAT_NAMES : SHARP_NAMES)[mod12(pc)]

/** Ascending distance from `from` up to `to`, 0-11. */
export const intervalFrom = (from: number, to: number): number => mod12(to - from)

/** Unique pitch classes present, ascending. */
export function uniquePitchClasses(notes: number[]): PitchClass[] {
  return [...new Set(notes.map(pitchClass))].sort((a, b) => a - b)
}

/** The lowest sounding note, which carries most of the harmonic weight. */
export function lowestNote(notes: number[]): number | null {
  return notes.length ? notes.reduce((a, b) => (b < a ? b : a)) : null
}
