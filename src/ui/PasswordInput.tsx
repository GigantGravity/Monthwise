import { useState, type InputHTMLAttributes } from 'react'
import { useI18n } from '../i18n/useI18n'

type PasswordInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'className'>

const EYE_PATH = 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z'
const EYE_OFF_PATH =
  'M3 3l18 18M10.6 5.1A9.8 9.8 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.1 3.9M6.6 6.6A17 17 0 0 0 2 12s3.6 7 10 7a9.6 9.6 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2'

/** Passwortfeld mit Augen-Symbol: durchgestrichen, solange das Passwort verborgen ist */
export function PasswordInput(props: PasswordInputProps) {
  const { t } = useI18n()
  const [isVisible, setIsVisible] = useState(false)

  return (
    <div className="relative">
      <input
        {...props}
        type={isVisible ? 'text' : 'password'}
        // Sichtbar ist es ein normales Textfeld: die Tastatur würde sonst groß beginnen und das Passwort „korrigieren“
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        className="field pr-12 aria-invalid:ring-2 aria-invalid:ring-rose-500"
      />
      <button
        type="button"
        onClick={() => setIsVisible((wasVisible) => !wasVisible)}
        aria-label={isVisible ? t.auth.hidePassword : t.auth.showPassword}
        aria-pressed={isVisible}
        className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-2xl text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
      >
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d={isVisible ? EYE_PATH : EYE_OFF_PATH} />
        </svg>
      </button>
    </div>
  )
}
