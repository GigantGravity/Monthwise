export type PasswordRuleId = 'length' | 'uppercase' | 'lowercase' | 'digit'

export interface PasswordRule {
  id: PasswordRuleId
  isMet: (password: string) => boolean
}

export const MIN_PASSWORD_LENGTH = 8

/**
 * Entspricht der Supabase-Einstellung „Lowercase, uppercase letters and digits“ mit Mindestlänge 8.
 * Nur ASCII-Buchstaben zählen, weil Supabase genau diese Zeichen prüft.
 */
export const PASSWORD_RULES: readonly PasswordRule[] = [
  { id: 'length', isMet: (password) => password.length >= MIN_PASSWORD_LENGTH },
  { id: 'uppercase', isMet: (password) => /[A-Z]/.test(password) },
  { id: 'lowercase', isMet: (password) => /[a-z]/.test(password) },
  { id: 'digit', isMet: (password) => /[0-9]/.test(password) },
]

export const isPasswordStrong = (password: string) => PASSWORD_RULES.every((rule) => rule.isMet(password))
