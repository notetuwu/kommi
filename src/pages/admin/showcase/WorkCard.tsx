import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { Work } from '../../../../shared/types'
import { workUrl } from '../../../api'

/** One gallery image with its editable title. */
export function WorkCard({
  work,
  onOpen,
  onTitle,
  onDelete,
}: {
  work: Work
  onOpen: () => void
  onTitle: (title: string) => void
  onDelete: () => void
}) {
  const [title, setTitle] = useState(work.title)
  return (
    <div className="work-card">
      <div className="thumb">
        <button type="button" className="open" onClick={onOpen} aria-label="View image">
          <img src={workUrl(work.id, 'thumb')} alt={work.title} loading="lazy" />
        </button>
        <button type="button" className="remove" onClick={onDelete} aria-label="Remove image">
          <Trash2 />
        </button>
      </div>
      <input
        className="input"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onBlur={() => title.trim() !== work.title && onTitle(title)}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        maxLength={120}
        placeholder="Add a title"
        aria-label="Title"
      />
    </div>
  )
}
