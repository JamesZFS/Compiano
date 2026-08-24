import { computed, reactive, ref } from 'vue'
import { Engine } from '../engine/engine'
import type { TrackRole } from '../engine/patterns'
import { KeyboardInput } from '../input/keyboard'
import { hub } from '../midi/MidiHub'
import { CC_VOLUME, controlChange, programChange } from '../midi/messages'
import { TempoTap } from '../engine/tempoTap'
import { dynamicsFactor } from '../engine/dynamics'
import { subscribeMidi } from '../probe/useMidi'
import type { MusicalContext } from '../state/context'
import { DEFAULT_SETTINGS, loadSettings, saveSettings, type Settings } from '../state/settings'
import { STYLES, styleById } from '../styles'
import { formatChord, type ChordSymbol } from '../theory/chords'
import { preferFlats } from '../theory/scales'

const settings = reactive<Settings>(loadSettings())

/** The one copy of the key. Both the engine and the keyboard read from it. */
const context: MusicalContext = { key: settings.key }

const engine = new Engine(hub, styleById(settings.styleId), context)
engine.quantise = settings.quantise
engine.volume = settings.companionVolume
engine.clock.setTempo(settings.bpm)
for (const role of settings.mutedRoles) engine.muted.add(role as TrackRole)

const triggerNotes = ref<number[]>([])
const playerNotes = ref<number[]>([])
const detected = ref<ChordSymbol | null>(null)
const extraChannel = ref<number | null>(null)
const learningSplit = ref(false)
const adoptedChannel = ref<number | null>(settings.keyboardChannel)

/**
 * Whether the companion is listening. Session state, deliberately not
 * persisted — coming back to a silent app with no obvious cause is worse than
 * having to press Stop again.
 */
const armed = ref(true)

const tempoTap = new TempoTap()
const measuringTempo = ref(false)
const tempoEstimate = ref<ReturnType<TempoTap['add']>>(null)

const keyboard = new KeyboardInput(
  hub,
  {
    armed: true,
    channel: settings.keyboardChannel,
    splitPoint: settings.splitPoint,
    localMode: settings.localMode,
    scaleLock: settings.scaleLock,
    silentTriggers: settings.silentTriggers,
    echoVelocity: settings.echoVelocity,
    echoChannel: 1,
  },
  context,
  {
    onChord: (chord, velocity) => {
      detected.value = chord
      engine.setChord(chord, dynamicsFactor(velocity, settings.dynamicsDepth))
    },
    onTriggerNotes: (notes) => { triggerNotes.value = notes },
    onPlayerNotes: (notes) => { playerNotes.value = notes },
    onExtraChannel: (channel) => { extraChannel.value = channel },
    onNoteOn: (note) => {
      adoptedChannel.value = keyboard.channel
      if (measuringTempo.value) tempoEstimate.value = tempoTap.add(performance.now())
      if (!learningSplit.value) return
      learningSplit.value = false
      update({ splitPoint: note })
    },
  },
)

subscribeMidi((data) => keyboard.handle(data))

window.addEventListener('beforeunload', (event) => {
  if (settings.localMode !== 'off') return
  event.preventDefault()
  event.returnValue = ''
})

const version = ref(0)
engine.onChange(() => { version.value++ })

/**
 * Prepare channel 1 to play the player's own notes back.
 *
 * The part that receives external MIDI keeps its own tone and volume, quite
 * separate from whatever the piano's panel is set to — so selecting a tone on
 * the instrument does not change what the echo sounds like. That is why the
 * voice is a setting here rather than something followed from the keyboard.
 * The part also starts at whatever volume it was last left at, which is one
 * reason echoed playing can sit under the keybed; open it fully and let the
 * velocity multiplier do the rest.
 */
function sendEchoSetup() {
  hub.send(programChange(1, settings.echoProgram))
  hub.send(controlChange(1, CC_VOLUME, 127))
}

