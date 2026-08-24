import { describe, expect, it } from 'vitest'
import { detectChord } from '../theory/detect'
import type { Key } from '../theory/scales'
import { Arranger } from './arranger'
import { Engine } from './engine'
import { ChordTimeline } from './chordTimeline'
import { Clock } from './clock'
import { patternBeats, swungPosition, type Style } from './patterns'
import { chordPitchClasses } from '../theory/chords'
import { chordScaleTone, chordTone, placePitchClass, voiceChord, voicedPitchClasses } from './voicing'
import { ballad, bluesShuffle, coolJazz, gospelStride, neoClassical, popGroove, swing } from '../styles'
import { STYLES } from '../styles'

const C_MAJOR: Key = { root: 0, mode: 'major' }
const chord = (notes: number[]) => detectChord(notes, { key: C_MAJOR })!
const C = chord([48, 52, 55])       // C major
const F = chord([53, 57, 60])       // F major
const G7 = chord([55, 59, 62, 65])  // G7

/** voiceChord takes pitch classes, so it can voice extended chords too. */
const pcs = (c: typeof C) => chordPitchClasses(c.root, c.quality)

/** One track, one variant, no swing, no humanisation — behaviour only. */
const FIXTURE: Style = {
  id: 'fixture', name: 'Fixture', description: 'test only',
  meter: [4, 4], bars: 1, defaultTempo: 100, tempoRange: [60, 140],
  swing: 0, humanise: 0,
  tracks: [{
    role: 'bass', channel: 3, program: 0, low: 36, high: 60, gain: 1,
    variants: [[
      { at: 0, dur: 0.5, vel: 0.8, tone: 0 },
      { at: 1, dur: 0.5, vel: 0.7, tone: 1 },
      { at: 2, dur: 0.5, vel: 0.7, tone: 2 },
      { at: 3, dur: 0.5, vel: 0.7, tone: 1 },
    ]],
  }],
}

describe('clock', () => {
  it('maps time to beats and back', () => {
    const c = new Clock()
    c.bpm = 120
    c.start(1000)
    expect(c.beatAt(1000)).toBeCloseTo(0)
    expect(c.beatAt(1500)).toBeCloseTo(1)
    expect(c.timeAt(2)).toBeCloseTo(2000)
  })

  it('does not jump position when tempo changes', () => {
    const c = new Clock()
    c.bpm = 120
    c.start(0)
    const before = c.beatAt(2000)   // 4 beats in
    c.setTempo(60, 2000)
    expect(c.beatAt(2000)).toBeCloseTo(before)
    expect(c.beatAt(3000)).toBeCloseTo(before + 1)   // now 1 beat per second
  })

  it('reports bar and beat one-based', () => {
    const c = new Clock()
    c.bpm = 60
    c.beatsPerBar = 4
    c.start(0)
    expect(c.position(0)).toEqual({ bar: 1, beat: 1 })
    expect(c.position(5000)).toEqual({ bar: 2, beat: 2 })
  })
})

describe('chord timeline', () => {
  it('answers which chord is in force', () => {
    const t = new ChordTimeline()
    t.set(C, 0)
    t.set(F, 4)
    expect(t.at(0)?.root).toBe(0)
    expect(t.at(3.9)?.root).toBe(0)
    expect(t.at(4)?.root).toBe(5)
    expect(t.at(99)?.root).toBe(5)
  })

  it('replaces anything scheduled at or after a new change', () => {
    const t = new ChordTimeline()
    t.set(C, 0)
    t.set(F, 8)
    t.set(G7, 4)
    expect(t.at(9)?.root).toBe(7)
  })

  it('returns null before anything is set', () => {
    expect(new ChordTimeline().at(0)).toBeNull()
  })

  it('carries the dynamics of each change', () => {
    const t = new ChordTimeline()
    t.set(C, 0, 0.6)
    t.set(F, 4, 1.3)
    expect(t.dynamicsAt(0)).toBeCloseTo(0.6)
    expect(t.dynamicsAt(3.9)).toBeCloseTo(0.6)
    expect(t.dynamicsAt(4)).toBeCloseTo(1.3)
  })

  it('defaults to unchanged dynamics', () => {
    const t = new ChordTimeline()
    expect(t.dynamicsAt(0)).toBe(1)
    t.set(C, 0)
    expect(t.dynamicsAt(0)).toBe(1)
  })
})

