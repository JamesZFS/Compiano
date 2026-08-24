# Compiano — Requirements

A browser-based MIDI companion for a Casio CDP-S110 (and GM-compatible
instruments generally). Reads what you play, generates accompaniment, and
sends it back to the piano. All sound comes from the instrument.

Status: requirements agreed, not yet implemented.

---

## 1. Context and goal

The player is a beginner who enjoys improvising but cannot yet keep a
musically interesting left hand going while improvising a melody with the
right. Compiano takes over the left hand: a small gesture in the lower
register declares a chord, and the app plays a bass line, comping, and
arpeggios in a chosen style and tempo.

The measure of success is **enjoyment while playing**, not correctness.
Everything below serves that.

---

## 2. Hardware

**Casio CDP-S110**, USB-B → iPad (also → Mac for development).
Verified against Casio's official MIDI Implementation and User's Guide.

| Property | Value |
|---|---|
| Receive channels | 16, multi-timbral (parts B01–B16) |
| Keyboard send channel | 1 by default, settable 1–16 |
| Max polyphony | **64 notes, shared** across our parts and the player's |
| Documented tones | 10 (Program Change 0–9, Bank MSB 0) |
| Program Change "True #" | **0–127** — see §2.2 |
| GM System On | `F0 7E 7F 09 01 F7` — supported |
| Timbre types | Melody, **Drum** |
| MIDI clock | **Not sent or received** — the app owns all timing |
| Local Control over MIDI | **Not supported** (CC 122 is ignored) |
| Local Control on panel | FUNCTION + A6 key; low beep = off. Resets to On at power-up |

CC received per channel: 0 bank, 1 mod, 5 portamento time, 6/38 data entry,
7 volume, 10 pan, 11 expression, 64 hold, 65 portamento switch, 66 sostenuto,
67 soft, 71 resonance, 72 release, 73 attack, 74 brightness, 84 portamento
control, 91 reverb send, 93 chorus send, 100/101 RPN, 120 all sound off,
121 reset all controllers, 123 all notes off. Pitch bend and channel
aftertouch are received.

### 2.1 Measured on the instrument

| Measurement | Result |
|---|---|
| Keyboard transmit channel | **1**, plus ch.2 when dual texture is on — see below |
| Note range | A0-C8 (MIDI 21-108) |
| Velocity range | full 1-127 |
| Sustain pedal | CC 64, as documented |
| Input delivery jitter | mean 0.9 ms, sd 1.2 ms — excellent |
| `send()` timestamps | **honoured** — look-ahead scheduling works |
| 25 ms timer, 160 ticks | mean gap 27.9 ms, sd 0.7 ms, worst 29.0 ms, no stalls |
| Polyphony ceiling | no stealing audible even at 72 voices; not a practical constraint |
| Local OFF echo latency | imperceptible |

**The keyboard normally transmits on channel 1 alone.** With dual texture
(tone layering) enabled it also transmits on ch.2 — part A01 is Keyboard Main,
A02 is Keyboard Layer — so every key press arrives **twice**.

Unfiltered, that makes a single C look like a two-note chord and recognition
breaks. **Input is filtered to a single keyboard channel**, defaulting to the
first channel seen, exposed as a setting, with a warning in the UI when notes
arrive on more than one. The player can also just leave dual texture off, but
the app must not depend on that.

### 2.2b Group A / Group B

The instrument has 32 internal parts. **Group A** is the keyboard's own
playing. **Group B** (16 parts, channels 1–16) is the only group that
responds to external MIDI. Our accompaniment therefore lives on parts
entirely separate from the tone the player is touching, with independent
program, volume, pan and reverb per channel.

### 2.2 RESOLVED — no hidden GM set, no drums

Probed on the instrument 2026-08-20. **There is no GM tone set and no drum
kit.** Program Change reaches only the 10 documented tones; GM System On
changes nothing audible. Whatever the chart's "True # 0-127" refers to, it is
not a playable GM bank.

Compiano is therefore a **piano accompanist, not a band**. Every note it
generates is voiced from these ten:

