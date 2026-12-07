import { type DragEvent, useState } from 'react'
import type { Drop } from './layers'

/** Dragging rows of the list: onto the edge of another row to go next to it, or onto a folder to go inside. */
export function useLayerDrag(onDrop: (dragged: string, drop: Drop) => void) {
  const [dragged, setDragged] = useState<string | null>(null)
  const [drop, setDrop] = useState<Drop | null>(null)
  const stop = () => {
    setDragged(null)
    setDrop(null)
  }

  /** What the pointer is over: the upper or lower part of a row, or the middle of a folder. */
  const whereIn = (e: DragEvent<HTMLElement>, folder: boolean): Drop['where'] => {
    const box = e.currentTarget.getBoundingClientRect()
    const share = (e.clientY - box.top) / box.height
    if (folder && !dragged?.startsWith('group:') && share > 0.25 && share < 0.75) return 'inside'

    return share < 0.5 ? 'above' : 'below'
  }

  return {
    row: (key: string, folder: boolean) => ({
      draggable: true,
      onDragStart: (e: DragEvent<HTMLElement>) => {
        // A name being changed is text to mark, not a row to drag.
        if (e.target instanceof HTMLInputElement) return e.preventDefault()
        e.stopPropagation()
        e.dataTransfer.effectAllowed = 'move'
        e.dataTransfer.setData('text/plain', key)
        setDragged(key)
      },
      onDragOver: (e: DragEvent<HTMLElement>) => {
        if (!dragged || dragged === key) return
        e.preventDefault()
        const where = whereIn(e, folder)
        if (drop?.target !== key || drop.where !== where) setDrop({ target: key, where })
      },
      onDrop: (e: DragEvent<HTMLElement>) => {
        e.preventDefault()
        if (dragged && dragged !== key) onDrop(dragged, { target: key, where: whereIn(e, folder) })
        stop()
      },
      onDragEnd: stop,
    }),
    /** Marks where it would land. */
    mark: (key: string) => (drop?.target === key ? `drop-${drop.where}` : ''),
  }
}

export type LayerDrag = ReturnType<typeof useLayerDrag>
