<script setup lang="ts">
import { computed, ref } from 'vue'
import { useMidi } from './useMidi'

const { hub, hasOutput } = useMidi()

const text = ref('F0 7E 7F 09 01 F7')

/**
 * Casio's own app can switch Local Control remotely, so some SysEx for it
 * exists — but it is not in the published MIDI implementation, and guessing at
 * parameter addresses means writing to unknown settings. This panel exists so a
 * known-good message can be tried once a real spec turns up.
 */
const parsed = computed<{ bytes: number[]; error: string | null }>(() => {
  const tokens = text.value.trim().split(/[\s,]+/).filter(Boolean)
  const bytes: number[] = []
  for (const token of tokens) {
    if (!/^(0x)?[0-9a-fA-F]{1,2}$/.test(token)) return { bytes: [], error: `"${token}" is not a hex byte` }
    bytes.push(parseInt(token.replace(/^0x/, ''), 16))
  }
  if (!bytes.length) return { bytes: [], error: 'nothing to send' }
  if (bytes[0] !== 0xf0) return { bytes, error: 'a SysEx message must start with F0' }
  if (bytes[bytes.length - 1] !== 0xf7) return { bytes, error: 'a SysEx message must end with F7' }
  const body = bytes.slice(1, -1)
  if (body.some((b) => b > 0x7f)) return { bytes, error: 'every byte between F0 and F7 must be 00-7F' }
  return { bytes, error: null }
})

const send = () => {
  if (parsed.value.error) return
  hub.send(parsed.value.bytes)
  hub.log('info', `Sent SysEx: ${parsed.value.bytes.map((b) => b.toString(16).padStart(2, '0')).join(' ')}`)
}
</script>

<template>
  <section class="panel">
    <h2>SysEx sender</h2>
    <p class="hint" style="margin-top:0">
      Hex bytes, space separated. Only well-formed messages are sent — F0 first, F7 last,
      everything between in 00-7F.
    </p>
    <label class="field">
      <span>Message</span>
      <input type="text" v-model="text" spellcheck="false" autocapitalize="off" />
    </label>
    <div class="row" style="margin-top:10px">
      <button class="primary" :disabled="!hasOutput || !!parsed.error" @click="send">Send</button>
      <span class="hint" style="margin:0">
        <span v-if="parsed.error" class="badge bad">{{ parsed.error }}</span>
        <span v-else>{{ parsed.bytes.length }} bytes</span>
      </span>
    </div>
    <p class="hint">
      Known-good messages: <code>F0 7E 7F 09 01 F7</code> GM System On ·
      <code>F0 7E 7F 09 02 F7</code> GM System Off. Local Control has no documented
      SysEx on this instrument.
    </p>
  </section>
</template>
