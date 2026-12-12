import { useRef, useState, type MouseEvent, type PointerEvent } from 'react'
import { detectSwipeAxis, type SwipeAxis } from './swipeGesture'

interface SwipeOptions {
  axis: SwipeAxis
  /** Wird mit der Strecke in Pixeln aufgerufen (negativ = nach links bzw. oben) */
  onSwipeEnd: (distance: number) => void
  /** Gesten, die auf einem passenden Element beginnen, gehören diesem (z. B. Zeilen mit eigener Wischgeste) */
  ignoreSelector?: string
  isEnabled?: boolean
}

type GesturePhase = 'idle' | 'deciding' | 'swiping' | 'ignored'

/** Wischgesten mit dem Finger (Maus wird ignoriert). Senkrechtes Scrollen bleibt bei waagerechten Gesten möglich. */
export function useSwipe({ axis, onSwipeEnd, ignoreSelector, isEnabled = true }: SwipeOptions) {
  const [distance, setDistance] = useState(0)
  const [isSwiping, setIsSwiping] = useState(false)
  const gesture = useRef({ phase: 'idle' as GesturePhase, startX: 0, startY: 0, endedWithSwipe: false })

  function handlePointerDown(event: PointerEvent<HTMLElement>) {
    const startedOnIgnoredElement = ignoreSelector && (event.target as HTMLElement).closest(ignoreSelector)
    if (!isEnabled || event.pointerType !== 'touch' || startedOnIgnoredElement) return
    gesture.current = { phase: 'deciding', startX: event.clientX, startY: event.clientY, endedWithSwipe: false }
  }

  function handlePointerMove(event: PointerEvent<HTMLElement>) {
    const current = gesture.current
    if (current.phase !== 'deciding' && current.phase !== 'swiping') return
    const deltaX = event.clientX - current.startX
    const deltaY = event.clientY - current.startY
    if (current.phase === 'deciding') {
      const detectedAxis = detectSwipeAxis(deltaX, deltaY)
      if (!detectedAxis) return
      if (detectedAxis !== axis) {
        current.phase = 'ignored'
        return
      }
      current.phase = 'swiping'
      setIsSwiping(true)
      capturePointer(event)
    }
    setDistance(axis === 'x' ? deltaX : deltaY)
  }

  function handlePointerEnd() {
    const wasSwiping = gesture.current.phase === 'swiping'
    gesture.current.phase = 'idle'
    gesture.current.endedWithSwipe = wasSwiping
    if (!wasSwiping) return
    onSwipeEnd(distance)
    setDistance(0)
    setIsSwiping(false)
  }

  /** Nach dem Wischen keinen Klick auslösen */
  function handleClickCapture(event: MouseEvent<HTMLElement>) {
    if (!gesture.current.endedWithSwipe) return
    gesture.current.endedWithSwipe = false
    event.stopPropagation()
    event.preventDefault()
  }

  return {
    distance,
    isSwiping,
    swipeHandlers: {
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: handlePointerEnd,
      onPointerCancel: handlePointerEnd,
      onClickCapture: handleClickCapture,
    },
  }
}

/** Weitere Bewegungen gehen an dieses Element, auch wenn der Finger es verlässt */
function capturePointer(event: PointerEvent<HTMLElement>) {
  try {
    event.currentTarget.setPointerCapture(event.pointerId)
  } catch {
    // Zeiger ist schon beendet: dann gibt es nichts festzuhalten
  }
}
