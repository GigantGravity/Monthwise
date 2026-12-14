/**
 * Bewusst einfache Prüfung: genau ein @, kein Leerzeichen, Domain mit Punkt und Endung aus mindestens 2 Buchstaben.
 * Ob es die Adresse wirklich gibt, zeigt erst die Bestätigungs-Mail von Supabase.
 */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[a-z]{2,}$/i

export const isEmailValid = (email: string) => EMAIL_PATTERN.test(email.trim())
