<script setup lang="ts">
import { computed, ref } from 'vue'
import { decode, noteName } from '../midi/messages'
import type { MonitorEntry } from '../midi/types'
import { onMidiMessage } from './useMidi'

const entries = ref<MonitorEntry[]>([])
const paused = ref(false)
const showSensing = ref(false)

// Facts we want the probe to establish about the instrument, accumulated as
// the player noodles rather than asked for explicitly.
const channelsSeen = ref<Set<number>>(new Set())
const ccsSeen = ref<Map<number, number>>(new Map())
const velMin = ref<number | null>(null)
const velMax = ref<number | null>(null)
const noteMin = ref<number | null>(null)
const noteMax = ref<number | null>(null)
const jitter = ref<number[]>([])

let seq = 0

onMidiMessage((data, timeStamp) => {
  const d = Array.from(data)
  const status = d[0] ?? 0

  if (status === 0xfe && !showSensing.value) return

  const dec = decode(d)

  if (dec.channel !== null) channelsSeen.value = new Set(channelsSeen.value).add(dec.channel)

  if ((status & 0xf0) === 0x90 && d[2] > 0) {
    velMin.value = velMin.value === null ? d[2] : Math.min(velMin.value, d[2])
    velMax.value = velMax.value === null ? d[2] : Math.max(velMax.value, d[2])
    noteMin.value = noteMin.value === null ? d[1] : Math.min(noteMin.value, d[1])
    noteMax.value = noteMax.value === null ? d[1] : Math.max(noteMax.value, d[1])
    // How far the port's own timestamp sits from our clock when the event is
    // delivered. Large or wildly varying values mean a laggy input path.
    jitter.value = [...jitter.value.slice(-199), performance.now() - timeStamp]
  }

  if ((status & 0xf0) === 0xb0) {
    const next = new Map(ccsSeen.value)
    next.set(d[1], d[2])
    ccsSeen.value = next
  }

  if (paused.value) return
  entries.value = [
    { seq: seq++, at: performance.now(), channel: dec.channel, kind: dec.kind, detail: dec.detail, raw: d },
    ...entries.value.slice(0, 199),
  ]
})

const jitterStats = computed(() => {
  const j = jitter.value
  if (j.length < 3) return null
  const mean = j.reduce((a, b) => a + b, 0) / j.length
  const sd = Math.sqrt(j.reduce((a, b) => a + (b - mean) ** 2, 0) / j.length)
  return { n: j.length, mean: mean.toFixed(1), sd: sd.toFixed(1) }
})

const channelList = computed(() => [...channelsSeen.value].sort((a, b) => a - b))
const ccList = computed(() => [...ccsSeen.value.entries()].sort((a, b) => a[0] - b[0]))
const range = computed(() =>
  noteMin.value === null ? '—' : `${noteName(noteMin.value)} – ${noteName(noteMax.value!)}`,
)

function reset() {
  entries.value = []
  channelsSeen.value = new Set()
  ccsSeen.value = new Map()
  velMin.value = velMax.value = noteMin.value = noteMax.value = null
  jitter.value = []
}
</script>

<template>
  <section class="panel">
    <div class="row" style="justify-content:space-between; margin-bottom:12px">
      <h2 style="margin:0">1 · Input monitor</h2>
      <div class="row">
        <button @click="paused = !paused">{{ paused ? 'Resume' : 'Pause' }}</button>
        <button @click="showSensing = !showSensing">{{ showSensing ? 'Hide' : 'Show' }} sensing</button>
        <button @click="reset">Reset</button>
      </div>
    </div>

    <p class="hint" style="margin-top:0; margin-bottom:12px">
      Play across the whole keyboard, softly and hard, and work the sustain pedal.
      Everything below fills in as you go.
    </p>

    <dl class="kv" style="margin-bottom:12px">
      <dt>Keyboard channel</dt>
      <dd>{{ channelList.length ? channelList.join(', ') : '—' }}</dd>
      <dt>Note range</dt>
      <dd>{{ range }}</dd>
      <dt>Velocity range</dt>
      <dd>{{ velMin === null ? '—' : `${velMin} – ${velMax}` }}</dd>
      <dt>Controllers seen</dt>
      <dd>{{ ccList.length ? ccList.map(([cc, v]) => `CC${cc}=${v}`).join('  ') : '—' }}</dd>
      <dt>Delivery jitter</dt>
      <dd>{{ jitterStats ? `mean ${jitterStats.mean} ms, sd ${jitterStats.sd} ms (n=${jitterStats.n})` : '—' }}</dd>
    </dl>

    <div class="log">
      <div v-for="e in entries" :key="e.seq">
        <span class="muted">{{ e.at.toFixed(0).padStart(8) }}</span>
        <span class="ch"> ch{{ e.channel ?? '-' }}</span>
        <span> {{ e.kind.padEnd(15) }}</span>
        <span class="muted">{{ e.detail }}</span>
      </div>
      <div v-if="!entries.length" class="muted">Play a key.</div>
    </div>
  </section>
</template>
