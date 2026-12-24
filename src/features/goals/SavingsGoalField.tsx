import { useId, type InputHTMLAttributes } from 'react'
import { FieldError } from '../../ui/FieldError'

interface SavingsGoalFieldProps extends Pick<InputHTMLAttributes<HTMLInputElement>, 'type' | 'inputMode' | 'placeholder' | 'maxLength'> {
  label: string
  value: string
  onChange: (value: string) => void
  hint?: string
  error?: string
}

/** Eingabefeld mit Beschriftung, Hinweis und Fehlermeldung */
export function SavingsGoalField({ label, value, onChange, hint, error, ...inputProps }: SavingsGoalFieldProps) {
  const id = useId()
  const [hintId, errorId] = [`${id}-hint`, `${id}-error`]
  return (
    <div>
      <label className="block">
        <span className="text-muted mb-1 block text-sm font-medium">{label}</span>
        <input
          {...inputProps}
          className="field"
          aria-invalid={!!error}
          aria-describedby={error ? errorId : hint && hintId}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </label>
      {error && <FieldError id={errorId}>{error}</FieldError>}
      {hint && (
        <p id={hintId} className="text-muted mt-1 text-sm text-pretty">
          {hint}
        </p>
      )}
    </div>
  )
}
