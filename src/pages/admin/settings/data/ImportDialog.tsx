import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { type ImportInput, MAX_IMPORT } from '../../../../../shared/schemas/import'
import { STATUS_LABEL, type Status } from '../../../../../shared/types'
import { api } from '../../../../api'
import { queries } from '../../../../api/queries'
import { useSave } from '../../../../api/save'
import { FIELDS, guess, readRow } from '../../../../import/columns'
import { IMPORT_STATUSES } from '../../../../import/values'
import { useSite } from '../../../../site'
import { Button, Dropdown, Field, FormError, Modal } from '../../../../ui'
import { ImportPreview } from './ImportPreview'

/** Matching the columns of a spreadsheet, with a preview of what will be added. */
export function ImportDialog({ table, onClose }: { table: string[][]; onClose: () => void }) {
  const { currency } = useSite().site.settings
  const { data } = useQuery(queries.overview())
  const [headings, ...lines] = table
  const [mapping, setMapping] = useState(() => guess(headings))
  const [monthFirst, setMonthFirst] = useState(false)
  const [status, setStatus] = useState<Status>('completed')
  const save = useSave({
    save: (input: ImportInput) => api.importCommissions(input),
    refreshes: [queries.overview(), queries.site()],
    done: ({ added }) => `${added} ${added === 1 ? 'commission' : 'commissions'} imported`,
    onSaved: onClose,
    showsOwnError: true,
  })

  const key = (client: string, title: string) => `${client}|${title}`.trim().toLowerCase()
  const there = new Set((data?.commissions ?? []).map((c) => key(c.clientName, c.title)))
  const reads = lines.map((cells) => {
    const read = readRow(cells, mapping, { monthFirst, status })
    const title = read.row.title || `${read.row.typeName || 'Commission'} for ${read.row.clientName}`

    return { ...read, title, known: !!read.row.clientName && there.has(key(read.row.clientName, title)) }
  })

  const rows = reads.filter((read) => !read.broken && !read.known).map((read) => read.row)
  const tooMany = rows.length > MAX_IMPORT
  const columns = [
    { value: -1, name: 'Not in my list' },
    ...headings.map((name, i) => ({ value: i, name: name || `Column ${i + 1}` })),
  ]

  return (
    <Modal title="Import commissions" wide onClose={onClose}>
      <div className="stack">
        <p className="muted small">Check that each field is matched to the right column of your list.</p>
        <div className="import-fields">
          {FIELDS.map((field) => (
            <Field key={field.key} label={field.label}>
              <Dropdown
                variant="field"
                label={field.label}
                value={mapping[field.key]}
                options={columns}
                onPick={(column) => setMapping({ ...mapping, [field.key]: column })}
              />
            </Field>
          ))}
          <Field label="If the status is missing">
            <Dropdown
              variant="field"
              label="If the status is missing"
              value={status}
              options={IMPORT_STATUSES.map((value) => ({ value, name: STATUS_LABEL[value] }))}
              onPick={setStatus}
            />
          </Field>
          <Field label="03/04/2026 means">
            <Dropdown
              variant="field"
              label="How dates are written"
              value={monthFirst ? 1 : 0}
              options={[
                { value: 0, name: '3 April (day first)' },
                { value: 1, name: 'March 4 (month first)' },
              ]}
              onPick={(value) => setMonthFirst(value === 1)}
            />
          </Field>
        </div>
        <ImportPreview reads={reads} currency={currency} />
        <p className="muted small">
          Amounts under "Paid" are added to your income, on the date of the commission. Values that could not be read
          are left empty.
        </p>
        <FormError
          message={
            tooMany
              ? `Up to ${MAX_IMPORT} commissions at a time. Please split the list.`
              : (save.error?.message ?? null)
          }
        />
        <div className="modal-actions" style={{ marginTop: 0 }}>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            loading={save.isPending}
            disabled={!data || !rows.length || tooMany}
            onClick={() => save.mutate({ rows })}
          >
            Import {rows.length}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