| PC | Tone | Role in accompaniment |
|---|---|---|
| 0 | GRAND PIANO STANDARD | bass in the low register, comping |
| 1 | GRAND PIANO MELLOW | ballad comping, pads |
| 2 | GRAND PIANO BRIGHT | arpeggios that need to cut through |
| 3-5 | ELEC.PIANO 1-3 | swing and blues comping, rounder bass |
| 6 | HARPSICHORD | rhythmic articulation; short and percussive |
| 7 | STRINGS | sustained pad under ballads |
| 8 | PIPE ORGAN | sustained pad, sparingly |
| 9 | JAZZ ORGAN | swing and blues comping |

Consequences that reshape the design:
- **No bass instrument.** The bass line is piano in a low register — which is
  what solo piano does anyway, so this is a smaller loss than it sounds
- **No percussion.** Groove has to come from articulation: comping placement,
  swing ratio, bass note length, accent patterns. Harder to get right, and
  more likely to sound musical when it works than a GM drum machine would
- **STRINGS is the one genuinely different colour available** and should be
  used deliberately rather than constantly

An optional metronome click generated on the tablet through Web Audio is the
one permitted exception to "all sound comes from the Casio" — it is a click,
not an instrument, and without percussion there is otherwise no time reference.
Off by default.

### 2.3 Original open question, kept for the record

The panel exposes 10 tones. But the MIDI Implementation Chart lists Program
Change True # as **0–127**, GM System On is explicitly supported ("puts the
sound source into a GM sound source mode"), GM System Off restores "the
Instrument presetting" — implying two distinct tone maps — and a **Drum**
timbre type is documented.

This looked like strong circumstantial evidence for a hidden GM set. It was
wrong. The documentation is shared across the CDP-S110/S160/EP-S130 family and
describes the sound engine's capabilities, not this model's ROM contents.

---

## 3. Operating modes

### Local ON — default

The player hears their own keys directly from the Casio. Accompaniment is
layered on channels 2/3/4/(10). No added latency on the player's own notes.

Cost: trigger notes sound. Pressing C+E to call up a C major arpeggio also
sounds a C+E dyad. These are chord tones, so it reads as a held interval
under the accompaniment — acceptable, but audible.

### Local OFF — opt-in

The player turns Local Control off on the piano (FUNCTION + A6). The
instrument is now silent except for what Compiano sends it, so the app
echoes the player's notes back on ch.1 (USB-MIDI round trip, ~1–3 ms).

This unlocks:
- **Silent triggers** — trigger-zone keys make no sound at all
- **Scale lock** — a note outside the current key is snapped to the nearest
  note inside it. The highest-value feature in the project for a beginner
  improviser
- Re-voicing, transposition, and velocity shaping of the player's own notes

**The app cannot toggle Local Control itself, and this is settled.** The
CDP-S110 neither sends nor receives it over MIDI, and FUNCTION + A6 is a panel
key combination with no MIDI representation. Casio's own Music Space app *can*
set it remotely, which proves some SysEx exists — but it is absent from the
published MIDI implementation, and the way to find it would be guessing at
parameter addresses, i.e. blind writes to unknown settings on the instrument.
Not worth the risk. The probe carries a SysEx sender so a real message can be
tried if a spec ever surfaces.

Risk: if the app stops, the piano is mute until Local Control is toggled back.
Mitigations in place — the mode is shown prominently with the key combination
spelled out, and leaving the page while in Local OFF raises a browser
confirmation.

**The echo part is configured, not followed.** The part that receives external
MIDI keeps its own tone and volume, entirely separate from the piano's panel —
so selecting a tone on the instrument does not change what the player hears
themselves as. Rather than tracking the Program Change the keyboard transmits,
which would fight every panel change, the voice is an explicit setting: any of
the ten tones, applied on entry to Local OFF and whenever it changes, and
restored from the previous session as soon as an output exists.

**Echoed velocity is adjustable.** The keybed and the part that plays incoming
MIDI do not answer velocity identically, so echoed playing lands quieter than
the same key struck with Local Control on. Entering Local OFF opens channel 1
to full volume, and a multiplier (0.5-2.0) trims the rest by feel.

Both modes share one engine; the difference is a flag plus the echo path.

---

## 4. Musical design

### 4.1 Split point

Notes **below the split** are the trigger zone. Notes at or above it are the
player's. Default split C3 (MIDI 48). Adjustable from the UI at runtime —
both by picker and by a "learn" mode that sets it to the next key pressed —
and persisted.

### 4.2 Chord recognition

