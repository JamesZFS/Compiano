import type { Key } from '../theory/scales'

/**
 * The musical facts more than one component needs to agree on.
 *
 * The key has three consumers — chord recognition, scale lock, and the arranger
 * filling in passing notes — so they share one object rather than each holding
 * a copy. Copies have to be kept in step by hand, and a missed update would
 * mean recognising chords in one key while walking the bass in another, which
 * is close to impossible to diagnose by ear.
 */
export interface MusicalContext {
  key: Key
}
