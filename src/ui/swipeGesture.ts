export type SwipeAxis = 'x' | 'y'

/** Ab so vielen Pixeln steht fest, ob gewischt (Achse der Geste) oder gescrollt wird */
export const AXIS_DETECTION_DISTANCE = 10
/** Schnelles Wischen zählt schon ab dieser Strecke, damit ein Zucken des Fingers nichts auslöst */
const MIN_FLICK_DISTANCE = 24
/** In Pixeln pro Millisekunde */
const FLICK_VELOCITY = 0.5
/** Nur die letzten Bewegungen bestimmen die Geschwindigkeit: Wer vor dem Loslassen innehält, wirft nicht */
const VELOCITY_WINDOW_MS = 100
/** Über die Grenze hinaus folgt das Element dem Finger nur noch schwer, statt hart anzuhalten */
const RESISTANCE_FACTOR = 0.2
/** Härte der Feder (pro Millisekunde). Größer = schneller am Ziel. */
const SPRING_FREQUENCY = 0.03

/** Bereich, in dem das Element dem Finger genau folgt */
export interface SwipeBounds {
  min: number
  max: number
}

export interface PointerSample {
  coordinate: number
  /** Zeitpunkt in Millisekunden */
  time: number
}

/** Bestimmt die Richtung einer Geste, sobald sie eindeutig ist (null = noch zu kurz) */
export function detectSwipeAxis(deltaX: number, deltaY: number): SwipeAxis | null {
  if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < AXIS_DETECTION_DISTANCE) return null
  return Math.abs(deltaX) > Math.abs(deltaY) ? 'x' : 'y'
}

const clampToBounds = (value: number, { min, max }: SwipeBounds) => Math.min(max, Math.max(min, value))

/** Position des Elements zu einer Strecke des Fingers */
export function applyResistance(distance: number, bounds: SwipeBounds) {
  const boundedDistance = clampToBounds(distance, bounds)
  return boundedDistance + (distance - boundedDistance) * RESISTANCE_FACTOR
}

/** Umkehrung von `applyResistance`, damit ein im Flug gefangenes Element nicht springt */
export function removeResistance(position: number, bounds: SwipeBounds) {
  const boundedPosition = clampToBounds(position, bounds)
  return boundedPosition + (position - boundedPosition) / RESISTANCE_FACTOR
}

/** Geschwindigkeit des Fingers beim Loslassen in Pixeln pro Millisekunde */
export function calculateReleaseVelocity(samples: PointerSample[], releaseTime: number) {
  const recentSamples = samples.filter((sample) => releaseTime - sample.time <= VELOCITY_WINDOW_MS)
  if (recentSamples.length < 2) return 0
  const [first, last] = [recentSamples[0], recentSamples[recentSamples.length - 1]]
  const duration = last.time - first.time
  return duration > 0 ? (last.coordinate - first.coordinate) / duration : 0
}

/** Zählt die Geste? Weit genug gezogen oder schnell geworfen. Wer zuletzt zurückwischt, will abbrechen. */
export function isSwipeCompleted(distance: number, velocity: number, completionDistance: number, { min, max }: SwipeBounds) {
  if (distance === 0 || distance < min || distance > max) return false
  const isFlick = Math.abs(velocity) >= FLICK_VELOCITY
  const isSameDirection = Math.sign(velocity) === Math.sign(distance)
  if (isFlick) return isSameDirection && Math.abs(distance) >= MIN_FLICK_DISTANCE
  return Math.abs(distance) >= completionDistance
}

/**
 * Abstand zum Ziel nach `time` Millisekunden: Feder ohne Nachschwingen, die mit der Geschwindigkeit
 * des Fingers startet. So geht die Bewegung beim Loslassen ohne Ruck weiter.
 */
export function calculateSpringOffset(startOffset: number, startVelocity: number, time: number) {
  return (startOffset + (startVelocity + SPRING_FREQUENCY * startOffset) * time) * Math.exp(-SPRING_FREQUENCY * time)
}
