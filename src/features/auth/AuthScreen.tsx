import { useState, type FormEvent } from 'react'
import { signIn, signUp } from '../../data/auth'
import { isEmailValid } from '../../domain/emailAddress'
import { isPasswordStrong } from '../../domain/passwordRules'
import { PasswordInput } from '../../ui/PasswordInput'
import { SegmentedControl } from '../../ui/SegmentedControl'
import { PasswordRequirements } from './PasswordRequirements'

type AuthMode = 'signIn' | 'signUp'
type Feedback = { isSuccess: boolean; text: string }

const MODE_OPTIONS = [
  { value: 'signIn' as const, label: 'Anmelden' },
  { value: 'signUp' as const, label: 'Registrieren' },
]

export function AuthScreen({ onUseWithoutAccount }: { onUseWithoutAccount: () => void }) {
  const [mode, setMode] = useState<AuthMode>('signIn')
  const [email, setEmail] = useState('')
  const [isEmailTouched, setIsEmailTouched] = useState(false)
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [feedback, setFeedback] = useState<Feedback | null>(null)

  const isSignUp = mode === 'signUp'

  const isEmailErrorShown = isEmailTouched && !isEmailValid(email)

  function findInputProblem() {
    if (!isEmailValid(email)) return 'Bitte gib eine gültige E-Mail-Adresse ein, z. B. name@example.com.'
    if (!password) return 'Bitte gib dein Passwort ein.'
    if (!isSignUp) return null
    if (!isPasswordStrong(password)) return 'Dein Passwort erfüllt noch nicht alle Anforderungen.'
    if (password !== passwordConfirmation) return 'Die Passwörter stimmen nicht überein.'
    return null
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setIsEmailTouched(true)
    const inputProblem = findInputProblem()
    if (inputProblem) return setFeedback({ isSuccess: false, text: inputProblem })
    setIsSubmitting(true)
    setFeedback(null)
    const trimmedEmail = email.trim()
    const result = isSignUp ? await signUp(trimmedEmail, password) : await signIn(trimmedEmail, password)
    setIsSubmitting(false)
    if (!result.ok) return setFeedback({ isSuccess: false, text: result.message })
    if (result.needsEmailConfirmation) {
      setFeedback({
        isSuccess: true,
        text: 'Fast geschafft! Bestätige deine E-Mail über den Link, den wir dir geschickt haben, und melde dich dann an.',
      })
      setMode('signIn')
      setPasswordConfirmation('')
    }
  }

  return (
    <div className="safe-top mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-6 pb-10">
      <div className="mb-10 text-center">
        <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="mx-auto mb-4 h-16 w-16" />
        <h1 className="text-3xl font-bold tracking-tight">Monthwise</h1>
        <p className="mt-2 text-slate-500">Deine Ausgaben jeden Monat im Blick.</p>
      </div>

      <div className="mb-6">
        <SegmentedControl
          options={MODE_OPTIONS}
          value={mode}
          onChange={(nextMode) => {
            setMode(nextMode)
            setFeedback(null)
          }}
        />
      </div>

      {/* Eigene Prüfung statt der Browser-Blasen: einheitlich auf Deutsch und streng bei der E-Mail-Endung */}
      <form onSubmit={handleSubmit} noValidate className="space-y-3">
        <input
          className="field aria-invalid:ring-2 aria-invalid:ring-rose-500"
          type="email"
          autoComplete="email"
          placeholder="E-Mail"
          aria-label="E-Mail"
          aria-invalid={isEmailErrorShown}
          aria-describedby={isEmailErrorShown ? 'email-error' : undefined}
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          onBlur={() => setIsEmailTouched(email.length > 0)}
        />
        {isEmailErrorShown && (
          <p id="email-error" className="px-1 text-sm text-rose-600 dark:text-rose-400">
            Das ist keine gültige E-Mail-Adresse.
          </p>
        )}
        <PasswordInput
          autoComplete={isSignUp ? 'new-password' : 'current-password'}
          placeholder="Passwort"
          aria-label="Passwort"
          aria-describedby={isSignUp ? 'password-requirements' : undefined}
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        {isSignUp && (
          <>
            <PasswordInput
              autoComplete="new-password"
              placeholder="Passwort wiederholen"
              aria-label="Passwort wiederholen"
              required
              value={passwordConfirmation}
              onChange={(event) => setPasswordConfirmation(event.target.value)}
            />
            <PasswordRequirements password={password} passwordConfirmation={passwordConfirmation} />
          </>
        )}
        <button className="btn-primary w-full" disabled={isSubmitting}>
          {isSubmitting ? '…' : isSignUp ? 'Konto erstellen' : 'Anmelden'}
        </button>
      </form>

      <div className="mt-6 text-center">
        <button onClick={onUseWithoutAccount} className="text-sm font-medium text-indigo-600 dark:text-indigo-400">
          Ohne Konto nutzen
        </button>
        <p className="mt-1 text-xs text-slate-400">Daten bleiben nur auf diesem Gerät. Du kannst dich später jederzeit anmelden.</p>
      </div>

      {feedback && (
        <p
          role="status"
          className={`mt-4 rounded-2xl p-3 text-sm ${
            feedback.isSuccess
              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400'
              : 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400'
          }`}
        >
          {feedback.text}
        </p>
      )}
      {isSignUp && (
        <p className="mt-6 text-center text-xs text-slate-400">
          Gespeichert werden nur deine E-Mail-Adresse und deine eigenen Einträge. Kein Tracking, keine Weitergabe. Du kannst dein Konto
          jederzeit löschen.
        </p>
      )}
    </div>
  )
}
