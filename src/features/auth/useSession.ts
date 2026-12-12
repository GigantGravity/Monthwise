import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { getSession, onSessionChange } from '../../data/auth'
import { isCloudSyncEnabled } from '../../data/supabaseClient'

/** undefined = wird noch geladen, null = nicht angemeldet (oder Sync nicht konfiguriert) */
export function useSession(): Session | null | undefined {
  const [session, setSession] = useState<Session | null | undefined>(isCloudSyncEnabled ? undefined : null)

  useEffect(() => {
    if (!isCloudSyncEnabled) return
    void getSession().then(setSession)
    return onSessionChange(setSession)
  }, [])

  return session
}
