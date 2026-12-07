import { useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useCallback, useRef, useState } from 'react'
import type { StreamLayoutInput } from '../../../shared/schemas/stream'
import { api } from '../../api'
import { queries } from '../../api/queries'
import { useSave } from '../../api/save'
import { useSite } from '../../site'
import { ask, Button, Dropdown, Loader } from '../../ui'
import { LayoutEditor } from './stream/LayoutEditor'
import { PieceCard } from './stream/PieceCard'
import { fromParts } from './stream/templates/presets'
import { TemplateTile } from './stream/templates/TemplateTile'
import { GROUP_NAMES, TEMPLATES } from './stream/templates/templates'

/** Layouts for a stream: pick one, arrange it, and put its link into OBS. */
export default function Stream() {
  const { accent } = useSite().site.settings
  const { data } = useQuery(queries.streamAdmin())
  const [openId, setOpenId] = useState<number | 'new' | null>(null)
  const dirty = useRef(false)
  const onDirty = useCallback((now: boolean) => {
    dirty.current = now
  }, [])
  const create = useSave({
    save: (input: StreamLayoutInput) => api.createStream(input),
    stores: queries.streamAdmin(),
    onSaved: ({ layouts }) => setOpenId(layouts.at(-1)?.id ?? null),
  })

  if (!data) return <Loader />

  const layout = openId === 'new' ? undefined : (data.layouts.find((one) => one.id === openId) ?? data.layouts[0])
  const open = async (id: number | 'new') => {
    if (dirty.current && !(await ask('Leave this layout without saving your changes?'))) return
    dirty.current = false
    setOpenId(id)
  }

  return (
    <div className="stack">
      <div className="row between wrap">
        <h1 className="admin-title">Stream</h1>
        {data.layouts.length > 0 && (
          <div className="row wrap">
            <Dropdown
              variant="secondary"
              label="Layout"
              value={layout?.id ?? 0}
              options={[
                ...(layout ? [] : [{ value: 0, name: 'New layout' }]),
                ...data.layouts.map((one) => ({
                  value: one.id,
                  name: `${one.name} (${one.width} × ${one.height})`,
                })),
              ]}
              onPick={(id) => id && open(id)}
            />
            <Button variant="ghost" size="sm" onClick={() => open('new')}>
              <Plus />
              New layout
            </Button>
          </div>
        )}
      </div>
      {layout ? (
        <>
          <PieceCard stream={data} />
          <LayoutEditor
            key={layout.id}
            layout={layout}
            stream={data}
            onDeleted={() => {
              dirty.current = false
              setOpenId(null)
            }}
            onDirty={onDirty}
          />
        </>
      ) : (
        <div className="card pad stack">
          <div>
            <h3>Pick a starting point</h3>
            <p className="muted small">Everything can be moved and changed afterwards, also the size.</p>
          </div>
          <div className="template-grid">
            {TEMPLATES.map((template) => (
              <TemplateTile
                key={template.name}
                template={template}
                disabled={create.isPending}
                onPick={() =>
                  create.mutate({
                    name: template.parts.length ? template.name : 'My layout',
                    css: '',
                    words: {},
                    width: template.width,
                    height: template.height,
                    groups: GROUP_NAMES.filter((g) => template.parts.some((part) => part.group === g.id)),
                    blocks: fromParts(template.parts, accent),
                  })
                }
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
