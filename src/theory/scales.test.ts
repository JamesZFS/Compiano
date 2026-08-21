import { describe, expect, it } from 'vitest'
import {
  degreeOf, diatonicChord, formatKey, inferKey, isInKey, keyPitchClasses, preferFlats,
  snapToKey, type Key,
} from './scales'

const C_MAJOR: Key = { root: 0, mode: 'major' }
const A_MINOR: Key = { root: 9, mode: 'minor' }

describe('key membership', () => {
  it('lists the scale in degree order from the root', () => {
    expect(keyPitchClasses(C_MAJOR)).toEqual([0, 2, 4, 5, 7, 9, 11])
    expect(keyPitchClasses(A_MINOR)).toEqual([9, 11, 0, 2, 4, 5, 7])
  })

  it('tests membership across octaves', () => {
    expect(isInKey(60, C_MAJOR)).toBe(true)
    expect(isInKey(61, C_MAJOR)).toBe(false)
    expect(isInKey(72, C_MAJOR)).toBe(true)
  })

  it('reports scale degrees', () => {
    expect(degreeOf(60, C_MAJOR)).toBe(0)
    expect(degreeOf(67, C_MAJOR)).toBe(4)
    expect(degreeOf(61, C_MAJOR)).toBeNull()
  })
})

describe('diatonic chords', () => {
  it('builds the major-key triads', () => {
    const qualities = [0, 1, 2, 3, 4, 5, 6].map((d) => diatonicChord(d, C_MAJOR).quality)
    expect(qualities).toEqual(['maj', 'min', 'min', 'maj', 'maj', 'min', 'dim'])
  })

  it('builds the minor-key triads', () => {
    const qualities = [0, 1, 2, 3, 4, 5, 6].map((d) => diatonicChord(d, A_MINOR).quality)
    expect(qualities).toEqual(['min', 'dim', 'maj', 'min', 'min', 'maj', 'maj'])
  })

  it('builds sevenths', () => {
    expect(diatonicChord(4, C_MAJOR, true)).toEqual({ root: 7, quality: 'dom7' })
  })
})

describe('scale lock', () => {
  it('leaves notes already in key alone', () => {
    expect(snapToKey(60, C_MAJOR)).toBe(60)
    expect(snapToKey(64, C_MAJOR)).toBe(64)
  })

  it('pulls chromatic notes to the nearest scale tone, preferring downward', () => {
    expect(snapToKey(61, C_MAJOR)).toBe(60)   // C# down to C
    expect(snapToKey(66, C_MAJOR)).toBe(65)   // F# down to F
    expect(snapToKey(70, C_MAJOR)).toBe(69)   // Bb down to A
  })

  it('preserves register', () => {
    expect(snapToKey(85, C_MAJOR)).toBe(84)
    expect(snapToKey(25, C_MAJOR)).toBe(24)
  })

  it('never leaves a note outside the key', () => {
    for (let n = 21; n <= 108; n++) expect(isInKey(snapToKey(n, C_MAJOR), C_MAJOR)).toBe(true)
  })
})

describe('spelling', () => {
  it('uses flats for flat keys and sharps for sharp keys', () => {
    expect(preferFlats({ root: 0, mode: 'minor' })).toBe(true)    // C minor
    expect(preferFlats({ root: 10, mode: 'major' })).toBe(true)   // Bb major
    expect(preferFlats({ root: 0, mode: 'major' })).toBe(false)   // C major
    expect(preferFlats({ root: 2, mode: 'major' })).toBe(false)   // D major
  })
})

describe('key inference', () => {
  const histogram = (weights: Record<number, number>) =>
    Array.from({ length: 12 }, (_, i) => weights[i] ?? 0)

  it('finds C major from a C major scale', () => {
    const h = histogram({ 0: 4, 2: 2, 4: 3, 5: 2, 7: 3, 9: 2, 11: 1 })
    expect(formatKey(inferKey(h).key)).toBe('C major')
  })

  it('finds A minor from a minor-leaning distribution', () => {
    const h = histogram({ 9: 5, 11: 2, 0: 3, 2: 3, 4: 4, 5: 2, 7: 2 })
    expect(formatKey(inferKey(h).key)).toBe('A minor')
  })

  it('reports a low score when there is no tonal evidence', () => {
    expect(inferKey(new Array(12).fill(1)).score).toBeLessThan(0.5)
  })
})

describe('chord tone tables', () => {
  it('derives the semitone templates from the paired table', async () => {
    const { CHORD_TEMPLATES } = await import('./chords')
    expect(CHORD_TEMPLATES).toEqual({
      power: [0, 7], maj: [0, 4, 7], min: [0, 3, 7], dim: [0, 3, 6], aug: [0, 4, 8],
      sus2: [0, 2, 7], sus4: [0, 5, 7], maj7: [0, 4, 7, 11], dom7: [0, 4, 7, 10],
      min7: [0, 3, 7, 10], m7b5: [0, 3, 6, 10], dim7: [0, 3, 6, 9],
      minMaj7: [0, 3, 7, 11], maj6: [0, 4, 7, 9], min6: [0, 3, 7, 9],
    })
  })

  it('gives every quality a root and distinct ascending steps', async () => {
    const { CHORD_TONES } = await import('./chords')
    for (const [quality, tones] of Object.entries(CHORD_TONES)) {
      const steps = tones.map(([step]) => step)
      expect(steps[0], quality).toBe(0)
      expect(new Set(steps).size, quality).toBe(steps.length)
      expect([...steps].sort((a, b) => a - b), quality).toEqual(steps)
    }
  })
})
