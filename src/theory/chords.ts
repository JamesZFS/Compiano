import { mod12, pitchClassName, type PitchClass } from './notes'

export type ChordQuality =
  | 'maj' | 'min' | 'dim' | 'aug' | 'sus2' | 'sus4' | 'power'
  | 'maj7' | 'dom7' | 'min7' | 'm7b5' | 'dim7' | 'minMaj7' | 'maj6' | 'min6'

/**
 * One tone of a chord: which generic scale step it occupies, and how many
 * semitones above the root it sits.
 *
 * The step cannot be inferred from the semitones — six semitones is a
 * diminished fifth in dim and m7♭5, occupying the fifth's step, but would be an
 * augmented fourth elsewhere. Pairing them here makes them impossible to
 * misalign.
 */
export type ChordTone = readonly [step: number, semitones: number]

/** Steps: 0 root, 1 second, 2 third, 3 fourth, 4 fifth, 5 sixth, 6 seventh. */
export const CHORD_TONES: Record<ChordQuality, readonly ChordTone[]> = {
  power:   [[0, 0], [4, 7]],
  maj:     [[0, 0], [2, 4], [4, 7]],
  min:     [[0, 0], [2, 3], [4, 7]],
  dim:     [[0, 0], [2, 3], [4, 6]],
  aug:     [[0, 0], [2, 4], [4, 8]],
  sus2:    [[0, 0], [1, 2], [4, 7]],
  sus4:    [[0, 0], [3, 5], [4, 7]],
  maj7:    [[0, 0], [2, 4], [4, 7], [6, 11]],
  dom7:    [[0, 0], [2, 4], [4, 7], [6, 10]],
  min7:    [[0, 0], [2, 3], [4, 7], [6, 10]],
  m7b5:    [[0, 0], [2, 3], [4, 6], [6, 10]],
  dim7:    [[0, 0], [2, 3], [4, 6], [6, 9]],
  minMaj7: [[0, 0], [2, 3], [4, 7], [6, 11]],
  maj6:    [[0, 0], [2, 4], [4, 7], [5, 9]],
  min6:    [[0, 0], [2, 3], [4, 7], [5, 9]],
}

/**
 * Semitones above the root, derived from CHORD_TONES. Order does not matter;
 * matching compares sets.
 */
export const CHORD_TEMPLATES = Object.fromEntries(
  Object.entries(CHORD_TONES).map(([quality, tones]) => [quality, tones.map(([, s]) => s)]),
) as Record<ChordQuality, number[]>

const SUFFIX: Record<ChordQuality, string> = {
  maj: '', min: 'm', dim: 'dim', aug: 'aug', sus2: 'sus2', sus4: 'sus4', power: '5',
  maj7: 'maj7', dom7: '7', min7: 'm7', m7b5: 'm7♭5', dim7: 'dim7',
  minMaj7: 'mMaj7', maj6: '6', min6: 'm6',
}

export interface ChordSymbol {
  root: PitchClass
  quality: ChordQuality
  /** Sounding bass pitch class. Differs from root when the chord is inverted. */
  bass: PitchClass
  /** 0-1. Below ~0.5 means the reading was a guess worth showing tentatively. */
  confidence: number
  /** Pitch classes the reading was derived from. */
  pitchClasses: PitchClass[]
}

/** Pitch classes of a chord, root position. */
export const chordPitchClasses = (root: PitchClass, quality: ChordQuality): PitchClass[] =>
  CHORD_TEMPLATES[quality].map((i) => mod12(root + i))

/** "Cm7", "G7/B", "F#dim". */
export function formatChord(sym: ChordSymbol, flats = false): string {
  const base = `${pitchClassName(sym.root, flats)}${SUFFIX[sym.quality]}`
  return sym.bass === sym.root ? base : `${base}/${pitchClassName(sym.bass, flats)}`
}

/** Whether two readings name the same chord, ignoring inversion and confidence. */
export const sameChord = (a: ChordSymbol | null, b: ChordSymbol | null): boolean =>
  !!a && !!b && a.root === b.root && a.quality === b.quality
