import { chordPitchClasses, type ChordSymbol } from '../theory/chords'
import { mod12, type PitchClass } from '../theory/notes'
import { degreeOf, SCALE_STEPS, type Key } from '../theory/scales'

/**
 * Lowest note at or above `low` with the given pitch class.
 */
function lowestAbove(pc: PitchClass, low: number): number {
  const base = low - mod12(low) + mod12(pc)
  return base < low ? base + 12 : base
}

/** The note with this pitch class closest to `near`, clamped into the band. */
export function placePitchClass(pc: PitchClass, low: number, high: number, near: number): number {
  let best = lowestAbove(pc, low)
  let candidate = best
  while (candidate <= high) {
    if (Math.abs(candidate - near) < Math.abs(best - near)) best = candidate
    candidate += 12
  }
  return Math.min(high, Math.max(low, best))
}

/**
 * The nth tone of a chord, counting root, third, fifth, seventh. Indices past
 * the end wrap and rise an octave.
 */
export function chordTone(chord: ChordSymbol, index: number): { pc: PitchClass; octaves: number } {
  const pcs = chordPitchClasses(chord.root, chord.quality)
  const i = ((index % pcs.length) + pcs.length) % pcs.length
  return { pc: pcs[i], octaves: Math.floor(index / pcs.length) }
}

/**
 * A scale step above the chord root, for passing notes that are not chord
 * tones. Falls back to the chord's own tones when the root is chromatic to the
 * key and scale degrees are therefore undefined.
 */
export function scaleTone(
  chord: ChordSymbol, key: Key, step: number,
): { pc: PitchClass; octaves: number } {
  const rootDegree = degreeOf(chord.root, key)
  if (rootDegree === null) return chordTone(chord, step)
  const steps = SCALE_STEPS[key.mode]
  const target = rootDegree + step
  const degree = ((target % 7) + 7) % 7
  return {
    pc: mod12(key.root + steps[degree]),
    octaves: Math.floor(target / 7),
  }
}

/**
 * Choose an inversion and register for a block chord.
 *
 * The voicing that moves least from the previous one wins. That single rule is
 * most of what separates comping that sounds like a pianist from comping that
 * sounds like a chord chart being read aloud — without it, every chord change
 * leaps back to root position.
 */
export function voiceChord(
  chord: ChordSymbol, low: number, high: number, previous: number[] | null,
): number[] {
  const pcs = chordPitchClasses(chord.root, chord.quality)
  const candidates: number[][] = []

  for (let inversion = 0; inversion < pcs.length; inversion++) {
    const order = [...pcs.slice(inversion), ...pcs.slice(0, inversion)]
    for (let start = low; start <= low + 12; start += 1) {
      const voicing: number[] = []
      let cursor = start
      for (const pc of order) {
        const note = lowestAbove(pc, cursor)
        voicing.push(note)
        cursor = note + 1
      }
      if (voicing[voicing.length - 1] <= high) candidates.push(voicing)
    }
  }

  if (!candidates.length) {
    // Band too narrow for this chord — state it as compactly as possible.
    return [placePitchClass(chord.root, low, high, (low + high) / 2)]
  }

  const centre = (low + high) / 2
  const cost = (voicing: number[]): number => {
    if (!previous) {
      const mid = (voicing[0] + voicing[voicing.length - 1]) / 2
      return Math.abs(mid - centre)
    }
    let total = 0
    const n = Math.min(voicing.length, previous.length)
    for (let i = 0; i < n; i++) total += Math.abs(voicing[i] - previous[i])
    total += Math.abs(voicing.length - previous.length) * 3
    return total
  }

  return candidates.reduce((a, b) => (cost(b) < cost(a) ? b : a))
}