describe('voicing', () => {
  it('places a pitch class inside the band', () => {
    const n = placePitchClass(0, 48, 72, 60)
    expect(n).toBe(60)
    expect(placePitchClass(0, 48, 72, 49)).toBe(48)
  })

  it('counts chord tones and wraps an octave past the end', () => {
    expect(chordTone(C, 0)).toEqual({ pc: 0, octaves: 0 })
    expect(chordTone(C, 1)).toEqual({ pc: 4, octaves: 0 })
    expect(chordTone(C, 3)).toEqual({ pc: 0, octaves: 1 })
  })

  it('walks scale steps above the chord root', () => {
    expect(chordScaleTone(C, C_MAJOR, 0).pc).toBe(0)
    expect(chordScaleTone(C, C_MAJOR, 1).pc).toBe(2)    // D
    expect(chordScaleTone(F, C_MAJOR, 1).pc).toBe(7)    // G, the step above F in C major
  })

  it('lets the chord override the key on degrees it states itself', () => {
    // A walking bass that contradicts its own chord is the bug this guards.
    const A7 = chord([57, 61, 64, 67])
    expect(A7.quality).toBe('dom7')
    expect(chordScaleTone(A7, C_MAJOR, 2).pc).toBe(1)   // C sharp, not C natural
    expect(chordScaleTone(A7, C_MAJOR, 6).pc).toBe(7)   // G, its own flat seventh

    const C7 = chord([48, 52, 55, 58])
    expect(chordScaleTone(C7, C_MAJOR, 6).pc).toBe(10)  // B flat, the blues inflection
    expect(chordScaleTone(C7, C_MAJOR, 5).pc).toBe(9)   // A, which only the key can supply
  })

  it('still takes passing notes from the key', () => {
    // Steps the chord says nothing about are the whole reason step exists.
    expect(chordScaleTone(C, C_MAJOR, 5).pc).toBe(9)                       // A
    expect(chordScaleTone(C, { root: 0, mode: 'minor' }, 5).pc).toBe(8)    // A flat
    expect(chordScaleTone(C, C_MAJOR, 3).pc).toBe(5)                       // F
  })

  it('falls back to a major scale when the root is chromatic to the key', () => {
    const Eb = chord([51, 55, 58])
    expect(chordScaleTone(Eb, C_MAJOR, 1).pc).toBe(5)   // F, a major second above E flat
    expect(chordScaleTone(Eb, C_MAJOR, 2).pc).toBe(7)   // G, from the chord itself
  })

  it('keeps a sixth chord from claiming the seventh step', () => {
    const C6 = chord([48, 52, 55, 57])
    expect(C6.quality).toBe('maj6')
    expect(chordScaleTone(C6, C_MAJOR, 5).pc).toBe(9)   // A, the chord's sixth
    expect(chordScaleTone(C6, C_MAJOR, 6).pc).toBe(11)  // B, from the key
  })

  it('keeps voicings inside the register band', () => {
    for (const c of [C, F, G7]) {
      for (const note of voiceChord(pcs(c), 52, 76, null)) {
        expect(note).toBeGreaterThanOrEqual(52)
        expect(note).toBeLessThanOrEqual(76)
      }
    }
  })

  it('moves as little as possible between chords', () => {
    const first = voiceChord(pcs(C), 52, 76, null)
    const smooth = voiceChord(pcs(F), 52, 76, first)
    const fromScratch = voiceChord(pcs(F), 52, 76, null)
    const distance = (a: number[], b: number[]) =>
      a.reduce((sum, n, i) => sum + Math.abs(n - (b[i] ?? n)), 0)
    expect(distance(smooth, first)).toBeLessThanOrEqual(distance(fromScratch, first))
  })

  it('states every tone of the chord', () => {
    expect(new Set(voiceChord(pcs(G7), 52, 76, null).map((n) => n % 12)).size).toBe(4)
  })
})

describe('chord extensions', () => {
  it('adds the seventh the key implies, not a fixed one', () => {
    // In C major the tonic takes a major seventh and the dominant a flat one.
    const cMaj7 = voicedPitchClasses(C, C_MAJOR, 'seventh')
    const g7 = voicedPitchClasses(chord([55, 59, 62]), C_MAJOR, 'seventh')
    expect(cMaj7).toContain(11)      // B
    expect(g7).toContain(5)          // F, so G7 rather than Gmaj7
  })

  it('changes nothing when the chord already states its seventh', () => {
    expect(voicedPitchClasses(G7, C_MAJOR, 'seventh').sort())
      .toEqual(chordPitchClasses(G7.root, G7.quality).sort())
  })

  it('drops the perfect fifth to make room for a ninth', () => {
    const ninth = voicedPitchClasses(C, C_MAJOR, 'ninth')
    expect(ninth).toHaveLength(4)
    expect(ninth).not.toContain(7)   // no G
    expect(ninth).toContain(2)       // D, the ninth
    expect(ninth).toContain(11)      // B, the seventh
  })

  it('keeps an altered fifth, which is the point of the chord', () => {
    const dim = chord([48, 51, 54])
    expect(dim.quality).toBe('dim')
    expect(voicedPitchClasses(dim, C_MAJOR, 'ninth')).toContain(6)   // the flat fifth stays
  })

  it('leaves chords alone when no extension is asked for', () => {
    expect(voicedPitchClasses(C, C_MAJOR)).toEqual(chordPitchClasses(C.root, C.quality))
  })
})

