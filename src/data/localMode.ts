const LOCAL_MODE_KEY = 'monthwise:use-without-account'

/** Hat der Nutzer gewählt, die App ohne Konto (nur auf diesem Gerät) zu nutzen? */
export const isLocalModeChosen = () => window.localStorage.getItem(LOCAL_MODE_KEY) === 'true'

export function setLocalModeChosen(isChosen: boolean) {
  if (isChosen) window.localStorage.setItem(LOCAL_MODE_KEY, 'true')
  else window.localStorage.removeItem(LOCAL_MODE_KEY)
}
