// A picture big, over everything: scroll to zoom (towards the pointer), drag to move it when zoomed, double-click to
// zoom in or back out; a click outside it or Escape closes it. Several pictures can be gone through with the arrows or
// the keys, with a strip of them all along the bottom; each shows at once in a small version, and the full one replaces
// it as soon as that has loaded. Fingers pinch to zoom, drag a zoomed picture, and swipe sideways to the next one.
import { ChevronLeft, ChevronRight, Download, Film, Music, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { attachGestures } from './lightbox-gestures'

export interface LightboxItem {
  /** What to show at once (usually the small version). */
  src: string
  /** The full picture, swapped in when it has loaded. */
  full?: string
  /** Small version for the strip along the bottom. */
  thumb?: string
  title?: string
  /** When given, the bar offers the picture as a download. */
  downloadUrl?: string
  /** A recording or a video in place of a picture: played, not zoomed. `src` is its address. */
  media?: 'audio' | 'video'
}

/** How to zoom, in words: for a mouse (fingers pinch and drag without being told). */
const mouseHint = (text: string) => (window.matchMedia('(pointer: coarse)').matches ? '' : text)

export function Lightbox({
  items,
  index,
  onIndex,
  onClose,
}: {
  items: LightboxItem[]
  index: number
  onIndex: (index: number) => void
  onClose: () => void
}) {
  const boxRef = useRef<HTMLDivElement>(null)
  const imgRef = useRef<HTMLImageElement>(null)
  const stripRef = useRef<HTMLDivElement>(null)
  const [shown, setShown] = useState(false)
  const [src, setSrc] = useState(items[index]?.src ?? '')
  const [hint, setHint] = useState('')
  const many = items.length > 1
  const item = items[index]

  // The handlers below are attached once; they read the newest props through this.
  const live = useRef({ index, count: items.length, onIndex, onClose })

  live.current = { index, count: items.length, onIndex, onClose }
  const view = useRef({ scale: 1, x: 0, y: 0, dragged: false })

  const apply = useCallback(() => {
    const img = imgRef.current
    if (!img) return
    const { scale, x, y } = view.current

    img.style.transform = `translate(${x}px, ${y}px) scale(${scale})`
    img.classList.toggle('zoomed', scale > 1)
  }, [])

  // Which picture is shown. Its full version loads in the background and replaces it when ready (unless they've moved on).
  const small = item?.src
  const full = item?.full
  const media = item?.media
  useEffect(() => {
    if (small === undefined) return

    if (media) {
      setHint('')
      return
    }

    Object.assign(view.current, { scale: 1, x: 0, y: 0 })
    apply()
    setSrc(small)
    stripRef.current
      ?.querySelector<HTMLElement>(`button[data-i="${index}"]`)
      ?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' })

    if (!full || full === small) {
      setHint(mouseHint('Scroll to zoom · drag to move'))
      return
    }

    let moved = false

    setHint('Loading the full picture…')
    const big = new Image()
    big.onload = () => {
      if (moved) return
      setSrc(full)
      setHint(mouseHint('Scroll to zoom · drag to move'))
    }

    big.onerror = () => !moved && setHint(mouseHint('Scroll to zoom · drag to move'))
    big.src = full

    return () => {
      moved = true
    }
  }, [index, small, full, media, apply])

  // Attached once, when the viewer opens.
  useEffect(() => {
    if (boxRef.current && imgRef.current)
      return attachGestures(boxRef.current, imgRef.current, view.current, live, apply, setShown)
  }, [apply])

  if (!item) return null
  const count = [many ? `${index + 1} / ${items.length}` : '', item.title].filter(Boolean).join(' · ')

  // Over an open window too (a modal window is above everything else on the page, even a fixed layer in the body).
  return createPortal(
    <div
      ref={boxRef}
      className={`lightbox ${many ? 'gallery' : ''} ${shown ? 'show' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Image viewer"
    >
      <div className="lightbox-stage">
        <img ref={imgRef} src={src} alt={item.title ?? ''} draggable={false} hidden={!!item.media} />
      </div>
      {/* Beside the stage, not in it, so its zoom and swipe never take the player's clicks. */}
      {item.media && (
        <div className={`lightbox-media ${item.media}`}>
          {item.media === 'video' ? (
            // biome-ignore lint/a11y/useMediaCaption: the artist's own recordings come without captions
            <video key={item.src} src={item.src} controls autoPlay />
          ) : (
            <>
              <Music />
              {/* biome-ignore lint/a11y/useMediaCaption: the artist's own recordings come without captions */}
              <audio key={item.src} src={item.src} controls autoPlay />
            </>
          )}
        </div>
      )}
      <button type="button" className="lightbox-x" title="Close (Esc)" aria-label="Close">
        <X />
      </button>
      {many && (
        <>
          <button
            type="button"
            className="lightbox-nav prev"
            title="Previous (←)"
            aria-label="Previous image"
            onClick={() => onIndex((index - 1 + items.length) % items.length)}
          >
            <ChevronLeft />
          </button>
          <button
            type="button"
            className="lightbox-nav next"
            title="Next (→)"
            aria-label="Next image"
            onClick={() => onIndex((index + 1) % items.length)}
          >
            <ChevronRight />
          </button>
        </>
      )}
      {(count || hint || item.downloadUrl) && (
        <div className="lightbox-bar">
          {item.downloadUrl && (
            <a className="lightbox-btn" href={item.downloadUrl} download>
              <Download />
              Download
            </a>
          )}
          {count && <span className="lightbox-count">{count}</span>}
          {hint && <span className="hint">{hint}</span>}
        </div>
      )}
      {many && (
        <div ref={stripRef} className="lightbox-strip">
          {items.map((it, i) => (
            <button
              key={it.src}
              type="button"
              data-i={i}
              className={i === index ? 'on' : ''}
              onClick={() => onIndex(i)}
              aria-label={`Image ${i + 1}`}
            >
              {it.media ? (
                <span className="lightbox-strip-media">{it.media === 'video' ? <Film /> : <Music />}</span>
              ) : (
                <img src={it.thumb || it.src} alt="" loading="lazy" draggable={false} />
              )}
            </button>
          ))}
        </div>
      )}
    </div>,
    document.querySelector<HTMLElement>('dialog[open]') ?? document.body,
  )
}
