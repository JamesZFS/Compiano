/** MIDI message construction and decoding. */

export const NOTE_OFF = 0x80
export const NOTE_ON = 0x90
export const CONTROL_CHANGE = 0xb0
export const PROGRAM_CHANGE = 0xc0
export const CHANNEL_PRESSURE = 0xd0
export const PITCH_BEND = 0xe0

export const CC_BANK_MSB = 0
export const CC_BANK_LSB = 32
export const CC_VOLUME = 7
export const CC_PAN = 10
export const CC_EXPRESSION = 11
export const CC_SUSTAIN = 64
export const CC_ALL_SOUND_OFF = 120
export const CC_RESET_ALL_CONTROLLERS = 121
export const CC_ALL_NOTES_OFF = 123

/** Universal non-realtime sysex. The CDP-S110 documents both. */
export const GM_SYSTEM_ON = [0xf0, 0x7e, 0x7f, 0x09, 0x01, 0xf7]
export const GM_SYSTEM_OFF = [0xf0, 0x7e, 0x7f, 0x09, 0x02, 0xf7]

/** `ch` is 1-16 everywhere in this codebase; the wire format is 0-15. */
const nib = (ch: number) => (Math.min(16, Math.max(1, ch)) - 1) & 0x0f

export const noteOn = (ch: number, note: number, vel: number) =>
  [NOTE_ON | nib(ch), note & 0x7f, vel & 0x7f]

export const noteOff = (ch: number, note: number) =>
  [NOTE_OFF | nib(ch), note & 0x7f, 0]

export const controlChange = (ch: number, cc: number, value: number) =>
  [CONTROL_CHANGE | nib(ch), cc & 0x7f, value & 0x7f]

export const programChange = (ch: number, program: number) =>
  [PROGRAM_CHANGE | nib(ch), program & 0x7f]

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

/** MIDI 60 is middle C, named C4 here — matching the Casio manual's convention. */
export function noteName(note: number): string {
  return `${NOTE_NAMES[note % 12]}${Math.floor(note / 12) - 1}`
}

const CC_NAMES: Record<number, string> = {
  0: 'Bank Select MSB', 1: 'Modulation', 5: 'Portamento Time',
  6: 'Data Entry MSB', 7: 'Volume', 10: 'Pan', 11: 'Expression',
  32: 'Bank Select LSB', 38: 'Data Entry LSB', 64: 'Sustain (Hold 1)',
  65: 'Portamento Switch', 66: 'Sostenuto', 67: 'Soft Pedal',
  71: 'Filter Resonance', 72: 'Release Time', 73: 'Attack Time',
  74: 'Brightness', 84: 'Portamento Control', 91: 'Reverb Send',
  93: 'Chorus Send', 100: 'RPN LSB', 101: 'RPN MSB',
  120: 'All Sound Off', 121: 'Reset All Controllers', 123: 'All Notes Off',
}

export interface Decoded {
  channel: number | null
  kind: string
  detail: string
}

export function decode(data: Uint8Array | number[]): Decoded {
  const d = Array.from(data)
  const status = d[0] ?? 0

  if (status === 0xf0) return { channel: null, kind: 'SysEx', detail: `${d.length} bytes` }
  if (status === 0xfe) return { channel: null, kind: 'Active Sensing', detail: '' }
  if (status >= 0xf8) return { channel: null, kind: 'Realtime', detail: `0x${status.toString(16)}` }

  const ch = (status & 0x0f) + 1
  switch (status & 0xf0) {
    case NOTE_ON:
      // A note-on with velocity 0 is a note-off; the Casio sends these.
      return d[2] === 0
        ? { channel: ch, kind: 'Note Off', detail: `${noteName(d[1])} (vel 0)` }
        : { channel: ch, kind: 'Note On', detail: `${noteName(d[1])}  vel ${d[2]}` }
    case NOTE_OFF:
      return { channel: ch, kind: 'Note Off', detail: noteName(d[1]) }
    case CONTROL_CHANGE:
      return {
        channel: ch, kind: 'CC',
        detail: `${d[1]} ${CC_NAMES[d[1]] ? `(${CC_NAMES[d[1]]}) ` : ''}= ${d[2]}`,
      }
    case PROGRAM_CHANGE:
      return { channel: ch, kind: 'Program Change', detail: `${d[1]}` }
    case CHANNEL_PRESSURE:
      return { channel: ch, kind: 'Aftertouch', detail: `${d[1]}` }
    case PITCH_BEND:
      return { channel: ch, kind: 'Pitch Bend', detail: `${((d[2] << 7) | d[1]) - 8192}` }
    default:
      return { channel: ch, kind: `0x${status.toString(16)}`, detail: d.slice(1).join(' ') }
  }
}
