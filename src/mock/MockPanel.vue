<script setup lang="ts">
import { computed, ref } from 'vue'
import { noteName } from '../midi/messages'
import { KEY_BLOCKS, type KeyBinding } from './keyboardLayout'
import { getMockDevice } from './mockDevice'

const device = getMockDevice()
const version = ref(0)
const velocity = ref(90)
const starting = ref(false)

if (device) device.onUpdate = () => { version.value++ }

const heldKeys = computed(() => { void version.value; return device?.heldKeys ?? [] })
const status = computed(() => { void version.value; return device?.status ?? '' })
const localControl = computed(() => { void version.value; return device?.localControl ?? true })
const audioReady = computed(() => { void version.value; return device?.audio.ready ?? false })
const sustain = computed(() => { void version.value; return device?.keyboard.sustain ?? false })
const shift = computed(() => { void version.value; return device?.keyboard.shift ?? 0 })

async function startAudio() {
  if (!device) return
  starting.value = true
  await device.audio.start()
  version.value++
  starting.value = false
}

function toggleLocal() {
  if (!device) return
  device.localControl = !device.localControl
  version.value++
}

function setVelocity(v: number) {
  velocity.value = v
  if (device) device.keyboard.velocity = v
}

const toggleSustain = () => device?.keyboard.setSustain(!sustain.value)

// Highlight by physical key. Going by note number lit every keycap that could
// produce it, so pressing A lit both C3 and the shifted C2 keycap.
const isHeld = (binding: KeyBinding) => heldKeys.value.includes(binding.code)
/** What a key will sound right now, which the shift keys change. */
const sounds = (binding: KeyBinding) => noteName(binding.note + shift.value)
const blockLabel = (base: number) => noteName(base + shift.value)
</script>

<template>
  <section v-if="!device" class="panel">
    <h2>Mock device not installed</h2>
    <p class="hint" style="margin:0">Add <code>?mock</code> to the URL and reload.</p>
  </section>

  <template v-else>
    <section class="panel">
      <h2>Mock instrument</h2>
      <p class="hint" style="margin-top:0">
        Stands in for the piano's keybed and speakers so the whole chain — channel filtering,
        the split, gesture gathering, dynamics, scheduling — runs for real without hardware.
      </p>
      <div class="row">
        <button class="primary" :disabled="audioReady || starting" @click="startAudio">
          {{ audioReady ? 'Audio running' : starting ? 'Starting…' : '▶ Start audio' }}
        </button>
        <span class="badge" :class="audioReady ? 'good' : 'warn'">{{ status }}</span>
      </div>
      <p v-if="!audioReady" class="hint">
        Browsers will not start audio without a click, so this button has to come first.
      </p>
    </section>

    <section class="panel">
      <h2>Local Control</h2>
      <div class="row">
        <button :class="{ primary: localControl }" @click="toggleLocal">
          Local Control {{ localControl ? 'ON' : 'OFF' }}
        </button>
      </div>
      <p class="hint">
        This is the instrument's own panel setting — the FUNCTION + A6 combination the app
        cannot send. With it ON, pressing a key sounds directly as well as transmitting.
        Turn it OFF here to rehearse the Local OFF workflow, including the doubled sound you
        get if you forget to.
      </p>
    </section>

    <section class="panel">
      <h2>Keybed</h2>
      <div class="row" style="margin-bottom:12px">
        <label class="field grow">
          <span>Velocity: {{ velocity }}</span>
          <input type="range" min="1" max="127" :value="velocity"
                 @input="setVelocity(Number(($event.target as HTMLInputElement).value))" />
        </label>
        <button style="align-self:flex-end" :class="{ primary: sustain }" @click="toggleSustain">
          Sustain {{ sustain ? 'down' : 'up' }}
        </button>
      </div>
      <p class="hint" style="margin-top:0">
        <strong>Left Shift</strong> raises an octave, <strong>Right Shift</strong> lowers one,
        <strong>Space</strong> is the damper pedal.
        <span v-if="shift !== 0" class="badge warn" style="margin-left:6px">
          {{ shift > 0 ? '+1 octave' : '−1 octave' }}
        </span>
        <br />
        With the default split at C3, the lower block is the trigger zone and the upper one is
        yours to play. Move the velocity slider to hear the accompaniment follow your dynamics.
      </p>

      <div class="keymap">
        <div v-for="b in KEY_BLOCKS" :key="b.base" class="pianoblock">
          <span class="keyrow-label">{{ blockLabel(b.base) }}</span>
          <div class="pianokeys">
            <div class="blackrow">
              <span v-for="(black, i) in b.blacks" :key="i" class="blackslot">
                <span v-if="black" class="keycap black" :class="{ lit: isHeld(black) }">
                  <b>{{ black.label }}</b>
                  <i>{{ sounds(black) }}</i>
                </span>
              </span>
            </div>
            <div class="whiterow">
              <span v-for="white in b.whites" :key="white.code" class="keycap"
                    :class="{ lit: isHeld(white) }">
                <b>{{ white.label }}</b>
                <i>{{ sounds(white) }}</i>
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  </template>
</template>
