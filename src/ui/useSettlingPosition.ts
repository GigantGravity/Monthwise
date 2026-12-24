import { useCallback, useEffect, useRef, type RefObject } from 'react'
import { calculateSpringOffset, type SwipeAxis } from './swipeGesture'

/** Beim Hinausgleiten liegt das Ziel der Feder weiter draußen, damit das Element nicht kurz vor dem Rand langsam wird */
const EXIT_OVERSHOOT = 1.15
/** So nah (in Pixeln) am Ziel gilt die Bewegung als beendet */
const REST_DISTANCE = 0.5

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

interface SettlingPositionOptions {
  elementRef: RefObject<HTMLElement | null>
  axis: SwipeAxis
  onMove?: (position: number, element: HTMLElement) => void
}

interface SettleOptions {
  from: number
  /** 0 = zurück an den Platz, sonst gleitet das Element dorthin hinaus */
  to: number
  /** In Pixeln pro Millisekunde */
  velocity: number
  onArrived?: () => void
}

/**
 * Verschiebt ein Element direkt und lässt es mit einer Feder auslaufen. Bewusst ohne React-State:
 * neu zu rendern würde bei jeder Fingerbewegung die ganze Ansicht neu berechnen.
 */
export function useSettlingPosition({ elementRef, axis, onMove }: SettlingPositionOptions) {
  const settling = useRef<{ frame: number; onArrived?: () => void } | null>(null)

  function moveTo(position: number) {
    const element = elementRef.current
    if (!element) return
    // In Ruhe ganz ohne transform, sonst würden darin fest positionierte Elemente falsch liegen
    element.style.transform = position === 0 ? '' : axis === 'x' ? `translateX(${position}px)` : `translateY(${position}px)`
    onMove?.(position, element)
  }

  /** Hält das Element an und meldet, ob es gerade hinausglitt (und wie das enden sollte) */
  const interrupt = useCallback(() => {
    const interrupted = settling.current
    settling.current = null
    if (interrupted) cancelAnimationFrame(interrupted.frame)
    return interrupted?.onArrived
  }, [])

  function settle({ from, to, velocity, onArrived }: SettleOptions) {
    interrupt()
    const arrive = () => {
      settling.current = null
      moveTo(to)
      onArrived?.()
    }
    if (prefersReducedMotion()) return arrive()

    const springTarget = to * EXIT_OVERSHOOT
    const startOffset = from - springTarget
    const direction = Math.sign(to - from)
    const startTime = performance.now()
    const drawFrame = (now: number) => {
      const position = springTarget + calculateSpringOffset(startOffset, velocity, Math.max(0, now - startTime))
      const remainingDistance = (to - position) * direction
      if (remainingDistance <= REST_DISTANCE) return arrive()
      moveTo(position)
      settling.current = { frame: requestAnimationFrame(drawFrame), onArrived }
    }
    settling.current = { frame: requestAnimationFrame(drawFrame), onArrived }
  }

  // Wechselt die Ansicht mitten in der Bewegung, gilt die Geste trotzdem (z. B. das Löschen)
  useEffect(() => () => interrupt()?.(), [interrupt])

  return { moveTo, settle, interrupt }
}
