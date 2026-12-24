import { useRef, type MouseEvent, type PointerEvent } from 'react'
import {
  applyResistance,
  AXIS_DETECTION_DISTANCE,
  calculateReleaseVelocity,
  detectSwipeAxis,
  isSwipeCompleted,
  removeResistance,
  type PointerSample,
  type SwipeAxis,
  type SwipeBounds,
} from './swipeGesture'
import { useSettlingPosition } from './useSettlingPosition'

interface SwipeOptions {
  axis: SwipeAxis
  /** Bis dahin folgt das Element dem Finger, darüber hinaus gibt es nur schwer nach */
  bounds?: SwipeBounds
  /** Ab dieser Strecke (in Pixeln) zählt auch langsames Wischen */
  completionDistance: number
  /** Letzte Rückfrage, bevor das Element hinausgleitet. false = zurück an den Platz */
  canComplete?: () => boolean
  /** Wird aufgerufen, sobald das Element hinausgeglitten ist (-1 = nach links bzw. oben) */
  onComplete: (direction: -1 | 1) => void
  /** Für alles, was sich mitbewegt, z. B. der abgedunkelte Hintergrund. Darf keinen State setzen. */
  onMove?: (position: number, element: HTMLElement) => void
  /** Gesten, die auf einem passenden Element beginnen, gehören diesem (z. B. Zeilen mit eigener Wischgeste) */
  ignoreSelector?: string
  isEnabled?: boolean
}

interface Gesture {
  phase: 'idle' | 'deciding' | 'swiping' | 'ignored'
  pointerId: number
  startX: number
  startY: number
  /** Strecke, bei der die Geste beginnt. Nicht 0, wenn das Element in Bewegung gefangen wurde. */
  startDistance: number
  distance: number
  samples: PointerSample[]
  hasMoved: boolean
  /** Das Element glitt beim Antippen schon hinaus */
  wasLeaving: boolean
}

const UNBOUNDED: SwipeBounds = { min: -Infinity, max: Infinity }
const IDLE_GESTURE: Gesture = {
  phase: 'idle',
  pointerId: -1,
  startX: 0,
  startY: 0,
  startDistance: 0,
  distance: 0,
  samples: [],
  hasMoved: false,
  wasLeaving: false,
}

/**
 * Wischgesten mit dem Finger (Maus wird ignoriert). Das Element mit `swipeRef` folgt dem Finger genau und läuft
 * nach dem Loslassen mit dessen Schwung aus. Senkrechtes Scrollen bleibt bei waagerechten Gesten möglich.
 */
