<script setup lang="ts">
import { usePlayer } from './usePlayer'

/**
 * Shown on every tab except Play, so the companion is never running invisibly
 * and can always be stopped without navigating back.
 */
const p = usePlayer()
</script>

<template>
  <section v-if="p.runState.value !== 'paused'" class="panel status">
    <div class="row" style="gap:14px; align-items:center">
      <span class="status-chord">{{ p.chordLabel.value }}</span>
      <span class="hint" style="margin:0">
        {{ p.style.value.name }} · {{ p.state.value.bpm }} bpm ·
        <template v-if="p.runState.value === 'playing'">
          bar {{ p.state.value.bar }} beat {{ p.state.value.beat }}
        </template>
        <template v-else>listening</template>
      </span>
    </div>
    <div class="beats">
      <span v-for="b in p.style.value.meter[0]" :key="b" class="beat-dot"
            :class="{ lit: p.state.value.beat === b, downbeat: b === 1 }" />
    </div>
    <button @click="p.toggleArmed()">■ Stop</button>
  </section>
</template>
