<script setup lang="ts">
import { ref } from 'vue'
import { noteOff, noteOn } from '../midi/messages'
import { useMidi } from './useMidi'

const props = defineProps<{ channel: number; velocity: number }>()
const { hub, hasOutput } = useMidi()

const SCALE = [60, 62, 64, 65, 67, 69, 71, 72]
const GAP = 220
const LEAD = 800

const verdict = ref<'unknown' | 'scale' | 'chord'>('unknown')
const timerStats = ref<{ mean: string; sd: string; worst: string; stalls: number } | null>(null)
const measuring = ref(false)

/**
 * The decisive test. All sixteen messages are handed to send() in one
 * synchronous burst, each carrying an explicit future timestamp.
 *
 * If timestamps are honoured you hear an ascending C major scale.
 * If they are ignored every note fires at once and you hear a cluster.
 */
function timestampTest() {
  const start = performance.now() + LEAD
  SCALE.forEach((note, i) => {
    const at = start + i * GAP
    hub.send(noteOn(props.channel, note, props.velocity), at)
    hub.send(noteOff(props.channel, note), at + GAP * 0.85)
  })
  hub.log('info', 'Timestamp test fired — 8 notes, all sent at once with future timestamps.')
}

/** Control condition: setTimeout dispatch, which always produces a scale. */
function referenceTest() {
  SCALE.forEach((note, i) => {
    setTimeout(() => hub.send(noteOn(props.channel, note, props.velocity)), LEAD + i * GAP)
    setTimeout(() => hub.send(noteOff(props.channel, note)), LEAD + i * GAP + GAP * 0.85)
  })
  hub.log('info', 'Reference test fired — same scale, dispatched by setTimeout.')
}

/**
 * How well a 25 ms timer holds up here — the look-ahead scheduler's heartbeat.
 *
 * Measures the gap between consecutive ticks, not drift against an ideal start
 * time. setInterval never self-corrects, so cumulative drift grows linearly and
 * tells you nothing useful. What matters is the worst single gap: if one exceeds
 * the look-ahead window the scheduler underflows and you hear a hole.
 */
function measureTimer() {
  measuring.value = true
  const period = 25
  const ticks = 160
  const gaps: number[] = []
  let last = performance.now()
  let n = 0
  const id = setInterval(() => {
    const now = performance.now()
    gaps.push(now - last)
    last = now
    if (++n >= ticks) {
      clearInterval(id)
      const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length
      const sd = Math.sqrt(gaps.reduce((a, b) => a + (b - mean) ** 2, 0) / gaps.length)
      timerStats.value = {
        mean: mean.toFixed(1),
        sd: sd.toFixed(1),
        worst: Math.max(...gaps).toFixed(1),
        stalls: gaps.filter((g) => g > 100).length,
      }
      measuring.value = false
    }
  }, period)
}

function record(v: 'scale' | 'chord') {
  verdict.value = v
  hub.log(v === 'scale' ? 'info' : 'warn',
    v === 'scale'
      ? 'VERDICT: send() timestamps ARE honoured. The look-ahead scheduler will work as designed.'
      : 'VERDICT: send() timestamps are IGNORED. Scheduler must fall back to setTimeout dispatch; expect looser timing.')
}
</script>

<template>
  <section class="panel">
    <h2>2 · Timing — does <code>send()</code> honour timestamps?</h2>
    <p class="hint" style="margin-top:0">
      The most important question here. The whole accompaniment engine plans notes ahead of time
      and hands them to the browser with a timestamp. If the iPad shim throws that timestamp away,
      every scheduled note fires immediately and the engine needs a different design.
    </p>

    <hr class="sep" />

    <div class="stack">
      <div>
        <button class="primary" :disabled="!hasOutput" @click="timestampTest">▶ Timestamp test</button>
        <p class="hint">
          Eight notes, all sent in one burst with future timestamps.
          <strong>An ascending scale means timestamps work. A single chord means they don't.</strong>
        </p>
      </div>

      <div>
        <button :disabled="!hasOutput" @click="referenceTest">▶ Reference (setTimeout)</button>
        <p class="hint">The same scale, dispatched the ordinary way. This should always sound like a scale — use it to know what you're listening for.</p>
      </div>
    </div>

    <div class="verdict">
      <button @click="record('scale')">I heard a scale</button>
      <button @click="record('chord')">I heard a chord</button>
    </div>

    <p v-if="verdict !== 'unknown'" class="hint">
      <span class="badge" :class="verdict === 'scale' ? 'good' : 'bad'">
        {{ verdict === 'scale' ? 'Timestamps honoured' : 'Timestamps ignored' }}
      </span>
    </p>

    <hr class="sep" />

    <div class="row">
      <button :disabled="measuring" @click="measureTimer">
        {{ measuring ? 'Measuring…' : 'Measure timer accuracy' }}
      </button>
      <span v-if="timerStats" class="hint" style="margin:0">
        25 ms timer, 160 ticks — mean gap {{ timerStats.mean }} ms, sd {{ timerStats.sd }} ms,
        <strong>worst gap {{ timerStats.worst }} ms</strong>, stalls over 100 ms: {{ timerStats.stalls }}
      </span>
    </div>
    <p class="hint">
      Only the worst gap matters. The look-ahead window has to be wider than it, or a stall
      leaves a hole in the music. Keep this tab in the foreground — backgrounded timers get
      throttled hard on iPadOS.
    </p>
  </section>
</template>
