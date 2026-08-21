<script setup lang="ts">
import { useMidi } from './useMidi'

const { hub, logs } = useMidi()
const time = (t: number) => new Date(t).toLocaleTimeString()
</script>

<template>
  <section class="panel">
    <div class="row" style="justify-content:space-between; margin-bottom:12px">
      <h2 style="margin:0">Log</h2>
      <button @click="hub.clearLogs()">Clear</button>
    </div>
    <div class="log">
      <div v-for="(l, i) in logs" :key="i" :class="l.level">
        <span class="muted">{{ time(l.at) }}</span> {{ l.text }}
      </div>
      <div v-if="!logs.length" class="muted">Nothing logged yet.</div>
    </div>
  </section>
</template>
