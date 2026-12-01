import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { api } from '../../../api'
import { toCents } from '../../../lib'
import { useSite } from '../../../site'
import { Button, Field, FormError, Modal } from '../../../ui'

/** Adds a commission that was agreed somewhere else. */
export function NewCommission({ onClose }: { onClose: () => void }) {
  const { site, reload } = useSite()
  const navigate = useNavigate()
  const [form, setForm] = useState({ clientName: '', clientContact: '', typeName: '', title: '', price: '', dueDate: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }))

  const pickType = (name: string) => {
    const type = site.types.find((t) => t.name === name)
    setForm((f) => ({ ...f, typeName: name, price: f.price || !type ? f.price : String(type.price / 100) }))
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const price = form.price.trim() ? toCents(form.price) : null
    if (form.price.trim() && price === null) return setError('Enter the price as a number, like 45 or 45.50.')
    setBusy(true)
    setError(null)
    try {
      const created = await api.createCommission({
        clientName: form.clientName,
        clientContact: form.clientContact,
        typeName: form.typeName,
        title: form.title,
        price,
        dueDate: form.dueDate || null,
        status: 'queued',
      })
      void reload()
      navigate(`/admin/c/${created.id}`)
    } catch (err) {
      setError((err as Error).message)
      setBusy(false)
    }
  }

  return (
    <Modal title="New commission" onClose={onClose}>
      <form className="stack" onSubmit={submit}>
        <p className="muted small">For commissions agreed somewhere else, like DMs. It goes straight into the queue.</p>
        <div className="form-grid">
          <Field label="Client name">
            <input className="input" value={form.clientName} onChange={set('clientName')} required maxLength={80} autoFocus />
          </Field>
          <Field label="Contact" optional>
            <input className="input" value={form.clientContact} onChange={set('clientContact')} maxLength={160} />
          </Field>
          <Field label="Type">
            <select className="input" value={form.typeName} onChange={(e) => pickType(e.target.value)}>
              <option value="">Custom</option>
              {site.types.map((t) => (
                <option key={t.id} value={t.name}>
                  {t.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label={`Price (${site.settings.currency})`} optional>
            <input className="input" value={form.price} onChange={set('price')} inputMode="decimal" placeholder="0" />
          </Field>
          <Field label="Title" optional className="full">
            <input className="input" value={form.title} onChange={set('title')} maxLength={120} placeholder="e.g. Portrait of Mochi" />
          </Field>
          <Field label="Due date" optional>
            <input className="input" type="date" value={form.dueDate} onChange={set('dueDate')} />
          </Field>
        </div>
        <FormError message={error} />
        <div className="modal-actions" style={{ marginTop: 4 }}>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={busy}>
            Create
          </Button>
        </div>
      </form>
    </Modal>
  )
}
