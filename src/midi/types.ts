/**
 * Minimal structural types for the Web MIDI API.
 *
 * These are declared locally rather than relying on lib.dom, because Web MIDI
 * is absent from some TypeScript DOM libs and, more importantly, because on
 * iPadOS we are talking to Web MIDI Browser's shim rather than a real
 * implementation. The shim is close to spec but not identical — see the note
 * about `inputs` not being a real Map in MidiHub.refreshDevices().
 */

export type PortDirection = 'input' | 'output'

export interface MIDIPortLike {
  id: string
  name?: string | null
  manufacturer?: string | null
  type: PortDirection
  state: string
  connection: string
}

export interface MIDIInputLike extends MIDIPortLike {
  onmidimessage: ((e: { data: Uint8Array; timeStamp: number }) => void) | null
}

export interface MIDIOutputLike extends MIDIPortLike {
  send(data: number[] | Uint8Array, timestamp?: number): void
}

/**
 * `inputs`/`outputs` are typed with only `forEach` and `get` on purpose: those
 * are the two members we have confirmed work everywhere. Anything richer
 * (`.values()`, `.size`, spread) breaks on at least one target.
 */
export interface MIDIPortMapLike<T> {
  forEach(cb: (port: T) => void): void
  get(id: string): T | undefined
}

export interface MIDIAccessLike {
  inputs: MIDIPortMapLike<MIDIInputLike>
  outputs: MIDIPortMapLike<MIDIOutputLike>
  sysexEnabled?: boolean
  onstatechange: ((e: { port: MIDIPortLike }) => void) | null
}

/** A device as presented to the UI. */
export interface DeviceInfo {
  id: string
  name: string
  manufacturer: string
}

/** One decoded inbound message, as shown in the monitor. */
export interface MonitorEntry {
  seq: number
  at: number
  channel: number | null
  kind: string
  detail: string
  raw: number[]
}
