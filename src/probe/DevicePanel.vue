<script setup lang="ts">
import { useMidi } from './useMidi'

const { hub, available, inputs, outputs, inputId, outputId } = useMidi()
</script>

<template>
  <section class="panel">
    <h2>Devices</h2>

    <div v-if="!available" class="stack">
      <p>Connect the piano by USB, then grant MIDI access.</p>
      <div><button class="primary" @click="hub.init()">Connect MIDI</button></div>
    </div>

    <div v-else class="row">
      <label class="field grow">
        <span>Input — from the piano</span>
        <select :value="inputId ?? ''" @change="hub.selectInput(($event.target as HTMLSelectElement).value || null)">
          <option value="">(none)</option>
          <option v-for="d in inputs" :key="d.id" :value="d.id">{{ d.name }}</option>
        </select>
      </label>

      <label class="field grow">
        <span>Output — to the piano</span>
        <select :value="outputId ?? ''" @change="hub.selectOutput(($event.target as HTMLSelectElement).value || null)">
          <option value="">(none)</option>
          <option v-for="d in outputs" :key="d.id" :value="d.id">{{ d.name }}</option>
        </select>
      </label>

      <button style="align-self:flex-end" @click="hub.refreshDevices()">Rescan</button>
    </div>

    <p v-if="available" class="hint">
      The Casio appears as <strong>CASIO USB-MIDI</strong>. Pick it for both input and output.
    </p>
  </section>
</template>
