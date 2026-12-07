import { useQuery } from '@tanstack/react-query'
import { Pencil, Plus, Tags, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { CommissionType } from '../../../../shared/types'
import { api } from '../../../api'
import { queries } from '../../../api/queries'
import { useSave } from '../../../api/save'
import { money } from '../../../lib'
import { useSite } from '../../../site'
import { Button, Loader } from '../../../ui'
import { TypeEditor } from './TypeEditor'

/** The kinds of commission on offer, each with a starting price. */
export function TypesCard() {
  const { site } = useSite()
  const { data: types } = useQuery(queries.types())
  const remove = useSave({
    save: api.deleteType,
    stores: queries.types(),
    refreshes: [queries.site()],
    done: 'Type deleted',
  })
  const [editing, setEditing] = useState<CommissionType | 'new' | null>(null)

  const removeType = (type: CommissionType) => {
    if (window.confirm(`Delete "${type.name}"? Existing commissions keep their type.`)) remove.mutate(type.id)
  }

  return (
    <>
      <div className="card pad">
        <div className="card-head">
          <h3>
            <Tags /> Commission types
          </h3>
          <Button variant="secondary" size="sm" onClick={() => setEditing('new')}>
            <Plus />
            Add type
          </Button>
        </div>
        {!types ? (
          <Loader />
        ) : types.length === 0 ? (
          <p className="muted small">No types yet. Add what you offer and a starting price.</p>
        ) : (
          types.map((type) => (
            <div key={type.id} className="line-item">
              <div className="grow">
                <strong>{type.name}</strong>
                {!type.active && (
                  <span className="chip" style={{ marginLeft: 8 }}>
                    Hidden
                  </span>
                )}
                <div className="muted small clamp1">{type.description || 'No description'}</div>
              </div>
              {type.slots !== null && (
                <span className={`chip ${type.slotsLeft === 0 ? 'warn' : ''}`} title="Free slots of this type">
                  {type.slotsLeft} of {type.slots} free
                </span>
              )}
              <span className="tnum small" style={{ whiteSpace: 'nowrap' }}>
                {type.onRequest ? (
                  <strong>Price on request</strong>
                ) : (
                  <>
                    from <strong>{money(type.price, site.settings.currency)}</strong>
                  </>
                )}
              </span>
              <Button
                variant="ghost"
                size="icon"
                style={{ opacity: 1 }}
                aria-label={`Edit ${type.name}`}
                onClick={() => setEditing(type)}
              >
                <Pencil />
              </Button>
              <Button variant="ghost" size="icon" aria-label={`Delete ${type.name}`} onClick={() => removeType(type)}>
                <Trash2 />
              </Button>
            </div>
          ))
        )}
      </div>
      {editing && (
        <TypeEditor
          type={editing === 'new' ? null : editing}
          currency={site.settings.currency}
          onClose={() => setEditing(null)}
          onSaved={() => setEditing(null)}
        />
      )}
    </>
  )
}
