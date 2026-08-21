<script setup lang="ts">
import { computed } from 'vue'
import { useMidi } from './useMidi'

const { available, sysexEnabled } = useMidi()

const hasApi = typeof (navigator as unknown as { requestMIDIAccess?: unknown }).requestMIDIAccess === 'function'
const secure = window.isSecureContext
const origin = location.origin
const userAgent = navigator.userAgent

// Web MIDI normally requires a secure context. Web MIDI Browser injects a shim
// rather than implementing the real API, so plain http:// over the LAN usually
// still works there — but if access fails, this is the first thing to suspect.
const secureNote = computed(() =>
  secure ? 'Secure context — no restriction.'
         : 'Not a secure context (plain http). Real browsers block Web MIDI here; the iPad shim usually does not. If access fails, this is why.',
)
</script>

<template>
  <section class="panel">
    <h2>Environment</h2>
    <dl class="kv">
      <dt>requestMIDIAccess</dt>
      <dd><span class="badge" :class="hasApi ? 'good' : 'bad'">{{ hasApi ? 'present' : 'missing' }}</span></dd>
      <dt>Access granted</dt>
      <dd><span class="badge" :class="available ? 'good' : 'warn'">{{ available ? 'yes' : 'not yet' }}</span></dd>
      <dt>SysEx</dt>
      <dd>
        <span class="badge" :class="sysexEnabled ? 'good' : 'warn'">{{ sysexEnabled ? 'enabled' : 'unavailable' }}</span>
        <span v-if="!sysexEnabled" class="hint" style="margin-left:8px">GM System On/Off needs this</span>
      </dd>
      <dt>Secure context</dt>
      <dd>{{ secure ? 'true' : 'false' }}</dd>
      <dt>Origin</dt>
      <dd>{{ origin }}</dd>
      <dt>User agent</dt>
      <dd>{{ userAgent }}</dd>
    </dl>
    <p class="hint">{{ secureNote }}</p>
  </section>
</template>