describe('swing', () => {
  it('delays off-beat eighths and leaves everything else alone', () => {
    expect(swungPosition(0, 0.9)).toBe(0)
    expect(swungPosition(1, 0.9)).toBe(1)
    expect(swungPosition(0.5, 0.9)).toBeCloseTo(0.5 + 0.15)
    expect(swungPosition(0.25, 0.9)).toBe(0.25)
  })

  it('is a no-op when the style is straight', () => {
    expect(swungPosition(0.5, 0)).toBe(0.5)
  })
})

describe('arranger', () => {
  const timeline = () => {
    const t = new ChordTimeline()
    t.set(C, 0)
    return t
  }

  it('emits nothing before a chord has been stated', () => {
    const notes = new Arranger().materialise(ballad, C_MAJOR, new ChordTimeline(), 0, 8)
    expect(notes).toHaveLength(0)
  })

  it('emits notes once each across consecutive windows', () => {
    // The scheduler advances in small windows; an event landing on a boundary
    // must be emitted by exactly one of them. A fixture with a single variant
    // is used so variant choice cannot make the two runs differ for unrelated
    // reasons.
    const whole = new Arranger().materialise(FIXTURE, C_MAJOR, timeline(), 0, 8)
    const arranger = new Arranger()
    const stepped = []
    for (let b = 0; b < 8; b += 0.37) {
      stepped.push(...arranger.materialise(FIXTURE, C_MAJOR, timeline(), b, Math.min(8, b + 0.37)))
    }

    expect(whole).toHaveLength(8)
    expect(stepped.map((n) => n.onBeat).sort((a, b) => a - b))
      .toEqual(whole.map((n) => n.onBeat).sort((a, b) => a - b))
  })

  it('never emits the same note twice at the same moment', () => {
    const arranger = new Arranger()
    const seen = new Set<string>()
    for (let b = 0; b < 32; b += 0.31) {
      for (const n of arranger.materialise(swing, C_MAJOR, timeline(), b, b + 0.31)) {
        const id = `${n.role}:${n.note}:${n.onBeat.toFixed(4)}`
        expect(seen.has(id)).toBe(false)
        seen.add(id)
      }
    }
  })

  it('emits the event on beat zero', () => {
    // The first window starts just below zero for exactly this reason.
    const notes = new Arranger().materialise(FIXTURE, C_MAJOR, timeline(), -1e-9, 0.1)
    expect(notes.map((n) => n.onBeat)).toEqual([0])
  })

  it('places every degree above the chord root, so figures keep their shape', () => {
    // From just below zero, so the downbeat is inside the window.
    const notes = new Arranger()
      .materialise(bluesShuffle, C_MAJOR, timeline(), -1e-9, 2)
      .filter((n) => n.role === 'bass')
    // Boogie figure: root, fifth, sixth, fifth — ascending, not folded below.
    const root = notes[0].note
    expect(notes.slice(0, 4).map((n) => n.note - root)).toEqual([0, 7, 9, 7])
  })

  it('scales every part by the dynamics in force', () => {
    const soft = new ChordTimeline(); soft.set(C, 0, 0.5)
    const loud = new ChordTimeline(); loud.set(C, 0, 1.4)
    const total = (t: ChordTimeline) =>
      new Arranger().materialise(FIXTURE, C_MAJOR, t, -1e-9, 4)
        .reduce((sum, n) => sum + n.velocity, 0)
    expect(total(soft)).toBeLessThan(total(loud))
  })

  it('follows a dynamics change mid-pattern', () => {
    const t = new ChordTimeline()
    t.set(C, 0, 1.4)
    t.set(C, 2, 0.5)
    const notes = new Arranger().materialise(FIXTURE, C_MAJOR, t, -1e-9, 4)
    const before = notes.filter((n) => n.onBeat < 2)
    const after = notes.filter((n) => n.onBeat >= 2)
    expect(Math.max(...after.map((n) => n.velocity)))
      .toBeLessThan(Math.min(...before.map((n) => n.velocity)))
  })

  it('spreads a rolled chord but releases it together', () => {
    const rolled = {
      ...FIXTURE,
      tracks: [{
        ...FIXTURE.tracks[0], role: 'comp' as const, low: 52, high: 76,
        variants: [[{ at: 0, dur: 2, vel: 0.6, chord: true, roll: 0.03 }]],
      }],
    }
    const notes = new Arranger().materialise(rolled, C_MAJOR, timeline(), -1e-9, 1)
    expect(notes.length).toBeGreaterThan(2)
    const onsets = notes.map((n) => n.onBeat)
    expect(new Set(onsets).size).toBe(notes.length)          // staggered
    expect(Math.max(...onsets) - Math.min(...onsets)).toBeCloseTo(0.03 * (notes.length - 1))
    expect(new Set(notes.map((n) => n.offBeat)).size).toBe(1) // released together
  })

  it('respects muted roles', () => {
    // Compare which roles played, not how many notes: variants differ in event
    // count, so a note-count comparison is a coin toss rather than an assertion.
    const rolesPlaying = (muted: string | null) => new Set(
      new Arranger()
        .materialise(ballad, C_MAJOR, timeline(), -1e-9, 8, (role) => role === muted)
        .map((n) => n.role),
    )
    const all = rolesPlaying(null)
    const noBass = rolesPlaying('bass')

    expect(all.has('bass')).toBe(true)
    expect(noBass.has('bass')).toBe(false)
    // Muting one part must not silence any other.
    for (const role of all) if (role !== 'bass') expect(noBass.has(role)).toBe(true)
  })

  it('returns notes in time order with sane durations', () => {
    const notes = new Arranger().materialise(swing, C_MAJOR, timeline(), 0, 8)
    expect(notes.length).toBeGreaterThan(0)
    for (let i = 1; i < notes.length; i++) {
      expect(notes[i].onBeat).toBeGreaterThanOrEqual(notes[i - 1].onBeat)
    }
    for (const n of notes) expect(n.offBeat).toBeGreaterThan(n.onBeat)
  })

  it('gives the blues figure the flat seventh its chord has', () => {
    const t = new ChordTimeline()
    t.set(chord([48, 52, 55, 58]), 0)          // C7

    // Only one of the two bass variants uses step 6, so pin each in turn —
    // left to chance this assertion is vacuous half the time.
    for (const [index, variant] of bluesShuffle.tracks[0].variants.entries()) {
      const style = {
        ...bluesShuffle,
        tracks: [{ ...bluesShuffle.tracks[0], variants: [variant] }],
      }
      const bass = new Arranger()
        .materialise(style, C_MAJOR, t, -1e-9, 8)
        .filter((n) => n.role === 'bass')
        .map((n) => n.note % 12)

      expect(bass.length).toBeGreaterThan(0)
      expect(bass, `variant ${index}`).not.toContain(11)   // never a natural seventh over C7
      expect(bass.every((pc) => [0, 4, 7, 9, 10].includes(pc)), `variant ${index}`).toBe(true)
    }
  })

  it('follows a chord change mid-pattern', () => {
    const t = new ChordTimeline()
    t.set(C, 0)
    t.set(F, 4)
    const notes = new Arranger().materialise(bluesShuffle, C_MAJOR, t, 0, 8)
    const bassBefore = notes.filter((n) => n.role === 'bass' && n.onBeat < 4)
    const bassAfter = notes.filter((n) => n.role === 'bass' && n.onBeat >= 4)
    expect(bassBefore.some((n) => n.note % 12 === 0)).toBe(true)   // C roots
    expect(bassAfter.some((n) => n.note % 12 === 5)).toBe(true)    // F roots
  })
})

