/**
 * A fake MIDI device for working on the UI without the piano attached.
 *
 * Development only — activated by adding ?mock to the URL, and stripped from
 * production builds by the `import.meta.env.DEV` guard in main.ts.
 *
 * Once installed, drive it from the console:
 *   __mock.press([48, 52, 55])   hold a C major triad in the trigger zone
 *   __mock.release()             let go
 *   __mock.sent                  every message the app has sent back
 */
import { decode } from './messages'

interface MockPort {
  id: string
  name: string
  manufacturer: string
  type: 'input' | 'output'
  state: string
  connection: string
}

export function installMockDevice() {
  const listeners: Array<(e: { data: Uint8Array; timeStamp: number }) => void> = []
  const sent: Array<{ at: number; text: string; raw: number[] }> = []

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
      sent.push({ at: timestamp ?? performance.now(), text: `ch${d.channel} ${d.kind} ${d.detail}`, raw })
      if (sent.length > 500) sent.shift()
    },
  }

  const map = <T>(port: T & { id: string }) => ({
    forEach: (cb: (p: T) => void) => cb(port),
    get: (id: string) => (id === port.id ? port : undefined),
  })

  ;(navigator as unknown as { requestMIDIAccess: unknown }).requestMIDIAccess = async () => ({
    inputs: map(input),
    outputs: map(output),
    sysexEnabled: true,
    onstatechange: null,
  })

  const emit = (bytes: number[]) => {
    listeners.forEach((fn) => fn({ data: new Uint8Array(bytes), timeStamp: performance.now() }))
  }

  let held: number[] = []
  const mock = {
    sent,
    /** Hold notes on channel 1, as the keyboard would. */
    press(notes: number[], velocity = 90) {
      mock.release()
      held = notes
      notes.forEach((n) => emit([0x90, n, velocity]))
    },
    release() {
      held.forEach((n) => emit([0x80, n, 0]))
      held = []
    },
    /** Raw injection, for testing the channel filter and pedal. */
    emit,
  }
  ;(window as unknown as { __mock: typeof mock }).__mock = mock
  return mock
}
