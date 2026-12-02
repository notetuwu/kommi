import { Pencil, Plus, Sparkles, Trash2 } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import type { Addon } from '../../../../shared/types'
import { api } from '../../../api'
import { addonLabel, fromCents, toCents } from '../../../lib'
import { useSite } from '../../../site'
import { Button, Field, FormError, Loader, Modal, Switch, useToast } from '../../../ui'

/** Priced extras for the request form: an extra character, a background, commercial use. */
export function AddonsCard() {
  const { site, reload } = useSite()
  const toast = useToast()
  const [addons, setAddons] = useState<Addon[] | null>(null)
  const [editing, setEditing] = useState<Addon | 'new' | null>(null)
  useEffect(() => {
    api
      .addons()
      .then(setAddons)
      .catch((err: Error) => toast(err.message, 'error'))
  }, [toast])

  const changed = (next: Addon[]) => {
    setAddons(next)
    setEditing(null)
    void reload()
  }

  const remove = async (addon: Addon) => {
    if (!window.confirm(`Delete "${addon.name}"? Commissions that already include it keep it.`)) return
    try {
      changed(await api.deleteAddon(addon.id))
      toast('Extra deleted')
    } catch (err) {
      toast((err as Error).message, 'error')
    }
  }

  return (
    <>
      <div className="card pad">
        <div className="card-head">
          <h3>
            <Sparkles /> Extras
          </h3>
          <Button variant="secondary" size="sm" onClick={() => setEditing('new')}>
            <Plus />
            Add extra
          </Button>
        </div>
        {!addons ? (
          <Loader />
        ) : addons.length === 0 ? (
          <p className="muted small">
            Things clients can add to any commission for a set price, such as an extra character, a background or commercial use. The request form adds
            them up and shows an estimate.
          </p>
        ) : (
          addons.map((addon) => (
            <div key={addon.id} className="line-item">
              <div className="grow">
                <strong>{addon.name}</strong>
                {!addon.active && <span className="chip" style={{ marginLeft: 8 }}>Hidden</span>}
                <div className="muted small clamp1">{addon.description || (addon.multiple ? 'Can be added more than once' : 'No description')}</div>
              </div>
              <span className="tnum small" style={{ whiteSpace: 'nowrap' }}>
                <strong>{addonLabel(addon, site.settings.currency) || 'Free'}</strong>
              </span>
              <Button variant="ghost" size="icon" style={{ opacity: 1 }} aria-label={`Edit ${addon.name}`} onClick={() => setEditing(addon)}>
                <Pencil />
              </Button>
              <Button variant="ghost" size="icon" aria-label={`Delete ${addon.name}`} onClick={() => void remove(addon)}>
                <Trash2 />
              </Button>
            </div>
          ))
        )}
      </div>
      {editing && <AddonEditor addon={editing === 'new' ? null : editing} currency={site.settings.currency} onClose={() => setEditing(null)} onSaved={changed} />}
    </>
  )
}

function AddonEditor({ addon, currency, onClose, onSaved }: { addon: Addon | null; currency: string; onClose: () => void; onSaved: (addons: Addon[]) => void }) {
  const toast = useToast()
  const [form, setForm] = useState({
    name: addon?.name ?? '',
    description: addon?.description ?? '',
    price: addon?.price ? fromCents(addon.price) : '',
    percent: addon?.percent ? String(addon.percent) : '',
    multiple: addon?.multiple ?? false,
    active: addon?.active ?? true,
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const price = toCents(form.price || '0')
    const percent = Number(form.percent || '0')
    if (price === null) return setError('Enter the price as a number, like 10 or 12.50.')
    if (!Number.isInteger(percent) || percent < 0 || percent > 500) return setError('Enter the share as a whole number of percent, like 50.')
    setBusy(true)
    setError(null)
    try {
      const input = { ...form, price, percent }
      onSaved(addon ? await api.updateAddon(addon.id, input) : await api.createAddon(input))
      toast(addon ? 'Extra updated' : 'Extra added')
    } catch (err) {
      setError((err as Error).message)
      setBusy(false)
    }
  }

  return (
    <Modal title={addon ? 'Edit extra' : 'New extra'} onClose={onClose}>
      <form className="stack" onSubmit={submit}>
        <div className="form-grid">
          <Field label="Name" className="full">
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required maxLength={80} autoFocus placeholder="e.g. Extra character" />
          </Field>
          <Field label={`Price (${currency})`} hint="A fixed amount on top.">
            <input className="input" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} inputMode="decimal" placeholder="0" />
          </Field>
          <Field label="Share of the price (%)" hint="For extras that grow with the piece, like commercial use.">
            <input className="input" value={form.percent} onChange={(e) => setForm({ ...form, percent: e.target.value })} inputMode="numeric" placeholder="0" />
          </Field>
          <Field label="Description" optional className="full">
            <input className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={200} />
          </Field>
        </div>
        <Switch checked={form.multiple} onChange={(multiple) => setForm({ ...form, multiple })} title="Can be added more than once" description="The client picks how many, and the price counts for each." />
        <Switch checked={form.active} onChange={(active) => setForm({ ...form, active })} title="Offered right now" description="Turn off to hide it from the site without deleting it." />
        <FormError message={error} />
        <div className="modal-actions" style={{ marginTop: 4 }}>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={busy}>
            {addon ? 'Save' : 'Add extra'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
