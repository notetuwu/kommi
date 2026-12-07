import { useEffect, useRef, useState } from 'react'
import type { StreamBlock, StreamLayout, StreamLayoutEntry } from '../../../../shared/types'
import { type Drop, dropped } from './layers/layers'
import { newId } from './templates/presets'

export interface Draft {
  name: string
  css: string
  width: number
  height: number
  groups: StreamLayout['groups']
  words: StreamLayout['words']
  blocks: StreamBlock[]
}

/** What Ctrl+C copied. Kept outside, so it can be pasted into another layout. */
let clipboard: { blocks: StreamBlock[]; groups: Draft['groups'] } = { blocks: [], groups: [] }

const STEPS_KEPT = 50
const QUICK = 600
const draftOf = ({ name, css, width, height, groups, words, blocks }: StreamLayoutEntry): Draft => ({
  name,
  css,
  width,
  height,
  groups,
  words,
  blocks,
})

/** Adds the other members of every group that has one block picked. */
const withGroups = (blocks: StreamBlock[], ids: string[]): string[] => {
  const groups = new Set(blocks.filter((b) => b.group && ids.includes(b.id)).map((b) => b.group))
  return blocks.filter((b) => ids.includes(b.id) || groups.has(b.group)).map((b) => b.id)
}

/** The layout being edited: changes, what is selected, undo, and whether there is something to save. */
export function useEditor(layout: StreamLayoutEntry) {
  const [draft, setDraft] = useState(() => draftOf(layout))
  const [past, setPast] = useState<Draft[]>([])
  const [selected, setSelected] = useState<string[]>([])
  const dirty = JSON.stringify(draft) !== JSON.stringify(draftOf(layout))
  const latest = useRef(draft)

  latest.current = draft
  const lastEdit = useRef(0)

  // Closing the tab would lose the work.
  useEffect(() => {
    if (!dirty) return
    const ask = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', ask)

    return () => window.removeEventListener('beforeunload', ask)
  }, [dirty])

  /** Remembers how things are now, for undo. */
  const keep = () => setPast((list) => [...list, latest.current].slice(-STEPS_KEPT))
  const setBlocks = (change: (blocks: StreamBlock[]) => StreamBlock[]) =>
    setDraft((d) => ({ ...d, blocks: change(d.blocks) }))
  const isOn = (b: StreamBlock) => selected.includes(b.id)
  /** Changes every selected block. Changes in quick succession, such as dragging a slider, are undone as one. */
  const edit = (change: (block: StreamBlock) => Partial<StreamBlock>) => {
    if (Date.now() - lastEdit.current > QUICK) keep()
    lastEdit.current = Date.now()
    setBlocks((blocks) => blocks.map((b) => (isOn(b) ? { ...b, ...change(b) } : b)))
  }

  const add = (blocks: StreamBlock[]) => {
    keep()
    setBlocks((all) => [...all, ...blocks])
    setSelected(blocks.map((b) => b.id))
  }

  const copy = () => {
    if (!selected.length) return
    const blocks = draft.blocks.filter(isOn)
    clipboard = { blocks, groups: draft.groups.filter((g) => blocks.some((b) => b.group === g.id)) }
  }

  const paste = () => {
    if (!clipboard.blocks.length) return
    const fresh = new Map(clipboard.blocks.filter((b) => b.group).map((b) => [b.group, newId()]))
    const twins = clipboard.blocks.map((b) => ({
      ...b,
      id: newId(),
      group: fresh.get(b.group) ?? '',
      locked: false,
      x: b.x + 30,
      y: b.y + 30,
    }))

    const names = clipboard.groups.map((g) => ({ id: fresh.get(g.id) ?? newId(), name: `${g.name} copy`.slice(0, 40) }))

    // Pasting again lands a little further on.
    clipboard = { ...clipboard, blocks: clipboard.blocks.map((b) => ({ ...b, x: b.x + 30, y: b.y + 30 })) }
    add(twins)
    setDraft((d) => ({ ...d, groups: [...d.groups, ...names] }))
  }

  return {
    draft,
    dirty,
    selected,
    blocks: draft.blocks.filter(isOn),
    canUndo: past.length > 0,
    keep,
    edit,
    add,
    /** Selects blocks and the rest of their groups. `more` adds to what is selected, or takes away again. */
    pick: (ids: string[], more = false) => {
      const wanted = withGroups(draft.blocks, ids)
      if (!more) setSelected(wanted)
      else if (wanted.every((id) => selected.includes(id))) setSelected(selected.filter((id) => !wanted.includes(id)))
      else setSelected([...new Set([...selected, ...wanted])])
    },
    /** Selects one block, even inside a group. */
    pickOne: (id: string) => setSelected([id]),
    undo: () => {
      const last = past.at(-1)
      if (!last) return
      setDraft(last)
      setPast(past.slice(0, -1))
    },
    /** Takes over what the server made of the saved draft, unless it was changed again meanwhile. */
    saved: (sent: object, layouts: StreamLayoutEntry[]) => {
      const now = layouts.find((one) => one.id === layout.id)
      if (now && sent === latest.current) setDraft(draftOf(now))
    },
    /** New positions and sizes while dragging; undo goes back to the start of the drag. */
    drag: (changes: Map<string, Partial<StreamBlock>>) =>
      setBlocks((blocks) => blocks.map((b) => ({ ...b, ...changes.get(b.id) }))),
    set: (part: Partial<Draft>) => setDraft((d) => ({ ...d, ...part })),
    copy,
    paste,
    duplicate: () => {
      copy()
      paste()
    },
    remove: () => {
      keep()
      setBlocks((blocks) => blocks.filter((b) => !isOn(b)))
      setSelected([])
    },
    layer: (front: boolean) => {
      keep()
      setBlocks((blocks) => {
        const [on, off] = [blocks.filter(isOn), blocks.filter((b) => !isOn(b))]
        return front ? [...off, ...on] : [...on, ...off]
      })
    },
    /** Puts the selected blocks, or those given, into one group. */
    group: (ids: string[] = selected) => {
      const group = newId()
      keep()
      setBlocks((blocks) => blocks.map((b) => (ids.includes(b.id) ? { ...b, group } : b)))
      setSelected(ids)
    },
    nameGroup: (id: string, name: string) => {
      keep()
      setDraft((d) => ({ ...d, groups: [...d.groups.filter((g) => g.id !== id), ...(name ? [{ id, name }] : [])] }))
    },
    nameBlock: (id: string, name: string) => {
      keep()
      setBlocks((blocks) => blocks.map((b) => (b.id === id ? { ...b, name } : b)))
    },
    ungroup: () => edit(() => ({ group: '' })),
    /** Takes one block out of its group. */
    release: (id: string) => {
      keep()
      setBlocks((blocks) => blocks.map((b) => (b.id === id ? { ...b, group: '' } : b)))
    },
    /** Something in the list was dragged elsewhere. */
    dropLayer: (dragged: string, drop: Drop) => {
      keep()
      setBlocks((blocks) => dropped(blocks, dragged, drop))
    },
    lock: (id: string, locked: boolean) => {
      keep()
      setBlocks((blocks) => blocks.map((b) => (b.id === id ? { ...b, locked } : b)))
    },
  }
}

export type Editor = ReturnType<typeof useEditor>
