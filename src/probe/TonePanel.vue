<script setup lang="ts">
import { ref } from 'vue'
import { GM_PROGRAMS, TELLTALE_PROGRAMS } from '../midi/gm'
import { CASIO_CDP_S110_TONES } from '../midi/tones'
import {
  CC_BANK_LSB, CC_BANK_MSB, GM_SYSTEM_OFF, GM_SYSTEM_ON,
  controlChange, noteOff, noteOn, programChange,
} from '../midi/messages'
import { useMidi } from './useMidi'

const props = defineProps<{ channel: number; velocity: number }>()
const { hub, hasOutput, sysexEnabled } = useMidi()

const bankMsb = ref(0)
const current = ref<number | null>(null)
const showAll = ref(false)

/** Send bank + program, then play a short figure so the timbre is audible. */
function audition(program: number) {
  current.value = program
  hub.send(controlChange(props.channel, CC_BANK_MSB, bankMsb.value))
  hub.send(controlChange(props.channel, CC_BANK_LSB, 0))
  hub.send(programChange(props.channel, program))

  const figure = [60, 64, 67, 72]
  figure.forEach((note, i) => {
    setTimeout(() => hub.send(noteOn(props.channel, note, props.velocity)), 60 + i * 260)
    setTimeout(() => hub.send(noteOff(props.channel, note)), 60 + i * 260 + 460)
  })
}

function gmOn() {
  hub.send(GM_SYSTEM_ON)
  hub.log('info', 'Sent GM System On. Listen to your own keys too — note if the local tone changed.')
}

function gmOff() {
  hub.send(GM_SYSTEM_OFF)
  hub.log('info', 'Sent GM System Off — sound source restored to the instrument preset.')
}
</script>

<template>
  <section class="panel">
    <h2>3 · Tones — is there a hidden GM set?</h2>
    <p class="hint" style="margin-top:0">
      The panel documents 10 tones, but the MIDI chart lists Program Change True # as
      <strong>0–127</strong> and GM System On is supported. If a full GM set is really in there,
      the app gets bass, guitar, strings and brass instead of three pianos and an organ.
    </p>

    <hr class="sep" />

    <div class="row" style="margin-bottom:10px">
      <button class="primary" :disabled="!hasOutput || !sysexEnabled" @click="gmOn">GM System On</button>
      <button :disabled="!hasOutput || !sysexEnabled" @click="gmOff">GM System Off</button>
      <label class="field" style="width:120px">
        <span>Bank MSB</span>
        <input type="number" min="0" max="127" v-model.number="bankMsb" />
      </label>
    </div>
    <p v-if="!sysexEnabled" class="hint">
      SysEx is unavailable, so GM mode can't be switched. The program buttons below still work —
      try them anyway, since the GM set may be reachable without it.
    </p>
    <p class="hint">
      <strong>Watch for a side effect:</strong> after GM System On, play your own keys.
      If the tone you're touching changed, the app will need to restore it — note that here.
    </p>

    <hr class="sep" />

    <h2 style="font-size:14px">Telltale programs — sent on channel {{ props.channel }}</h2>
    <p class="hint" style="margin-top:0">
      Tap each and listen. If they all sound like the same handful of pianos and organs,
      there is no GM set. If a bass sounds like a bass, there is.
    </p>
    <div class="grid tell">
      <button v-for="t in TELLTALE_PROGRAMS" :key="t.program" class="cell"
              :class="{ primary: current === t.program }" :disabled="!hasOutput"
              @click="audition(t.program)">
        <span class="n">PC {{ t.program }}</span>
        <span class="t">{{ t.label }}</span>
        <span class="n">expect: {{ t.expect }}</span>
      </button>
    </div>

    <hr class="sep" />

    <h2 style="font-size:14px">Documented Casio tones</h2>
    <div class="grid tone">
      <button v-for="(name, i) in CASIO_CDP_S110_TONES" :key="i" class="cell"
              :class="{ primary: current === i }" :disabled="!hasOutput" @click="audition(i)">
        <span class="n">PC {{ i }}</span>
        <span class="t">{{ name }}</span>
      </button>
    </div>

    <hr class="sep" />

    <button @click="showAll = !showAll">{{ showAll ? 'Hide' : 'Show' }} all 128 GM programs</button>
    <div v-if="showAll" class="grid tone" style="margin-top:10px">
      <button v-for="(name, i) in GM_PROGRAMS" :key="i" class="cell"
              :class="{ primary: current === i }" :disabled="!hasOutput" @click="audition(i)">
        <span class="n">PC {{ i }}</span>
        <span class="t">{{ name }}</span>
      </button>
    </div>
  </section>
</template>
