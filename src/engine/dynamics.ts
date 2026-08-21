/**
 * How hard the left hand states a chord decides how hard the accompaniment
 * plays it back.
 *
 * Without this the companion is dynamically flat — it plays a lullaby and a
 * climax at the same level, which is most of what makes an auto-accompaniment
 * sound like a machine.
 */

/** The velocity that maps to no change. A firm but unforced strike. */
const REFERENCE_VELOCITY = 80

/** Bounds, so one stray hard or soft trigger cannot wreck the balance. */
const MIN_FACTOR = 0.4
const MAX_FACTOR = 1.5

/**
 * Velocity multiplier for the accompaniment, from the velocity of the trigger.
 *
 * `depth` is 0 to 1: at 0 the accompaniment ignores how you played the trigger,
 * at 1 it follows it fully.
 */
export function dynamicsFactor(velocity: number, depth: number): number {
  const d = Math.max(0, Math.min(1, depth))
  const ratio = Math.max(1, Math.min(127, velocity)) / REFERENCE_VELOCITY
  return Math.max(MIN_FACTOR, Math.min(MAX_FACTOR, 1 + d * (ratio - 1)))
}
