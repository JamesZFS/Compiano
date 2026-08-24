import type { Style } from '../engine/patterns'
import { ambientTextures } from './ambientTextures'
import { ballad } from './ballad'
import { bluesShuffle } from './bluesShuffle'
import { coolJazz } from './coolJazz'
import { gospelStride } from './gospelStride'
import { neoClassical } from './neoClassical'
import { popGroove } from './popGroove'
import { slowFolk } from './slowFolk'
import { swing } from './swing'

/** Roughly gentlest to busiest, which is the order most people browse in. */
export const STYLES: Style[] = [
  ambientTextures,
  neoClassical,
  slowFolk,
  ballad,
  popGroove,
  coolJazz,
  swing,
  gospelStride,
  bluesShuffle,
]

export const styleById = (id: string): Style =>
  STYLES.find((s) => s.id === id) ?? ballad

export {
  ambientTextures, ballad, bluesShuffle, coolJazz,
  gospelStride, neoClassical, popGroove, slowFolk, swing,
}
