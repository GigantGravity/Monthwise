import { hasFinePointer } from '../../ui/deviceCapabilities'

const SWIPE_HINT_STORAGE_KEY = 'monthwise:swipe-hint-seen'

/** Nur am Touchscreen, mit der Maus gibt es die Wischgeste nicht */
export const isSwipeHintNeeded = () => !hasFinePointer() && window.localStorage.getItem(SWIPE_HINT_STORAGE_KEY) === null

export const rememberSwipeHintSeen = () => window.localStorage.setItem(SWIPE_HINT_STORAGE_KEY, 'true')
