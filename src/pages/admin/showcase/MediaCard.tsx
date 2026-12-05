import { Film, Music, Trash2, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import type { Showcase, ShowcaseMedia } from '../../../../shared/types'
import { api, showcaseMediaUrl, uploadShowcaseMedia } from '../../../api'
import { useSaveShowcase } from '../../../api/save'
import { Button } from '../../../ui'

/** One sound or video piece with its editable title. */
function MediaRow({
  media,
  onTitle,
  onDelete,
}: {
  media: ShowcaseMedia
  onTitle: (t: string) => void
  onDelete: () => void
}) {
  const [title, setTitle] = useState(media.title)
  return (
    <div className="showcase-media-row">
      {media.kind === 'video' ? (
        // biome-ignore lint/a11y/useMediaCaption: the artist's own recordings come without captions
        <video src={showcaseMediaUrl(media.id)} controls preload="metadata" />
      ) : (
        // biome-ignore lint/a11y/useMediaCaption: the artist's own recordings come without captions
        <audio src={showcaseMediaUrl(media.id)} controls preload="metadata" />
      )}
      <input
        className="input"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onBlur={() => title.trim() !== media.title && onTitle(title)}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        maxLength={120}
        placeholder="Add a title"
        aria-label="Title"
      />
      <Button variant="ghost" size="icon" aria-label="Remove" onClick={onDelete}>
        <Trash2 />
      </Button>
    </div>
  )
}

/** Recordings and videos shown in the portfolio on your home page, under the pictures. */
export function MediaCard({ data }: { data: Showcase }) {
  const input = useRef<HTMLInputElement>(null)
  const [progress, setProgress] = useState(0)
  const upload = useSaveShowcase({
    save: (file: File) => uploadShowcaseMedia(file, file.name.replace(/\.[^.]+$/, ''), setProgress),
    done: 'Added to your portfolio',
  })
  const rename = useSaveShowcase({
    save: ({ id, title }: { id: number; title: string }) => api.updateShowcaseMedia(id, title),
    done: 'Title saved',
  })
  const remove = useSaveShowcase({ save: api.deleteShowcaseMedia, done: 'Removed' })

  return (
    <div className="card pad stack">
      <div className="card-head" style={{ marginBottom: 0 }}>
        <h3>
          <Music /> Sound and video
        </h3>
        <Button variant="secondary" size="sm" loading={upload.isPending} onClick={() => input.current?.click()}>
          {!upload.isPending && <Upload />}
          {upload.isPending ? `${Math.round(progress * 100)}%` : 'Add a recording or video'}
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
      </div>
      {data.media.length === 0 ? (
        <p className="muted small">
          <Film style={{ width: 14, height: 14, verticalAlign: -2 }} /> For voice reels, songs, animations and other
          work that is not a picture: MP3, WAV, OGG, FLAC, M4A, MP4, MOV or WebM, up to 500 MB. It shows in your
          portfolio under the pictures.
        </p>
      ) : (
        data.media.map((media) => (
          <MediaRow
            key={media.id}
            media={media}
            onTitle={(title) => rename.mutate({ id: media.id, title })}
            onDelete={() => window.confirm('Remove this from your portfolio?') && remove.mutate(media.id)}
          />
        ))
      )}
    </div>
  )
}
