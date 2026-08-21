/**
 * Estimates tempo from note onsets.
 *
 * Fed from the keyboard rather than a tap button, so the player can find the
 * tempo by playing rather than by tapping — but the maths is the same either
 * way: median inter-onset interval, outliers discarded, folded into a range a
 * person would actually count in.
 */

/** A gap longer than this ends the phrase and starts a fresh measurement. */
const RESET_MS = 2500
/** Intervals this far from the median are a fumble or a different rhythm. */
const OUTLIER_TOLERANCE = 0.3
/** Tempo range a player would count in. Estimates outside it are halved or doubled. */
const MIN_BPM = 50
const MAX_BPM = 210
/** Fewer than this many intervals is not evidence of a pulse. */
const MIN_INTERVALS = 3

export interface TempoEstimate {
  bpm: number
  /** 0-1, from how evenly spaced the onsets were. */
  confidence: number
  onsets: number
}

const median = (xs: number[]): number => {
  const s = [...xs].sort((a, b) => a - b)
  const mid = Math.floor(s.length / 2)
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2
}

/** Halve or double until the tempo lands in a range a person would count in. */
export function foldTempo(bpm: number): number {
  let folded = bpm
  while (folded < MIN_BPM && folded > 0) folded *= 2
  while (folded > MAX_BPM) folded /= 2
  return folded
}

export class TempoTap {
  private onsets: number[] = []

  /** Record a note onset. Returns the current estimate, if there is one. */
  add(time: number): TempoEstimate | null {
    const last = this.onsets[this.onsets.length - 1]
    if (last !== undefined && time - last > RESET_MS) this.onsets = []
    this.onsets.push(time)
    // Sixteen onsets is plenty; older ones only drag a changing tempo backwards.
    if (this.onsets.length > 16) this.onsets.shift()
    return this.estimate
  }

  get estimate(): TempoEstimate | null {
    const intervals: number[] = []
    for (let i = 1; i < this.onsets.length; i++) {
      intervals.push(this.onsets[i] - this.onsets[i - 1])
    }
    if (intervals.length < MIN_INTERVALS) return null

    const centre = median(intervals)
    if (centre <= 0) return null

    // Keep only intervals close to the median, so one fumbled note or a
    // deliberate double-time flourish does not drag the estimate.
    const kept = intervals.filter((i) => Math.abs(i - centre) / centre <= OUTLIER_TOLERANCE)
    if (kept.length < MIN_INTERVALS) return null

    const mean = kept.reduce((a, b) => a + b, 0) / kept.length
    const spread = Math.sqrt(kept.reduce((a, b) => a + (b - mean) ** 2, 0) / kept.length) / mean

    return {
      bpm: Math.round(foldTempo(60000 / mean)),
      confidence: Math.max(0, Math.min(1, 1 - spread * 4)),
      onsets: this.onsets.length,
    }
  }

  get count(): number { return this.onsets.length }

  reset() { this.onsets = [] }
}
