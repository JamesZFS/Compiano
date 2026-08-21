import { CC_ALL_NOTES_OFF, CC_ALL_SOUND_OFF, CC_SUSTAIN, CC_VOLUME } from '../midi/messages'

type ToneModule = typeof import('tone')

/** The subset of Tone's instruments this adapter needs. Sampler and PolySynth both satisfy it. */
interface Playable {
  triggerAttack(note: number, time?: number, velocity?: number): unknown
  triggerRelease(note: number, time?: number): unknown
  releaseAll(time?: number): unknown
  volume: { value: number }
  dispose(): unknown
}

type VoiceName = 'piano' | 'bass' | 'comp' | 'arp' | 'pad' | 'organ' | 'pluck'

/**
 * Which voice each channel plays.
 *
 * Deliberately unlike the real instrument, where every part is one of ten
 * pianos and telling the bass from the comping by ear is hard. Here each part
 * gets a distinct timbre so it is obvious which track is doing what.
 */
const CHANNEL_VOICE: Record<number, VoiceName> = {
  1: 'piano',   // the player's own notes
  3: 'bass',
  4: 'comp',
  5: 'arp',
  6: 'pad',
}

/** Channel 1 follows Program Change, so the "Your voice" selector is audible. */
function voiceForProgram(program: number): VoiceName {
  if (program <= 5) return 'piano'
  if (program === 6) return 'pluck'
  if (program === 7) return 'pad'
  return 'organ'
}

/** A reduced Salamander set — enough octaves to sound like a piano, few enough to load fast. */
const PIANO_SAMPLES: Record<string, string> = {
  C1: 'C1.mp3', 'F#1': 'Fs1.mp3', C2: 'C2.mp3', 'F#2': 'Fs2.mp3',
  C3: 'C3.mp3', 'F#3': 'Fs3.mp3', C4: 'C4.mp3', 'F#4': 'Fs4.mp3',
  C5: 'C5.mp3', 'F#5': 'Fs5.mp3', C6: 'C6.mp3',
}
const PIANO_BASE_URL = 'https://tonejs.github.io/audio/salamander/'

/**
 * performance.now() milliseconds to Tone's audio clock in seconds.
 *
 * The two clocks share no origin, so a scheduled note has to be re-expressed as
 * a delay from now rather than passed through. Anything already due plays
 * immediately: Web Audio collapses past times to "now" anyway, and clamping
 * here keeps that explicit.
 *
 * Exported for its own sake — getting this wrong would make the mock play every
 * scheduled note at once, which is precisely the failure the look-ahead
 * scheduler exists to prevent, and it would look like an engine bug.
 */
export function toAudioSeconds(
  timestamp: number | undefined, audioNow: number, perfNow: number,
): number {
  if (timestamp === undefined) return audioNow
  return audioNow + Math.max(0, (timestamp - perfNow) / 1000)
}

/**
 * Sounds MIDI through Tone.js, standing in for the piano's speakers.
 *
 * The app schedules notes with performance.now() timestamps, which Phase 0
 * confirmed the real browser honours. Tone runs on its own audio clock, so
 * every timestamp is converted rather than dropped — otherwise the mock would
 * play everything at once and hide exactly the class of bug the scheduler is
 * built to avoid.
 */
export class ToneOutput {
  ready = false
  pianoLoaded = false

  private tone: ToneModule | null = null
  private voices = new Map<VoiceName, Playable>()
  private channelVoice = new Map<number, VoiceName>()
  /** Channels whose sustain pedal is down, and the notes waiting on it. */
  private sustained = new Set<number>()
  private pending = new Map<number, Set<number>>()
  private onStatus?: (message: string) => void

  constructor(onStatus?: (message: string) => void) {
    this.onStatus = onStatus
  }