Intent is inferred from 1–4 notes in the trigger zone, resolved against a
declared **key centre**. Notes arriving within a ~40 ms window are treated
as one gesture. A recognised chord holds until the next trigger.

**1 note** → the diatonic chord on that degree in the current key
(in C major: C→C, A→Am, B→Bdim or G7 by context)

**2 notes** → inferred by interval
| Interval | Reading |
|---|---|
| Octave | Root; quality from key |
| Perfect 5th | Root + 5th; quality from key |
| Perfect 4th | Inverted 5th, or sus4 |
| Major 3rd | Major triad |
| Minor 3rd | Minor triad |
| Tritone | Rootless dominant 7th, resolved by key |
| Major 6th | Whichever note is in the bass takes the root: C under A reads C6, A under C reads Am |

**3 notes** → full triad detection, all inversions: major, minor,
diminished, augmented, sus2, sus4

**4 notes** → sevenths, all inversions: maj7, 7, m7, m7♭5, dim7, mMaj7,
6, m6

Ambiguity is resolved by, in order: the declared key centre, the previous
chord's harmonic function, and a bias toward the lowest sounding note as
root.

Rather than a switch over note counts, recognition ranks candidates. A chord
template is eligible only if it contains **every** note played; eligible
templates are then scored on how much of the template was actually stated, on
whether the root is in the bass, on how strongly that root functions in the
key, and on how diatonic the chord is. The highest score wins.

That single mechanism covers all the cases above, including inversions and
the readings that differ only by bass note — C-E-G-A is C6, and the same
pitches voiced A-C-E-G are Am7.

Two rules override the ranking because the general scoring gets them wrong:
- a bare tritone is read as a **rootless dominant seventh**, not as the
  diminished triad that would otherwise score higher on coverage
- a bare fifth or octave states no third, so its quality is taken from the key

Output is a `ChordSymbol { root, quality, bass, confidence, pitchClasses }`.
Confidence falls with how much of the chord was left unstated, so the UI can
show a one-note guess more tentatively than a fully stated seventh. The UI
always shows the detected symbol so the player can learn the mapping.

Chord and note names are **spelled according to the key** — C minor prints
E♭, not D♯.

### 4.2b Transport states

Three states, not two:

| State | |
|---|---|
| **paused** | The trigger zone is not listened to at all. Nothing the left hand plays starts the groove |
| **listening** | Armed and silent, waiting for a chord |
| **playing** | Running |

Stop goes to **paused**, not merely to silence — otherwise the next left-hand
note restarts the groove, which makes Stop useless as a way to break off and
play something else. The button reads Start while paused.

Silent triggers are coupled to the armed state: while paused, trigger-zone keys
sound normally in Local OFF, because keys that are not triggering anything have
no reason to be silenced.

### 4.2c Dynamics

The velocity of the chord that states the harmony scales the velocity of the
whole accompaniment. Without it the companion plays a lullaby and a climax at
the same level, which is most of what makes an auto-accompaniment sound like a
machine.

The hardest note in the gesture is taken, not the average — brushing one note
of a chord lightly is not a request for a quieter band. Velocity 80 maps to no
change; the factor is clamped to 0.4-1.5 so one stray strike cannot wreck the
balance. A depth control (0-1, default 0.7) sets how far it follows, and at 0
the accompaniment is level.

Dynamics travel on the chord timeline alongside the chord itself, so a change
takes effect at the same quantised boundary the harmony does.

### 4.2d Balance

A single **companion volume** sets how loud the whole accompaniment sits under
the player. It is sent as MIDI Channel Volume on the accompaniment channels,
not folded into note velocity: on a piano velocity is timbre as well as level,
so scaling it would make a quiet accompaniment mellow and a loud one brittle
rather than simply softer. It also leaves the dynamics of §4.2c intact, which
share the velocity axis.

Channel 1 is deliberately excluded — it carries the player's own notes back in
Local OFF and has its own control.

Relative balance *between* parts stays in the style data, as each track's
`gain`, since it is a property of the arrangement rather than of the room.

### 4.3 Timing

The **app owns tempo**. The player sets BPM and style; the groove starts on
the first trigger chord and stops on a stop control. No tempo inference from
playing — it is unreliable and beginners drift.

No MIDI clock exists on this instrument, so the piano's own metronome cannot
sync. If a click is wanted it must be generated by Compiano.

