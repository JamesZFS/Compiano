import { describe, expect, it, vi } from 'vitest'
import { Engine } from '../engine/engine'
import { ballad } from '../styles'
import { formatChord, type ChordSymbol } from '../theory/chords'
import type { MusicalContext } from '../state/context'
import { KeyboardInput, type KeyboardOptions } from './keyboard'

const options = (over: Partial<KeyboardOptions> = {}): KeyboardOptions => ({
  armed: true,
  channel: 1,
  splitPoint: 48,
  localMode: 'on',
  scaleLock: false,
  silentTriggers: true,
  echoVelocity: 1,
  echoChannel: 1,
  ...over,
})

const sink = () => {
  const sent: number[][] = []
  return { sent, send: (d: number[]) => { sent.push(d) } }
}

const on = (note: number, vel = 90) => new Uint8Array([0x90, note, vel])
const off = (note: number) => new Uint8Array([0x80, note, 0])

describe('the key is shared, not copied', () => {
  it('is one object for both the engine and the keyboard', () => {
    const context: MusicalContext = { key: { root: 0, mode: 'major' } }
    const engine = new Engine(sink(), ballad, context)
    new KeyboardInput(sink(), options(), context)

    expect(engine.context).toBe(context)
    context.key = { root: 9, mode: 'minor' }
    expect(engine.context.key).toEqual({ root: 9, mode: 'minor' })
  })

  it('changes reach chord recognition without anyone syncing anything', () => {
    vi.useFakeTimers()
    try {
      const context: MusicalContext = { key: { root: 0, mode: 'major' } }
      const heard: ChordSymbol[] = []
      const kb = new KeyboardInput(sink(), options(), context, { onChord: (c) => heard.push(c) })

      // A lone A is the sixth degree of C major, so it reads as A minor.
      kb.handle(on(45))
      vi.advanceTimersByTime(60)
      expect(formatChord(heard.at(-1)!)).toBe('Am')

      // The same key in A major is the tonic, so it reads as A.
      context.key = { root: 9, mode: 'major' }
      kb.handle(off(45))
      kb.handle(on(45))
      vi.advanceTimersByTime(60)
      expect(formatChord(heard.at(-1)!)).toBe('A')
    } finally {
      vi.useRealTimers()
    }
  })

  it('changes reach scale lock too', () => {
    const context: MusicalContext = { key: { root: 0, mode: 'major' } }
    const out = sink()
    const kb = new KeyboardInput(out, options({ localMode: 'off', scaleLock: true }), context)

    kb.handle(on(66))                                  // F sharp, above the split
    expect(out.sent.at(-1)![1]).toBe(65)               // pulled to F, outside C major

    context.key = { root: 2, mode: 'major' }           // D major contains F sharp
    kb.handle(off(66))
    kb.handle(on(66))
    expect(out.sent.at(-1)![1]).toBe(66)               // left alone
  })
})

describe('paused keyboard', () => {
  it('does not report chords while disarmed', () => {
    vi.useFakeTimers()
    try {
      const context: MusicalContext = { key: { root: 0, mode: 'major' } }
      const heard: ChordSymbol[] = []
      const kb = new KeyboardInput(sink(), options({ armed: false }), context, {
        onChord: (c) => heard.push(c),
      })
      kb.handle(on(45))
      vi.advanceTimersByTime(200)
      expect(heard).toHaveLength(0)
    } finally {
      vi.useRealTimers()
    }
  })

  it('lets trigger keys sound while disarmed, and silences them while armed', () => {
    const context: MusicalContext = { key: { root: 0, mode: 'major' } }
    const paused = sink()
    new KeyboardInput(paused, options({ armed: false, localMode: 'off' }), context).handle(on(40))
    expect(paused.sent).toHaveLength(1)

    const armed = sink()
    new KeyboardInput(armed, options({ armed: true, localMode: 'off' }), context).handle(on(40))
    expect(armed.sent).toHaveLength(0)
  })
})

describe('channel filtering', () => {
  it('ignores the duplicate channel dual texture produces', () => {
    vi.useFakeTimers()
    try {
      const context: MusicalContext = { key: { root: 0, mode: 'major' } }
      const heard: ChordSymbol[] = []
      const extra: number[] = []
      const kb = new KeyboardInput(sink(), options({ channel: null }), context, {
        onChord: (c) => heard.push(c),
        onExtraChannel: (ch) => extra.push(ch),
      })

      // One key press in the trigger zone, arriving on both channel 1 and 2.
      kb.handle(new Uint8Array([0x90, 36, 90]))
      kb.handle(new Uint8Array([0x91, 36, 90]))
      vi.advanceTimersByTime(60)

      expect(extra).toEqual([2])
      // Counted once, so a single C is not mistaken for a two-note chord.
      expect(heard.at(-1)!.pitchClasses).toEqual([0])
    } finally {
      vi.useRealTimers()
    }
  })
})
