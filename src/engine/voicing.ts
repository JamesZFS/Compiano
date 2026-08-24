import { CHORD_TONES, chordPitchClasses, type ChordSymbol } from '../theory/chords'
import { mod12, type PitchClass } from '../theory/notes'
import { degreeOf, MAJOR_STEPS, SCALE_STEPS, type Key } from '../theory/scales'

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
 * Semitone offsets above the chord root for all seven scale steps.
 *
 * The scale is the key's, with the chord's own tones forced into the steps they
 * occupy. Taking the whole scale from the key instead means every chord
 * carrying a note outside it — every dominant seventh but V7, every secondary
 * dominant — gets contradicted by its own bass line: a C7 walking up to a B
 * natural, an A7 to a C natural against its own C sharp.
 */
export function chordScale(chord: ChordSymbol, key: Key): number[] {
  const rootDegree = degreeOf(chord.root, key)

  // Start from the key, rotated to begin on the chord root. When the root is
  // chromatic to the key, the key can say nothing about the steps above it.
  const offsets = rootDegree === null
    ? [...MAJOR_STEPS]
    : Array.from({ length: 7 }, (_, d) =>
      mod12(key.root + SCALE_STEPS[key.mode][(rootDegree + d) % 7] - chord.root))

  // Then let the chord overwrite every step it states itself.
  for (const [step, semitones] of CHORD_TONES[chord.quality]) offsets[step] = semitones

  return offsets
}

export function chordScaleTone(
  chord: ChordSymbol, key: Key, step: number,
): { pc: PitchClass; octaves: number } {
  return {
    pc: mod12(chord.root + chordScale(chord, key)[((step % 7) + 7) % 7]),
    octaves: Math.floor(step / 7),
  }
}

export type Extension = 'seventh' | 'ninth'

/**
 * The pitch classes a comping track should voice.
 *
 * The player states a triad; a jazz or gospel part wants the seventh and ninth
 * anyway. Those come from `chordScale`, so they follow the chord and the key —
 * a G triad in C major is extended to G7, not Gmaj7 — and a chord that already
 * states its seventh gains nothing.
 */
export function voicedPitchClasses(
  chord: ChordSymbol, key: Key, extend?: Extension,
): PitchClass[] {
  const base = chordPitchClasses(chord.root, chord.quality)
  if (!extend) return base

  const scale = chordScale(chord, key)
  const seventh = mod12(chord.root + scale[6])
  const withSeventh = base.includes(seventh) ? base : [...base, seventh]
  if (extend === 'seventh') return withSeventh

  // Triad plus seventh plus ninth is five notes, too thick for these registers.
  // Drop the fifth, which carries the least — but only a perfect one: the
  // altered fifth of a diminished or augmented chord is the whole point of it.
  const ninth = mod12(chord.root + scale[1])
  const perfectFifth = CHORD_TONES[chord.quality].some(([step, semis]) => step === 4 && semis === 7)
    ? mod12(chord.root + 7)
    : null
  const trimmed = perfectFifth === null
    ? withSeventh
    : withSeventh.filter((pc) => pc !== perfectFifth)
  return trimmed.includes(ninth) ? trimmed : [...trimmed, ninth]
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
  pcs: PitchClass[], low: number, high: number, previous: number[] | null,
): number[] {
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
    return [placePitchClass(pcs[0], low, high, (low + high) / 2)]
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
