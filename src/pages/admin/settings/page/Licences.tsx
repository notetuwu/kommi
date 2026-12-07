import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import { BadgeCheck, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import type { Licence } from '../../../../../shared/types'
import { api } from '../../../../api'
import { queries } from '../../../../api/queries'
import { useSave } from '../../../../api/save'
import { firstError } from '../../../../forms'
import { Button, Field, FormError, Modal } from '../../../../ui'

const schema = z.object({
  name: z.string().trim().min(1, 'Give the licence a name.'),
  body: z.string().trim().min(1, 'Write what the client may do.'),
})

type Draft = z.input<typeof schema>

/** Starting points, to be changed to what the artist wants. */
const EXAMPLES: Draft[] = [
  {
    name: 'Personal use',
    body: 'You may:\n- post the artwork with credit to me\n- use it as a profile picture or banner\n- print it for yourself\n\nYou may not:\n- sell it, or anything with it on it\n- change it without asking me\n- use it for NFTs or to train AI',
  },
  {
    name: 'Commercial use',
    body: 'You may:\n- use the artwork on things you sell\n- use it to advertise your business or channel\n- post it with credit to me\n\nYou may not:\n- sell the artwork itself or claim you made it\n- use it for NFTs or to train AI',
  },
]

interface EditorProps {
  licence: Licence | null
  start: Draft
  onClose: () => void
}

function LicenceEditor({ licence, start, onClose }: EditorProps) {
  const form = useForm({ resolver: zodResolver(schema), defaultValues: start })
  const save = useSave({
    save: (input: Draft) => (licence ? api.updateLicence(licence.id, input) : api.createLicence(input)),
    stores: queries.licences(),
    done: licence ? 'Licence updated' : 'Licence added',
    onSaved: onClose,
    showsOwnError: true,
  })

  return (
    <Modal title={licence ? 'Edit licence' : 'New licence'} onClose={onClose}>
      <form className="stack" onSubmit={form.handleSubmit((values) => save.mutate(values))}>
        <Field label="Name">
          <input className="input" {...form.register('name')} maxLength={80} placeholder="e.g. Personal use" />
        </Field>
        <Field
          label="What the client may and may not do"
          hint={licence ? 'Commissions that already have this licence keep the text they were given.' : undefined}
        >
          <textarea className="input" {...form.register('body')} maxLength={3000} rows={10} />
        </Field>
        <FormError message={firstError(form.formState.errors, save.error)} />
        <div className="modal-actions" style={{ marginTop: 4 }}>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={save.isPending}>
            {licence ? 'Save' : 'Add licence'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

/** The usage rights on offer, each picked per commission. */
export function LicencesCard() {
  const { data: licences } = useQuery(queries.licences())
  const [editing, setEditing] = useState<{ licence: Licence | null; start: Draft } | null>(null)
  const remove = useSave({ save: api.deleteLicence, stores: queries.licences(), done: 'Licence deleted' })
  if (!licences) return null

  return (
    <div className="card pad">
      <div className="card-head">
        <h3>
          <BadgeCheck /> Usage rights
        </h3>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setEditing({ licence: null, start: { name: '', body: '' } })}
        >
          <Plus />
          Add licence
        </Button>
      </div>
      <p className="muted small">
        Useful if you sell different rights, such as personal and commercial use. Pick one on each commission; once it
        is finished and paid, the client gets a page that proves what they may do with it. If everyone gets the same
        rights, your terms are enough.
      </p>
      {licences.length === 0 && (
        <div className="row wrap" style={{ marginTop: 12 }}>
          <span className="muted small">Start from an example:</span>
          {EXAMPLES.map((start) => (
            <Button key={start.name} variant="secondary" size="sm" onClick={() => setEditing({ licence: null, start })}>
              {start.name}
            </Button>
          ))}
        </div>
      )}
      {licences.map((licence) => (
        <div key={licence.id} className="line-item">
          <div className="grow">
            <strong>{licence.name}</strong>
            <div className="muted small clamp1">{licence.body}</div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            style={{ opacity: 1 }}
            aria-label={`Edit ${licence.name}`}
            onClick={() => setEditing({ licence, start: licence })}
          >
            <Pencil />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Delete ${licence.name}`}
            onClick={() => {
              if (window.confirm(`Delete "${licence.name}"? Commissions that already have it keep it.`))
                remove.mutate(licence.id)
            }}
          >
            <Trash2 />
          </Button>
        </div>
      ))}
      {editing && <LicenceEditor {...editing} onClose={() => setEditing(null)} />}
    </div>
  )
}
