import { describe, expect, it } from 'vitest'
import { formatChord } from './chords'
import { detectChord } from './detect'
import { preferFlats, type Key } from './scales'

const C_MAJOR: Key = { root: 0, mode: 'major' }
const C_MINOR: Key = { root: 0, mode: 'minor' }

/** "C4" / "Eb3" / "F#2" to a MIDI note number. */
function m(name: string): number {
  const [, letter, accidental, octave] = /^([A-G])([#b]?)(-?\d+)$/.exec(name)!
  const base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[letter]!
  return base + (accidental === '#' ? 1 : accidental === 'b' ? -1 : 0) + (Number(octave) + 1) * 12
}

/** Detect from note names and return the printed symbol, for readable assertions. */
const read = (names: string[], key: Key = C_MAJOR) =>
  formatChord(detectChord(names.map(m), { key })!, preferFlats(key))

describe('single notes resolve through the key', () => {
  it.each([
    ['C3', 'C'], ['D3', 'Dm'], ['E3', 'Em'], ['F3', 'F'],
    ['G3', 'G'], ['A3', 'Am'], ['B3', 'Bdim'],
  ])('%s in C major reads as %s', (note, expected) => {
    expect(read([note])).toBe(expected)
  })

  it('follows the mode', () => {
    expect(read(['C3'], C_MINOR)).toBe('Cm')
    expect(read(['Eb3'], C_MINOR)).toBe('Eb')
  })

  it('is honest that one note is a guess', () => {
    expect(detectChord([m('C3')], { key: C_MAJOR })!.confidence).toBeLessThan(0.6)
  })
})

describe('two-note shorthand', () => {
  it('reads an octave as its root', () => {
    expect(read(['C2', 'C3'])).toBe('C')
  })

  it('reads a bare fifth through the key', () => {
    expect(read(['C3', 'G3'])).toBe('C')
    expect(read(['D3', 'A3'])).toBe('Dm')
    expect(read(['C3', 'G3'], C_MINOR)).toBe('Cm')
  })

  it('reads a fourth as an inverted fifth, rooted on the upper note', () => {
    expect(read(['C3', 'F3'])).toBe('F/C')
  })

  it('reads a third as the triad it implies', () => {
    expect(read(['C3', 'E3'])).toBe('C')
    expect(read(['C3', 'Eb3'], C_MINOR)).toBe('Cm')
  })

  it('reads a bare tritone as the dominant, not a diminished triad', () => {
    expect(read(['B2', 'F3'])).toBe('G7/B')
  })

  it('lets the bass decide between a sixth chord and its relative minor', () => {
    expect(read(['C3', 'A3'])).toBe('C6')
    expect(read(['A2', 'C3'])).toBe('Am')
  })

  it('reads a second as a suspension', () => {
    expect(read(['C3', 'D3'])).toBe('Csus2')
  })
})

describe('triads, in every inversion', () => {
  it('names root position', () => {
    expect(read(['C3', 'E3', 'G3'])).toBe('C')
    expect(read(['A2', 'C3', 'E3'])).toBe('Am')
    expect(read(['B2', 'D3', 'F3'])).toBe('Bdim')
  })

  it('names inversions and reports the bass', () => {
    expect(read(['E3', 'G3', 'C4'])).toBe('C/E')
    expect(read(['G2', 'C3', 'E3'])).toBe('C/G')
    expect(read(['C3', 'E3', 'A3'])).toBe('Am/C')
  })

  it('handles augmented and suspended triads', () => {
    expect(read(['C3', 'E3', 'G#3'])).toBe('Caug')
    expect(read(['C3', 'F3', 'G3'])).toBe('Csus4')
    expect(read(['C3', 'D3', 'G3'])).toBe('Csus2')
  })
})

describe('sevenths', () => {
  it('names the common types', () => {
    expect(read(['G2', 'B2', 'D3', 'F3'])).toBe('G7')
    expect(read(['C3', 'E3', 'G3', 'B3'])).toBe('Cmaj7')
    expect(read(['D3', 'F3', 'A3', 'C4'])).toBe('Dm7')
    expect(read(['B2', 'D3', 'F3', 'A3'])).toBe('Bm7♭5')
  })

  it('distinguishes a sixth from its relative seventh by the bass', () => {
    expect(read(['C3', 'E3', 'G3', 'A3'])).toBe('C6')
    expect(read(['A2', 'C3', 'E3', 'G3'])).toBe('Am7')
  })

  it('names inverted sevenths', () => {
    expect(read(['B2', 'D3', 'F3', 'G3'])).toBe('G7/B')
    expect(read(['F2', 'G2', 'B2', 'D3'])).toBe('G7/F')
  })

  it('handles the symmetric diminished seventh', () => {
    const sym = detectChord(['C3', 'Eb3', 'Gb3', 'A3'].map(m), { key: C_MAJOR })!
    expect(sym.quality).toBe('dim7')
    expect(sym.bass).toBe(0)
  })

  it('reads a minor-major seventh', () => {
    expect(read(['C3', 'Eb3', 'G3', 'B3'], C_MINOR)).toBe('CmMaj7')
  })
})

describe('confidence', () => {
  it('is high for a fully stated chord and low for a fragment', () => {
    const full = detectChord(['C3', 'E3', 'G3'].map(m), { key: C_MAJOR })!
    const fragment = detectChord([m('C3')], { key: C_MAJOR })!
    expect(full.confidence).toBeGreaterThan(fragment.confidence)
    expect(full.confidence).toBeGreaterThan(0.8)
  })
})

describe('edge cases', () => {
  it('returns null for no notes', () => {
    expect(detectChord([], { key: C_MAJOR })).toBeNull()
  })

  it('falls back to the bass when nothing matches', () => {
    const sym = detectChord(['C3', 'C#3', 'D3', 'D#3', 'E3'].map(m), { key: C_MAJOR })!
    expect(sym.bass).toBe(0)
    expect(sym.confidence).toBeLessThan(0.3)
  })

  it('ignores octave doubling', () => {
    expect(read(['C2', 'C3', 'E3', 'G3', 'C4'])).toBe('C')
  })
})
