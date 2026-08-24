# Compiano

A MIDI companion for a Casio CDP-S110 (and GM instruments generally). You state
a chord with your left hand below the split; the app plays bass, comping,
arpeggio and pad back to the piano in time, so you can improvise over it with
your right.

All sound comes from the instrument — the app synthesises nothing.

See [REQUIREMENTS.md](REQUIREMENTS.md) for the full spec and the hardware
findings behind it.

## State

| Phase | |
|---|---|
| 0 · Hardware probe | done — kept as a diagnostic tab |
| 1 · Theory core | done |
| 2 · Clock, scheduler, styles | done |
| 3 · Local OFF and scale lock | done |
| B · Melody harmonisation, call and response | not started |
| C · Recording and MIDI export | not started |

## Running

```
npm install
npm run dev
```

- **On the Mac:** http://localhost:5173 in Chrome. Safari has no Web MIDI on any
  platform and never will.
- **On the iPad:** open **Web MIDI Browser** and go to
  `http://<your-mac-lan-ip>:5173`, with both devices on the same network.

```
npm test     # 69 unit tests over the theory core and the engine
npm run build
```

### Without the piano

`http://localhost:5173/?mock` swaps in a fake Casio — a computer-keyboard
keybed and Tone.js for speakers — so the whole chain runs with no hardware
attached. Development builds only; production builds contain none of it, not
even a lazy chunk.

Open the **Mock** tab and press **Start audio** first. Browsers will not start
audio without a click.

**Keybed.** Laid out like a piano — white keys along a row, black keys in the
gaps on the row above. Two blocks an octave apart:

```
lower   S D   G H J   L ;          upper   2 3   5 6 7   9 0
       Z X C V B N M , . /                Q W E R T Y U I O P
       C2          C3   E3                C3          C4   E4
```

So Z is C2, S is C♯2, X is D2, comma is C3; Q is C3, 2 is C♯3, I is C4.

**Left Shift** raises an octave, **Right Shift** lowers one, **Space** is the
damper pedal. The velocity slider sets how hard each press lands — useful for
hearing the dynamics follow.

Bindings are by `KeyboardEvent.code`, not `key`: with Shift held the browser
reports `2` as `@` and `,` as `<`, so a key-based map quietly stops working
for everything but the letters.

**Local Control** on the Mock tab mirrors the instrument's own panel setting,
the one the app cannot send. With it on, a key press sounds directly as well as
transmitting; turn it off to rehearse the Local OFF workflow, including the
doubled sound you get if you forget to.

**Voices** are assigned per channel — sampled piano for your own notes, and
distinct oscillators for bass, comping, arpeggio and pad. That is deliberately
unlike the real instrument, where every part is one of ten pianos and telling
them apart by ear is hard.

From the console:

```js
__mock.press([36, 40, 43])   // hold C major in the trigger zone
__mock.release()
__mock.sent                  // every message the app has sent back
```

## Styles

| | |
|---|---|
| Ambient Textures | sustained ninths over sparse deep bass |
| Neo-Classical Minimalism | one repeating figure, deliberately unvarying |
| Slow Folk | fingerpicked broken chords, alternating bass |
| Ballad | slow and sustained, strings pad |
| Pop Groove | block chords over root-and-fifth bass |
| Cool Jazz | soft ninths, long pauses |
| Jazz Swing | walking bass, syncopated seventh comping |
| Gospel Stride | rolling bass, rolled ninths, organ |
| Blues Shuffle | boogie bass, organ backbeat |

Jazz, cool jazz, gospel and ambient voice sevenths or ninths even when you only
play a triad — the extension follows the key, so the dominant gets a flat
seventh and the tonic a major one.

Each part can be muted independently, and **Companion volume** sets how loud the
whole accompaniment sits under you. In Pop Groove the block chords and the
arpeggio are alternatives rather than layers; mute one.

## Playing it

1. Connect the piano, grant MIDI access, pick `CASIO USB-MIDI` for input and output.
2. Choose a style and key.
3. Play a chord **below the split** (C3 by default). The groove starts on it and
   follows every chord you state after that.

You do not have to state chords fully. A single note, a bare fifth, a fourth or
a tritone are all read against the key — a lone A in C major is A minor, B and F
together is G7. Fully voiced triads and sevenths are recognised in every
inversion.

### Starting and stopping

**Stop** pauses the companion outright — the trigger zone stops being listened
to, so playing down there will not quietly start it again. The button reads
**Start** while paused; pressing it returns to listening, and the next chord you
play begins the groove.

While paused, trigger-zone keys sound normally in Local OFF rather than being
suppressed.

### Dynamics

How hard you strike the chord sets how hard the accompaniment plays it. The
**Dynamics** slider sets how far it follows — at zero every chord comes back at
the same level, at higher settings playing the trigger softly brings the whole
band down with you.

### Tempo from playing

**Measure tempo from playing** watches your note onsets and reads the pulse off
them — four notes is enough, more is steadier. It discards a fumbled note rather
than averaging it in, and folds the answer into a range you would count in, so
sixteenths at 140 read as 140 rather than 280.

### Other tabs

The companion keeps running on the Devices and Probe tabs. A status bar there
carries the current chord, bar and beat, and a stop control.

### Local OFF

Hold **FUNCTION** and press the **A6** key on the piano; a low beep means Local
Control is off, and the piano now only sounds what the app sends it. Switch the
app to Local OFF to match. This unlocks:

- **Silent triggers** — the left-hand chord keys make no sound at all
- **Scale lock** — notes outside the key are pulled to the nearest note inside it
- **Your voice** — which of the ten tones your own playing comes back as. The
  piano's panel tone has no effect on it, so pick it here deliberately
- **Echo velocity** — the part that plays incoming MIDI does not answer velocity
  the way the keybed does, so raise or lower this until striking a key feels
  like it did with Local Control on

Toggle Local Control back the same way when you finish, or the piano stays
silent. Leaving the page while in Local OFF raises a confirmation for exactly
this reason.

The app cannot toggle Local Control for you — the instrument neither sends nor
receives it over MIDI, and FUNCTION + A6 is a panel combination with no MIDI
equivalent.

## Layout

```
src/
  theory/    notes, chords, scales, key inference, chord recognition
  engine/    clock, chord timeline, voicing, arranger, scheduler
  styles/    ballad, swing, blues shuffle — data, not code
  input/     keyboard channel filter, split, gesture gathering, echo
  midi/      device management, message codec, mock device
  state/     settings and persistence
  ui/        play view
  probe/     Phase 0 diagnostics
```
