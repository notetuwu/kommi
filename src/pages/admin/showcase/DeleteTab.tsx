import { useId, useState } from 'react'
import type { GalleryTab } from '../../../../shared/types'
import { api } from '../../../api'
import { useSaveShowcase } from '../../../api/save'
import { Button, Checkbox } from '../../../ui'

interface Props {
  tab: GalleryTab
  /** How many pieces are in the tab. */
  pieces: number
  /** Deleted, or the artist changed their mind. */
  onDone: () => void
}

/** Asks before a tab is deleted, and whether what is in it goes too. */
export function DeleteTab({ tab, pieces, onDone }: Props) {
  const box = useId()
  const [withPieces, setWithPieces] = useState(true)
  const gone = pieces > 0 && withPieces
  const remove = useSaveShowcase({
    save: () => api.deleteGalleryTab({ tabId: tab.id, pieces: gone }),
    done: gone ? 'Tab and its pieces deleted' : 'Tab deleted',
    onSaved: onDone,
  })

  const many = pieces === 1 ? 'the 1 piece' : `all ${pieces} pieces`

  return (
    <div className="stack">
      <p>
        Delete the tab <strong>{tab.name}</strong>? {pieces === 0 && 'There is nothing in it.'}
      </p>
      {pieces > 0 && (
        <label className="row" htmlFor={box} style={{ alignItems: 'flex-start', gap: 10, cursor: 'pointer' }}>
          <Checkbox id={box} checked={withPieces} onChange={(e) => setWithPieces(e.target.checked)} />
          <span>
            <strong style={{ fontWeight: 600 }}>Also delete {many} in it</strong>
            <span className="muted small" style={{ display: 'block' }}>
              {withPieces
                ? 'They are removed from your gallery for good. This cannot be undone.'
                : 'They stay in your gallery, under All, without a tab.'}
            </span>
          </span>
        </label>
      )}
      <div className="modal-actions">
        <Button variant="secondary" onClick={onDone} disabled={remove.isPending}>
          Cancel
        </Button>
        <Button variant="danger" onClick={() => remove.mutate()} loading={remove.isPending}>
          {gone ? 'Delete tab and pieces' : 'Delete tab'}
        </Button>
      </div>
    </div>
  )
}
