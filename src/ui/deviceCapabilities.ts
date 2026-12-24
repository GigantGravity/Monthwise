/** Maus/Trackpad statt Touch: dort ist eine Hardware-Tastatur üblich, Autofokus stört nicht */
export const hasFinePointer = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches

/** Für Anleitungen, die sich je System unterscheiden. null = kein Smartphone oder Tablet erkannt. */
export function detectMobileSystem(): 'ios' | 'android' | null {
  if (/android/i.test(navigator.userAgent)) return 'android'
  // iPads geben sich als Mac aus, haben aber einen Touchscreen
  const isIpad = /macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1
  return isIpad || /iphone|ipad|ipod/i.test(navigator.userAgent) ? 'ios' : null
}

/** Läuft die App vom Startbildschirm statt im Browser? */
export const isInstalledAsApp = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
