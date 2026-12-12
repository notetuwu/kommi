import { Music, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import type { ShowcaseMedia } from '../../../../shared/types'
import { api, uploadShowcaseMedia } from '../../../api'
import { useSaveShowcase } from '../../../api/save'
import { ask, Button } from '../../../ui'
import { PieceTile } from '../../home/PieceTile'

/** Adds a recording or a video to the portfolio (into `tab`, when one is picked), with how far the upload is. */
export function MediaUploadButton({ tab }: { tab: number | null }) {
  const input = useRef<HTMLInputElement>(null)
  const [progress, setProgress] = useState(0)
  const upload = useSaveShowcase({
    save: (file: File) => uploadShowcaseMedia(file, { title: file.name.replace(/\.[^.]+$/, ''), tab }, setProgress),
    done: 'Added to your portfolio',
  })

  return (
    <>
      <Button
        variant="secondary"
        size="sm"
        loading={upload.isPending}
        title="MP3, WAV, OGG, FLAC, M4A, MP4, MOV or WebM, up to 500 MB"
        onClick={() => input.current?.click()}
      >
        {!upload.isPending && <Music />}
        {upload.isPending ? `${Math.round(progress * 100)}%` : 'Add audio or video'}
      </Button>
      <input
        ref={input}
        type="file"
        accept="audio/*,video/*,.mp3,.wav,.ogg,.flac,.m4a,.mp4,.mov,.webm"
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''

          if (file) {
            setProgress(0)
            upload.mutate(file)
          }
        }}
      />
    </>
  )
}

/** A recording or a video in the portfolio grid, with its editable title; like a picture's card. */
export function MediaCard({ media, onOpen }: { media: ShowcaseMedia; onOpen: () => void }) {
  const [title, setTitle] = useState(media.title)
  const rename = useSaveShowcase({
    save: (next: string) => api.updateShowcaseMedia(media.id, next),
    done: 'Title saved',
  })

  const remove = useSaveShowcase({ save: () => api.deleteShowcaseMedia(media.id), done: 'Removed' })

  return (
    <div className="work-card">
      <div className="thumb">
        <button type="button" className="open" onClick={onOpen} aria-label="Play">
          <PieceTile piece={{ kind: media.kind, media }} />
        </button>
        <button
          type="button"
          className="remove"
          aria-label="Remove"
          onClick={async () => (await ask('Remove this from your portfolio?')) && remove.mutate()}
        >
          <Trash2 />
        </button>
      </div>
      <input
        className="input"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onBlur={() => title.trim() !== media.title && rename.mutate(title)}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        maxLength={120}
        placeholder="Add a title"
        aria-label="Title"
      />
    </div>
  )
}
