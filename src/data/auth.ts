import type { Session } from '@supabase/supabase-js'
import { supabaseClient } from './supabaseClient'

export type AuthResult = { ok: true; needsEmailConfirmation: boolean } | { ok: false; message: string }

function translateAuthError(message: string) {
  if (/invalid login/i.test(message)) return 'E-Mail oder Passwort ist falsch.'
  if (/already registered/i.test(message)) return 'Diese E-Mail ist bereits registriert. Bitte melde dich an.'
  if (/email not confirmed/i.test(message)) return 'Bitte bestätige zuerst deine E-Mail-Adresse.'
  // Greift, falls in Supabase strengere Passwortregeln eingestellt sind als in der App
  if (/password should|weak password|known to be weak/i.test(message))
    return 'Das Passwort ist zu schwach. Bitte wähle ein längeres Passwort mit Groß- und Kleinbuchstaben und Zahlen.'
  return message
}

function requireClient() {
  if (!supabaseClient) throw new Error('Supabase ist nicht konfiguriert')
  return supabaseClient
}

export async function signIn(email: string, password: string): Promise<AuthResult> {
  const { error } = await requireClient().auth.signInWithPassword({ email, password })
  return error ? { ok: false, message: translateAuthError(error.message) } : { ok: true, needsEmailConfirmation: false }
}

export async function signUp(email: string, password: string): Promise<AuthResult> {
  const { data, error } = await requireClient().auth.signUp({
    email,
    password,
    options: { emailRedirectTo: new URL(import.meta.env.BASE_URL, window.location.origin).href },
  })
  return error ? { ok: false, message: translateAuthError(error.message) } : { ok: true, needsEmailConfirmation: !data.session }
}

export async function signOut() {
  await requireClient().auth.signOut()
}

export async function getSession(): Promise<Session | null> {
  return (await requireClient().auth.getSession()).data.session
}

export function onSessionChange(callback: (session: Session | null) => void) {
  const { data } = requireClient().auth.onAuthStateChange((_event, session) => callback(session))
  return () => data.subscription.unsubscribe()
}
