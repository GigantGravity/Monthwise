import { useState, type FormEvent } from 'react'
import { signIn, signUp } from '../../data/auth'
import { isPasswordStrong, MIN_PASSWORD_LENGTH } from '../../domain/passwordRules'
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
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [feedback, setFeedback] = useState<Feedback | null>(null)

  const isSignUp = mode === 'signUp'

  function findSignUpProblem() {
    if (!isPasswordStrong(password)) return 'Dein Passwort erfüllt noch nicht alle Anforderungen.'
    if (password !== passwordConfirmation) return 'Die Passwörter stimmen nicht überein.'
    return null
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const signUpProblem = isSignUp ? findSignUpProblem() : null
    if (signUpProblem) return setFeedback({ isSuccess: false, text: signUpProblem })
    setIsSubmitting(true)
    setFeedback(null)
    const result = isSignUp ? await signUp(email, password) : await signIn(email, password)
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

      <form onSubmit={handleSubmit} className="space-y-3">
        <input
          className="field"
          type="email"
          autoComplete="email"
          placeholder="E-Mail"
          aria-label="E-Mail"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <input
          className="field"
          type="password"
          autoComplete={isSignUp ? 'new-password' : 'current-password'}
          placeholder="Passwort"
          aria-label="Passwort"
          aria-describedby={isSignUp ? 'password-requirements' : undefined}
          minLength={isSignUp ? MIN_PASSWORD_LENGTH : undefined}
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        {isSignUp && (
          <>
            <input
              className="field"
              type="password"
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
