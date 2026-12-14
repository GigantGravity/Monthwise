import { PASSWORD_RULES } from '../../domain/passwordRules'

interface PasswordRequirementsProps {
  password: string
  passwordConfirmation: string
}

/** Zeigt beim Tippen, welche Passwort-Anforderungen schon erfüllt sind */
export function PasswordRequirements({ password, passwordConfirmation }: PasswordRequirementsProps) {
  const requirements = [
    ...PASSWORD_RULES.map((rule) => ({ label: rule.label, isMet: rule.isMet(password) })),
    { label: 'Beide Passwörter stimmen überein', isMet: password.length > 0 && password === passwordConfirmation },
  ]

  return (
    <ul id="password-requirements" aria-label="Passwort-Anforderungen" className="space-y-1 px-1 text-sm">
      {requirements.map(({ label, isMet }) => (
        <li
          key={label}
          className={`flex items-center gap-2 ${isMet ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'}`}
        >
          <span aria-hidden="true" className="w-4 text-center">
            {isMet ? '✓' : '○'}
          </span>
          {label}
          <span className="sr-only">{isMet ? '(erfüllt)' : '(fehlt noch)'}</span>
        </li>
      ))}
    </ul>
  )
}
