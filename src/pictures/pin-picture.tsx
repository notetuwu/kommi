import { Maximize, Minus, Plus } from 'lucide-react'
import { type MouseEvent, useEffect } from 'react'
import { t } from '../i18n'
import { Button } from '../ui'
import { usePinDrag } from './pin-drag'
import { MAX_ZOOM, useZoom } from './pin-zoom'

interface Spot {
  key: number
  number: number
  x: number
  y: number
  done?: boolean
}

interface PictureProps {
  src: string
  spots: Spot[]
  selected: number | null
  onSelect: (key: number) => void
  /** When given, a click on the picture places a new pin there. */
  onPlace?: (x: number, y: number) => void
  /** When given, pins can be moved. */
  onMove?: (key: number, x: number, y: number) => void
}

interface PinProps {
  spot: Spot
  on: boolean
  onSelect: (key: number) => void
  onMove?: (key: number, x: number, y: number) => void
}

function PinOnPicture({ spot, on, onSelect, onMove }: PinProps) {
  const { handlers, wasDragged } = usePinDrag(spot, onMove && ((x, y) => onMove(spot.key, x, y)))
  return (
    <button
      type="button"
      className={`pin ${spot.done ? 'done' : ''} ${on ? 'on' : ''} ${onMove ? 'movable' : ''}`}
      style={{ left: `${spot.x * 100}%`, top: `${spot.y * 100}%` }}
      title={onMove && t('track.pins.move')}
      // Letting go after a drag is not a click.
      onClick={() => wasDragged() || onSelect(spot.key)}
      {...handlers}
    >
      {spot.number}
    </button>
  )
}

/** A picture with numbered pins on it, which can be zoomed. */
export function PinnedPicture({ src, spots, selected, onSelect, onPlace, onMove }: PictureProps) {
  const { frame, picture, zoom, zoomTo, pan, wasPanned, frameStyle, pictureStyle } = useZoom()
  const place = (e: MouseEvent<HTMLElement>) => {
    if (wasPanned()) return
    const box = e.currentTarget.getBoundingClientRect()
    const share = (value: number) => Math.min(1, Math.max(0, value))
    onPlace?.(share((e.clientX - box.left) / box.width), share((e.clientY - box.top) / box.height))
  }

  // Picked in the list while zoomed in somewhere else: bring it into view.
  useEffect(() => {
    const view = frame.current?.getBoundingClientRect()
    const pin = selected === null ? null : frame.current?.querySelector('.pin.on')?.getBoundingClientRect()
    if (!frame.current || !view || !pin) return
    const x = pin.left + pin.width / 2
    const y = pin.top + pin.height / 2
    if (x > view.left && x < view.right && y > view.top && y < view.bottom) return
    frame.current.scrollBy({ left: x - view.left - view.width / 2, top: y - view.top - view.height / 2 })
  }, [selected, frame])

  return (
    <div className="pin-stage">
      <div ref={frame} className="pin-frame" style={frameStyle}>
        <div
          ref={picture}
          className={`pin-picture ${onPlace ? 'placing' : ''} ${zoom > 1 ? 'zoomed' : ''}`}
          style={pictureStyle}
        >
          {/* biome-ignore lint/a11y/noStaticElementInteractions: see the next line */}
          {/* biome-ignore lint/a11y/useKeyWithClickEvents: placing a pin needs a pointer; the message box says the same in words */}
          <img src={src} alt="" draggable={false} onClick={place} {...pan} />
          {spots.map((spot) => (
            <PinOnPicture key={spot.key} spot={spot} on={spot.key === selected} onSelect={onSelect} onMove={onMove} />
          ))}
        </div>
      </div>
      <div className="pin-zoom">
        <Button
          variant="secondary"
          size="icon"
          aria-label={t('track.pins.zoomOut')}
          disabled={zoom === 1}
          onClick={() => zoomTo(zoom / 1.5)}
        >
          <Minus />
        </Button>
        <Button
          variant="secondary"
          size="icon"
          aria-label={t('track.pins.zoomIn')}
          disabled={zoom >= MAX_ZOOM}
          onClick={() => zoomTo(zoom * 1.5)}
        >
          <Plus />
        </Button>
        <Button
          variant="secondary"
          size="icon"
          aria-label={t('track.pins.whole')}
          title={t('track.pins.whole')}
          disabled={zoom === 1}
          onClick={() => zoomTo(1)}
        >
          <Maximize />
        </Button>
      </div>
    </div>
  )
}