describe('companion volume', () => {
  const sink = () => {
    const sent: number[][] = []
    return { sent, send: (d: number[]) => { sent.push(d) } }
  }
  const volumeMessages = (sent: number[][]) =>
    sent.filter((d) => (d[0] & 0xf0) === 0xb0 && d[1] === 7)

  it('sets channel volume on every accompaniment part when the groove starts', () => {
    const out = sink()
    const engine = new Engine(out, ballad, { key: C_MAJOR })
    engine.volume = 0.5
    engine.start()
    engine.stop()

    const volumes = volumeMessages(out.sent)
    expect(volumes.map((d) => d[2])).toEqual(ballad.tracks.map(() => 64))
    expect(new Set(volumes.map((d) => (d[0] & 0x0f) + 1)))
      .toEqual(new Set(ballad.tracks.map((t) => t.channel)))
  })

  it('takes effect without waiting for the next start', () => {
    const out = sink()
    const engine = new Engine(out, ballad, { key: C_MAJOR })
    out.sent.length = 0
    engine.setVolume(0.25)
    expect(volumeMessages(out.sent).map((d) => d[2])).toEqual(ballad.tracks.map(() => 32))
  })

  it('never touches channel 1, which carries the player back in Local OFF', () => {
    const out = sink()
    new Engine(out, ballad, { key: C_MAJOR }).setVolume(1)
    expect(volumeMessages(out.sent).some((d) => (d[0] & 0x0f) + 1 === 1)).toBe(false)
  })

  it('clamps to a sane range', () => {
    const out = sink()
    const engine = new Engine(out, ballad, { key: C_MAJOR })
    engine.setVolume(5)
    expect(engine.volume).toBe(1)
    engine.setVolume(-2)
    expect(engine.volume).toBe(0)
    expect(volumeMessages(out.sent).at(-1)![2]).toBe(0)
  })
})

