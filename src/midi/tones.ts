/**
 * The tones this instrument actually has.
 *
 * The CDP-S110's panel exposes ten, on Program Change 0-9 with Bank MSB 0.
 * Probing confirmed there is no GM set behind them, so this list is the entire
 * palette available to the app — for accompaniment tracks and for the part that
 * plays the player's own notes back in Local OFF.
 */
export const CASIO_CDP_S110_TONES = [
  'GRAND PIANO STANDARD', 'GRAND PIANO MELLOW', 'GRAND PIANO BRIGHT',
  'ELEC.PIANO 1', 'ELEC.PIANO 2', 'ELEC.PIANO 3',
  'HARPSICHORD', 'STRINGS', 'PIPE ORGAN', 'JAZZ ORGAN',
]
