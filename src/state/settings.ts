import type { Key } from '../theory/scales'

export interface Settings {
  styleId: string
  bpm: number
  key: Key
  splitPoint: number
  keyboardChannel: number | null
  localMode: 'on' | 'off'
  scaleLock: boolean
  /** Multiplier on echoed velocity in Local OFF, 0.5-2.0. */
  echoVelocity: number
  /** Which of the instrument's ten tones plays the player's own notes in Local OFF. */
  echoProgram: number
  /** How far accompaniment velocity follows the trigger's velocity, 0-1. */
  dynamicsDepth: number
  /** How loud the accompaniment sits under the player, 0-1. */
  companionVolume: number
  silentTriggers: boolean
  quantise: 'beat' | 'bar'
  mutedRoles: string[]
}

export const DEFAULT_SETTINGS: Settings = {
  styleId: 'ballad',
  bpm: 72,
  key: { root: 0, mode: 'major' },
  splitPoint: 48,          // C3 — two octaves of trigger zone below it
  keyboardChannel: null,   // adopt whichever channel the keyboard uses
  localMode: 'on',
  scaleLock: false,
  echoVelocity: 1.0,
  echoProgram: 0,     // GRAND PIANO STANDARD
  dynamicsDepth: 0.7,
  companionVolume: 0.8,
  silentTriggers: true,
  quantise: 'beat',
  mutedRoles: [],
}

const STORAGE_KEY = 'compiano.settings.v1'

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...DEFAULT_SETTINGS }
    // Merge rather than replace, so a settings file written by an older build
    // does not leave new fields undefined.
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) }
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

export function saveSettings(settings: Settings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
  } catch {
    // Private browsing, quota, or a shim without storage — not worth surfacing.
  }
}
