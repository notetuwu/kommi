import { BellRing } from 'lucide-react'
import { useState } from 'react'
import type { CommissionType } from '../../../shared/types'
import { t } from '../../i18n'
import { useSite } from '../../site'
import { Button, Modal } from '../../ui'
import { JoinForm } from './JoinForm'

/** A full type's way onto its waitlist: a button, and a small window asking for an email address. */
export function TypeWaitlist({ type }: { type: Pick<CommissionType, 'id' | 'name'> }) {
  const { site } = useSite()
  const [open, setOpen] = useState(false)
  const { waitlistMode, turnHours: hours } = site.settings
  const queue = waitlistMode === 'queue'
  if (!site.waitlist) return null

  return (
    <>
      <Button
        variant="secondary"
        size="sm"
        onClick={(e) => {
          // On the request form it sits inside the type's box; on the home page beside the price.
          e.preventDefault()
          e.stopPropagation()
          setOpen(true)
        }}
      >
        <BellRing /> {t('home.waitlist.typeButton')}
      </Button>

      {open && (
        <Modal title={t('home.waitlist.typeTitle', { type: type.name })} onClose={() => setOpen(false)}>
          <JoinForm
            typeId={type.id}
            joined={(place) =>
              queue
                ? t('home.waitlist.typeDoneQueue', { place, type: type.name, hours })
                : t('home.waitlist.typeDone', { type: type.name })
            }
          >
            <p className="muted small" style={{ margin: 0 }}>
              {queue ? t('home.waitlist.typeTextQueue', { hours }) : t('home.waitlist.typeText', { type: type.name })}
            </p>
          </JoinForm>
        </Modal>
      )}
    </>
  )
}
