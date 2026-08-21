import { decode, noteOff, noteOn } from '../midi/messages'
import { ComputerKeyboard } from './computerKeyboard'
import { ToneOutput } from './toneOutput'

/**
 * A fake Casio, for working without the piano attached.
 *
 * Development only. It stands in for two things the hardware provides — a
 * keybed and a speaker — and models one behaviour that matters: Local Control.
 * With it on, pressing a key sounds directly as well as being transmitted,
 * exactly as the instrument does, so the Local OFF workflow can be rehearsed
 * (including the double-sounding you get if you forget to switch it off).
 */

interface MockPort {
  id: string
  name: string
  manufacturer: string
  type: 'input' | 'output'
  state: string
  connection: string
}

export interface MockDevice {
  keyboard: ComputerKeyboard
  audio: ToneOutput
  /** Mirrors the instrument's own Local Control setting. */
  localControl: boolean
  heldNotes: number[]
  /** KeyboardEvent.codes currently down, which is what the key map highlights. */
  heldKeys: string[]
  status: string
  sent: Array<{ at: number; text: string; raw: number[] }>
  press(notes: number[], velocity?: number): void
  release(): void
  emit(bytes: number[]): void
  onUpdate?: () => void
}

export function installMockDevice(): MockDevice {
  const listeners: Array<(e: { data: Uint8Array; timeStamp: number }) => void> = []

  const audio = new ToneOutput((message) => {
    device.status = message
    device.onUpdate?.()
  })

  const emit = (bytes: number[]) => {
    listeners.forEach((fn) => fn({ data: new Uint8Array(bytes), timeStamp: performance.now() }))
  }

  const keyboard = new ComputerKeyboard(
    (bytes) => {
      emit(bytes)
      // The instrument's own sound, which Local Control governs. Note-offs
      // always pass through, or turning Local Control off mid-press hangs a note.
      const isNoteOn = (bytes[0] & 0xf0) === 0x90 && bytes[2] > 0
      if (device.localControl || !isNoteOn) audio.send(bytes)
    },
    (notes, codes) => {
      device.heldNotes = notes
      device.heldKeys = codes
      device.onUpdate?.()
    },
  )

  const input: MockPort & { onmidimessage: unknown } = {
    id: 'mock-in', name: 'Mock Piano', manufacturer: 'Compiano',
    type: 'input', state: 'connected', connection: 'open',
    set onmidimessage(fn: (e: { data: Uint8Array; timeStamp: number }) => void | null) {
      listeners.length = 0
      if (fn) listeners.push(fn)
    },
    get onmidimessage() { return listeners[0] ?? null },
  }

  const output: MockPort & { send: (d: number[] | Uint8Array, t?: number) => void } = {
    id: 'mock-out', name: 'Mock Piano', manufacturer: 'Compiano',
    type: 'output', state: 'connected', connection: 'open',
    send(data, timestamp) {
      const raw = Array.from(data)
      const d = decode(raw)
      device.sent.push({ at: timestamp ?? performance.now(), text: `ch${d.channel} ${d.kind} ${d.detail}`, raw })
      if (device.sent.length > 500) device.sent.shift()
      audio.send(raw, timestamp)
    },
  }

  const map = <T extends { id: string }>(port: T) => ({
    forEach: (cb: (p: T) => void) => cb(port),
    get: (id: string) => (id === port.id ? port : undefined),
  })

  ;(navigator as unknown as { requestMIDIAccess: unknown }).requestMIDIAccess = async () => ({
    inputs: map(input),
    outputs: map(output),
    sysexEnabled: true,
    onstatechange: null,
  })

  let held: number[] = []
  const device: MockDevice = {
    keyboard,
    audio,
    localControl: true,
    heldNotes: [],
    heldKeys: [],
    status: 'audio not started',
    sent: [],
    press(notes, velocity = 90) {
      device.release()
      held = notes
      notes.forEach((n) => emit(noteOn(1, n, velocity)))
    },
    release() {
      held.forEach((n) => emit(noteOff(1, n)))
      held = []
    },
    emit,
  }

  keyboard.attach()
  ;(window as unknown as { __mock: MockDevice }).__mock = device
  setMockInstance(device)
  return device
}

let instance: MockDevice | null = null

/** The installed mock, if this session is running one. */
export const getMockDevice = (): MockDevice | null => instance

export const setMockInstance = (device: MockDevice) => { instance = device }
