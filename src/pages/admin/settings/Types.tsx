import { Pencil, Plus, Tags, Trash2 } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import type { CommissionType } from '../../../../shared/types'
import { api } from '../../../api'
import { fromCents, money, toCents } from '../../../lib'
import { useSite } from '../../../site'
import { Button, Field, FormError, Loader, Modal, Switch, useToast } from '../../../ui'

/** The kinds of commission on offer, each with a starting price. */
export function TypesCard() {
  const { site, reload } = useSite()
  const toast = useToast()
  const [types, setTypes] = useState<CommissionType[] | null>(null)
  const [editing, setEditing] = useState<CommissionType | 'new' | null>(null)
  useEffect(() => {
    api
      .types()
      .then(setTypes)
      .catch((err: Error) => toast(err.message, 'error'))
  }, [toast])

  const typesChanged = (next: CommissionType[]) => {
    setTypes(next)
    setEditing(null)
    void reload()
  }

  const removeType = async (type: CommissionType) => {
    if (!window.confirm(`Delete "${type.name}"? Existing commissions keep their type.`)) return
    try {
      typesChanged(await api.deleteType(type.id))
      toast('Type deleted')
    } catch (err) {
      toast((err as Error).message, 'error')
    }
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
                {!type.active && <span className="chip" style={{ marginLeft: 8 }}>Hidden</span>}
                <div className="muted small clamp1">{type.description || 'No description'}</div>
              </div>
              {type.slots !== null && (
                <span className={`chip ${type.slotsLeft === 0 ? 'warn' : ''}`} title="Free slots of this type">
                  {type.slotsLeft} of {type.slots} free
                </span>
              )}
              <span className="tnum small" style={{ whiteSpace: 'nowrap' }}>
                from <strong>{money(type.price, site.settings.currency)}</strong>
              </span>
              <Button variant="ghost" size="icon" style={{ opacity: 1 }} aria-label={`Edit ${type.name}`} onClick={() => setEditing(type)}>
                <Pencil />
              </Button>
              <Button variant="ghost" size="icon" aria-label={`Delete ${type.name}`} onClick={() => void removeType(type)}>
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
          onSaved={typesChanged}
        />
      )}
    </>
  )
}
function TypeEditor({
  type,
  currency,
  onClose,
  onSaved,
}: {
  type: CommissionType | null
  currency: string
  onClose: () => void
  onSaved: (types: CommissionType[]) => void
}) {
  const toast = useToast()
  const [form, setForm] = useState({
    name: type?.name ?? '',
    description: type?.description ?? '',
    price: type ? fromCents(type.price) : '',
    active: type?.active ?? true,
    slots: type?.slots === null || type?.slots === undefined ? '' : String(type.slots),
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const price = toCents(form.price || '0')
    if (price === null) return setError('Enter the price as a number, like 45 or 45.50.')
    const slots = form.slots.trim() === '' ? null : Number(form.slots)
    if (slots !== null && !(Number.isInteger(slots) && slots >= 0 && slots <= 999)) return setError('Enter the slots as a whole number, or leave the box empty for no limit.')
    setBusy(true)
    setError(null)
    try {
      const input = { ...form, price, slots }
      onSaved(type ? await api.updateType(type.id, input) : await api.createType(input))
      toast(type ? 'Type updated' : 'Type added')
    } catch (err) {
      setError((err as Error).message)
      setBusy(false)
    }
  }

  return (
    <Modal title={type ? 'Edit type' : 'New commission type'} onClose={onClose}>
      <form className="stack" onSubmit={submit}>
        <div className="form-grid">
          <Field label="Name">
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required maxLength={80} autoFocus placeholder="e.g. Half body" />
          </Field>
          <Field label={`Starting price (${currency})`}>
            <input className="input" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} inputMode="decimal" placeholder="0" />
          </Field>
          <Field label="Description" optional className="full">
            <textarea className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={400} rows={3} />
          </Field>
          <Field label="Slots" optional className="full" hint="How many of this type you take at once. When they are taken the type shows as full until one is finished or declined. Empty means no limit.">
            <input className="input" style={{ maxWidth: 160 }} value={form.slots} onChange={(e) => setForm({ ...form, slots: e.target.value })} inputMode="numeric" placeholder="No limit" />
          </Field>
        </div>
        <Switch
          checked={form.active}
          onChange={(active) => setForm({ ...form, active })}
          title="Offered right now"
          description="Turn off to hide it from the site without deleting it."
        />
        <FormError message={error} />
        <div className="modal-actions" style={{ marginTop: 4 }}>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={busy}>
            {type ? 'Save' : 'Add type'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
