import { useEffect, useState, type CSSProperties } from 'react'

/**
 * Größe und Lage des tatsächlich sichtbaren Bereichs. iOS verkleinert bei offener Tastatur nur den
 * "visual viewport", fest positionierte Fenster würden sonst hinter der Tastatur verschwinden oder nach oben springen.
 */
export function useVisibleViewportStyle(): CSSProperties | undefined {
  const [style, setStyle] = useState<CSSProperties>()

  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return
    const update = () => setStyle({ top: viewport.offsetTop, height: viewport.height, bottom: 'auto' })
    update()
    viewport.addEventListener('resize', update)
    viewport.addEventListener('scroll', update)
    return () => {
      viewport.removeEventListener('resize', update)
      viewport.removeEventListener('scroll', update)
    }
  }, [])

  return style
}
