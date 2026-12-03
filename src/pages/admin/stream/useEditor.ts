import { useEffect, useRef, useState } from 'react'
import type { StreamBlock, StreamLayoutEntry } from '../../../../shared/types'
import { newId } from './presets'

interface Draft {
  name: string
  css: string
  blocks: StreamBlock[]
}

const STEPS_KEPT = 50
const draftOf = ({ name, css, blocks }: StreamLayoutEntry): Draft => ({ name, css, blocks })

/** The layout being edited: changes, undo, and whether there is something to save. */
export function useEditor(layout: StreamLayoutEntry) {
  const [draft, setDraft] = useState(() => draftOf(layout))
  const [past, setPast] = useState<Draft[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const dirty = JSON.stringify(draft) !== JSON.stringify(draftOf(layout))
  const latest = useRef(draft)
  latest.current = draft

  /** Remembers how things are now, for undo. */
  const keep = () => setPast((list) => [...list, latest.current].slice(-STEPS_KEPT))
  const undo = () => {
    const last = past.at(-1)
    if (!last) return
    setDraft(last)
    setPast(past.slice(0, -1))
  }

  // Closing the tab would lose the work.
  useEffect(() => {
    if (!dirty) return
    const ask = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', ask)
    return () => window.removeEventListener('beforeunload', ask)
  }, [dirty])

  /** Takes over what the server made of the saved draft, unless it was changed again meanwhile. */
  const saved = (sent: object, layouts: StreamLayoutEntry[]) => {
    const now = layouts.find((one) => one.id === layout.id)
    if (now && sent === latest.current) setDraft(draftOf(now))
  }

  const setBlocks = (change: (blocks: StreamBlock[]) => StreamBlock[]) =>
    setDraft((d) => ({ ...d, blocks: change(d.blocks) }))
  const change = (id: string, part: Partial<StreamBlock>) =>
    setBlocks((blocks) => blocks.map((b) => (b.id === id ? { ...b, ...part } : b)))

  return {
    draft,
    dirty,
    selected,
    block: draft.blocks.find((b) => b.id === selected) ?? null,
    canUndo: past.length > 0,
    setSelected,
    keep,
    saved,
    undo,
    change,
    set: (part: Partial<Draft>) => setDraft((d) => ({ ...d, ...part })),
    add: (block: StreamBlock) => {
      keep()
      setBlocks((blocks) => [...blocks, block])
      setSelected(block.id)
    },
    copy: (block: StreamBlock) => {
      const twin = { ...block, id: newId(), x: block.x + 30, y: block.y + 30 }
      keep()
      setBlocks((blocks) => [...blocks, twin])
      setSelected(twin.id)
    },
    remove: (id: string) => {
      keep()
      setBlocks((blocks) => blocks.filter((b) => b.id !== id))
      setSelected(null)
    },
    layer: (block: StreamBlock, front: boolean) => {
      keep()
      setBlocks((blocks) => {
        const others = blocks.filter((b) => b.id !== block.id)
        return front ? [...others, block] : [block, ...others]
      })
    },
  }
}
