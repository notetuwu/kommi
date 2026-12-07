import { Trash2 } from 'lucide-react'
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import type { Update } from '../../shared/types'
import { timeAgo } from '../lib'
import { Lightbox } from '../pictures/lightbox'
import { Button } from '../ui'
import { Emotes } from './emotes'

/**
 * The conversation on a commission, laid out like a chat: oldest at the top, newest at the bottom, in a
 * panel that scrolls on its own so a long exchange never stretches the page. Used on both the client's
 * tracking page and the artist's commission page.
 */
export function Thread({
  updates,
  imageUrl,
  mediaUrl,
  names,
  me,
  onDelete,
  downloadUrl,
  footer,
}: {
  /** Newest first, as the server sends them. */
  updates: Update[]
  imageUrl: (imageId: number, size: 'thumb' | 'full') => string
  /** Where a sound or video file of an update is played from. */
  mediaUrl: (mediaId: number) => string
  /** How each side is labelled for whoever is reading. */
  names: { artist: string; client: string }
  /** Which side the reader is; their own messages sit on the right. */
  me: 'artist' | 'client'
  onDelete?: (update: Update) => void
  /** When given, the viewer offers each image as a download. */
  downloadUrl?: (imageId: number) => string
  /** Something to show under a message: whether it was approved, or the buttons to answer it. */
  footer?: (update: Update) => ReactNode
}) {
  const [viewing, setViewing] = useState<{ update: Update; index: number } | null>(null)
  const list = useRef<HTMLUListElement>(null)
  const newest = updates[0]?.id
  const toBottom = useCallback(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight
  }, [])

  // Keep the latest message in view, on opening and whenever a new one arrives.
  useEffect(() => {
    if (newest !== undefined) toBottom()
  }, [newest, toBottom])

  return (
    <>
      <ul className="thread" ref={list}>
        {[...updates].reverse().map((u) => (
          <li key={u.id} className={`${u.author} ${u.author === me ? 'mine' : ''}`}>
            <div className="thread-head">
              <strong>{names[u.author]}</strong>
              <time dateTime={u.createdAt}>{timeAgo(u.createdAt)}</time>
              {onDelete && (
                <Button variant="ghost" size="icon" aria-label="Delete" onClick={() => onDelete(u)}>
                  <Trash2 />
                </Button>
              )}
            </div>
            {u.message && (
              <div className="prewrap">
                <Emotes>{u.message}</Emotes>
              </div>
            )}
            {u.images.length > 0 && (
              <div className="thread-images" style={{ marginTop: u.message ? 8 : 2 }}>
                {u.images.map((image, index) => (
                  <button
                    key={image.id}
                    type="button"
                    onClick={() => setViewing({ update: u, index })}
                    aria-label="View image"
                  >
                    {/* The panel scrolls down before pictures have loaded; follow the newest ones down. */}
                    <img src={imageUrl(image.id, 'thumb')} alt="" onLoad={() => u.id === newest && toBottom()} />
                  </button>
                ))}
              </div>
            )}
            {u.media.map((m) =>
              m.kind === 'video' ? (
                // biome-ignore lint/a11y/useMediaCaption: the artist's own recordings come without captions
                <video key={m.id} className="thread-media" src={mediaUrl(m.id)} controls preload="metadata" />
              ) : (
                <div key={m.id} className="thread-media">
                  <span className="muted small">{m.name}</span>
                  {/* biome-ignore lint/a11y/useMediaCaption: the artist's own recordings come without captions */}
                  <audio src={mediaUrl(m.id)} controls preload="metadata" />
                </div>
              ),
            )}
            {footer?.(u)}
          </li>
        ))}
      </ul>
      {viewing && (
        <Lightbox
          items={viewing.update.images.map((image) => ({
            src: imageUrl(image.id, 'thumb'),
            full: imageUrl(image.id, 'full'),
            thumb: imageUrl(image.id, 'thumb'),
            downloadUrl: downloadUrl?.(image.id),
          }))}
          index={viewing.index}
          onIndex={(index) => setViewing({ ...viewing, index })}
          onClose={() => setViewing(null)}
        />
      )}
    </>
  )
}
