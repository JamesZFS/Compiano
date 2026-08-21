/**
 * Computer keyboard to MIDI note mapping, laid out like a piano.
 *
 * Each block is one octave: white keys along a lower physical row, black keys
 * on the row above, sitting in the gaps where a piano has them. Two blocks an
 * octave apart give roughly two and a half octaves without moving the hands.
 *
 * Bindings are by `KeyboardEvent.code`, not by `key`. With Shift held the
 * browser reports `2` as `@` and `,` as `<`, so a `key`-based map silently
 * stops working for everything but the letters.
 */

export interface KeyBinding {
  /** KeyboardEvent.code — unaffected by Shift and by keyboard layout. */
  code: string
  label: string
  /** MIDI note before any octave shift. */
  note: number
}

export interface KeyBlock {
  label: string
  base: number
  whites: KeyBinding[]
  /** Aligned with `whites`: the black key following each white, or null where a piano has none. */
  blacks: (KeyBinding | null)[]
}

const PUNCTUATION: Record<string, string> = {
  ',': 'Comma', '.': 'Period', '/': 'Slash', ';': 'Semicolon', "'": 'Quote',
  '-': 'Minus', '=': 'Equal', '[': 'BracketLeft', ']': 'BracketRight',
}

const codeFor = (ch: string): string =>
  /[a-z]/.test(ch) ? `Key${ch.toUpperCase()}`
    : /[0-9]/.test(ch) ? `Digit${ch}`
      : PUNCTUATION[ch] ?? ch

const WHITE_STEPS = [0, 2, 4, 5, 7, 9, 11]
const whiteOffset = (i: number) => 12 * Math.floor(i / 7) + WHITE_STEPS[i % 7]

function block(label: string, base: number, whiteKeys: string, blackKeys: string): KeyBlock {
  const whites = [...whiteKeys].map((ch, i) => ({
    code: codeFor(ch), label: ch.toUpperCase(), note: base + whiteOffset(i),
  }))

  // A black key belongs after a white one exactly where the next white is a
  // whole tone away — which is what puts the gaps at E-F and B-C.
  const blacks: (KeyBinding | null)[] = []
  let taken = 0
  for (let i = 0; i < whites.length; i++) {
    const wholeTone = whiteOffset(i + 1) - whiteOffset(i) === 2
    if (wholeTone && taken < blackKeys.length) {
      const ch = blackKeys[taken++]
      blacks.push({ code: codeFor(ch), label: ch.toUpperCase(), note: base + whiteOffset(i) + 1 })
    } else {
      blacks.push(null)
    }
  }
  return { label, base, whites, blacks }
}

export const KEY_BLOCKS: KeyBlock[] = [
  block('C2', 36, 'zxcvbnm,./', 'sdghjl;'),
  block('C3', 48, 'qwertyuiop', '2356790'),
]

export const CODE_TO_NOTE: ReadonlyMap<string, number> = new Map(
  KEY_BLOCKS.flatMap((b) => [...b.whites, ...b.blacks.filter((k): k is KeyBinding => !!k)])
    .map((k) => [k.code, k.note] as const),
)

/** Left Shift raises an octave, Right Shift lowers one. Both together cancel out. */
export function octaveShift(leftShift: boolean, rightShift: boolean): number {
  return (leftShift ? 12 : 0) + (rightShift ? -12 : 0)
}
