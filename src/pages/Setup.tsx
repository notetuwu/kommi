import { useState } from 'react'
import { api } from '../api'
import { useSave } from '../api/save'
import { useSite } from '../site'
import { AccountStep, type AccountValues } from './setup/AccountStep'
import { CodeStep } from './setup/CodeStep'
import { PageStep, type PageValues } from './setup/PageStep'

type Step = 'code' | 'account' | 'page'

/** The first thing a new site shows: whoever holds the setup code creates the owner account. Each step is its own form. */
export default function Setup() {
  const { site } = useSite()
  const { currency, accent } = site.settings
  const [step, setStep] = useState<Step>('code')
  const [code, setCode] = useState('')
  const [account, setAccount] = useState<AccountValues>({ username: '', password: '', repeat: '' })
  const [page, setPage] = useState<PageValues>({ artistName: '', tagline: '', currency, accent, kind: '' })
  const finish = useSave({
    showsOwnError: true,
    save: (values: PageValues) =>
      api.setup({ code, username: account.username, password: account.password, ...values }),
    // A full page load, so everything starts fresh with the new owner logged in.
    onSaved: () => window.location.assign('/admin'),
  })

  return (
    <div className="login-wrap">
      {step === 'code' && (
        <CodeStep
          onDone={(accepted) => {
            setCode(accepted)
            setStep('account')
          }}
        />
      )}
      {step === 'account' && (
        <AccountStep
          values={account}
          onDone={(values) => {
            setAccount(values)
            setStep('page')
          }}
        />
      )}
      {step === 'page' && (
        <PageStep
          values={page}
          saving={finish.isPending || finish.isSuccess}
          error={finish.error}
          onBack={(values) => {
            setPage(values)
            finish.reset()
            setStep('account')
          }}
          onDone={(values) => finish.mutate(values)}
        />
      )}
    </div>
  )
}
