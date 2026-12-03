import { useQuery } from '@tanstack/react-query'
import { Pause, Play, Plus, Timer, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import type { CommissionDetail, WorkEntry } from '../../../../shared/types'
import { api } from '../../../api'
import { queries } from '../../../api/queries'
import { useSave, useSaveCommission } from '../../../api/save'
import { duration, toMinutes } from '../../../duration'
import { formatDate, money, today } from '../../../lib'
import { Button, Field, FormError } from '../../../ui'
import { RunningTime } from '../../../work-time'

const HELP = 'Enter the time as 1:30, 1.5 or 45m, up to 24 hours.'

/** Adds time by hand, for work done without the timer. */
function AddTime({ id, onClose }: { id: number; onClose: () => void }) {
  const form = useForm({ defaultValues: { time: '', date: today() } })
  const add = useSaveCommission(id, {
    save: (input: { minutes: number; date: string }) => api.addWork(id, input),
    done: 'Time added',
    onSaved: onClose,
    showsOwnError: true,
  })
  const submit = form.handleSubmit(({ time, date }) => {
    const minutes = toMinutes(time)
    if (minutes === null) form.setError('time', { message: HELP })
    else add.mutate({ minutes, date })
  })
  return (
    <form className="stack" onSubmit={submit} style={{ marginTop: 14 }}>
      <div className="form-grid">
        <Field label="Time">
          <input className="input" {...form.register('time')} placeholder="1:30" autoFocus required />
        </Field>
        <Field label="Date">
          <input className="input" type="date" {...form.register('date')} required />
        </Field>
      </div>
      <FormError message={form.formState.errors.time?.message ?? add.error?.message ?? null} />
      <div className="row" style={{ justifyContent: 'flex-end' }}>
        <Button variant="ghost" size="sm" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" size="sm" loading={add.isPending}>
          Add time
        </Button>
      </div>
    </form>
  )
}

/** How long this commission has taken so far, and the timer. */
export function WorkCard({ data, currency }: { data: CommissionDetail; currency: string }) {
  const [adding, setAdding] = useState(false)
  const [all, setAll] = useState(false)
  const timer = useQuery(queries.timer()).data?.running ?? null
  const here = timer?.commissionId === data.id ? timer : null
  const fresh = { refreshes: [queries.timer(), queries.commission(data.id), queries.overview()] }
  const start = useSaveCommission(data.id, {
    save: () => api.startTimer(data.id),
    refreshes: [queries.timer()],
    done: timer ? 'Timer started here, and stopped on the other commission' : undefined,
  })
  const stop = useSave({ save: api.stopTimer, stores: queries.timer(), ...fresh })
  const edit = useSaveCommission(data.id, {
    save: (input: { id: number; minutes: number }) => api.editWork(data.id, input.id, input.minutes),
    done: 'Time changed',
  })
  const remove = useSaveCommission(data.id, {
    save: (workId: number) => api.deleteTime(data.id, workId),
    done: 'Time removed',
  })

  const done = data.work.filter((entry) => entry.seconds !== null)
  const total = done.reduce((sum, entry) => sum + (entry.seconds ?? 0), 0)
  const shown = all ? done : done.slice(0, 3)
  const change = (entry: WorkEntry) => {
    const typed = window.prompt(`How long was it? (${duration(entry.seconds ?? 0)} now)\nFor example 1:30, 1.5 or 45m.`)
    if (typed === null) return
    const minutes = toMinutes(typed)
    if (minutes === null) window.alert(HELP)
    else edit.mutate({ id: entry.id, minutes })
  }

  return (
    <div className="card pad">
      <div className="card-head">
        <h3>
          <Timer /> Work time
        </h3>
        {here ? (
          <Button size="sm" loading={stop.isPending} onClick={() => stop.mutate()}>
            {!stop.isPending && <Pause />}
            Stop
          </Button>
        ) : (
          <Button variant="secondary" size="sm" loading={start.isPending} onClick={() => start.mutate()}>
            {!start.isPending && <Play />}
            Start
          </Button>
        )}
      </div>
      <div className="row between wrap">
        <span>
          <strong>{duration(total)}</strong> <span className="muted small">in total</span>
        </span>
        {here && (
          <span className="chip">
            <RunningTime since={here.startedAt} />
          </span>
        )}
        {/* Less than a quarter of an hour says nothing about an hourly rate. */}
        {!here && data.price !== null && total >= 900 && (
          <span className="muted small">{money(Math.round(data.price / (total / 3600)), currency)} an hour so far</span>
        )}
      </div>
      {shown.length > 0 && (
        <div style={{ marginTop: 10 }}>
          {shown.map((entry) => (
            <div key={entry.id} className="line-item">
              <span className="grow muted small">{formatDate(entry.startedAt)}</span>
              <button type="button" className="link-button tnum" title="Change" onClick={() => change(entry)}>
                {duration(entry.seconds ?? 0)}
              </button>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Remove this time"
                onClick={() => {
                  if (window.confirm(`Remove ${duration(entry.seconds ?? 0)}?`)) remove.mutate(entry.id)
                }}
              >
                <Trash2 />
              </Button>
            </div>
          ))}
        </div>
      )}
      <div className="row wrap" style={{ marginTop: 10 }}>
        {!adding && (
          <Button variant="ghost" size="sm" onClick={() => setAdding(true)}>
            <Plus />
            Add by hand
          </Button>
        )}
        {done.length > 3 && (
          <Button variant="ghost" size="sm" onClick={() => setAll(!all)}>
            {all ? 'Show less' : `Show all ${done.length}`}
          </Button>
        )}
      </div>
      {adding && <AddTime id={data.id} onClose={() => setAdding(false)} />}
      <p className="muted small" style={{ marginTop: 6 }}>
        Only you see this. The timer keeps counting if you close the page.
      </p>
    </div>
  )
}
