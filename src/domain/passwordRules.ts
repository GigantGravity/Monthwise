export interface PasswordRule {
  label: string
  isMet: (password: string) => boolean
}

export const MIN_PASSWORD_LENGTH = 8

/**
 * Entspricht der Supabase-Einstellung „Lowercase, uppercase letters and digits“ mit Mindestlänge 8.
 * Nur ASCII-Buchstaben zählen, weil Supabase genau diese Zeichen prüft.
 */
export const PASSWORD_RULES: readonly PasswordRule[] = [
  { label: `Mindestens ${MIN_PASSWORD_LENGTH} Zeichen`, isMet: (password) => password.length >= MIN_PASSWORD_LENGTH },
  { label: 'Ein Großbuchstabe (A–Z)', isMet: (password) => /[A-Z]/.test(password) },
  { label: 'Ein Kleinbuchstabe (a–z)', isMet: (password) => /[a-z]/.test(password) },
  { label: 'Eine Zahl (0–9)', isMet: (password) => /[0-9]/.test(password) },
]

export const isPasswordStrong = (password: string) => PASSWORD_RULES.every((rule) => rule.isMet(password))