### 4.4 Style engine

Styles are **data, not code**, so new ones cost little and the player can
author their own.

A pattern's events are written in **chord and scale degrees, never absolute
pitches**, which is what lets one pattern serve every chord:

```ts
{
  id: 'bossa', meter: [4,4], bars: 2, tempoRange: [110,160],
  tracks: [
    { channel: 2, role: 'bass',  program: 32,
      events: [{ at: 0,   deg: 'root', oct: -1, dur: 0.5, vel: 0.8 },
               { at: 1.5, deg: '5th',  oct: -1, dur: 0.5, vel: 0.7 }] },
    { channel: 3, role: 'comp',  program: 4, events: [/* ... */] },
  ]
}
```

Two track and event options exist because the styles needed them:

- **`extend`** — voice chords with a seventh, or a seventh and ninth, even when
  the player only stated a triad. Jazz and gospel comping is not triads, and a
  beginner should not have to finger a ninth to get one. Extensions come from
  `chordScale`, so they follow the chord and the key: a G triad in C major is
  extended to G7, not Gmaj7, and a chord that already states its seventh gains
  nothing. A ninth drops the perfect fifth to stay four notes — but never an
  altered fifth, which is the whole point of a diminished or augmented chord
- **`roll`** — spread a voiced chord's notes by a few hundredths of a beat,
  lowest first, releasing together. It is most of what makes gospel comping
  sound played rather than stamped

On top of the raw patterns:
- **Voice leading** — comping voicings stay inside a register band and pick
  the inversion nearest the previous voicing. This is most of what separates
  "musical" from "blocky"
- **Humanisation** — small timing and velocity jitter; per-style swing ratio
- **Variation** — weighted selection among pattern variants, plus fills at
  phrase boundaries, so two bars don't repeat identically forever

Nine styles ship, ordered in the picker from gentlest to busiest:

| | |
|---|---|
| Ambient Textures | sustained ninths, sparse deep bass, four bars |
| Neo-Classical Minimalism | one repeating figure, single variant, low humanisation |
| Slow Folk | fingerpicked broken chords over an alternating bass |
| Ballad | slow and sustained, with a strings pad |
| Pop Groove | block chords over root-and-fifth bass; comp and arp are alternatives |
| Cool Jazz | soft ninths and long pauses, four bars |
| Jazz Swing | walking bass, syncopated seventh comping, one lay-out variant |
| Gospel Stride | rolling bass, rolled ninths on the backbeat, organ underneath |
| Blues Shuffle | boogie bass figure and organ backbeat |

Waltz and bossa from the original list are still unbuilt.

### 4.5 Channel map

| Ch | Use |
|---|---|
| 1 | Keyboard in (ch.2 duplicate discarded); echo out in Local OFF |
| 3 | Bass |
| 4 | Chords / comping |
| 5 | Arpeggio / counter-melody |
| 6 | Pad (STRINGS), used sparingly |

Channel 2 is deliberately left clear of accompaniment because the keyboard's
layer part transmits there.

The 64-note spec ceiling was not reachable in testing — no stealing was
audible at 72 held voices — so voice budgeting is a hygiene measure rather
than a design constraint. Each track still carries a voice cap and strict
note-off discipline, because hung notes are the failure mode that ruins a
session.

---

## 5. Feature scope

### Tempo measurement
Tempo can be taken from playing rather than typed: the app watches note onsets,
takes the median inter-onset interval, discards outliers so one fumbled note
does not skew it, and folds the result into a range a person would count in —
so playing sixteenths at 140 reads as 140, not 280.

### Running while elsewhere in the app
The companion is not tied to the Play view. It keeps running on every tab, and
a status bar carries the current chord, position and a stop control so it is
never playing invisibly.

### Phase A — core (the thing being built)
- MIDI device selection, hot-plug handling, persisted choice
- Trigger-zone chord recognition per §4.2
- Style engine, transport, tempo, key centre
- Local ON / Local OFF modes, scale lock in OFF
- Live UI: detected chord, current style and bar position, active notes
- Persisted settings

### Phase B — playing aids
- **Melody harmonisation** — right-hand single notes get harmony added
  underneath from the current chord context, applied at note-on
