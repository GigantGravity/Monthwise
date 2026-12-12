export type SwipeAxis = 'x' | 'y'

/** Ab so vielen Pixeln steht fest, ob gewischt (Achse der Geste) oder gescrollt wird */
const AXIS_DETECTION_DISTANCE = 10

/** Bestimmt die Richtung einer Geste, sobald sie eindeutig ist (null = noch zu kurz) */
export function detectSwipeAxis(deltaX: number, deltaY: number): SwipeAxis | null {
  if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < AXIS_DETECTION_DISTANCE) return null
  return Math.abs(deltaX) > Math.abs(deltaY) ? 'x' : 'y'
}
