import type { LucideIcon } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import type { Connections } from '../../../../../shared/types'
import { api } from '../../../../api'
import { Button, useToast } from '../../../../ui'

export interface FormProps {
  /** Called with the fresh state once the keys were checked and saved. */
  onSaved: (next: Connections) => void
}

interface Props {
  icon: LucideIcon
  title: string
  /** One or two sentences on what connecting this gives the artist. */
  about: string
  name: 'email' | 'paypal' | 'captcha' | 'discord'
  state: { on: boolean; locked: boolean }
  /** What is connected, in a few words, e.g. the address emails come from. */
  summary: string
  isOwner: boolean
  onChange: (next: Connections) => void
  /** The instructions and fields for connecting. */
  form: (props: FormProps) => ReactNode
}

/** One outside service: whether it is connected, and the way to connect or disconnect it. */
export function ConnectionCard({ icon: Icon, title, about, name, state, summary, isOwner, onChange, form }: Props) {
  const toast = useToast()
  const [open, setOpen] = useState(false)

  const disconnect = async () => {
    if (!window.confirm(`Disconnect ${title.toLowerCase()}? The saved keys are deleted.`)) return
    try {
      onChange(await api.disconnect(name))
      toast('Disconnected')
    } catch (err) {
      toast((err as Error).message, 'error')
    }
  }

  return (
    <div className="card pad">
      <div className="card-head">
        <h3>
          <Icon /> {title}
        </h3>
        <span className={`badge ${state.on ? 'p-paid' : 'p-none'}`}>{state.on ? 'Connected' : 'Not connected'}</span>
      </div>
      <div className="row between wrap">
        <p className="muted small" style={{ maxWidth: '34rem' }}>
          {state.on && summary ? <strong style={{ display: 'block', color: 'var(--ink)' }}>{summary}</strong> : null}
          {about}
          {state.locked && " This one is set in the server's .env file, so it is changed there."}
          {!isOwner && !state.locked && ' Only the owner account can change it.'}
        </p>
        {isOwner && !state.locked && !open && (
          <div className="row">
            {state.on && (
              <Button variant="ghost" size="sm" onClick={() => void disconnect()}>
                Disconnect
              </Button>
            )}
            <Button variant={state.on ? 'secondary' : 'primary'} size="sm" onClick={() => setOpen(true)}>
              {state.on ? 'Change' : 'Set up'}
            </Button>
          </div>
        )}
      </div>
      {open && (
        <div className="connect-form stack">
          {form({
            onSaved: (next) => {
              onChange(next)
              setOpen(false)
            },
          })}
          <div>
            <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
              Cancel
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

/** Numbered instructions for getting a key from another website. */
export function Steps({ children }: { children: ReactNode }) {
  return <ol className="guide-steps">{children}</ol>
}

/** A link to another website, opened in a new tab. */
export function Out({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  )
}
