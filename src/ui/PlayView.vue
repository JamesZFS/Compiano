<script setup lang="ts">
import { computed } from 'vue'
import type { TrackRole } from '../engine/patterns'
import { noteName } from '../midi/messages'
import { CASIO_CDP_S110_TONES } from '../midi/tones'
import { useMidi } from '../probe/useMidi'
import { usePlayer } from './usePlayer'

const { hub, available, hasOutput } = useMidi()
const p = usePlayer()

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']
const keyNames = computed(() => (p.flats.value ? FLAT_NAMES : NAMES))

const beatsPerBar = computed(() => p.style.value.meter[0])
const roles = computed(() => p.style.value.tracks.map((t) => t.role))
const isMuted = (role: TrackRole) => p.mutedRoles.value.includes(role)

const noteList = (notes: number[]) =>
  notes.length ? notes.map((n) => noteName(n)).join('  ') : '—'
</script>

<template>
  <section v-if="!available" class="panel">
    <h2>Not connected</h2>
    <p>Connect the piano by USB, then grant MIDI access.</p>
    <button class="primary" @click="hub.init()">Connect MIDI</button>
  </section>

  <template v-else>
    <section class="panel">
      <div class="now">
        <div>
          <div class="chord-big">{{ p.chordLabel.value }}</div>
          <div class="hint" style="margin:0">
            <span v-if="p.confidence.value && p.confidence.value < 0.5">
              a guess — state more of the chord to be sure
            </span>
            <span v-else-if="p.state.value.chord">
              {{ p.style.value.name }} · {{ p.state.value.bpm }} bpm ·
              {{ keyNames[p.settings.key.root] }} {{ p.settings.key.mode }}
            </span>
            <span v-else-if="p.runState.value === 'paused'">
              Paused. Press Start, then play a chord below the split.
            </span>
            <span v-else>Listening — play a chord below the split to start.</span>
          </div>
        </div>
        <div class="beats">
          <span v-for="b in beatsPerBar" :key="b" class="beat-dot"
                :class="{ lit: p.state.value.running && p.state.value.beat === b,
                          downbeat: b === 1 }" />
        </div>
      </div>

      <div class="row" style="margin-top:14px">
        <button class="primary" :disabled="!hasOutput" @click="p.toggleArmed()">
          {{ p.armed.value ? '■ Stop' : '▶ Start' }}
        </button>
        <span class="hint" style="margin:0">
          <span v-if="p.runState.value === 'paused'" class="badge">paused</span>
          <span v-else-if="p.runState.value === 'listening'" class="badge warn">listening</span>
          <span v-else>Bar {{ p.state.value.bar }} · beat {{ p.state.value.beat }}</span>
        </span>
      </div>
    </section>

    <section class="panel">
      <h2>Groove</h2>
      <div class="row">
        <label class="field grow">
          <span>Style</span>
          <select :value="p.settings.styleId"
                  @change="p.update({ styleId: ($event.target as HTMLSelectElement).value })">
            <option v-for="s in p.styles" :key="s.id" :value="s.id">{{ s.name }}</option>
          </select>
        </label>
        <label class="field grow">
          <span>Tempo: {{ p.settings.bpm }} bpm</span>
          <input type="range" :min="p.style.value.tempoRange[0]" :max="p.style.value.tempoRange[1]"
                 :value="p.settings.bpm"
                 @input="p.update({ bpm: Number(($event.target as HTMLInputElement).value) })" />
        </label>
      </div>
      <div class="row" style="margin-top:4px">
        <button v-if="!p.measuringTempo.value" @click="p.startTempoMeasure()">
          Measure tempo from playing
        </button>
        <template v-else>
          <span class="badge warn">listening</span>
          <span class="hint" style="margin:0">
            <template v-if="p.tempoEstimate.value">
              {{ p.tempoEstimate.value.bpm }} bpm ·
              {{ Math.round(p.tempoEstimate.value.confidence * 100) }}% steady ·
              {{ p.tempoEstimate.value.onsets }} notes
            </template>
            <template v-else>play a steady pulse — four notes or more</template>
          </span>
          <button class="primary" :disabled="!p.tempoEstimate.value" @click="p.applyMeasuredTempo()">
            Use it
          </button>
          <button @click="p.cancelTempoMeasure()">Cancel</button>
        </template>
      </div>
      <p class="hint">{{ p.style.value.description }}</p>

      <hr class="sep" />

      <div class="row">
        <label class="field" style="width:120px">
          <span>Key</span>
          <select :value="p.settings.key.root"
                  @change="p.update({ key: { ...p.settings.key, root: Number(($event.target as HTMLSelectElement).value) } })">
            <option v-for="(n, i) in keyNames" :key="i" :value="i">{{ n }}</option>
          </select>
        </label>
        <label class="field" style="width:130px">
          <span>Mode</span>
          <select :value="p.settings.key.mode"
                  @change="p.update({ key: { ...p.settings.key, mode: ($event.target as HTMLSelectElement).value as 'major' | 'minor' } })">
            <option value="major">major</option>
            <option value="minor">minor</option>
          </select>
        </label>
        <label class="field" style="width:160px">
          <span>Chords change on</span>
          <select :value="p.settings.quantise"
                  @change="p.update({ quantise: ($event.target as HTMLSelectElement).value as 'beat' | 'bar' })">
            <option value="beat">the next beat</option>
            <option value="bar">the next bar</option>
          </select>
        </label>
      </div>
      <p class="hint">
        The key decides how bare shorthand is read — a lone A is Am in C major, A in A major —
        and it is what scale lock locks to.
      </p>

      <hr class="sep" />

      <label class="field">
        <span>
          Dynamics: {{ p.settings.dynamicsDepth === 0
            ? 'fixed' : Math.round(p.settings.dynamicsDepth * 100) + '% follow' }}
        </span>
        <input type="range" min="0" max="1" step="0.05" :value="p.settings.dynamicsDepth"
               @input="p.update({ dynamicsDepth: Number(($event.target as HTMLInputElement).value) })" />
      </label>
      <p class="hint">
        How much the accompaniment follows how hard you strike the chord. At zero it plays
        every chord at the same level; higher, and playing the trigger softly makes the whole
        band drop with you.
      </p>

      <hr class="sep" />

      <label class="field">
        <span>Companion volume: {{ Math.round(p.settings.companionVolume * 100) }}%</span>
        <input type="range" min="0" max="1" step="0.02" :value="p.settings.companionVolume"
               @input="p.update({ companionVolume: Number(($event.target as HTMLInputElement).value) })" />
      </label>
      <p class="hint">
        How loud the accompaniment sits under your playing. Sent as channel volume, so it
        changes the level without changing how hard the parts sound struck.
      </p>

      <hr class="sep" />

      <p class="hint" style="margin-top:0">Parts</p>
      <div class="row">
        <button v-for="role in roles" :key="role"
                :class="{ primary: !isMuted(role) }" @click="p.toggleTrack(role)">
          {{ role }}
        </button>
      </div>
    </section>

    <section class="panel">
      <h2>Zones</h2>
      <div class="row">
        <label class="field grow">
          <span>Split point: {{ noteName(p.settings.splitPoint) }} — below it triggers chords</span>
          <input type="range" min="24" max="84" :value="p.settings.splitPoint"
                 @input="p.update({ splitPoint: Number(($event.target as HTMLInputElement).value) })" />
        </label>
        <button style="align-self:flex-end" :class="{ primary: p.learningSplit.value }"
                @click="p.learnSplit()">
          {{ p.learningSplit.value ? 'Press a key…' : 'Set from keyboard' }}
        </button>
      </div>
      <dl class="kv" style="margin-top:10px">
        <dt>Trigger zone</dt><dd>{{ noteList(p.triggerNotes.value) }}</dd>
        <dt>Your notes</dt><dd>{{ noteList(p.playerNotes.value) }}</dd>
      </dl>
    </section>

    <section class="panel">
      <h2>Local control</h2>
      <div class="row">
        <button :class="{ primary: p.settings.localMode === 'on' }"
                @click="p.update({ localMode: 'on' })">Local ON</button>
        <button :class="{ primary: p.settings.localMode === 'off' }"
                @click="p.update({ localMode: 'off' })">Local OFF</button>
      </div>

      <p v-if="p.settings.localMode === 'on'" class="hint">
        The piano sounds your keys itself. Trigger notes are audible under the accompaniment —
        they are chord tones, so it reads as a held interval.
      </p>
      <template v-else>
        <p class="hint">
          <strong>Turn Local Control off on the piano now</strong> — hold FUNCTION and press the
          A6 key; a low beep means off. Your playing comes back through the app instead.
          Toggle it back the same way when you finish, or the piano stays silent.
          <br />
          The app cannot do this for you: the CDP-S110 neither sends nor receives Local
          Control over MIDI, and FUNCTION + A6 is a panel combination with no MIDI equivalent.
        </p>
        <label class="field" style="margin-top:12px">
          <span>Your voice</span>
          <select :value="p.settings.echoProgram"
                  @change="p.update({ echoProgram: Number(($event.target as HTMLSelectElement).value) })">
            <option v-for="(name, i) in CASIO_CDP_S110_TONES" :key="i" :value="i">{{ name }}</option>
          </select>
        </label>
        <p class="hint">
          Which tone your own playing comes back as. The piano's panel tone has no effect here —
          the part that plays incoming MIDI keeps its own voice — so pick it deliberately.
        </p>

        <label class="field" style="margin-top:12px">
          <span>Echo velocity: &times;{{ p.settings.echoVelocity.toFixed(2) }}</span>
          <input type="range" min="0.5" max="2" step="0.05" :value="p.settings.echoVelocity"
                 @input="p.update({ echoVelocity: Number(($event.target as HTMLInputElement).value) })" />
        </label>
        <p class="hint">
          The part that plays incoming MIDI does not answer velocity the same way the keybed
          does, so echoed playing can feel weaker. Raise this until striking a key feels like
          it did with Local Control on.
        </p>

        <div class="row" style="margin-top:10px">
          <button :class="{ primary: p.settings.scaleLock }"
                  @click="p.update({ scaleLock: !p.settings.scaleLock })">
            Scale lock {{ p.settings.scaleLock ? 'ON' : 'OFF' }}
          </button>
          <button :class="{ primary: p.settings.silentTriggers }"
                  @click="p.update({ silentTriggers: !p.settings.silentTriggers })">
            Silent triggers {{ p.settings.silentTriggers ? 'ON' : 'OFF' }}
          </button>
        </div>
        <p class="hint">
          Scale lock pulls notes outside the key to the nearest note inside it, so there is no
          wrong note to play. Silent triggers keep the left-hand chord keys from sounding at all.
        </p>
      </template>
    </section>

    <section v-if="p.extraChannel.value !== null" class="panel">
      <h2>Notes arriving on two channels</h2>
      <p class="hint" style="margin-top:0">
        The keyboard is also transmitting on channel {{ p.extraChannel.value }}, which happens when
        dual texture is on. Channel {{ p.adoptedChannel.value }} is being used and the other ignored —
        otherwise every key would count twice. Turn dual texture off on the piano, or pick the
        channel you want.
      </p>
      <div class="row">
        <button @click="p.update({ keyboardChannel: p.extraChannel.value })">
          Use channel {{ p.extraChannel.value }} instead
        </button>
        <button @click="p.extraChannel.value = null">Dismiss</button>
      </div>
    </section>

    <section class="panel">
      <div class="row" style="justify-content:space-between">
        <div>
          <h2 style="margin:0">Reset</h2>
          <p class="hint" style="margin:4px 0 0">Back to defaults and silence.</p>
        </div>
        <button @click="p.reset()">Reset all</button>
      </div>
    </section>
  </template>
</template>
