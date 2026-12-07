import { useQuery } from '@tanstack/react-query'
import { Star, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { api, workUrl } from '../../../../api'
import { queries } from '../../../../api/queries'
import { useSave } from '../../../../api/save'
import { UploadButton } from '../../../../pictures/images'
import { ask } from '../../../../ui'

/**
 * The example pictures of a commission type: what a client sees when they pick the type on the request
 * form. The first one is the preview, shown on the type's card and tile. Drag one to move it.
 */
export function TypeExamples({ typeId }: { typeId: number }) {
  const { data: types } = useQuery(queries.types())
  const stored = types?.find((type) => type.id === typeId)?.examples ?? []
  const refreshes = [queries.types(), queries.site()]
  const [dragging, setDragging] = useState<number | null>(null)
  /** The new order straight away, until the server has stored it. */
  const [moved, setMoved] = useState<number[] | null>(null)

  const add = useSave({
    save: (images: File[]) => api.addExamples(typeId, images),
    refreshes,
    done: (_answer, images) => (images.length === 1 ? 'Example added' : `${images.length} examples added`),
  })

  const remove = useSave({ save: api.deleteWork, refreshes, done: 'Example removed' })
  const reorder = useSave({
    save: (order: number[]) => api.reorderShowcase(order.map((id) => `w${id}`)),
    refreshes,
    onFailed: () => setMoved(null),
  })

  const ids = moved?.filter((id) => stored.some((one) => one.id === id)) ?? stored.map((one) => one.id)
  const order = [...ids, ...stored.map((one) => one.id).filter((id) => !ids.includes(id))]

  /** Puts one example where another is; `target` null puts it first, which makes it the preview. */
  const move = (id: number, target: number | null) => {
    if (id === target) return
    const next = order.filter((one) => one !== id)
    const at = target === null ? 0 : next.indexOf(target) + (order.indexOf(id) < order.indexOf(target) ? 1 : 0)

    next.splice(at, 0, id)
    setMoved(next)
    reorder.mutate(next)
  }

  return (
    <div className="stack tight">
      {order.length > 0 && (
        <div className="thumbs">
          {order.map((id, place) => (
            // biome-ignore lint/a11y/noStaticElementInteractions: dragging is a shortcut for the mouse; the star does the same by keyboard and touch
            <div
              key={id}
              className={`thumb example ${dragging === id ? 'dragging' : ''}`}
              draggable
              onDragStart={() => setDragging(id)}
              onDragEnd={() => setDragging(null)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault()
                if (dragging !== null) move(dragging, id)
              }}
            >
              <img src={workUrl(id, 'thumb')} alt="" loading="lazy" draggable={false} />
              {place === 0 ? (
                <span className="example-preview">Preview</span>
              ) : (
                <button
                  type="button"
                  className="example-first"
                  title="Use as the preview"
                  onClick={() => move(id, null)}
                >
                  <Star />
                  <span className="sr-only">Use as the preview</span>
                </button>
              )}
              <button
                type="button"
                className="remove"
                aria-label="Remove example"
                onClick={async () => {
                  if (await ask('Remove this example?')) remove.mutate(id)
                }}
              >
                <Trash2 />
              </button>
            </div>
          ))}
        </div>
      )}
      <div>
        <UploadButton onFiles={(files) => add.mutate(files)} busy={add.isPending} label="Add examples" />
      </div>
      <span className="muted small">
        Finished pieces of this type. Clients see them when they pick it. The first is the preview on its card; drag a
        picture to move it, or use its star to make it the preview.
      </span>
    </div>
  )
}
