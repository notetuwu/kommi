import { useQuery } from '@tanstack/react-query'
import { Circle, CircleCheck, Rocket } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { queries } from '../../api/queries'
import { useSite } from '../../site'
import { Button } from '../../ui'

const HIDDEN_KEY = 'getting-started-hidden'

/** A short checklist for a new site. It disappears once everything is done, or when dismissed. */
export function GettingStarted() {
  const { site } = useSite()
  const { data: session } = useQuery(queries.me())
  const [hidden, setHidden] = useState(() => localStorage.getItem(HIDDEN_KEY) === '1')

  if (hidden || !session) return null

  const todos = [
    {
      done: site.types.length > 0,
      to: '/admin/settings',
      title: 'Add what you offer',
      hint: 'Your commission types and their starting prices.',
    },
    {
      done: site.works.length > 0 || site.media.length > 0 || site.gallery,
      to: '/admin/showcase',
      title: 'Show some of your work',
      hint: 'A few finished pieces for your home page.',
    },
    {
      done: !!site.settings.bio || !!site.settings.terms,
      to: '/admin/settings',
      title: 'Write your introduction and terms',
      hint: 'Who you are, and the rules for commissioning you.',
    },
    {
      done: session.emailEnabled,
      to: '/admin/settings',
      title: 'Connect email',
      hint: 'So you hear about new requests, and clients hear about progress.',
    },
    {
      done: !!site.paypalClientId || !!site.settings.paypalMe,
      to: '/admin/settings',
      title: 'Choose how clients pay',
      hint: 'A PayPal.me link, or PayPal payments right on the tracking page.',
    },
    {
      done: session.captchaEnabled,
      to: '/admin/settings',
      title: 'Switch on the spam check',
      hint: 'Keeps automated junk out of your requests.',
    },
  ]

  if (todos.every((todo) => todo.done)) return null

  const hide = () => {
    localStorage.setItem(HIDDEN_KEY, '1')
    setHidden(true)
  }

  return (
    <div className="card pad" style={{ margin: '18px 0 22px' }}>
      <div className="card-head">
        <h3>
          <Rocket /> Getting started
          <span className="muted" style={{ fontWeight: 400 }}>
            {todos.filter((todo) => todo.done).length} of {todos.length} done
          </span>
        </h3>
        <Button variant="ghost" size="sm" onClick={hide}>
          Hide
        </Button>
      </div>
      <div className="todo-list">
        {todos.map((todo) => (
          <Link key={todo.title} to={todo.to} className={`todo ${todo.done ? 'done' : ''}`}>
            {todo.done ? <CircleCheck /> : <Circle />}
            <span>
              <strong>{todo.title}</strong>
              {!todo.done && (
                <span className="muted small" style={{ display: 'block' }}>
                  {todo.hint}
                </span>
              )}
            </span>
          </Link>
        ))}
      </div>
    </div>
  )
}
