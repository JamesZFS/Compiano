import { CC_SUSTAIN, controlChange, noteOff, noteOn } from '../midi/messages'
import type { ChordSymbol } from '../theory/chords'
import { detectChord } from '../theory/detect'
import type { MusicalContext } from '../state/context'
import { snapToKey } from '../theory/scales'

export type LocalMode = 'on' | 'off'

export interface KeyboardOptions {
  /**
   * When false the companion is paused: trigger keys are not listened to at
   * all, and they sound normally rather than being suppressed — keys that are
   * not triggering anything have no reason to be silent.
   */
  armed: boolean
  /** null auto-adopts the first channel seen. */
  channel: number | null
  /** Notes below this are triggers; at or above it, the player's own. */
  splitPoint: number
  localMode: LocalMode
  scaleLock: boolean
  /** In Local OFF, leave trigger-zone keys unsounded. */
  silentTriggers: boolean
  /**
   * Multiplier on echoed velocity. The instrument's own keybed and the part
   * that plays incoming MIDI do not respond identically, so echoed playing can
   * sit quieter than the same key struck with Local Control on.
   */
  echoVelocity: number
  echoChannel: number
}

export interface KeyboardEvents {
  /** `velocity` is the hardest note in the gesture — the player's intent for it. */
  onChord?: (chord: ChordSymbol, velocity: number) => void
  onTriggerNotes?: (notes: number[]) => void
  onPlayerNotes?: (notes: number[]) => void
  /** Every note-on that passes the channel filter, before the split is applied. */
  onNoteOn?: (note: number) => void
  /** Fired when notes arrive on a channel other than the adopted one. */
  onExtraChannel?: (channel: number) => void
}

/**
 * A gesture is gathered rather than read note by note. Three fingers never land
 * on the same millisecond, so without this window a C major triad would be read
 * as C, then C+E, then C+E+G — three different chords in 20 ms.
 */
const GATHER_MS = 40

export interface MidiOut {
  send(data: number[], timestamp?: number): void
}

/**
 * Turns raw MIDI from the keyboard into chords and, in Local OFF, into the
 * player's own notes echoed back.
 */
export class KeyboardInput {
  options: KeyboardOptions
  private context: MusicalContext
  private out: MidiOut
  private events: KeyboardEvents

  private triggerHeld = new Set<number>()
  /** Velocities of the notes in the current gesture, for dynamics. */
  private triggerVelocities = new Map<number, number>()
  private playerHeld = new Set<number>()
  private gatherTimer: ReturnType<typeof setTimeout> | null = null
  private lastChord: ChordSymbol | null = null

  /**
   * What each incoming note was echoed as. Scale lock can move a note, and a
   * held key must be released with the pitch it was struck with or it hangs.
   */
  private echoed = new Map<number, number>()

  private adoptedChannel: number | null = null
  private warnedChannels = new Set<number>()

  constructor(
    out: MidiOut, options: KeyboardOptions, context: MusicalContext, events: KeyboardEvents = {},
  ) {
    this.out = out
    this.options = options
    this.context = context
    this.events = events
    this.adoptedChannel = options.channel
  }

  get channel(): number | null { return this.adoptedChannel }

  setChannel(channel: number | null) {
    this.adoptedChannel = channel
    this.warnedChannels.clear()
  }

  handle(data: Uint8Array | number[]) {
    const d = Array.from(data)
    const status = d[0] ?? 0
    if (status >= 0xf0) return

    const channel = (status & 0x0f) + 1
    if (this.adoptedChannel === null) this.adoptedChannel = channel
    if (channel !== this.adoptedChannel) {
      // Dual texture makes the keyboard transmit on two channels at once. Taking
      // both would double every note and wreck recognition.
      if (!this.warnedChannels.has(channel)) {
        this.warnedChannels.add(channel)
        this.events.onExtraChannel?.(channel)
      }
      return
    }

    const kind = status & 0xf0
    if (kind === 0x90 && d[2] > 0) this.noteOn(d[1], d[2])
    else if (kind === 0x80 || (kind === 0x90 && d[2] === 0)) this.noteOff(d[1])
    else if (kind === 0xb0 && d[1] === CC_SUSTAIN) this.sustain(d[2])
  }

  private noteOn(note: number, velocity: number) {
    this.events.onNoteOn?.(note)
    if (note < this.options.splitPoint) {
      this.triggerHeld.add(note)
      this.triggerVelocities.set(note, velocity)
      this.events.onTriggerNotes?.([...this.triggerHeld].sort((a, b) => a - b))
      this.scheduleDetect()
      const suppress = this.options.silentTriggers && this.options.armed
      if (this.options.localMode === 'off' && !suppress) this.echo(note, velocity)
    } else {
      this.playerHeld.add(note)
      this.events.onPlayerNotes?.([...this.playerHeld].sort((a, b) => a - b))
      if (this.options.localMode === 'off') this.echo(note, velocity)
    }
  }

  private noteOff(note: number) {
    if (this.triggerHeld.delete(note)) {
      this.triggerVelocities.delete(note)
      this.events.onTriggerNotes?.([...this.triggerHeld].sort((a, b) => a - b))
    }
    if (this.playerHeld.delete(note)) {
      this.events.onPlayerNotes?.([...this.playerHeld].sort((a, b) => a - b))
    }
    const sounded = this.echoed.get(note)
    if (sounded !== undefined) {
      this.echoed.delete(note)
      this.out.send(noteOff(this.options.echoChannel, sounded))
    }
    // Releasing the trigger keys does not clear the harmony — the chord stands
    // until the player states a different one.
  }

  private sustain(value: number) {
    if (this.options.localMode === 'off') {
      this.out.send(controlChange(this.options.echoChannel, CC_SUSTAIN, value))
    }
  }

  private echo(note: number, velocity: number) {
    const sounded = this.options.scaleLock ? snapToKey(note, this.context.key) : note
    const scaled = Math.max(1, Math.min(127, Math.round(velocity * this.options.echoVelocity)))
    this.echoed.set(note, sounded)
    this.out.send(noteOn(this.options.echoChannel, sounded, scaled))
  }

  private scheduleDetect() {
    if (!this.options.armed) return
    if (this.gatherTimer !== null) clearTimeout(this.gatherTimer)
    this.gatherTimer = setTimeout(() => {
      this.gatherTimer = null
      const notes = [...this.triggerHeld]
      if (!notes.length) return
      const chord = detectChord(notes, { key: this.context.key, previous: this.lastChord })
      if (!chord) return
      this.lastChord = chord
      // The hardest note in the gesture, not the average: brushing one note of
      // a chord lightly is not a request for a quieter accompaniment.
      const velocity = Math.max(...notes.map((n) => this.triggerVelocities.get(n) ?? 0))
      this.events.onChord?.(chord, velocity)
    }, GATHER_MS)
  }

  /** Release everything this input is responsible for sounding. */
  releaseAll() {
    for (const sounded of this.echoed.values()) {
      this.out.send(noteOff(this.options.echoChannel, sounded))
    }
    this.echoed.clear()
    this.triggerHeld.clear()
    this.triggerVelocities.clear()
    this.playerHeld.clear()
    if (this.gatherTimer !== null) { clearTimeout(this.gatherTimer); this.gatherTimer = null }
  }
}
