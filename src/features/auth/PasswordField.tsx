import { isPasswordStrong } from '../../domain/passwordRules'
import { useI18n } from '../../i18n/useI18n'
import { FieldError } from '../../ui/FieldError'
import { PasswordInput } from '../../ui/PasswordInput'
import { PASSWORD_REQUIREMENTS_ID, PasswordRequirements } from './PasswordRequirements'

export const PASSWORD_FIELD_ID = 'auth-password'
const ERROR_ID = 'auth-password-error'

/** Beim Anmelden zählt nur, dass etwas dasteht: Ältere Konten können schwächere Passwörter haben */
export const isPasswordAccepted = (password: string, isNew: boolean) => (isNew ? isPasswordStrong(password) : password.length > 0)

interface PasswordFieldProps {
  label: string
  value: string
  onChange: (password: string) => void
  /** Neues Passwort: mit Anforderungen. Sonst das vorhandene zum Anmelden. */
  isNew: boolean
  isSubmitted: boolean
}

export function PasswordField({ label, value, onChange, isNew, isSubmitted }: PasswordFieldProps) {
  const { t } = useI18n()
  const hasError = isSubmitted && !isPasswordAccepted(value, isNew)
  const descriptionIds = [hasError && ERROR_ID, isNew && PASSWORD_REQUIREMENTS_ID].filter(Boolean).join(' ')
  return (
    <div>
      <label htmlFor={PASSWORD_FIELD_ID} className="text-muted mb-1 block text-sm font-medium">
        {label}
      </label>
      <PasswordInput
        id={PASSWORD_FIELD_ID}
        autoComplete={isNew ? 'new-password' : 'current-password'}
        aria-invalid={hasError}
        aria-describedby={descriptionIds || undefined}
        required
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {hasError && <FieldError id={ERROR_ID}>{isNew ? t.auth.passwordTooWeak : t.auth.enterPassword}</FieldError>}
      {isNew && <PasswordRequirements password={value} />}
    </div>
  )
}
