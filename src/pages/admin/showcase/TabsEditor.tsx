import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { MAX_GALLERY_TABS } from '../../../../shared/schemas/showcase'
import type { GalleryTab } from '../../../../shared/types'
import { api } from '../../../api'
import { useSaveShowcase } from '../../../api/save'
import { Button, Modal } from '../../../ui'
import { DeleteTab } from './DeleteTab'

/** Names to start from, for a gallery without tabs. None is made until the artist picks it. */
const STARTERS = ['Fanart', 'Personal work', 'Commissions']

/** One tab: its name, typed over to rename it, and buttons to move or delete it. */
function TabRow({
  tab,
  onMove,
  onDelete,
  first,
  last,
}: {
  tab: GalleryTab
  onMove: (by: number) => void
  onDelete: () => void
  first: boolean
  last: boolean
}) {
  const [name, setName] = useState(tab.name)
  const rename = useSaveShowcase({ save: (next: string) => api.renameGalleryTab(tab.id, next), done: 'Tab renamed' })

  const save = () => {
    if (!name.trim()) setName(tab.name)
    else if (name.trim() !== tab.name) rename.mutate(name)
  }

  return (
    <div className="line-item">
      <input
        className="input grow"
        value={name}
        onChange={(e) => setName(e.target.value)}
        onBlur={save}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        maxLength={30}
        aria-label="Tab name"
      />
      <Button variant="ghost" size="icon" aria-label="Move up" disabled={first} onClick={() => onMove(-1)}>
        <ArrowUp />
      </Button>
      <Button variant="ghost" size="icon" aria-label="Move down" disabled={last} onClick={() => onMove(1)}>
        <ArrowDown />
      </Button>
      <Button variant="ghost" size="icon" aria-label={`Delete ${tab.name}`} onClick={onDelete}>
        <Trash2 />
      </Button>
    </div>
  )
}

/** Adding, renaming, sorting and deleting the tabs of the gallery. */
interface Props {
  tabs: GalleryTab[]
  /** How many pieces each tab holds, by its id. */
  counts: Map<number, number>
  onClose: () => void
}

export function TabsEditor({ tabs, counts, onClose }: Props) {
  const [name, setName] = useState('')
  /** The tab the artist is about to delete, while they are asked. */
  const [deleting, setDeleting] = useState<GalleryTab | null>(null)
  const add = useSaveShowcase({ save: api.addGalleryTab, done: 'Tab added', onSaved: () => setName('') })
  const order = useSaveShowcase({ save: api.orderGalleryTabs })
  const full = tabs.length >= MAX_GALLERY_TABS

  /** Swaps a tab with its neighbour; visitors see them in this order. */
  const move = (at: number, by: number) => {
    const ids = tabs.map((tab) => tab.id)

    ;[ids[at], ids[at + by]] = [ids[at + by], ids[at]]
    order.mutate(ids)
  }

  if (deleting)
    return (
      <Modal title="Delete this tab?" onClose={onClose}>
        <DeleteTab tab={deleting} pieces={counts.get(deleting.id) ?? 0} onDone={() => setDeleting(null)} />
      </Modal>
    )

  return (
    <Modal title="Gallery tabs" onClose={onClose}>
      <div className="stack">
        <p className="muted small">
          Sort your gallery page into kinds, such as fanart, personal work or commissions. Visitors pick a tab at the
          top of the page; a tab shows there once it has a piece in it.
        </p>
        {tabs.length > 0 && (
          <div>
            {tabs.map((tab, at) => (
              <TabRow
                key={tab.id}
                tab={tab}
                first={at === 0}
                last={at === tabs.length - 1}
                onMove={(by) => move(at, by)}
                onDelete={() => setDeleting(tab)}
              />
            ))}
          </div>
        )}
        {tabs.length === 0 && (
          <div className="row wrap">
            <span className="muted small">Start with:</span>
            {STARTERS.map((starter) => (
              <Button key={starter} variant="secondary" size="sm" onClick={() => add.mutate(starter)}>
                {starter}
              </Button>
            ))}
          </div>
        )}
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault()
            if (name.trim()) add.mutate(name)
          }}
        >
          <input
            className="input grow"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={30}
            placeholder={full ? `All ${MAX_GALLERY_TABS} tabs in use` : 'A new tab, like Sketches'}
            aria-label="Name of the new tab"
            disabled={full}
          />
          <Button type="submit" variant="secondary" loading={add.isPending} disabled={full || !name.trim()}>
            <Plus />
            Add tab
          </Button>
        </form>
        <div className="modal-actions">
          <Button onClick={onClose}>Done</Button>
        </div>
      </div>
    </Modal>
  )
}
