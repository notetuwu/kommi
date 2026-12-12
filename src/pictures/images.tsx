import { ImagePlus, Star, X } from 'lucide-react'
import { type DragEvent, useEffect, useId, useMemo, useState } from 'react'
import { t } from '../i18n'
import { useToast } from '../ui'

export const MAX_IMAGE_BYTES = import.meta.env.DEV ? Number.POSITIVE_INFINITY : 10 * 1024 * 1024
const ACCEPT = 'image/jpeg,image/png,image/webp,image/gif'

export const IMAGE_ACCEPT = ACCEPT
/** For an upload button that takes as many pictures as are chosen; they are then sent a few at a time. */
export const ANY_NUMBER = Number.MAX_SAFE_INTEGER
const ACCEPTED = ACCEPT.split(',')

/** Keeps only usable image files and explains what was left out. The server checks again. */
export function useImageFilter() {
  const toast = useToast()
  return (incoming: File[], room: number): File[] => {
    const images = incoming.filter((f) => ACCEPTED.includes(f.type))
    const small = images.filter((f) => f.size <= MAX_IMAGE_BYTES)
    if (images.length < incoming.length) toast(t('common.images.onlyImages'), 'error')
    else if (small.length < images.length) toast(t('common.images.tooBig'), 'error')
    else if (small.length > room) toast(t('common.images.room', { count: room }), 'error')

    return small.slice(0, Math.max(0, room))
  }
}

/** Drop zone with previews, for choosing images before a form is sent. */
export function ImagePicker({
  files,
  onChange,
  max = 8,
  compact,
}: {
  files: File[]
  onChange: (files: File[]) => void
  max?: number
  /** One slim line instead of the tall drop area. */
  compact?: boolean
}) {
  const filter = useImageFilter()
  const [over, setOver] = useState(false)
  const previews = useMemo(() => files.map((file) => URL.createObjectURL(file)), [files])
  useEffect(
    () => () => {
      for (const url of previews) URL.revokeObjectURL(url)
    },
    [previews],
  )

  const add = (incoming: File[]) => onChange([...files, ...filter(incoming, max - files.length)])
  const drop = (e: DragEvent) => {
    e.preventDefault()
    setOver(false)
    add([...e.dataTransfer.files])
  }

  return (
    <div className="stack tight">
      {files.length < max && (
        <label
          className={`dropzone ${compact ? 'compact' : ''} ${over ? 'over' : ''}`}
          onDragOver={(e) => {
            e.preventDefault()
            setOver(true)
          }}
          onDragLeave={() => setOver(false)}
          onDrop={drop}
        >
          <ImagePlus />
          <span>
            <strong>{t('common.images.add')}</strong> {t('common.images.drop')}
          </span>
          {!compact && <span className="small">{t('common.images.limits', { max })}</span>}
          <input
            type="file"
            accept={ACCEPT}
            multiple
            onChange={(e) => {
              add([...(e.target.files ?? [])])
              e.target.value = ''
            }}
          />
        </label>
      )}
      {files.length > 0 && (
        <div className="thumbs">
          {files.map((file, i) => (
            <div key={previews[i]} className="thumb">
              <img src={previews[i]} alt={file.name} />
              <button
                type="button"
                className="remove"
                aria-label={t('common.images.remove', { name: file.name })}
                onClick={() => onChange(files.filter((_, n) => n !== i))}
              >
                <X />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/** Button that opens the file chooser and hands back the chosen images straight away. */
export function UploadButton({
  onFiles,
  busy,
  label,
  room = 8,
  className = 'btn secondary sm',
}: {
  onFiles: (files: File[]) => void
  busy?: boolean
  label: string
  room?: number
  className?: string
}) {
  const filter = useImageFilter()
  return (
    <label className={className} style={{ cursor: busy ? 'progress' : 'pointer', opacity: busy ? 0.6 : 1 }}>
      <ImagePlus />
      {busy ? 'Uploading...' : label}
      <input
        type="file"
        accept={ACCEPT}
        multiple
        disabled={busy}
        className="sr-only"
        onChange={(e) => {
          const chosen = filter([...(e.target.files ?? [])], room)
          e.target.value = ''
          if (chosen.length) onFiles(chosen)
        }}
      />
    </label>
  )
}

export { Lightbox, type LightboxItem } from './lightbox'

export function Stars({ rating }: { rating: number }) {
  return (
    <span className="stars" role="img" aria-label={t('common.images.stars', { count: rating })}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={n <= rating ? '' : 'off'} fill="currentColor" />
      ))}
    </span>
  )
}

export function StarInput({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const name = useId()
  return (
    <fieldset className="stars pick" aria-label={t('common.images.rating')}>
      {[1, 2, 3, 4, 5].map((n) => (
        <label key={n}>
          <input
            type="radio"
            className="sr-only"
            name={name}
            checked={value === n}
            onChange={() => onChange(n)}
            aria-label={t('common.images.stars', { count: n })}
          />
          <Star className={n <= value ? '' : 'off'} fill="currentColor" />
        </label>
      ))}
    </fieldset>
  )
}
