import { useEffect, useState } from 'react'
import { clearLinkError, hasLinkError } from '../../data/auth'
import { useI18n } from '../../i18n/useI18n'
import { AuthLayout } from './AuthLayout'
import { AuthNotice } from './AuthNotice'
import { CredentialsForm } from './CredentialsForm'
import { EmailSentCard, type EmailPurpose } from './EmailSentCard'
import { ForgotPasswordForm } from './ForgotPasswordForm'

type AuthStep = 'credentials' | 'forgotPassword' | 'emailSent'

export function AuthScreen({ onUseWithoutAccount }: { onUseWithoutAccount: () => void }) {
  const { t } = useI18n()
  const [step, setStep] = useState<AuthStep>('credentials')
  const [emailPurpose, setEmailPurpose] = useState<EmailPurpose>('confirmation')
  // Hier statt in den Formularen, damit man die Adresse nur einmal eintippt
  const [email, setEmail] = useState('')
  const [isLinkExpired, setIsLinkExpired] = useState(hasLinkError)
  useEffect(clearLinkError, [])

  function changeStep(nextStep: AuthStep) {
    setIsLinkExpired(false)
    setStep(nextStep)
  }

  function showEmailSent(purpose: EmailPurpose) {
    setEmailPurpose(purpose)
    changeStep('emailSent')
  }

  const emailProps = { email, onEmailChange: setEmail }
  const isStart = step === 'credentials'

  return (
    <AuthLayout hasBenefits={isStart}>
      {isLinkExpired && <AuthNotice tone="info">{t.auth.linkExpired}</AuthNotice>}
      {isStart && (
        <CredentialsForm
          {...emailProps}
          onForgotPassword={() => changeStep('forgotPassword')}
          onConfirmationSent={() => showEmailSent('confirmation')}
        />
      )}
      {step === 'forgotPassword' && (
        <ForgotPasswordForm {...emailProps} onSent={() => showEmailSent('passwordReset')} onBack={() => changeStep('credentials')} />
      )}
      {step === 'emailSent' && <EmailSentCard email={email.trim()} purpose={emailPurpose} onBack={() => changeStep('credentials')} />}
      {isStart && (
        <div className="space-y-2 text-center">
          <button
            onClick={onUseWithoutAccount}
            className="btn w-full bg-white text-slate-800 ring-1 ring-black/10 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-100 dark:ring-white/15 dark:hover:bg-slate-800"
          >
            {t.auth.useWithoutAccount}
          </button>
          <p className="text-muted px-2 text-sm text-balance">{t.auth.withoutAccountHint}</p>
        </div>
      )}
    </AuthLayout>
  )
}
