import type { Style } from '../engine/patterns'
import { ballad } from './ballad'
import { bluesShuffle } from './bluesShuffle'
import { swing } from './swing'

export const STYLES: Style[] = [ballad, swing, bluesShuffle]

export const styleById = (id: string): Style =>
  STYLES.find((s) => s.id === id) ?? ballad

export { ballad, swing, bluesShuffle }