- **Call and response** — a gap of N beats closes a phrase; the app answers
  with a transformation of it (inversion, retrograde, sequence, rhythmic
  echo) constrained to the current chord and scale

### Phase C — recording
- Capture a session, play it back, export Standard MIDI File
- Save and load sessions to disk

### Phase D — dropped
Drums and a band companion required a GM tone set the instrument does not
have (§2.2). Replaced by a smaller idea worth doing instead:
- **Optional Web Audio metronome click** on the tablet, since there is no
  percussion to carry time
- **Articulation-driven groove** — treated as part of the style engine rather
  than a separate phase

### Explicitly out of scope
- **No LLM, no ML models, no network calls.** Musical intelligence is
  algorithmic: chord theory, voice-leading rules, weighted pattern variation,
  and phrase transformation. For real-time accompaniment this is the right
  tool regardless — a model round trip cannot meet a ~10 ms note deadline
- No audio synthesis in the app; the Casio is the only sound source
- No notation rendering or sheet-music following

---

## 6. Technical

**Stack:** TypeScript, Vue 3, Vite. Static build, no backend.

**Targets:** Chrome on macOS for development; **Web MIDI Browser** on iPadOS
for real use. Safari has no Web MIDI on any platform and never will — Apple
declined it in 2020 over fingerprinting — so a plain browser on iPad cannot
be a target.

**Layout:**
```
src/
  midi/      device management, I/O, message codec
  theory/    notes, intervals, chords, scales, detection
  engine/    clock, look-ahead scheduler, style player, arranger
  styles/    pattern data
  state/     settings, persistence
  ui/        Vue components
```

**Scheduling.** A look-ahead scheduler: a ~25 ms timer wakes, and every event
falling in the look-ahead window is handed to `output.send(data, timestamp)`
with an explicit timestamp so the browser dispatches it precisely.

**Phase 0 confirmed the iPad shim honours timestamps**, so timing precision
does not depend on timer accuracy at all — the timer only has to fire often
enough that the window never empties. Measured on the iPad, a 25 ms timer held
a 27.9 ms mean gap with sd 0.7 ms, worst 29.0 ms, and no stall over 100 ms in
160 ticks.

That reliability is spent on **responsiveness, not headroom**. The look-ahead
window is a commit deadline: notes inside it are already handed to the browser,
so a chord change arriving within one window of a beat cannot affect that beat.
A wide window would make late-pressed chords land a beat behind. With a worst
gap of 29 ms, **the window is set to 80 ms** — comfortably above the worst
observed stall, and far below the point where a beginner would feel the
lag. Chord changes are additionally quantised to the next subdivision, which
is musically correct anyway.

**Device handling** reuses the player's existing, already field-tested code,
ported to TS. Two hard-won details it encodes, both preserved:
- `access.inputs` is not a real `Map` in some environments; iterate with
  `forEach`, never `Map` methods
- once the user picks a device, a rescan or hot-plug must not silently
  substitute another one; only fall back if their device actually vanished

**Persistence.** `localStorage` for settings and session state. Export and
import as JSON via download/upload — the File System Access API is not
available in the iPad shim, so it cannot be the primary path.

---

## 7. Build order

**Phase 0 — hardware probe. COMPLETE.** Results in §2.1 and §2.2. The probe
remains in the tree as a diagnostic:
- device list, connect, live monitor of incoming messages
  (confirms keyboard channel, velocity curve, pedal CC)
- fire Program Change 0–127 on any channel and listen
- GM System On / Off toggle — **does it unlock GM tones?**
- **does channel 10 make drum sounds?**
- does GM System On disturb the tone the player hears locally?
- polyphony ceiling test
- round-trip latency measurement
- **does `send()` honour timestamps in Web MIDI Browser?**

Nothing else was designed in detail until this reported back.

**Phase 1 — COMPLETE.** Theory core: chord recognition, key inference, scales,
spelling. Pure functions, no MIDI involved.

**Phase 2 — COMPLETE.** Clock, look-ahead scheduler, voicing, arranger, style
engine, and the three styles.

**Phase 3 — COMPLETE.** Local OFF mode, echo, silent triggers, scale lock.

**Phase 4** — Phase B aids, then remaining styles, then Phase C recording,
then Phase D drums and band if Phase 0 gave the green light.

---

## 7b. Decisions taken while building phases 1-3

