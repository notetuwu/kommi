import { Film, Music, X } from 'lucide-react'
import { useRef } from 'react'
import { formatBytes } from '../../../lib'
import { useToast } from '../../../ui'

const MAX_MEDIA_BYTES = 500 * 1024 * 1024

/** Attaching one sound or video file to an update: the button, and the file once it is picked. */
export function MediaTool({
  file,
  progress,
  onFile,
}: {
  file: File | null
  /** How far the upload is, from 0 to 1, while it runs. */
  progress: number | null
  onFile: (file: File | null) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const toast = useToast()
  if (file) {
    const Icon = file.type.startsWith('video') ? Film : Music
    return (
      <span className="composer-tool text on media-chip" title={file.name}>
        <Icon />
        <span className="media-name">{file.name}</span>
        <span className="muted small">
          {progress === null ? formatBytes(file.size) : `${Math.round(progress * 100)}%`}
        </span>
        {progress === null && (
          <button type="button" className="media-remove" aria-label="Remove the file" onClick={() => onFile(null)}>
            <X />
          </button>
        )}
      </span>
    )
  }

  return (
    <>
      <button
        type="button"
        className="composer-tool text"
        onClick={() => input.current?.click()}
        title="Share a recording or a video: MP3, WAV, OGG, FLAC, M4A, MP4, MOV or WebM, up to 500 MB"
      >
        <Music />
        Audio or video
      </button>
      <input
        ref={input}
        type="file"
        accept="audio/*,video/*,.mp3,.wav,.ogg,.flac,.m4a,.mp4,.mov,.webm"
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          const picked = e.target.files?.[0]

          e.target.value = ''
          if (!picked) return
          if (picked.size > MAX_MEDIA_BYTES) return toast('Files can be up to 500 MB.', 'error')
          onFile(picked)
        }}
      />
    </>
  )
}
