import { useQuery } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import type { StreamLayoutInput } from '../../../shared/schemas/stream'
import { api } from '../../api'
import { queries } from '../../api/queries'
import { useSave } from '../../api/save'
import { useSite } from '../../site'
import { Button, Loader } from '../../ui'
import { LayoutEditor } from './stream/LayoutEditor'
import { PieceCard } from './stream/PieceCard'
import { fromTemplate, TEMPLATES } from './stream/presets'

/** Layouts for a stream: pick one, arrange it, and put its link into OBS. */
export default function Stream() {
  const { accent } = useSite().site.settings
  const { data } = useQuery(queries.streamAdmin())
  const [openId, setOpenId] = useState<number | 'new' | null>(null)
  const dirty = useRef(false)
  const create = useSave({
    save: (input: StreamLayoutInput) => api.createStream(input),
    stores: queries.streamAdmin(),
    onSaved: ({ layouts }) => setOpenId(layouts.at(-1)?.id ?? null),
  })
  if (!data) return <Loader />

  const layout = openId === 'new' ? undefined : (data.layouts.find((one) => one.id === openId) ?? data.layouts[0])
  const open = (id: number | 'new') => {
    if (dirty.current && !window.confirm('Leave this layout without saving your changes?')) return
    dirty.current = false
    setOpenId(id)
  }

  return (
    <div className="stack">
      <div className="row between wrap">
        <h1 className="admin-title">Stream</h1>
        <div className="row wrap">
          {data.layouts.map((one) => (
            <Button
              key={one.id}
              variant={one.id === layout?.id ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => open(one.id)}
            >
              {one.name}
            </Button>
          ))}
          {layout && (
            <Button variant="ghost" size="sm" onClick={() => open('new')}>
              New layout
            </Button>
          )}
        </div>
      </div>
      <PieceCard stream={data} />
      {layout ? (
        <LayoutEditor
          key={layout.id}
          layout={layout}
          data={data.data}
          onDeleted={() => setOpenId(null)}
          onDirty={(now) => {
            dirty.current = now
          }}
        />
      ) : (
        <div className="card pad stack">
          <h3>Start a layout</h3>
          <p className="muted small">
            Show what you are drawing, your queue or a QR code on your stream. Everything can be moved and changed
            afterwards.
          </p>
          <div className="row wrap">
            {TEMPLATES.map(({ name, parts }) => (
              <Button
                key={name}
                variant="secondary"
                disabled={create.isPending}
                onClick={() =>
                  create.mutate({
                    name: name === 'Empty' ? 'My layout' : name,
                    css: '',
                    blocks: fromTemplate(parts, accent),
                  })
                }
              >
                {name}
              </Button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
