import { useState } from 'react'
import { isEmailValid } from '../../domain/emailAddress'
import { useI18n } from '../../i18n/useI18n'
import { FieldError } from '../../ui/FieldError'

export const EMAIL_FIELD_ID = 'auth-email'
const ERROR_ID = 'auth-email-error'

interface EmailFieldProps {
  value: string
  onChange: (email: string) => void
  /** Nach dem ersten Absenden zählt auch ein leeres Feld als Fehler */
  isSubmitted: boolean
}

export function EmailField({ value, onChange, isSubmitted }: EmailFieldProps) {
  const { t } = useI18n()
  const [isTouched, setIsTouched] = useState(false)
  const hasError = !isEmailValid(value) && (isSubmitted || (isTouched && value.length > 0))
  return (
    <div>
      <label htmlFor={EMAIL_FIELD_ID} className="text-muted mb-1 block text-sm font-medium">
        {t.auth.email}
      </label>
      <input
        id={EMAIL_FIELD_ID}
        className="field aria-invalid:ring-2 aria-invalid:ring-rose-500"
        type="email"
        autoComplete="email"
        aria-invalid={hasError}
        aria-describedby={hasError ? ERROR_ID : undefined}
        required
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onBlur={() => setIsTouched(true)}
      />
      {hasError && <FieldError id={ERROR_ID}>{t.auth.invalidEmail}</FieldError>}
    </div>
  )
}
