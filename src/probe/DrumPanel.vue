<script setup lang="ts">
import { ref } from 'vue'
import { GM_DRUMS } from '../midi/gm'
import { noteOff, noteOn } from '../midi/messages'
import { useMidi } from './useMidi'

const { hub, hasOutput } = useMidi()

const drumChannel = ref(10)
const verdict = ref<'unknown' | 'yes' | 'no'>('unknown')
const entries = Object.entries(GM_DRUMS).map(([n, name]) => ({ note: Number(n), name }))

function hit(note: number, velocity = 110) {
  hub.send(noteOn(drumChannel.value, note, velocity))
  setTimeout(() => hub.send(noteOff(drumChannel.value, note)), 200)
}

/** A basic backbeat — far easier to recognise than isolated hits. */
function groove() {
  const pattern: Array<[number, number]> = [
    [0, 36], [0, 42], [250, 42], [500, 38], [500, 42], [750, 42],
    [1000, 36], [1000, 42], [1250, 42], [1500, 38], [1500, 42], [1750, 42],
  ]
  pattern.forEach(([at, note]) => setTimeout(() => hit(note, note === 42 ? 80 : 115), at))
  hub.log('info', 'Played a two-bar backbeat on channel ' + drumChannel.value + '.')
}

function record(v: 'yes' | 'no') {
  verdict.value = v
  hub.log(v === 'yes' ? 'info' : 'warn',
    v === 'yes'
      ? 'VERDICT: the tone generator has a drum kit. Phase D (drums and band companion) is on.'
      : 'VERDICT: no drum kit. Accompaniment stays pitched-only and Phase D is dropped.')
}
</script>

<template>
  <section class="panel">
    <h2>4 · Drums — is there a kit on channel 10?</h2>
    <p class="hint" style="margin-top:0">
      The MIDI spec documents a <strong>Drum</strong> timbre type with its own behaviour, which
      suggests percussion exists in the ROM even though the panel never exposes it.
      Run <em>GM System On</em> in section 3 first, then try this.
    </p>

    <div class="row" style="margin:12px 0">
      <label class="field" style="width:140px">
        <span>Drum channel</span>
        <input type="number" min="1" max="16" v-model.number="drumChannel" />
      </label>
      <button class="primary" style="align-self:flex-end" :disabled="!hasOutput" @click="groove">
        ▶ Play a backbeat
      </button>
    </div>

    <div class="verdict">
      <button @click="record('yes')">I heard drums</button>
      <button @click="record('no')">No drums — just pitched notes</button>
    </div>

    <p v-if="verdict !== 'unknown'" class="hint">
      <span class="badge" :class="verdict === 'yes' ? 'good' : 'bad'">
        {{ verdict === 'yes' ? 'Drum kit present' : 'No drum kit' }}
      </span>
    </p>

    <hr class="sep" />

    <p class="hint" style="margin-top:0">Individual GM percussion voices:</p>
    <div class="grid drum">
      <button v-for="e in entries" :key="e.note" class="cell" :disabled="!hasOutput" @click="hit(e.note)">
        <span class="n">{{ e.note }}</span>
        <span class="t">{{ e.name }}</span>
      </button>
    </div>
  </section>
</template>
