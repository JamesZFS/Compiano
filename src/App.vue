<script setup lang="ts">
import { defineAsyncComponent, onMounted, ref } from 'vue'
import DevicePanel from './probe/DevicePanel.vue'
import ProbeView from './probe/ProbeView.vue'
import { useMidi } from './probe/useMidi'
import PlayView from './ui/PlayView.vue'
import StatusBar from './ui/StatusBar.vue'

const { hub, available } = useMidi()
const tab = ref<'play' | 'probe' | 'devices' | 'mock'>('play')

// The mock panel pulls in Tone.js, so the import sits behind a compile-time
// constant — in a production build this is dead code and the chunk is never
// emitted at all.
const mockEnabled = import.meta.env.DEV && location.search.includes('mock')
const MockPanel = import.meta.env.DEV
  ? defineAsyncComponent(() => import('./mock/MockPanel.vue'))
  : null

onMounted(() => { hub.init() })
</script>

<template>
  <header class="head">
    <h1>Compiano</h1>
    <nav class="tabs">
      <button :class="{ primary: tab === 'play' }" @click="tab = 'play'">Play</button>
      <button :class="{ primary: tab === 'devices' }" @click="tab = 'devices'">Devices</button>
      <button :class="{ primary: tab === 'probe' }" @click="tab = 'probe'">Probe</button>
      <button v-if="mockEnabled" :class="{ primary: tab === 'mock' }" @click="tab = 'mock'">Mock</button>
    </nav>
  </header>

  <!-- The companion keeps running whichever tab is showing; on the other tabs
       the status bar is how it stays visible and stoppable. -->
  <StatusBar v-if="tab !== 'play' && available" />

  <PlayView v-if="tab === 'play'" />
  <component :is="MockPanel" v-else-if="tab === 'mock' && MockPanel" />
  <ProbeView v-else-if="tab === 'probe'" />
  <template v-else>
    <DevicePanel />
    <section v-if="available" class="panel">
      <p class="hint" style="margin:0">
        The Casio appears as <strong>CASIO USB-MIDI</strong>. Accompaniment is sent on channels
        3 to 6; channel 1 carries your own playing back when Local Control is off.
      </p>
    </section>
  </template>
</template>
