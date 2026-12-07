import { useQuery } from '@tanstack/react-query'
import { Pencil, Plus, Sparkles, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { Addon } from '../../../../../shared/types'
import { api } from '../../../../api'
import { queries } from '../../../../api/queries'
import { useSave } from '../../../../api/save'
import { addonLabel } from '../../../../lib'
import { useSite } from '../../../../site'
import { ask, Button, Loader, Switch } from '../../../../ui'
import type { Toggle } from '../Cards'
import { AddonEditor } from './AddonEditor'

/** Priced extras for the request form: an extra character, a background, commercial use. */
export function AddonsCard({ lateExtras, toggle }: { lateExtras: boolean; toggle: Toggle }) {
  const { site } = useSite()
  const { data: addons } = useQuery(queries.addons())
  const removeAddon = useSave({
    save: api.deleteAddon,
    stores: queries.addons(),
    refreshes: [queries.site()],
    done: 'Extra deleted',
  })

  const { data: types = [] } = useQuery(queries.types())
  /** "Bust, Full body", or nothing when it is for every type. */
  const onlyFor = (addon: Addon) =>
    addon.types.length
      ? types
          .filter((type) => addon.types.includes(type.id))
          .map((type) => type.name)
          .join(', ') || 'a deleted type'
      : ''

  // An extra for one type alone is on that type's page; here are the ones several types share.
  const shared = (addons ?? []).filter((addon) => addon.types.length !== 1)
  const own = (addons?.length ?? 0) - shared.length

  const [editing, setEditing] = useState<Addon | 'new' | null>(null)

  const remove = async (addon: Addon) => {
    if (await ask(`Delete "${addon.name}"? Commissions that already include it keep it.`)) removeAddon.mutate(addon.id)
  }

  return (
    <>
      <div className="card pad">
        <div className="card-head">
          <h3>
            <Sparkles /> Shared extras
          </h3>
          <Button variant="secondary" size="sm" onClick={() => setEditing('new')}>
            <Plus />
            Add extra
          </Button>
        </div>
        {!addons && <Loader />}
        {addons?.length === 0 && (
          <p className="muted small">
            Things clients can add for a set price, such as an extra character, a background or commercial use. The
            request form adds them up and shows an estimate.
          </p>
        )}
        {own > 0 && (
          <p className="muted small" style={{ marginBottom: 6 }}>
            {own} more {own === 1 ? 'belongs' : 'belong'} to a single type. Open that type to see{' '}
            {own === 1 ? 'it' : 'them'}.
          </p>
        )}
        {shared.map((addon) => (
          <div key={addon.id} className="line-item">
            <div className="grow">
              <strong>{addon.name}</strong>
              {!addon.active && (
                <span className="chip" style={{ marginLeft: 8 }}>
                  Hidden
                </span>
              )}
              <div className="muted small clamp1">
                {onlyFor(addon) && `Only for ${onlyFor(addon)} · `}
                {addon.description || (addon.multiple ? 'Can be added more than once' : 'No description')}
              </div>
            </div>
            <span className="tnum small" style={{ whiteSpace: 'nowrap' }}>
              <strong>{addonLabel(addon, site.settings.currency) || 'Free'}</strong>
            </span>
            <Button
              variant="ghost"
              size="icon"
              style={{ opacity: 1 }}
              aria-label={`Edit ${addon.name}`}
              onClick={() => setEditing(addon)}
            >
              <Pencil />
            </Button>
            <Button variant="ghost" size="icon" aria-label={`Delete ${addon.name}`} onClick={() => remove(addon)}>
              <Trash2 />
            </Button>
          </div>
        ))}
        <hr className="divider" />
        <Switch
          checked={lateExtras}
          onChange={(v) =>
            toggle('lateExtras', v, v ? 'Clients can ask for extras later' : 'Extras only with the request')
          }
          title="Clients can ask for extras later"
          description="On their tracking page, while you are working. You accept or decline each one, and the price only changes when you accept. You can always add extras yourself."
        />
      </div>
      {editing && (
        <AddonEditor
          addon={editing === 'new' ? null : editing}
          currency={site.settings.currency}
          onClose={() => setEditing(null)}
          onSaved={() => setEditing(null)}
        />
      )}
    </>
  )
}
