import type { ChordSymbol } from '../theory/chords'

interface Entry { fromBeat: number; chord: ChordSymbol; dynamics: number }

/**
 * Which chord is in force at any beat.
 *
 * A chord change is recorded against the beat it takes effect on, not the
 * instant it was played, because switching harmony mid-beat sounds wrong even
 * when it is literally what the player did. The scheduler then asks this what
 * to voice for each event it materialises.
 */
export class ChordTimeline {
  private entries: Entry[] = []

  /**
   * Record a change taking effect at `fromBeat`, replacing anything at or after
   * it. `dynamics` is the velocity multiplier the accompaniment should play at,
   * derived from how hard the chord was struck.
   */
  set(chord: ChordSymbol, fromBeat: number, dynamics = 1) {
    this.entries = this.entries.filter((e) => e.fromBeat < fromBeat)
    this.entries.push({ fromBeat, chord, dynamics })
  }

  at(beat: number): ChordSymbol | null {
    let found: ChordSymbol | null = null
    for (const e of this.entries) {
      if (e.fromBeat <= beat + 1e-9) found = e.chord
      else break
    }
    return found
  }

  /** The velocity multiplier in force at a beat. 1 before anything is set. */
  dynamicsAt(beat: number): number {
    let found = 1
    for (const e of this.entries) {
      if (e.fromBeat <= beat + 1e-9) found = e.dynamics
      else break
    }
    return found
  }

  get latest(): ChordSymbol | null {
    return this.entries.length ? this.entries[this.entries.length - 1].chord : null
  }

  /** Drop history well behind the playhead so the list cannot grow without bound. */
  prune(beforeBeat: number) {
    const keep = this.entries.filter((e) => e.fromBeat >= beforeBeat)
    const last = this.entries.filter((e) => e.fromBeat < beforeBeat).pop()
    this.entries = last ? [last, ...keep] : keep
  }

  clear() { this.entries = [] }
}
