import type { ChordSymbol } from '../theory/chords'
import type { Key } from '../theory/scales'
import type { ChordTimeline } from './chordTimeline'
import { patternBeats, swungPosition, type PatternTrack, type Style } from './patterns'
import { chordScaleTone, chordTone, voiceChord, voicedPitchClasses } from './voicing'

export interface ScheduledNote {
  channel: number
  note: number
  velocity: number
  /** Beats, on the transport's timeline. */
  onBeat: number
  offBeat: number
  role: string
}

/** Lowest note at or above `low` with this pitch class. */
const lowestAbove = (pc: number, low: number): number => {
  const base = low - ((low % 12) + 12) % 12 + pc
  return base < low ? base + 12 : base
}

/** Drop `note` into the band by whole octaves, preserving pitch class. */
function foldIntoBand(note: number, low: number, high: number): number {
  let n = note
  while (n > high && n - 12 >= low) n -= 12
  while (n < low && n + 12 <= high) n += 12
  return Math.min(127, Math.max(0, n))
}

/**
 * Turns pattern data into notes.
 *
 * Holds the state that makes successive cycles differ: which variant each track
 * is playing, and where each comping track last voiced a chord so the next one
 * can move as little as possible.
 */
export class Arranger {
  private variantIndex = new Map<string, number>()
  private lastVoicing = new Map<string, number[]>()
  private lastCycle = new Map<string, number>()

  reset() {
    this.variantIndex.clear()
    this.lastVoicing.clear()
    this.lastCycle.clear()
  }

  /**
   * Every note falling in `(fromBeat, toBeat]`.
   *
   * The window test uses each event's nominal position; humanisation is applied
   * afterwards, to the emitted time only, so jitter can never push an event
   * across a window edge and lose it or play it twice.
   */
  materialise(
    style: Style, key: Key, timeline: ChordTimeline, fromBeat: number, toBeat: number,
    isMuted: (role: string) => boolean = () => false,
  ): ScheduledNote[] {
    if (toBeat <= fromBeat) return []

    const cycle = patternBeats(style)
    const out: ScheduledNote[] = []
    const firstCycle = Math.max(0, Math.floor(fromBeat / cycle))
    const finalCycle = Math.floor(toBeat / cycle)

    for (const track of style.tracks) {
      if (isMuted(track.role)) continue

      for (let c = firstCycle; c <= finalCycle; c++) {
        const events = this.variantFor(track, c)

        for (const event of events) {
          const pos = c * cycle + swungPosition(event.at, style.swing)
          if (pos <= fromBeat || pos > toBeat) continue

          const chord = timeline.at(pos)
          if (!chord) continue

          const velocity = this.velocityOf(event.vel, track, style, timeline.dynamicsAt(pos))
          const offBeat = pos + Math.max(0.05, event.dur)

          if (event.chord) {
            const previous = this.lastVoicing.get(track.role) ?? null
            const pcs = voicedPitchClasses(chord, key, track.extend)
            const voicing = voiceChord(pcs, track.low, track.high, previous)
            this.lastVoicing.set(track.role, voicing)
            voicing.forEach((note, i) => {
              // A rolled chord spreads its notes but still lets go together.
              const onBeat = pos + (event.roll ?? 0) * i
              out.push({
                channel: track.channel, note, velocity,
                onBeat, offBeat: Math.max(offBeat, onBeat + 0.05), role: track.role,
              })
            })
          } else {
            out.push({
              channel: track.channel,
              note: this.noteFor(event, chord, key, track),
              velocity, onBeat: pos, offBeat, role: track.role,
            })
          }
        }
      }
    }

    return out.sort((a, b) => a.onBeat - b.onBeat)
  }

  /**
   * Every degree is measured upward from the chord root, which sits at the
   * bottom of the track's register. Placing each pitch class independently in
   * the lowest available octave would drop the fifth below the root and turn an
   * ascending figure into a jumbled one.
   */
  private noteFor(
    event: { tone?: number; step?: number; oct?: number },
    chord: ChordSymbol, key: Key, track: PatternTrack,
  ): number {
    const { pc, octaves } = event.step !== undefined
      ? chordScaleTone(chord, key, event.step)
      : chordTone(chord, event.tone ?? 0)
    const root = lowestAbove(chord.root, track.low)
    const interval = (((pc - chord.root) % 12) + 12) % 12
    return foldIntoBand(root + interval + (octaves + (event.oct ?? 0)) * 12, track.low, track.high)
  }

  private velocityOf(vel: number, track: PatternTrack, style: Style, dynamics: number): number {
    const jitter = (Math.random() * 2 - 1) * style.humanise * 0.12
    const scaled = (vel + jitter) * track.gain * dynamics
    return Math.max(1, Math.min(127, Math.round(scaled * 127)))
  }

  /**
   * Pick this cycle's phrasing. With more than one variant an immediate repeat
   * is avoided, which is the cheapest way to stop two bars looping audibly
   * forever.
   */
  private variantFor(track: PatternTrack, cycle: number) {
    if (track.variants.length === 1) return track.variants[0]
    if (this.lastCycle.get(track.role) !== cycle) {
      const previous = this.variantIndex.get(track.role) ?? -1
      let next = previous
      while (next === previous) next = Math.floor(Math.random() * track.variants.length)
      this.variantIndex.set(track.role, next)
      this.lastCycle.set(track.role, cycle)
    }
    return track.variants[this.variantIndex.get(track.role) ?? 0]
  }
}
