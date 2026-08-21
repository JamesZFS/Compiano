<script setup lang="ts">
import { ref } from 'vue'
import {
  CC_ALL_NOTES_OFF, CC_ALL_SOUND_OFF, controlChange, noteName, noteOff, noteOn,
} from '../midi/messages'
import { onMidiMessage, useMidi } from './useMidi'

const props = defineProps<{ channel: number; velocity: number }>()
const { hub, hasOutput } = useMidi()

/* ---- Polyphony -------------------------------------------------------- */
// The CDP-S110 has a 64-note ceiling shared with whatever the player is doing,
// so the accompaniment needs a voice budget. This finds where stealing starts.
const voices = ref(32)

function playStack(n: number) {
  const notes: number[] = []
  for (let i = 0; i < n; i++) notes.push(28 + Math.round((i * 60) / Math.max(1, n - 1)))
  notes.forEach((note, i) => {
    setTimeout(() => hub.send(noteOn(props.channel, note, props.velocity)), i * 18)
  })
  setTimeout(() => notes.forEach((note) => hub.send(noteOff(props.channel, note))), n * 18 + 2500)
  hub.log('info', `Polyphony test: ${n} notes held together.`)
}

function sweep() {
  const steps = [16, 32, 48, 64, 72]
  steps.forEach((n, i) => setTimeout(() => playStack(n), i * 4000))
  hub.log('info', 'Polyphony sweep: 16, 32, 48, 64, 72 notes. Listen for where notes start dropping.')
}

/* ---- Local OFF echo, with optional scale lock ------------------------- */
const echoOn = ref(false)
const echoChannel = ref(1)
const snapOn = ref(false)
const keyRoot = ref(0)
const keyMode = ref<'major' | 'minor'>('major')
const lastSnap = ref('')

const MAJOR = [0, 2, 4, 5, 7, 9, 11]
const MINOR = [0, 2, 3, 5, 7, 8, 10]

/** Nudge a note to the nearest pitch inside the current key. */
function snap(note: number): number {
  const scale = keyMode.value === 'major' ? MAJOR : MINOR
  const pc = ((note - keyRoot.value) % 12 + 12) % 12
  if (scale.includes(pc)) return note
  for (let d = 1; d <= 2; d++) {
    if (scale.includes((pc - d + 12) % 12)) return note - d
    if (scale.includes((pc + d) % 12)) return note + d
  }
  return note
}

// A held note must be released with the same pitch it was struck with, or it
// hangs — so remember what each incoming note was mapped to.
const sounding = new Map<number, number>()

onMidiMessage((data) => {
  if (!echoOn.value) return
  const d = Array.from(data)
  const kind = d[0] & 0xf0

  if (kind === 0x90 && d[2] > 0) {
    const out = snapOn.value ? snap(d[1]) : d[1]
    sounding.set(d[1], out)
    if (out !== d[1]) lastSnap.value = `${noteName(d[1])} → ${noteName(out)}`
    hub.send(noteOn(echoChannel.value, out, d[2]))
  } else if (kind === 0x80 || (kind === 0x90 && d[2] === 0)) {
    const out = sounding.get(d[1]) ?? d[1]
    sounding.delete(d[1])
    hub.send(noteOff(echoChannel.value, out))
  } else if (kind === 0xb0 && d[1] === 64) {
    hub.send(controlChange(echoChannel.value, 64, d[2]))
  }
})

/* ---- Panic ------------------------------------------------------------ */
function panic() {
  for (let ch = 1; ch <= 16; ch++) {
    hub.send(controlChange(ch, CC_ALL_NOTES_OFF, 0))
    hub.send(controlChange(ch, CC_ALL_SOUND_OFF, 0))
  }
  sounding.clear()
  hub.log('info', 'Panic — all notes off on all 16 channels.')
}
</script>

<template>
  <section class="panel">
    <h2>5 · Polyphony ceiling</h2>
    <p class="hint" style="margin-top:0">
      Spec says 64 notes, shared between your playing and everything the app generates.
      Listen for the point where earlier notes get cut off.
    </p>
    <div class="row" style="margin:12px 0">
      <label class="field grow">
        <span>Voices: {{ voices }}</span>
        <input type="range" min="4" max="88" v-model.number="voices" />
      </label>
      <button style="align-self:flex-end" :disabled="!hasOutput" @click="playStack(voices)">▶ Hold {{ voices }} notes</button>
      <button style="align-self:flex-end" :disabled="!hasOutput" @click="sweep">▶ Sweep 16→72</button>
    </div>
  </section>

  <section class="panel">
    <h2>6 · Local OFF echo, and a taste of scale lock</h2>
    <p class="hint" style="margin-top:0">
      Turn Local Control off on the piano — hold <strong>FUNCTION</strong> and press the
      <strong>A6</strong> key; a low beep means off. The keyboard now makes no sound of its own.
      Switch echo on below and it comes back through the app, which is how Local OFF mode will work.
      Judge whether the added delay is noticeable.
    </p>

    <div class="row" style="margin:12px 0">
      <button :class="{ primary: echoOn }" :disabled="!hasOutput" @click="echoOn = !echoOn">
        Echo {{ echoOn ? 'ON' : 'OFF' }}
      </button>
      <label class="field" style="width:120px">
        <span>Echo channel</span>
        <input type="number" min="1" max="16" v-model.number="echoChannel" />
      </label>
    </div>

    <hr class="sep" />

    <p class="hint" style="margin-top:0">
      With scale lock on, notes outside the key are pulled to the nearest note inside it —
      you cannot play a wrong note. Try mashing the black keys in C major.
    </p>
    <div class="row">
      <button :class="{ primary: snapOn }" :disabled="!echoOn" @click="snapOn = !snapOn">
        Scale lock {{ snapOn ? 'ON' : 'OFF' }}
      </button>
      <label class="field" style="width:110px">
        <span>Key</span>
        <select v-model.number="keyRoot">
          <option v-for="(n, i) in ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B']" :key="i" :value="i">{{ n }}</option>
        </select>
      </label>
      <label class="field" style="width:120px">
        <span>Mode</span>
        <select v-model="keyMode">
          <option value="major">major</option>
          <option value="minor">minor</option>
        </select>
      </label>
      <span v-if="lastSnap" class="hint" style="margin:0; align-self:flex-end">last correction: {{ lastSnap }}</span>
    </div>
    <p v-if="!echoOn" class="hint">Scale lock needs echo on.</p>
    <p class="hint">
      When you're done, toggle Local Control back on the same way, or the piano stays silent.
    </p>
  </section>

  <section class="panel">
    <div class="row" style="justify-content:space-between">
      <div>
        <h2 style="margin:0">Panic</h2>
        <p class="hint" style="margin:4px 0 0">Kills every hanging note on all 16 channels.</p>
      </div>
      <button :disabled="!hasOutput" @click="panic">All notes off</button>
    </div>
  </section>
</template>