export function useSwipe<ElementType extends HTMLElement>({
  axis,
  bounds = UNBOUNDED,
  completionDistance,
  canComplete,
  onComplete,
  onMove,
  ignoreSelector,
  isEnabled = true,
}: SwipeOptions) {
  const swipeRef = useRef<ElementType>(null)
  const gesture = useRef<Gesture>(IDLE_GESTURE)
  const { moveTo, settle, interrupt } = useSettlingPosition({ elementRef: swipeRef, axis, onMove })

  const getCoordinate = (event: PointerEvent) => (axis === 'x' ? event.clientX : event.clientY)

  function handlePointerDown(event: PointerEvent<HTMLElement>) {
    // Ein zweiter Finger übernimmt die laufende Geste nicht
    if (!event.isPrimary) return
    gesture.current = IDLE_GESTURE
    const startedOnIgnoredElement = ignoreSelector && (event.target as HTMLElement).closest(ignoreSelector)
    if (!isEnabled || event.pointerType !== 'touch' || startedOnIgnoredElement || !swipeRef.current) return

    const position = readPosition(swipeRef.current, axis)
    const isCaught = Math.abs(position) >= 1
    gesture.current = {
      ...IDLE_GESTURE,
      phase: isCaught ? 'swiping' : 'deciding',
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      samples: [{ coordinate: getCoordinate(event), time: event.timeStamp }],
    }
    if (!isCaught) return
    // Element ist noch in Bewegung: festhalten, wo es gerade ist
    const startDistance = removeResistance(position, bounds)
    Object.assign(gesture.current, { startDistance, distance: startDistance, wasLeaving: interrupt() !== undefined })
    swipeRef.current.getAnimations().forEach((animation) => animation.cancel())
    moveTo(position)
  }

  function handlePointerMove(event: PointerEvent<HTMLElement>) {
    const current = gesture.current
    if (event.pointerId !== current.pointerId || (current.phase !== 'deciding' && current.phase !== 'swiping')) return
    const deltaX = event.clientX - current.startX
    const deltaY = event.clientY - current.startY
    current.samples.push({ coordinate: getCoordinate(event), time: event.timeStamp })
    if (current.phase === 'deciding') {
      const detectedAxis = detectSwipeAxis(deltaX, deltaY)
      if (!detectedAxis) return
      if (detectedAxis !== axis) {
        current.phase = 'ignored'
        return
      }
      // Ab hier zählen, sonst springt das Element um die Strecke, die zum Erkennen nötig war
      const recognitionDelta = Math.sign(axis === 'x' ? deltaX : deltaY) * AXIS_DETECTION_DISTANCE
      Object.assign(current, { phase: 'swiping', startDistance: -recognitionDelta })
    }
    const delta = axis === 'x' ? deltaX : deltaY
    if (!current.hasMoved && Math.abs(delta) >= AXIS_DETECTION_DISTANCE) {
      current.hasMoved = true
      capturePointer(event)
    }
    current.distance = current.startDistance + delta
    moveTo(applyResistance(current.distance, bounds))
  }

  function handlePointerUp(event: PointerEvent<HTMLElement>) {
    const { phase, pointerId, distance, samples, hasMoved, wasLeaving } = gesture.current
    if (event.pointerId !== pointerId) return
    gesture.current.phase = 'idle'
    if (phase !== 'swiping' || !swipeRef.current) return

    const position = applyResistance(distance, bounds)
    // Nur angetippt: Die unterbrochene Bewegung geht weiter
    if (!hasMoved) return wasLeaving ? leave(position, 0) : settle({ from: position, to: 0, velocity: 0 })
    const velocity = calculateReleaseVelocity(samples, event.timeStamp)
    const isCompleted = isSwipeCompleted(distance, velocity, completionDistance, bounds) && (canComplete?.() ?? true)
    if (isCompleted) leave(position, velocity)
    else settle({ from: position, to: 0, velocity })
  }

  /** Das System hat die Geste übernommen (z. B. zum Scrollen oder für einen Anruf): nie als Loslassen werten */
  function handlePointerCancel(event: PointerEvent<HTMLElement>) {
    const { phase, pointerId, distance } = gesture.current
    if (event.pointerId !== pointerId) return
    gesture.current = IDLE_GESTURE
    if (phase === 'swiping') settle({ from: applyResistance(distance, bounds), to: 0, velocity: 0 })
  }

  function leave(position: number, velocity: number) {
    const direction = position < 0 ? -1 : 1
    const to = direction * measureExitDistance(swipeRef.current!, axis, position)
    settle({ from: position, to, velocity, onArrived: () => onComplete(direction) })
  }

  /** Nach dem Wischen keinen Klick auslösen */
  function handleClickCapture(event: MouseEvent<HTMLElement>) {
    if (!gesture.current.hasMoved) return
    gesture.current = IDLE_GESTURE
    event.stopPropagation()
    event.preventDefault()
  }

  return {
    swipeRef,
    /** Lässt neuen Inhalt von dieser Position aus an seinen Platz gleiten */
    enterFrom: (position: number) => settle({ from: position, to: 0, velocity: 0 }),
    swipeHandlers: {
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: handlePointerUp,
      onPointerCancel: handlePointerCancel,
      onClickCapture: handleClickCapture,
    },
  }
}

/** Aktuelle Verschiebung, auch mitten in einer Animation */
function readPosition(element: HTMLElement, axis: SwipeAxis) {
  const matrix = new DOMMatrixReadOnly(getComputedStyle(element).transform)
  return axis === 'x' ? matrix.m41 : matrix.m42
}

/** Strecke, nach der das Element nicht mehr zu sehen ist (waagerecht seine Breite, senkrecht bis zum unteren Rand) */
function measureExitDistance(element: HTMLElement, axis: SwipeAxis, position: number) {
  if (axis === 'x') return element.offsetWidth
  return window.innerHeight - (element.getBoundingClientRect().top - position)
}

/** Weitere Bewegungen gehen an dieses Element, auch wenn das angetippte Element inzwischen verschwindet */
function capturePointer(event: PointerEvent<HTMLElement>) {
  try {
    event.currentTarget.setPointerCapture(event.pointerId)
  } catch {
    // Zeiger ist schon beendet: dann gibt es nichts festzuhalten
  }
}
