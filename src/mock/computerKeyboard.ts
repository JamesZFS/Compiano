import { CC_SUSTAIN, controlChange, noteOff, noteOn } from '../midi/messages'
import { CODE_TO_NOTE, octaveShift } from './keyboardLayout'

/**
 * Plays the mock instrument from the computer keyboard.
 *
 * Emits exactly the bytes the Casio would send, so everything downstream —
 * channel filtering, the split, gesture gathering, dynamics — is exercised for
 * real rather than bypassed.
 */
export class ComputerKeyboard {
  /** Fixed for a keyboard with no velocity sensing; the panel makes it adjustable. */
  velocity = 90
  channel = 1
  /** Space holds the damper, since a computer keyboard has no pedal. */
  sustain = false

  private shiftLeft = false
  private shiftRight = false

  private emit: (bytes: number[]) => void
  /** Which note each physical key started, so release matches whatever the shift did since. */
  private sounding = new Map<string, number>()
  private onChange?: (notes: number[], codes: string[]) => void

  constructor(
    emit: (bytes: number[]) => void,
    onChange?: (notes: number[], codes: string[]) => void,
  ) {
    this.emit = emit
    this.onChange = onChange
  }

  /** Semitones the shift keys are currently displacing the whole layout by. */
  get shift(): number { return octaveShift(this.shiftLeft, this.shiftRight) }

  attach(target: Window = window) {
    target.addEventListener('keydown', this.handleDown)
    target.addEventListener('keyup', this.handleUp)
    target.addEventListener('blur', this.releaseAll)
  }

  detach(target: Window = window) {
    target.removeEventListener('keydown', this.handleDown)
    target.removeEventListener('keyup', this.handleUp)
    target.removeEventListener('blur', this.releaseAll)
    this.releaseAll()
  }

  private isTyping(event: KeyboardEvent): boolean {
    const el = event.target as HTMLElement | null
    return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)
  }

  private handleDown = (event: KeyboardEvent) => {
    this.syncShift(event)
    if (event.metaKey || event.ctrlKey || event.altKey || this.isTyping(event)) return

    if (event.code === 'Space') {
      // Space would otherwise scroll the page, or re-press a focused button.
      event.preventDefault()
      if (!event.repeat) this.setSustain(true)
      return
    }

    const base = CODE_TO_NOTE.get(event.code)
    if (base === undefined) return

    event.preventDefault()
    if (event.repeat || this.sounding.has(event.code)) return

    const note = base + this.shift
    this.sounding.set(event.code, note)
    this.emit(noteOn(this.channel, note, this.velocity))
    this.report()
  }

  private handleUp = (event: KeyboardEvent) => {
    this.syncShift(event)
    if (event.code === 'Space') { this.setSustain(false); return }

    // Look the note up by the key that started it. Releasing Shift first would
    // otherwise compute a different note and leave the original sounding.
    const note = this.sounding.get(event.code)
    if (note === undefined) return
    this.sounding.delete(event.code)
    this.emit(noteOff(this.channel, note))
    this.report()
  }

  private syncShift(event: KeyboardEvent) {
    const down = event.type === 'keydown'
    if (event.code === 'ShiftLeft') this.setShift('shiftLeft', down)
    else if (event.code === 'ShiftRight') this.setShift('shiftRight', down)
    // A key pressed with no Shift down at all settles any state a missed keyup left.
    else if (!event.shiftKey && (this.shiftLeft || this.shiftRight)) {
      this.shiftLeft = false
      this.shiftRight = false
      this.report()
    }
  }

  private setShift(which: 'shiftLeft' | 'shiftRight', down: boolean) {
    if (this[which] === down) return
    this[which] = down
    this.report()
  }

  private releaseAll = () => {
    for (const note of this.sounding.values()) this.emit(noteOff(this.channel, note))
    this.sounding.clear()
    this.shiftLeft = false
    this.shiftRight = false
    if (this.sustain) this.setSustain(false)
    this.report()
  }

  setSustain(down: boolean) {
    if (this.sustain === down) return
    this.sustain = down
    this.emit(controlChange(this.channel, CC_SUSTAIN, down ? 127 : 0))
    this.report()
  }

  private report() {
    this.onChange?.(
      [...this.sounding.values()].sort((a, b) => a - b),
      [...this.sounding.keys()],
    )
  }
}
