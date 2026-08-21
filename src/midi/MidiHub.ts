import type {
  DeviceInfo, MIDIAccessLike, MIDIInputLike, MIDIOutputLike, MIDIPortLike, PortDirection,
} from './types'

type LogLevel = 'info' | 'warn' | 'error'
type Listener = () => void

export interface LogLine { at: number; level: LogLevel; text: string }

/**
 * Device discovery, selection and I/O.
 *
 * Ported from a working implementation that had already been proven against
 * Web MIDI Browser on iPadOS. Two behaviours in here are load-bearing and were
 * learned the hard way — see refreshDevices() and _resolve().
 */
export class MidiHub {
  available = false
  sysexEnabled = false
  access: MIDIAccessLike | null = null

  inputs: DeviceInfo[] = []
  outputs: DeviceInfo[] = []
  inputId: string | null = null
  outputId: string | null = null

  logs: LogLine[] = []

  private _userChose: Record<string, boolean> = { input: false, output: false }
  private _boundInput: MIDIInputLike | null = null
  private _listeners = new Set<Listener>()
  private _onMessage: ((data: Uint8Array, timeStamp: number) => void) | null = null

  onChange(fn: Listener): () => void {
    this._listeners.add(fn)
    return () => this._listeners.delete(fn)
  }

  onMessage(fn: (data: Uint8Array, timeStamp: number) => void) {
    this._onMessage = fn
  }

  private _emit() { this._listeners.forEach((fn) => fn()) }

  private _log(level: LogLevel, text: string) {
    this.logs = [...this.logs.slice(-199), { at: Date.now(), level, text }]
    this._emit()
  }

  async init(): Promise<boolean> {
    const nav = navigator as unknown as {
      requestMIDIAccess?: (opts?: { sysex: boolean }) => Promise<MIDIAccessLike>
    }
    if (!nav.requestMIDIAccess) {
      this._log('warn', 'Web MIDI is not supported here. On iPadOS use the Web MIDI Browser app; Safari will never work.')
      this.available = false
      this._emit()
      return false
    }

    // Ask for sysex first — GM System On needs it. Fall back to a plain
    // request so the rest of the probe still runs if sysex is refused.
    try {
      this.access = await nav.requestMIDIAccess({ sysex: true })
      this.sysexEnabled = true
      this._log('info', 'MIDI access granted, with SysEx.')
    } catch {
      this._log('warn', 'SysEx access refused — retrying without it. GM System On/Off will be unavailable.')
      try {
        this.access = await nav.requestMIDIAccess({ sysex: false })
        this.sysexEnabled = false
        this._log('info', 'MIDI access granted, without SysEx.')
      } catch (err) {
        this._log('error', `MIDI access denied or failed: ${String(err)}`)
        this.available = false
        this._emit()
        return false
      }
    }

    this.available = true
    this.access!.onstatechange = (event: { port: MIDIPortLike }) => {
      const port = event.port
      this._log('info', `MIDI ${port.type} "${port.name}" is now ${port.state}/${port.connection}.`)
      this.refreshDevices()
    }
    this.refreshDevices()
    this._log('info', `Web MIDI ready — ${this.inputs.length} input(s), ${this.outputs.length} output(s).`)
    return true
  }

  refreshDevices() {
    if (!this.access) { this._emit(); return }

    const describe = (port: MIDIPortLike): DeviceInfo => ({
      id: port.id,
      name: port.name || '(unnamed)',
      manufacturer: port.manufacturer || '',
    })

    // access.inputs is not a standard Map on some devices, but forEach() works
    // on it, so use that to build a proper array. Do not reach for .values(),
    // .size or spread here.
    this.inputs = []
    this.access.inputs.forEach((input) => { this.inputs.push(describe(input)) })

    this.outputs = []
    this.access.outputs.forEach((output) => { this.outputs.push(describe(output)) })

    this.selectInput(this._resolve(this.inputs, this.inputId, 'input'), { silent: true, persist: false })
    this.selectOutput(this._resolve(this.outputs, this.outputId, 'output'), { silent: true, persist: false })

    this._emit()
  }

  /** Which device id a rescan should end up on, for one port direction. */
  private _resolve(devices: DeviceInfo[], currentId: string | null, kind: PortDirection): string | null {
    const chosen = this._userChose[kind]
    if (currentId && devices.some((d) => d.id === currentId)) return currentId   // still there
    if (chosen) return null                        // their device is gone; do not substitute
    const match = devices.find(
      (d) => d.name.toLowerCase().includes('piano') || d.name.toLowerCase().includes('midi'),
    )
    return (match || devices[0] || null)?.id ?? null
  }

  selectInput(id: string | null, { silent = false, persist = true } = {}) {
    if (persist) this._userChose.input = true
    const changed = (id || null) !== this.inputId
    if (this._boundInput) {
      this._boundInput.onmidimessage = null
      this._boundInput = null
    }
    this.inputId = id || null

    if (!this.access || !this.inputId) {
      if (!silent) this._log('warn', 'No MIDI input selected.')
      this._emit()
      return
    }
    const port = this.access.inputs.get(this.inputId)
    if (!port) {
      this._log('warn', `MIDI input "${this.inputId}" is no longer available.`)
      this.inputId = null
      this._emit()
      return
    }
    port.onmidimessage = (event) => this._onMessage?.(event.data, event.timeStamp)
    this._boundInput = port
    if (changed || !silent) this._log('info', `Listening to MIDI input: ${port.name}`)
    this._emit()
  }

  selectOutput(id: string | null, { silent = false, persist = true } = {}) {
    if (persist) this._userChose.output = true
    const changed = (id || null) !== this.outputId
    this.outputId = id || null
    if (this.outputId && this.access) {
      const port = this.access.outputs.get(this.outputId)
      if (port && (changed || !silent)) this._log('info', `Sending MIDI to output: ${port.name}`)
    }
    this._emit()
  }

  get output(): MIDIOutputLike | null {
    if (!this.access || !this.outputId) return null
    return this.access.outputs.get(this.outputId) ?? null
  }

  /**
   * `timestamp` is a DOMHighResTimeStamp on the performance.now() clock. Whether
   * the iPadOS shim honours it is the single most important thing this probe
   * measures — see TimingPanel.
   */
  send(data: number[], timestamp?: number): boolean {
    const out = this.output
    if (!out) { this._log('warn', 'No MIDI output selected — nothing sent.'); return false }
    try {
      if (timestamp === undefined) out.send(data)
      else out.send(data, timestamp)
      return true
    } catch (err) {
      this._log('error', `send() failed: ${String(err)}`)
      return false
    }
  }

  log(level: LogLevel, text: string) { this._log(level, text) }
  clearLogs() { this.logs = []; this._emit() }
}

export const hub = new MidiHub()
