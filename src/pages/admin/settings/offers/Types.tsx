import { useQuery } from '@tanstack/react-query'
import { Pencil, Plus, Tags, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { addonFits, type CommissionType, processName, processOf, questionsFor } from '../../../../../shared/types'
import { api } from '../../../../api'
import { queries } from '../../../../api/queries'
import { useSave } from '../../../../api/save'
import { money } from '../../../../lib'
import { useSite } from '../../../../site'
import { ask, Button, Loader } from '../../../../ui'
import { TypeEditor } from './TypeEditor'

/** The kinds of commission on offer, each with a starting price. */
export function TypesCard({ onOpen }: { onOpen: (typeId: number) => void }) {
  const { site } = useSite()
  const { data: types } = useQuery(queries.types())
  const remove = useSave({
    save: api.deleteType,
    stores: queries.types(),
    refreshes: [queries.site()],
    done: 'Type deleted',
  })

  const [adding, setAdding] = useState(false)

  /** What goes with a type, in a few words; its page has the rest. */
  const uses = (type: CommissionType): string => {
    const { questions, processes } = site.settings
    const count = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`
    const stages = processOf(processes, type.id)

    return [
      count(type.examples.length, 'example'),
      count(questionsFor(questions, type.id).length, 'question'),
      count(site.addons.filter((addon) => addonFits(addon, type.id)).length, 'extra'),
      `${processName(stages, processes.indexOf(stages))} stages`,
    ].join(' · ')
  }

  const removeType = async (type: CommissionType) => {
    if (await ask(`Delete "${type.name}"? Existing commissions keep their type.`)) remove.mutate(type.id)
  }

  return (
    <>
      <div className="card pad">
        <div className="card-head">
          <h3>
            <Tags /> Commission types
          </h3>
          <Button variant="secondary" size="sm" onClick={() => setAdding(true)}>
            <Plus />
            Add type
          </Button>
        </div>
        {types && types.length > 0 && (
          <p className="muted small" style={{ marginBottom: 6 }}>
            Open a type for its examples, questions, extras and stages.
          </p>
        )}
        {!types && <Loader />}
        {types?.length === 0 && <p className="muted small">No types yet. Add what you offer and a starting price.</p>}
        {types?.map((type) => (
          // biome-ignore lint/a11y/noStaticElementInteractions: the whole row opens the type for the mouse; its name is the button for the keyboard
          // biome-ignore lint/a11y/useKeyWithClickEvents: see above
          <div key={type.id} className="line-item opens" onClick={() => onOpen(type.id)}>
            <div className="grow">
              <button type="button" className="text-link plain">
                {type.name}
              </button>
              {!type.active && (
                <span className="chip" style={{ marginLeft: 8 }}>
                  Hidden
                </span>
              )}
              <div className="muted small clamp1">{type.description || 'No description'}</div>
              <div className="muted small">{uses(type)}</div>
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
            <Button variant="ghost" size="icon" style={{ opacity: 1 }} aria-label={`Open ${type.name}`}>
              <Pencil />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Delete ${type.name}`}
              onClick={(e) => {
                e.stopPropagation()
                void removeType(type)
              }}
            >
              <Trash2 />
            </Button>
          </div>
        ))}
      </div>
      {adding && (
        <TypeEditor
          type={null}
          currency={site.settings.currency}
          onClose={() => setAdding(false)}
          onSaved={(all) => {
            setAdding(false)
            // The new type is the one with the highest id: open it, to fill in the rest.
            onOpen(Math.max(...all.map((one) => one.id)))
          }}
        />
      )}
    </>
  )
}
