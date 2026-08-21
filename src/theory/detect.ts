import {
  CHORD_TEMPLATES, chordPitchClasses, type ChordQuality, type ChordSymbol,
} from './chords'
import { intervalFrom, lowestNote, mod12, uniquePitchClasses, type PitchClass } from './notes'
import { DEGREE_WEIGHT, degreeOf, diatonicChord, keyPitchClasses, type Key } from './scales'

export interface DetectContext {
  key: Key
  /** The chord in force before this gesture, used only to break ties. */
  previous?: ChordSymbol | null
}

/*
 * Scoring weights. These were tuned against the cases in detect.test.ts; changing
 * one without running those tests will quietly break a reading somewhere else.
 */
const W_COVERAGE = 1.6   // how much of the template the player actually stated
const W_EXACT = 1.2      // played set is exactly the template; must outweigh W_BASS
const W_BASS = 1.0       // root is the sounding bass note
const W_DEGREE = 0.8     // how strongly this root functions in the key
const W_KEYFIT = 1.0     // how much of the chord is diatonic
const W_MOTION = 0.15    // root moves by a fourth or fifth from the previous chord
const W_TRITONE = 2.0    // a bare tritone is a dominant, not a diminished triad

const ALL_QUALITIES = Object.keys(CHORD_TEMPLATES) as ChordQuality[]

interface Candidate {
  root: PitchClass
  quality: ChordQuality
  coverage: number
  exact: boolean
  score: number
}

/**
 * Read a chord from whatever notes are held.
 *
 * Works from 1 to 4+ notes. The player is not expected to state a chord fully —
 * a single note, a bare fifth or a tritone are all legitimate shorthand — so the
 * job is to rank plausible completions rather than to match exactly. A template
 * is only a candidate if it contains *every* note played; the ranking then
 * favours the reading that covers the most of that template, sits on the bass,
 * and functions most strongly in the declared key.
 */
export function detectChord(notes: number[], ctx: DetectContext): ChordSymbol | null {
  if (!notes.length) return null

  const played = uniquePitchClasses(notes)
  const bass = mod12(lowestNote(notes)!)
  const inKey = keyPitchClasses(ctx.key)

  // A bare tritone is functionally a rootless dominant seventh. Without this the
  // ranking prefers a diminished triad, which covers more of a smaller template
  // but is almost never what the player meant.
  const bareTritone = played.length === 2 && intervalFrom(played[0], played[1]) === 6

  const candidates: Candidate[] = []

  for (let root = 0; root < 12; root++) {
    for (const quality of ALL_QUALITIES) {
      const template = chordPitchClasses(root, quality)
      // Every note played must belong to the chord; extra notes mean it is a
      // different chord, not a loose reading of this one.
      if (!played.every((pc) => template.includes(pc))) continue

      const coverage = played.length / template.length
      const exact = played.length === template.length
      const degree = degreeOf(root, ctx.key)
      const keyFit = template.filter((pc) => inKey.includes(pc)).length / template.length

      let score =
        W_COVERAGE * coverage +
        (exact ? W_EXACT : 0) +
        (root === bass ? W_BASS : 0) +
        W_DEGREE * (degree === null ? 0 : DEGREE_WEIGHT[ctx.key.mode][degree]) +
        W_KEYFIT * keyFit

      if (bareTritone && quality === 'dom7') score += W_TRITONE

      if (ctx.previous) {
        const motion = intervalFrom(ctx.previous.root, root)
        if (motion === 5 || motion === 7) score += W_MOTION
      }

      candidates.push({ root, quality, coverage, exact, score })
    }
  }

  if (!candidates.length) return fallback(played, bass, ctx.key)

  const best = candidates.reduce((a, b) => (b.score > a.score ? b : a))

  // 'power' means root and fifth with the third left unstated — a real reading,
  // but not one an accompaniment can voice. Resolve it against the key.
  const resolved = best.quality === 'power'
    ? { root: best.root, quality: qualityInKey(best.root, ctx.key) }
    : { root: best.root, quality: best.quality }

  return {
    root: resolved.root,
    quality: resolved.quality,
    bass,
    confidence: Math.min(1, best.coverage * 0.6 + (best.exact ? 0.3 : 0) + (inKey.includes(best.root) ? 0.1 : 0)),
    pitchClasses: played,
  }
}

/** The triad the key builds on this root, or a plain major if the root is chromatic. */
function qualityInKey(root: PitchClass, key: Key): ChordQuality {
  const degree = degreeOf(root, key)
  return degree === null ? 'maj' : diatonicChord(degree, key).quality
}

/** Nothing matched — name the bass and let the key supply the quality. */
function fallback(played: PitchClass[], bass: PitchClass, key: Key): ChordSymbol {
  return {
    root: bass,
    quality: qualityInKey(bass, key),
    bass,
    confidence: 0.15,
    pitchClasses: played,
  }
}
