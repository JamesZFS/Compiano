<script setup lang="ts">
import { ref } from 'vue'
import DevicePanel from './DevicePanel.vue'
import DrumPanel from './DrumPanel.vue'
import EnvPanel from './EnvPanel.vue'
import LogPanel from './LogPanel.vue'
import MonitorPanel from './MonitorPanel.vue'
import StressPanel from './StressPanel.vue'
import SysexPanel from './SysexPanel.vue'
import TimingPanel from './TimingPanel.vue'
import TonePanel from './TonePanel.vue'

// Accompaniment lives on channels 3-6, so probe elsewhere by default rather
// than on channel 1 where the keyboard's own part sits.
const channel = ref(2)
const velocity = ref(100)
</script>

<template>
  <p class="sub">
    Phase 0 diagnostics. Kept in the tree because these answers change when the instrument's
    settings do.
  </p>

  <EnvPanel />
  <DevicePanel />

  <section class="panel">
    <h2>Test settings</h2>
    <div class="row">
      <label class="field" style="width:160px">
        <span>Test channel</span>
        <input type="number" min="1" max="16" v-model.number="channel" />
      </label>
      <label class="field" style="width:200px">
        <span>Velocity: {{ velocity }}</span>
        <input type="range" min="1" max="127" v-model.number="velocity" />
      </label>
    </div>
  </section>

  <MonitorPanel />
  <TimingPanel :channel="channel" :velocity="velocity" />
  <TonePanel :channel="channel" :velocity="velocity" />
  <DrumPanel />
  <StressPanel :channel="channel" :velocity="velocity" />
  <SysexPanel />
  <LogPanel />
</template>
