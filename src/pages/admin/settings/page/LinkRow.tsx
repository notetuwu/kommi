import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { brandOf, linkAddress, type SiteLink } from '../../../../../shared/types'
import { Button, FormError } from '../../../../ui'
import { LinkIconShape } from '../../../home/LinkButtons'
import { LinkIconPicker } from './LinkIconPicker'

interface Props {
  link: SiteLink
  at: number
  count: number
  onChange: (change: Partial<SiteLink>) => void
  onMove: (by: -1 | 1) => void
  onRemove: () => void
}

/** One link button as it is edited: its icon, its words and its address, and buttons to move or remove it. */
export function LinkRow({ link, at, count, onChange, onMove, onRemove }: Props) {
  const [picking, setPicking] = useState(false)
  const unusable = link.url.trim() !== '' && !linkAddress(link.url)

  return (
    <div className="link-row">
      <div className="link-row-main">
        <Button
          variant="secondary"
          className="link-row-icon"
          aria-label={`Icon of link ${at + 1}`}
          aria-expanded={picking}
          onClick={() => setPicking(!picking)}
        >
          <LinkIconShape icon={link.icon} />
        </Button>
        <div className="link-row-fields">
          <input
            className="input"
            value={link.label}
            onChange={(e) => onChange({ label: e.target.value })}
            maxLength={40}
            placeholder="e.g. My shop"
            aria-label={`Words on link ${at + 1}`}
          />
          <input
            className="input"
            value={link.url}
            onChange={(e) => onChange({ url: e.target.value })}
            // A link to a known site gets that site's logo, unless an icon was picked already.
            onBlur={() => !link.icon && brandOf(link.url) && onChange({ icon: brandOf(link.url) })}
            inputMode="url"
            autoCapitalize="off"
            spellCheck={false}
            placeholder="e.g. instagram.com/yourname"
            aria-label={`Address of link ${at + 1}`}
            aria-invalid={unusable}
          />
        </div>
        <div className="link-row-actions">
          <Button variant="ghost" size="icon" aria-label="Move up" disabled={at === 0} onClick={() => onMove(-1)}>
            <ArrowUp />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Move down"
            disabled={at === count - 1}
            onClick={() => onMove(1)}
          >
            <ArrowDown />
          </Button>
          <Button variant="ghost" size="icon" aria-label={`Remove link ${at + 1}`} onClick={onRemove}>
            <Trash2 />
          </Button>
        </div>
      </div>
      <FormError
        message={
          unusable
            ? 'This address cannot be used. Write a web address (like example.com/me) or an email address.'
            : null
        }
      />
      {picking && (
        <LinkIconPicker
          icon={link.icon}
          onPick={(icon) => {
            onChange({ icon })
            setPicking(false)
          }}
        />
      )}
    </div>
  )
}
