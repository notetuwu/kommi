import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../../ui'

/** Two confirmations most artists want, offered as a start. */
const USUAL = [
  'I understand that sending this request does not guarantee that it will be accepted.',
  'I agree to pay as described in the terms.',
]

interface Props {
  /** The boxes as the settings keep them: one per line. */
  value: string
  onChange: (value: string) => void
}

/**
 * The boxes a client has to tick before they can write their request, one row each. An empty row is
 * allowed while typing; it is left out when the settings are saved.
 */
export function Confirmations({ value, onChange }: Props) {
  const [rows, setRows] = useState(() => value.split('\n').filter((line) => line.trim()))
  const change = (next: string[]) => {
    setRows(next)
    onChange(next.join('\n'))
  }

  return (
    <div className="field full">
      <span className="label">
        Clients confirm before requesting
        <span className="optional">Optional</span>
      </span>
      {rows.map((row, at) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: rows have no identity of their own, and their order only changes by removing one
        <div key={at} className="answer-row one">
          <input
            className="input"
            value={row}
            onChange={(e) => change(rows.map((was, index) => (index === at ? e.target.value : was)))}
            maxLength={200}
            placeholder="What the client confirms"
            aria-label={`Confirmation ${at + 1}`}
          />
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Remove confirmation ${at + 1}`}
            onClick={() => change(rows.filter((_, index) => index !== at))}
          >
            <Trash2 />
          </Button>
        </div>
      ))}
      <div className="row wrap">
        <Button variant="secondary" size="sm" onClick={() => change([...rows, ''])}>
          <Plus /> Add a box to tick
        </Button>
        {rows.length === 0 && (
          <Button variant="ghost" size="sm" onClick={() => change(USUAL)}>
            Use the usual two
          </Button>
        )}
      </div>
      <span className="hint">Each is a box the client has to tick before they can write their request.</span>
    </div>
  )
}
