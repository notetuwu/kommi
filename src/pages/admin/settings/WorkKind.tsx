import { Shapes } from 'lucide-react'
import { useState } from 'react'
import { type SiteSettings, workKind } from '../../../../shared/types'
import { api } from '../../../api'
import { queries } from '../../../api/queries'
import { useSave } from '../../../api/save'
import { Button } from '../../../ui'
import { KindPicker } from '../../setup/KindPicker'

/** Starting again from a kind of work: its questions, stage names, heading and example types. */
export function WorkKindCard({ onApplied }: { onApplied: (settings: SiteSettings) => void }) {
  const [picked, setPicked] = useState('')
  const [open, setOpen] = useState(false)
  const apply = useSave({
    save: api.applyWorkKind,
    refreshes: [queries.types()],
    done: (_answer, key) => `Set up for ${workKind(key)?.name ?? 'it'}`,
    onSaved: (answer) => {
      onApplied(answer)
      setPicked('')
      setOpen(false)
    },
  })

  return (
    <div className="card pad stack">
      <div className="card-head" style={{ marginBottom: 0 }}>
        <h3>
          <Shapes /> Start from a kind of work
        </h3>
        {!open && (
          <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
            Show
          </Button>
        )}
      </div>
      <p className="muted small">
        Example commission types, questions for the request form, names for the stages and a heading for your home page,
        for illustration, VTuber art, voice acting, music, writing, crafts or 3D.
      </p>
      {open && (
        <>
          <KindPicker value={picked} onPick={setPicked} />
          <p className="muted small">
            This replaces your questions, your names for the stages and your home page heading. Its commission types are
            added next to yours; none of yours are removed. Changes you have not saved yet are lost.
          </p>
          <div className="row">
            <Button
              size="sm"
              disabled={!picked}
              loading={apply.isPending}
              onClick={() => {
                if (window.confirm(`Set the site up for ${workKind(picked)?.name}?`)) apply.mutate(picked)
              }}
            >
              Apply
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
              Cancel
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