// Settings restored from a previous session are applied as soon as there is
// somewhere to send them, since at module load there is usually no output yet.
let echoSetupSent = false
hub.onChange(() => {
  if (echoSetupSent || settings.localMode !== 'off' || !hub.output) return
  echoSetupSent = true
  sendEchoSetup()
})

/** Apply a settings change everywhere it matters, then persist it. */
function update(patch: Partial<Settings>) {
  Object.assign(settings, patch)

  if (patch.styleId !== undefined) {
    const style = styleById(patch.styleId)
    engine.setStyle(style)
    settings.bpm = style.defaultTempo
  }
  if (patch.bpm !== undefined) engine.setTempo(patch.bpm)
  if (patch.companionVolume !== undefined) engine.setVolume(patch.companionVolume)
  if (patch.key !== undefined) context.key = patch.key
  if (patch.quantise !== undefined) engine.quantise = patch.quantise
  if (patch.splitPoint !== undefined) keyboard.options.splitPoint = patch.splitPoint
  if (patch.scaleLock !== undefined) keyboard.options.scaleLock = patch.scaleLock
  if (patch.silentTriggers !== undefined) keyboard.options.silentTriggers = patch.silentTriggers
  if (patch.echoVelocity !== undefined) keyboard.options.echoVelocity = patch.echoVelocity
  if (patch.echoProgram !== undefined && settings.localMode === 'off') sendEchoSetup()
  if (patch.keyboardChannel !== undefined) {
    keyboard.setChannel(patch.keyboardChannel)
    adoptedChannel.value = patch.keyboardChannel
    extraChannel.value = null
  }
  if (patch.localMode !== undefined) {
    keyboard.options.localMode = patch.localMode
    keyboard.releaseAll()
    // Entering Local OFF, the echo part has whatever program was last set on
    // channel 1 — give it a piano so the player hears themselves normally.
    if (patch.localMode === 'off') sendEchoSetup()
  }

  saveSettings(settings)
}

function toggleTrack(role: TrackRole) {
  engine.toggleTrack(role)
  settings.mutedRoles = [...engine.muted]
  saveSettings(settings)
}

/**
 * Stop means paused, not merely silent: the trigger zone stops being listened
 * to, so playing down there does not quietly start the groove again.
 */
function setArmed(on: boolean) {
  armed.value = on
  keyboard.options.armed = on
  if (!on) {
    engine.stop()
    keyboard.releaseAll()
  }
}

function stop() { setArmed(false) }

function reset() {
  stop()
  update({ ...DEFAULT_SETTINGS })
}

export function usePlayer() {
  const state = computed(() => { void version.value; return engine.state })
  const flats = computed(() => preferFlats(settings.key))

  return {
    settings,
    engine,
    styles: STYLES,
    state,
    style: computed(() => { void version.value; return engine.style }),
    chordLabel: computed(() => {
      const chord = state.value.chord ?? detected.value
      return chord ? formatChord(chord, flats.value) : '—'
    }),
    detected,
    confidence: computed(() => detected.value?.confidence ?? 0),
    triggerNotes,
    playerNotes,
    extraChannel,
    adoptedChannel,
    learningSplit,
    mutedRoles: computed(() => { void version.value; return [...engine.muted] }),
    flats,
    update,
    toggleTrack,
    stop,
    reset,
    learnSplit: () => { learningSplit.value = true },

    armed,
    setArmed,
    toggleArmed: () => setArmed(!armed.value),
    /** 'paused' | 'listening' | 'playing' */
    runState: computed(() => {
      if (!armed.value) return 'paused' as const
      return state.value.running ? 'playing' as const : 'listening' as const
    }),

    measuringTempo,
    tempoEstimate,
    startTempoMeasure: () => {
      tempoTap.reset()
      tempoEstimate.value = null
      measuringTempo.value = true
    },
    cancelTempoMeasure: () => { measuringTempo.value = false },
    applyMeasuredTempo: () => {
      const bpm = tempoEstimate.value?.bpm
      if (bpm === undefined) return
      measuringTempo.value = false
      update({ bpm })
    },
  }
}
