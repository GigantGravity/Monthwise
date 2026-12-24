import type { AuthError, Session } from '@supabase/supabase-js'
import { findAuthErrorCode, type AuthErrorCode } from './authErrors'
import { supabaseClient } from './supabaseClient'

export type AuthFailure = { ok: false; code: AuthErrorCode | null; message: string }
export type AuthResult = { ok: true } | AuthFailure

const toResult = (error: AuthError | null): AuthResult =>
  error ? { ok: false, code: findAuthErrorCode(error), message: error.message } : { ok: true }

/** Hierhin führen die Links aus den E-Mails */
const getAppUrl = () => new URL(import.meta.env.BASE_URL, window.location.origin).href

const readLinkParameters = () => new URLSearchParams(window.location.hash.slice(1))

/** Beim Laden gelesen, weil Supabase die Angaben nach dem Anmelden aus der Adresse entfernt */
export const isOpenedByPasswordResetLink = readLinkParameters().get('type') === 'recovery'

/** Der Link aus einer E-Mail ist abgelaufen oder wurde schon benutzt */
export const hasLinkError = () => readLinkParameters().has('error_code')

/** Damit die Meldung nach dem Neuladen nicht wiederkommt */
export function clearLinkError() {
  if (hasLinkError()) window.history.replaceState(null, '', window.location.pathname)
}

function requireClient() {
  if (!supabaseClient) throw new Error('Supabase ist nicht konfiguriert')
  return supabaseClient
}

export async function signIn(email: string, password: string): Promise<AuthResult> {
  const { error } = await requireClient().auth.signInWithPassword({ email, password })
  return toResult(error)
}

export async function signUp(email: string, password: string): Promise<{ ok: true; needsEmailConfirmation: boolean } | AuthFailure> {
  const { data, error } = await requireClient().auth.signUp({ email, password, options: { emailRedirectTo: getAppUrl() } })
  const result = toResult(error)
  return result.ok ? { ok: true, needsEmailConfirmation: !data.session } : result
}

export async function resendConfirmationEmail(email: string): Promise<AuthResult> {
  const { error } = await requireClient().auth.resend({ type: 'signup', email, options: { emailRedirectTo: getAppUrl() } })
  return toResult(error)
}

/** Verrät nicht, ob es das Konto gibt: Supabase meldet auch bei unbekannten Adressen Erfolg */
export async function requestPasswordReset(email: string): Promise<AuthResult> {
  const { error } = await requireClient().auth.resetPasswordForEmail(email, { redirectTo: getAppUrl() })
  return toResult(error)
}

/** Setzt voraus, dass man angemeldet ist, z. B. über den Link zum Zurücksetzen */
export async function changePassword(password: string): Promise<AuthResult> {
  const { error } = await requireClient().auth.updateUser({ password })
  return toResult(error)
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
