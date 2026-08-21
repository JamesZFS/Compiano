/**
 * Musical time.
 *
 * The transport owns one mapping: performance.now() milliseconds to beats since
 * the groove started. Everything downstream thinks in beats, which keeps tempo
 * changes from leaking into pattern code.
 */
export class Clock {
  bpm = 96
  beatsPerBar = 4

  private startedAt: number | null = null
  /** Beats elapsed before the most recent tempo change, so tempo can move mid-groove. */
  private beatOffset = 0

  get running(): boolean { return this.startedAt !== null }
  get msPerBeat(): number { return 60000 / this.bpm }

  start(at: number = performance.now()) {
    if (this.running) return
    this.startedAt = at
    this.beatOffset = 0
  }

  stop() {
    this.startedAt = null
    this.beatOffset = 0
  }

  /**
   * Change tempo without the current beat position jumping — bank the beats
   * elapsed so far, then restart the mapping at the new rate.
   */
  setTempo(bpm: number, at: number = performance.now()) {
    const next = Math.min(300, Math.max(20, Math.round(bpm)))
    if (this.running) {
      this.beatOffset = this.beatAt(at)
      this.startedAt = at
    }
    this.bpm = next
  }

  /** Beats elapsed at a given wall-clock time. */
  beatAt(time: number): number {
    if (this.startedAt === null) return 0
    return this.beatOffset + (time - this.startedAt) / this.msPerBeat
  }

  /** Wall-clock time at which a given beat falls. */
  timeAt(beat: number): number {
    if (this.startedAt === null) return performance.now()
    return this.startedAt + (beat - this.beatOffset) * this.msPerBeat
  }

  /** Bar and beat for display, both 1-based. */
  position(time: number = performance.now()): { bar: number; beat: number } {
    const beats = Math.max(0, this.beatAt(time))
    return {
      bar: Math.floor(beats / this.beatsPerBar) + 1,
      beat: Math.floor(beats % this.beatsPerBar) + 1,
    }
  }
}
