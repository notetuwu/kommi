import { Shapes } from 'lucide-react'
import { useState } from 'react'
import { type SiteSettings, workKind } from '../../../../../shared/types'
import { api } from '../../../../api'
import { queries } from '../../../../api/queries'
import { useSave } from '../../../../api/save'
import { ask, Button } from '../../../../ui'
import { KindPicker } from '../../../setup/KindPicker'
import { Choice } from '../LookParts'

type Mode = 'add' | 'replace'

/** A kind of work as a starting point: added next to what the site offers, or in place of it. */
export function WorkKindCard({ onApplied }: { onApplied: (settings: SiteSettings) => void }) {
  const [picked, setPicked] = useState('')
  const [mode, setMode] = useState<Mode>('add')
  const [open, setOpen] = useState(false)
  const apply = useSave({
    save: api.applyWorkKind,
    refreshes: [queries.types()],
    done: (_answer, { kind, mode }) =>
      mode === 'add' ? `Added ${workKind(kind)?.name ?? 'it'}` : `Set up for ${workKind(kind)?.name ?? 'it'}`,
    onSaved: (answer) => {
      onApplied(answer)
      setPicked('')
      setOpen(false)
    },
  })

  const name = workKind(picked)?.name ?? ''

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
        Example commission types, questions for the request form and stages, for illustration, VTuber art, voice acting,
        music, writing, crafts or 3D. Add one next to what you offer already, or switch to it.
      </p>
      {open && (
        <>
          <KindPicker value={picked} onPick={setPicked} />
          <div>
            <Choice
              label="How"
              value={mode}
              onPick={setMode}
              options={[
                ['add', 'Add it to what I offer'],
                ['replace', 'Switch to it'],
              ]}
            />
          </div>
          <p className="muted small">
            {mode === 'add'
              ? 'Its commission types are added with a set of stages of their own, and its questions are asked only for them. Your own types, stages, questions and heading stay as they are.'
              : 'This replaces your questions, your stages and your home page heading. Its commission types are added next to yours; none of yours are removed.'}{' '}
            Changes you have not saved yet are lost.
          </p>
          <div className="row">
            <Button
              size="sm"
              disabled={!picked}
              loading={apply.isPending}
              onClick={async () => {
                const question = mode === 'add' ? `Add ${name} to what you offer?` : `Set the site up for ${name}?`
                if (await ask(question, mode === 'add' ? 'Add' : 'Set up')) apply.mutate({ kind: picked, mode })
              }}
            >
              {mode === 'add' ? 'Add' : 'Switch'}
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