  /** Must be called from a user gesture — browsers will not start audio otherwise. */
  async start(): Promise<void> {
    if (this.ready) return
    const Tone = await import('tone')
    await Tone.start()
    this.tone = Tone

    const out = new Tone.Limiter(-3).toDestination()

    const poly = (
      type: 'sine' | 'triangle' | 'sawtooth' | 'square',
      envelope: Record<string, number>,
      volume: number,
      filter?: number,
    ): Playable => {
      const synth = new Tone.PolySynth(Tone.Synth, { oscillator: { type }, envelope })
      synth.volume.value = volume
      if (filter) synth.connect(new Tone.Filter(filter, 'lowpass').connect(out))
      else synth.connect(out)
      return synth as unknown as Playable
    }

    this.voices.set('bass', poly('triangle', { attack: 0.004, decay: 0.25, sustain: 0.35, release: 0.3 }, -6))
    this.voices.set('comp', poly('sawtooth', { attack: 0.006, decay: 0.2, sustain: 0.25, release: 0.35 }, -16, 2600))
    this.voices.set('arp', poly('sine', { attack: 0.006, decay: 0.3, sustain: 0.2, release: 0.4 }, -10))
    this.voices.set('pad', poly('sawtooth', { attack: 0.35, decay: 0.4, sustain: 0.7, release: 1.4 }, -22, 1600))
    this.voices.set('organ', poly('square', { attack: 0.01, decay: 0.1, sustain: 0.8, release: 0.15 }, -20, 2200))
    this.voices.set('pluck', poly('square', { attack: 0.002, decay: 0.35, sustain: 0.05, release: 0.2 }, -18, 3200))

    // The piano is a network fetch, so the rest stays usable while it loads and
    // a synth stands in permanently if it never arrives.
    this.voices.set('piano', poly('triangle', { attack: 0.005, decay: 0.6, sustain: 0.25, release: 0.6 }, -8))
    this.ready = true
    this.onStatus?.('audio running — piano samples loading')

    try {
      const sampler = new Tone.Sampler({
        urls: PIANO_SAMPLES,
        baseUrl: PIANO_BASE_URL,
        release: 0.8,
        onload: () => {
          this.voices.get('piano')?.dispose()
          this.voices.set('piano', sampler as unknown as Playable)
          this.pianoLoaded = true
          this.onStatus?.('piano samples loaded')
        },
      })
      sampler.connect(out)
      sampler.volume.value = 8
    } catch {
      this.onStatus?.('piano samples unavailable — using a synth')
    }
  }

  /** MIDI in, sound out. Ignores everything until audio has been started. */
  send(data: number[] | Uint8Array, timestamp?: number) {
    if (!this.ready || !this.tone) return
    const d = Array.from(data)
    const status = d[0] ?? 0
    if (status >= 0xf0) return

    const channel = (status & 0x0f) + 1
    const when = this.toAudioTime(timestamp)

    switch (status & 0xf0) {
      case 0x90:
        if (d[2] > 0) this.attack(channel, d[1], d[2] / 127, when)
        else this.release(channel, d[1], when)
        break
      case 0x80:
        this.release(channel, d[1], when)
        break
      case 0xc0:
        if (channel === 1) this.channelVoice.set(channel, voiceForProgram(d[1]))
        break
      case 0xb0:
        this.control(channel, d[1], d[2], when)
        break
    }
  }

  private toAudioTime(timestamp?: number): number {
    return toAudioSeconds(timestamp, this.tone!.now(), performance.now())
  }

  private voiceFor(channel: number): Playable | undefined {
    const name = this.channelVoice.get(channel) ?? CHANNEL_VOICE[channel] ?? 'arp'
    return this.voices.get(name)
  }

  private hz(note: number): number {
    return this.tone!.Frequency(note, 'midi').toFrequency()
  }

  private attack(channel: number, note: number, velocity: number, when: number) {
    this.pending.get(channel)?.delete(note)
    this.voiceFor(channel)?.triggerAttack(this.hz(note), when, velocity)
  }

  private release(channel: number, note: number, when: number) {
    if (this.sustained.has(channel)) {
      if (!this.pending.has(channel)) this.pending.set(channel, new Set())
      this.pending.get(channel)!.add(note)
      return
    }
    this.voiceFor(channel)?.triggerRelease(this.hz(note), when)
  }

  private control(channel: number, cc: number, value: number, when: number) {
    if (cc === CC_SUSTAIN) {
      if (value >= 64) {
        this.sustained.add(channel)
      } else {
        this.sustained.delete(channel)
        const waiting = this.pending.get(channel)
        if (waiting) {
          for (const note of waiting) this.voiceFor(channel)?.triggerRelease(this.hz(note), when)
          waiting.clear()
        }
      }
    } else if (cc === CC_VOLUME) {
      const voice = this.voiceFor(channel)
      if (voice) voice.volume.value = this.tone!.gainToDb(Math.max(0.01, value / 127))
    } else if (cc === CC_ALL_NOTES_OFF || cc === CC_ALL_SOUND_OFF) {
      this.pending.get(channel)?.clear()
      this.voiceFor(channel)?.releaseAll(when)
    }
  }

  dispose() {
    for (const voice of this.voices.values()) voice.dispose()
    this.voices.clear()
    this.ready = false
  }
}
