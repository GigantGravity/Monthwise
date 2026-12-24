import { useState } from 'react'
import type { AuthFailure } from '../../data/auth'
import { useI18n } from '../../i18n/useI18n'

/** Führt eine Anfrage an den Server aus und hält fest, ob sie läuft oder woran sie gescheitert ist */
export function useAuthRequest() {
  const { t } = useI18n()
  const [isRunning, setIsRunning] = useState(false)
  const [failure, setFailure] = useState<AuthFailure | null>(null)

  /** null, wenn die Anfrage gescheitert ist */
  async function run<T extends { ok: true }>(request: () => Promise<T | AuthFailure>): Promise<T | null> {
    setIsRunning(true)
    setFailure(null)
    const result = await request()
    setIsRunning(false)
    if (result.ok) return result
    setFailure(result)
    return null
  }

  return {
    run,
    isRunning,
    errorCode: failure?.code ?? null,
    errorText: failure && (failure.code ? t.auth.errors[failure.code] : t.auth.unknownError(failure.message)),
    clearError: () => setFailure(null),
  }
}
