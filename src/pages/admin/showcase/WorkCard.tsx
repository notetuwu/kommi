import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { Work } from '../../../../shared/types'
import { api, workUrl } from '../../../api'
import { useSaveShowcase } from '../../../api/save'
import { ask } from '../../../ui'

/** One gallery image with its editable title; like a recording's card. */
export function WorkCard({ work, onOpen }: { work: Work; onOpen: () => void }) {
  const [title, setTitle] = useState(work.title)
  const rename = useSaveShowcase({ save: (next: string) => api.updateWork(work.id, next), done: 'Title saved' })
  const remove = useSaveShowcase({ save: () => api.deleteWork(work.id), done: 'Image removed' })

  return (
    <div className="work-card">
      <div className="thumb">
        <button type="button" className="open" onClick={onOpen} aria-label="View image">
          <img src={workUrl(work.id, 'thumb')} alt={work.title} loading="lazy" />
        </button>
        <button
          type="button"
          className="remove"
          aria-label="Remove image"
          onClick={async () => (await ask('Remove this image from your showcase?')) && remove.mutate()}
        >
          <Trash2 />
        </button>
      </div>
      <input
        className="input"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onBlur={() => title.trim() !== work.title && rename.mutate(title)}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        maxLength={120}
        placeholder="Add a title"
        aria-label="Title"
      />
    </div>
  )
}
