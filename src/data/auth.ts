import type { Session } from '@supabase/supabase-js'
import { supabaseClient } from './supabaseClient'

export type AuthErrorCode = 'invalidCredentials' | 'alreadyRegistered' | 'emailNotConfirmed' | 'weakPassword'
/** Ohne `code` ist der Fehler unbekannt, dann bleibt nur die Meldung von Supabase */
export type AuthResult = { ok: true; needsEmailConfirmation: boolean } | { ok: false; code: AuthErrorCode | null; message: string }

function findErrorCode(message: string): AuthErrorCode | null {
  if (/invalid login/i.test(message)) return 'invalidCredentials'
  if (/already registered/i.test(message)) return 'alreadyRegistered'
  if (/email not confirmed/i.test(message)) return 'emailNotConfirmed'
  // Greift, falls in Supabase strengere Passwortregeln eingestellt sind als in der App
  if (/password should|weak password|known to be weak/i.test(message)) return 'weakPassword'
  return null
}

const toFailure = ({ message }: { message: string }): AuthResult => ({ ok: false, code: findErrorCode(message), message })

function requireClient() {
  if (!supabaseClient) throw new Error('Supabase ist nicht konfiguriert')
  return supabaseClient
}

export async function signIn(email: string, password: string): Promise<AuthResult> {
  const { error } = await requireClient().auth.signInWithPassword({ email, password })
  return error ? toFailure(error) : { ok: true, needsEmailConfirmation: false }
}

export async function signUp(email: string, password: string): Promise<AuthResult> {
  const { data, error } = await requireClient().auth.signUp({
    email,
    password,
    options: { emailRedirectTo: new URL(import.meta.env.BASE_URL, window.location.origin).href },
  })
  return error ? toFailure(error) : { ok: true, needsEmailConfirmation: !data.session }
}

/** Nur auf diesem Gerät: Das klappt auch ohne Verbindung, und andere Geräte bleiben angemeldet */
export async function signOut() {
  await requireClient().auth.signOut({ scope: 'local' })
}

export async function getSession(): Promise<Session | null> {
  return (await requireClient().auth.getSession()).data.session
}

export function onSessionChange(callback: (session: Session | null) => void) {
  const { data } = requireClient().auth.onAuthStateChange((_event, session) => callback(session))
  return () => data.subscription.unsubscribe()
}
