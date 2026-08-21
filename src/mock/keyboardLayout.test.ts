import { describe, expect, it } from 'vitest'
import { noteName } from '../midi/messages'
import { CODE_TO_NOTE, KEY_BLOCKS, octaveShift } from './keyboardLayout'

const noteFor = (code: string) => noteName(CODE_TO_NOTE.get(code)!)

describe('piano-style key layout', () => {
  it('places the anchors where a piano would', () => {
    expect(noteFor('KeyZ')).toBe('C2')
    expect(noteFor('KeyS')).toBe('C#2')
    expect(noteFor('KeyX')).toBe('D2')
    expect(noteFor('Comma')).toBe('C3')
    expect(noteFor('KeyQ')).toBe('C3')
    expect(noteFor('Digit2')).toBe('C#3')
    expect(noteFor('KeyI')).toBe('C4')
  })

  it('leaves no black key between E and F, or B and C', () => {
    for (const b of KEY_BLOCKS) {
      // Whites are C D E F G A B C D E; gaps sit after E (index 2) and B (index 6).
      expect(b.blacks[2]).toBeNull()
      expect(b.blacks[6]).toBeNull()
      expect(b.blacks[0]).not.toBeNull()
      expect(b.blacks[3]).not.toBeNull()
    }
  })

  it('gives every black key the semitone above its white', () => {
    for (const b of KEY_BLOCKS) {
      b.blacks.forEach((black, i) => {
        if (black) expect(black.note).toBe(b.whites[i].note + 1)
      })
    }
  })

  it('binds by code, so Shift cannot break the punctuation and digits', () => {
    for (const code of CODE_TO_NOTE.keys()) {
      expect(code).toMatch(/^(Key[A-Z]|Digit[0-9]|Comma|Period|Slash|Semicolon|Quote)$/)
    }
  })

  it('never binds one key twice', () => {
    const all = KEY_BLOCKS.flatMap((b) => [...b.whites, ...b.blacks].filter(Boolean))
    expect(CODE_TO_NOTE.size).toBe(all.length)
  })

  it('shifts an octave each way', () => {
    expect(octaveShift(false, false)).toBe(0)
    expect(octaveShift(true, false)).toBe(12)
    expect(octaveShift(false, true)).toBe(-12)
    expect(octaveShift(true, true)).toBe(0)
  })
})
