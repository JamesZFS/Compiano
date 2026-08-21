import type { ChordQuality } from './chords'
import { mod12, pitchClassName, type PitchClass } from './notes'

export type Mode = 'major' | 'minor'

export interface Key {
  root: PitchClass
  mode: Mode
}

/** Natural minor. Harmonic and melodic variants are handled as alterations, not modes. */
export const SCALE_STEPS: Record<Mode, number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
}

/** Triad quality on each scale degree. */
export const DIATONIC_TRIADS: Record<Mode, ChordQuality[]> = {
  major: ['maj', 'min', 'min', 'maj', 'maj', 'min', 'dim'],
  minor: ['min', 'dim', 'maj', 'min', 'min', 'maj', 'maj'],
}

/** Seventh chord quality on each scale degree. */
export const DIATONIC_SEVENTHS: Record<Mode, ChordQuality[]> = {
  major: ['maj7', 'min7', 'min7', 'maj7', 'dom7', 'min7', 'm7b5'],
  minor: ['min7', 'm7b5', 'maj7', 'min7', 'min7', 'maj7', 'dom7'],
}

/**
 * How strongly each degree pulls as a chord root. Used to break ties when
 * several readings of the same notes are equally valid — a G major in the key
 * of C is a likelier intention than a B diminished.
 */
export const DEGREE_WEIGHT: Record<Mode, number[]> = {
  major: [1.0, 0.65, 0.5, 0.85, 0.9, 0.7, 0.35],
  minor: [1.0, 0.4, 0.7, 0.8, 0.85, 0.7, 0.6],
}

/** Semitone offsets of the major scale, used when the key gives no guidance. */
export const MAJOR_STEPS = SCALE_STEPS.major

export const keyPitchClasses = (key: Key): PitchClass[] =>
  SCALE_STEPS[key.mode].map((s) => mod12(key.root + s))

export const isInKey = (note: number, key: Key): boolean =>
  keyPitchClasses(key).includes(mod12(note))

/** Scale degree 0-6, or null if the pitch is chromatic. */
export function degreeOf(note: number, key: Key): number | null {
  const i = SCALE_STEPS[key.mode].indexOf(mod12(note - key.root))
  return i === -1 ? null : i
}

/** The diatonic chord built on a scale degree. */
export function diatonicChord(degree: number, key: Key, seventh = false): {
  root: PitchClass
  quality: ChordQuality
} {
  const d = ((degree % 7) + 7) % 7
  return {
    root: mod12(key.root + SCALE_STEPS[key.mode][d]),
    quality: (seventh ? DIATONIC_SEVENTHS : DIATONIC_TRIADS)[key.mode][d],
  }
}

/**
 * Pull a note to the nearest pitch inside the key.
 *
 * Ties go downward, which sounds more like a blue note leaning into a chord
 * tone than an upward scoop does. Preserves octave.
 */
export function snapToKey(note: number, key: Key): number {
  if (isInKey(note, key)) return note
  const scale = SCALE_STEPS[key.mode]
  for (let d = 1; d <= 6; d++) {
    if (scale.includes(mod12(note - d - key.root))) return note - d
    if (scale.includes(mod12(note + d - key.root))) return note + d
  }
  return note
}

/**
 * Krumhansl-Schmuckler key finding: correlate a pitch-class duration histogram
 * against empirically derived tonal hierarchy profiles, for all 24 keys.
 */
const PROFILE: Record<Mode, number[]> = {
  major: [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88],
  minor: [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17],
}

function correlate(a: number[], b: number[]): number {
  const n = a.length
  const ma = a.reduce((x, y) => x + y, 0) / n
  const mb = b.reduce((x, y) => x + y, 0) / n
  let num = 0, da = 0, db = 0
  for (let i = 0; i < n; i++) {
    const x = a[i] - ma, y = b[i] - mb
    num += x * y; da += x * x; db += y * y
  }
  const den = Math.sqrt(da * db)
  return den === 0 ? 0 : num / den
}

/**
 * Best-fitting key for a 12-slot pitch-class histogram, with a score in -1..1.
 * A score below ~0.5 means there is not enough evidence to act on.
 */
export function inferKey(histogram: number[]): { key: Key; score: number } {
  let best: { key: Key; score: number } = { key: { root: 0, mode: 'major' }, score: -Infinity }
  for (const mode of ['major', 'minor'] as Mode[]) {
    for (let root = 0; root < 12; root++) {
      const rotated = Array.from({ length: 12 }, (_, i) => histogram[mod12(i + root)])
      const score = correlate(rotated, PROFILE[mode])
      if (score > best.score) best = { key: { root, mode }, score }
    }
  }
  return best
}

/*
 * Keys written with flats in their signature. Anything else takes sharps, and C
 * major / A minor take sharps by convention on the rare chromatic note.
 */
const FLAT_MAJOR_KEYS = new Set([5, 10, 3, 8, 1, 6])
const FLAT_MINOR_KEYS = new Set([2, 7, 0, 5, 10, 3])

/** Whether chords in this key should be spelled with flats. */
export const preferFlats = (key: Key): boolean =>
  key.mode === 'major' ? FLAT_MAJOR_KEYS.has(key.root) : FLAT_MINOR_KEYS.has(key.root)

export const formatKey = (key: Key, flats = false): string =>
  `${pitchClassName(key.root, flats)} ${key.mode}`
