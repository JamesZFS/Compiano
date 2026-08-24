import type { ChordSymbol } from '../theory/chords'
import type { MusicalContext } from '../state/context'
import {
  CC_ALL_NOTES_OFF, CC_ALL_SOUND_OFF, CC_VOLUME,
  controlChange, noteOff, noteOn, programChange,
} from '../midi/messages'
import { Arranger } from './arranger'
import { ChordTimeline } from './chordTimeline'
import { Clock } from './clock'
import type { Style, TrackRole } from './patterns'

/** Anything that can accept timestamped MIDI. Keeps the engine testable. */
export interface MidiSink {
  send(data: number[], timestamp?: number): void
}

/** How long ahead of the playhead events are committed to the browser. */
const LOOKAHEAD_MS = 80
/** Scheduler heartbeat. Measured worst gap on the target device was 29 ms. */
const TICK_MS = 25
/**
 * Just before beat zero. The scheduling window is half-open so that consecutive
 * windows never emit an event twice, which means the left edge is excluded —
 * and on the first window the left edge is the downbeat.
 */
const FIRST_WINDOW_START = -1e-9

export type Quantise = 'beat' | 'bar'

export interface EngineState {
  running: boolean
  bpm: number
  bar: number
  beat: number
  chord: ChordSymbol | null
  pendingChord: ChordSymbol | null
}

/**
 * The performance engine.
 *
 * Owns the transport, decides when a chord change takes effect, and keeps the
 * scheduler fed. Everything it emits carries an explicit timestamp — Phase 0
 * confirmed the instrument's browser shim honours them, so timing accuracy does
 * not depend on when this class happens to wake up.
 */
export class Engine {
  clock = new Clock()
  timeline = new ChordTimeline()
  private arranger = new Arranger()

  style: Style
  context: MusicalContext
  quantise: Quantise = 'beat'
  muted = new Set<TrackRole>()
  /**
   * How loud the accompaniment sits under the player, 0-1.
   *
   * Sent as MIDI Channel Volume rather than folded into note velocity: on a
   * piano velocity is timbre as well as level, so scaling it would make a quiet
   * accompaniment mellow and a loud one brittle instead of simply softer.
   */
  volume = 0.8

  private sink: MidiSink
  private timer: ReturnType<typeof setInterval> | null = null
  private scheduledUntilBeat = 0
  private pending: ChordSymbol | null = null
  private listeners = new Set<() => void>()

  constructor(sink: MidiSink, style: Style, context: MusicalContext) {
    this.sink = sink
    this.style = style
    this.context = context
    this.clock.beatsPerBar = style.meter[0]
    this.clock.bpm = style.defaultTempo
  }

  onChange(fn: () => void): () => void {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }

  private emit() { this.listeners.forEach((fn) => fn()) }

  get state(): EngineState {
    const { bar, beat } = this.clock.position()
    return {
      running: this.clock.running,
      bpm: this.clock.bpm,
      bar, beat,
      chord: this.timeline.at(this.clock.beatAt(performance.now())),
      pendingChord: this.pending,
    }
  }

  setStyle(style: Style) {
    const wasRunning = this.clock.running
    if (wasRunning) this.stop()
    this.style = style
    this.clock.beatsPerBar = style.meter[0]
    this.clock.setTempo(style.defaultTempo)
    this.arranger.reset()
    this.emit()
    if (wasRunning) this.start()
  }

  setTempo(bpm: number) {
    this.clock.setTempo(bpm)
    this.emit()
  }

  setVolume(value: number) {
    this.volume = Math.max(0, Math.min(1, value))
    this.applyVolume()
    this.emit()
  }

  /** Channel volume on the accompaniment parts only — never on the echo channel. */
  private applyVolume() {
    const level = Math.round(127 * this.volume)
    for (const track of this.style.tracks) {
      this.sink.send(controlChange(track.channel, CC_VOLUME, level))
    }
  }

  toggleTrack(role: TrackRole) {
    if (this.muted.has(role)) this.muted.delete(role)
    else this.muted.add(role)
    this.allNotesOff()
    this.emit()
  }

  /**
   * Take a chord from the player.
   *
   * The groove starts on the first chord rather than on a transport button —
   * the point is to sit down and play. Changes land on the next boundary that
   * has not already been committed to the scheduler, which is what stops a
   * chord pressed a fraction late from arriving a beat behind.
   */
  setChord(chord: ChordSymbol, dynamics = 1) {
    if (!this.clock.running) {
      this.timeline.set(chord, 0, dynamics)
      this.pending = null
      this.start()
      return
    }
    const grid = this.quantise === 'bar' ? this.style.meter[0] : 1
    const target = (Math.floor(this.scheduledUntilBeat / grid) + 1) * grid
    this.timeline.set(chord, target, dynamics)
    this.pending = chord
    this.emit()
  }

  start() {
    if (this.clock.running) return
    this.applyProgramChanges()
    this.arranger.reset()
    this.scheduledUntilBeat = FIRST_WINDOW_START
    this.clock.start()
    this.timer = setInterval(() => this.tick(), TICK_MS)
    this.tick()
    this.emit()
  }

  stop() {
    if (this.timer !== null) { clearInterval(this.timer); this.timer = null }
    this.clock.stop()
    this.timeline.clear()
    this.arranger.reset()
    this.pending = null
    this.scheduledUntilBeat = 0
    this.allNotesOff()
    // Note-ons already inside the look-ahead window will still fire, so silence
    // the instrument again once that window has certainly drained.
    setTimeout(() => this.allNotesOff(), LOOKAHEAD_MS + 60)
    this.emit()
  }

  allNotesOff() {
    for (const track of this.style.tracks) {
      this.sink.send(controlChange(track.channel, CC_ALL_NOTES_OFF, 0))
      this.sink.send(controlChange(track.channel, CC_ALL_SOUND_OFF, 0))
    }
  }

  private applyProgramChanges() {
    for (const track of this.style.tracks) {
      this.sink.send(programChange(track.channel, track.program))
    }
    this.applyVolume()
  }

  private tick() {
    const now = performance.now()
    const toBeat = this.clock.beatAt(now + LOOKAHEAD_MS)
    if (toBeat <= this.scheduledUntilBeat) return

    const notes = this.arranger.materialise(
      this.style, this.context.key, this.timeline,
      this.scheduledUntilBeat, toBeat,
      (role) => this.muted.has(role as TrackRole),
    )

    for (const n of notes) {
      const jitter = (Math.random() * 2 - 1) * this.style.humanise * 10
      const onAt = this.clock.timeAt(n.onBeat) + jitter
      this.sink.send(noteOn(n.channel, n.note, n.velocity), onAt)
      this.sink.send(noteOff(n.channel, n.note), this.clock.timeAt(n.offBeat) + jitter)
    }

    this.scheduledUntilBeat = toBeat
    if (this.pending && this.clock.beatAt(now) >= this.scheduledUntilBeat - 1) {
      this.pending = null
    }
    this.timeline.prune(this.clock.beatAt(now) - 8)
    this.emit()
  }
}