These were not obvious from the spec and are the parts most likely to be
broken by a careless change.

**Recognition ranks, it does not switch.** The spec described a decision tree
over note counts. The implementation instead scores every chord template that
contains all the notes played. One mechanism then covers every count and every
inversion, including readings that differ only by which note is in the bass —
C-E-G-A is C6, the same pitches as A-C-E-G are Am7. The scoring weights in
`detect.ts` are tuned against `detect.test.ts`; changing one in isolation
quietly breaks a reading elsewhere.

**The chord outranks the key when they disagree.** Pattern events reach passing
notes with `step`, a scale step above the chord root — a walking bass needs
notes the chord does not contain, so the key has to supply them. But the first
implementation took *every* degree from the key, including ones the chord states
itself. Any chord carrying a note outside the key was then contradicted by its
own bass: C7 walking up to a B natural, A7 to a C natural against its own C
sharp. That is every dominant seventh but V7, and every secondary dominant —
which in blues and swing is most of them.

The scale is now built from the chord first: where the chord defines a degree
that tone wins, and the key only fills the steps left open. When the chord root
is chromatic to the key, the key can say nothing useful about the steps above
it and a major scale fills in instead. Which generic step each chord tone
occupies is an explicit table in `chords.ts`, because it cannot be derived from
interval size — six semitones is a diminished fifth in dim and m7♭5, sitting at
the fifth's step, not the fourth's.

**The key has one owner.** It is read by chord recognition, by scale lock, and
by the arranger when it fills in passing notes. Those three consumers first
held their own copies, synced by hand at the point the setting changed — which
would have meant recognising chords in one key while walking the bass in
another the moment someone added a second way to change it. They now share a
single `MusicalContext` object.

**Degrees are measured up from the chord root, not placed independently.**
Placing each pitch class in the lowest octave of a track's register dropped the
fifth *below* the root, turning the boogie figure into C2-G1-A1-G1. Every
degree is now an interval above the chord root, so a pattern written as an
ascending shape stays ascending on every chord.

**The scheduling window is half-open, and the first one starts below zero.**
Consecutive windows use `(from, to]` so no event is emitted twice. That
excludes the left edge — and on the very first window the left edge is the
downbeat, so the whole first beat of every session was silent until the window
was started at `-1e-9`.

**Track gain is a trim, not a level.** It multiplies event velocity, so the two
compound. The first pass had a pad at 0.35 gain and 0.40 velocity, arriving at
MIDI velocity 17 — inaudible. Gains now sit near 0.9 and the velocities in the
pattern carry the dynamics.

**Note spelling follows the key.** Without it C minor prints D♯ for its third.

## 8. Decisions on record

| # | Decision |
|---|---|
| 1 | Local ON is the default; Local OFF is a supported opt-in mode |
| 2 | The app owns tempo and style; no tempo inference |
| 3 | Chord triggers are inferred from 1–4 notes against a key centre, covering octaves, 4ths, 5ths, triads and all inversions, diminished, augmented, sus, and sevenths |
| 4 | No GM set and no drums exist; Compiano is a piano accompanist voiced from 10 tones, and Phase D is dropped |
| 5 | All six styles are wanted; ballad, swing and blues shuffle ship polished first, the rest follow as data |
| 6 | Recording and playback deferred to Phase C |
| 7 | No LLM and no offline AI model; intelligence is algorithmic |
| 8 | All sound comes from the Casio; the app synthesises nothing, except an optional metronome click |
| 9 | Input is filtered to one keyboard channel, because layering makes every key arrive on both ch.1 and ch.2 |
| 10 | Styles are data, not code, so new ones cost a file and the player can author their own |
| 11 | A development-only mock device (`?mock`) stands in for the piano — computer keyboard for a keybed, Tone.js for speakers — so the whole chain can be exercised without hardware. It models Local Control, because that is the one instrument behaviour the app cannot drive |

---

## References

- [CDP-S110 MIDI Implementation (PDF)](https://www.casio.com/content/dam/casio/global/support/manuals/electronic-musical-instruments/pdf/008-en/c/CDPS110_midiimplementation_EN.pdf)
- [CDP-S110 User's Guide (PDF)](https://www.casio.com/content/dam/casio/global/support/manuals/electronic-musical-instruments/pdf/008-en/c/CDPS110_usersguide_EN.pdf)
