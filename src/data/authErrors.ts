export type AuthErrorCode =
  'invalidCredentials' | 'alreadyRegistered' | 'emailNotConfirmed' | 'weakPassword' | 'samePassword' | 'tooManyAttempts' | 'offline'

const CODES_BY_SUPABASE_CODE: Record<string, AuthErrorCode> = {
  invalid_credentials: 'invalidCredentials',
  user_already_exists: 'alreadyRegistered',
  email_exists: 'alreadyRegistered',
  email_not_confirmed: 'emailNotConfirmed',
  // Greift, falls in Supabase strengere Passwortregeln eingestellt sind als in der App
  weak_password: 'weakPassword',
  same_password: 'samePassword',
  over_request_rate_limit: 'tooManyAttempts',
  over_email_send_rate_limit: 'tooManyAttempts',
}

/** null = unbekannter Fehler, dann bleibt nur die Meldung von Supabase */
export function findAuthErrorCode({ name, code }: { name: string; code?: string }): AuthErrorCode | null {
  // Diesen Fehler liefert Supabase, wenn der Server gar nicht oder nur mit einer Störung antwortet
  if (name === 'AuthRetryableFetchError') return 'offline'
  return CODES_BY_SUPABASE_CODE[code ?? ''] ?? null
}