describe('styles', () => {
  it.each(STYLES.map((s) => [s.name, s] as [string, Style]))(
    '%s produces notes in every track and stays in its register', (_name, style) => {
      const t = new ChordTimeline()
      t.set(C, 0)
      const notes = new Arranger().materialise(style, C_MAJOR, t, 0, patternBeats(style))

      for (const track of style.tracks) {
        const own = notes.filter((n) => n.role === track.role)
        expect(own.length).toBeGreaterThan(0)
        for (const n of own) {
          expect(n.note).toBeGreaterThanOrEqual(track.low)
          expect(n.note).toBeLessThanOrEqual(track.high)
          expect(n.velocity).toBeGreaterThan(0)
          expect(n.velocity).toBeLessThanOrEqual(127)
        }
      }
    })

  it('uses only tones this instrument actually has', () => {
    for (const style of STYLES) {
      for (const track of style.tracks) {
        expect(track.program).toBeGreaterThanOrEqual(0)
        expect(track.program).toBeLessThanOrEqual(9)
      }
    }
  })

  it('gives every style a distinct id and one track per role', () => {
    expect(new Set(STYLES.map((s) => s.id)).size).toBe(STYLES.length)
    for (const style of STYLES) {
      const roles = style.tracks.map((t) => t.role)
      // The arranger keys voicing state and muting by role, so a repeated role
      // would have two tracks fighting over one slot.
      expect(new Set(roles).size, style.id).toBe(roles.length)
    }
  })

  it('voices the extensions a style asks for', () => {
    const t = new ChordTimeline()
    t.set(C, 0)                                   // a plain C major triad
    const comp = new Arranger()
      .materialise(gospelStride, C_MAJOR, t, -1e-9, patternBeats(gospelStride))
      .filter((n) => n.role === 'comp')
      .map((n) => n.note % 12)

    expect(comp).toContain(11)      // B, the seventh
    expect(comp).toContain(2)       // D, the ninth
    expect(comp).not.toContain(7)   // the fifth is dropped to make room
  })

  it('keeps neo-classical unvarying, which is the whole style', () => {
    for (const track of neoClassical.tracks) {
      expect(track.variants, track.role).toHaveLength(1)
    }
    expect(neoClassical.humanise).toBeLessThan(0.2)
  })

  it('leaves cool jazz mostly empty', () => {
    const t = new ChordTimeline()
    t.set(C, 0)
    // Measure silence rather than counting attacks: a voiced chord is several
    // notes at one moment, and a rolled one several moments, so neither counts
    // as a useful unit of busyness.
    const busyBeats = (style: Style) => {
      const beats = patternBeats(style)
      const notes = new Arranger().materialise(style, C_MAJOR, t, -1e-9, beats)
      const occupied = new Set(notes.map((n) => Math.floor(n.onBeat)))
      return { occupied: occupied.size, beats }
    }

    const cool = busyBeats(coolJazz)
    expect(cool.beats - cool.occupied).toBeGreaterThanOrEqual(cool.beats * 0.4)

    const pop = busyBeats(popGroove)
    expect(cool.occupied / cool.beats).toBeLessThan(pop.occupied / pop.beats)
  })

  it('keeps accompaniment off the keyboard channels', () => {
    for (const style of STYLES) {
      for (const track of style.tracks) {
        expect(track.channel).toBeGreaterThan(2)
      }
    }
  })
})
