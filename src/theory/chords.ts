import { mod12, pitchClassName, type PitchClass } from './notes'

export type ChordQuality =
  | 'maj' | 'min' | 'dim' | 'aug' | 'sus2' | 'sus4' | 'power'
  | 'maj7' | 'dom7' | 'min7' | 'm7b5' | 'dim7' | 'minMaj7' | 'maj6' | 'min6'

/**
 * Semitones above the root. Order within each array does not matter; matching
 * compares sets.
 */
export const CHORD_TEMPLATES: Record<ChordQuality, number[]> = {
  power: [0, 7],
  maj: [0, 4, 7],
  min: [0, 3, 7],
  dim: [0, 3, 6],
  aug: [0, 4, 8],
  sus2: [0, 2, 7],
  sus4: [0, 5, 7],
  maj7: [0, 4, 7, 11],
  dom7: [0, 4, 7, 10],
  min7: [0, 3, 7, 10],
  m7b5: [0, 3, 6, 10],
  dim7: [0, 3, 6, 9],
  minMaj7: [0, 3, 7, 11],
  maj6: [0, 4, 7, 9],
  min6: [0, 3, 7, 9],
}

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
