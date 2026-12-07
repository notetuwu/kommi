import { Circle, Square, ZoomIn, ZoomOut } from 'lucide-react'
import { type PointerEvent, useEffect, useId, useRef, useState } from 'react'
import { Button, Loader, Modal, Slider } from '../../../../ui'

/** The square the picture is arranged in, in screen pixels, and the size of the icon that is made from it. */
const STAGE = 300
const ICON = 512
const MAX_ZOOM = 4

interface Props {
  file: File
  onClose: () => void
  /** The finished icon. The file as it was chosen, when this browser cannot open it to arrange it. */
  onDone: (icon: File) => void
}

/**
 * Arranging a new app icon before it is stored: drag the picture to move it, zoom in or out, and
 * round the corners anywhere from square to a circle.
 */
export function IconEditor({ file, onClose, onDone }: Props) {
  const [picture, setPicture] = useState<HTMLImageElement | null>(null)
  // 1 fills the square; below that the whole picture fits in, with clear edges.
  const [zoom, setZoom] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  /** 0 is square, 100 a circle. */
  const [round, setRound] = useState(0)
  const drag = useRef<{ x: number; y: number } | null>(null)
  const [zoomId, roundId] = [useId(), useId()]

  useEffect(() => {
    const address = URL.createObjectURL(file)
    const image = new Image()

    image.onload = () => setPicture(image)
    // A kind of picture only the server can read: it is stored as it is, fitted in whole.
    image.onerror = () => onDone(file)
    image.src = address

    return () => URL.revokeObjectURL(address)
  }, [file, onDone])

  if (!picture) {
    return (
      <Modal title="Arrange your app icon" onClose={onClose}>
        <Loader />
      </Modal>
    )
  }

  const fill = STAGE / Math.min(picture.naturalWidth, picture.naturalHeight)
  const minZoom =
    Math.min(picture.naturalWidth, picture.naturalHeight) / Math.max(picture.naturalWidth, picture.naturalHeight)
  const size = { width: picture.naturalWidth * fill * zoom, height: picture.naturalHeight * fill * zoom }
  /** The picture never leaves a gap it does not have to: it can only be moved as far as it overhangs. */
  const within = (value: number, length: number) => {
    const spare = Math.max(0, (length - STAGE) / 2)
    return Math.min(spare, Math.max(-spare, value))
  }

  const at = { x: within(offset.x, size.width), y: within(offset.y, size.height) }
  const zoomTo = (next: number) => setZoom(Math.min(MAX_ZOOM, Math.max(minZoom, next)))

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { x: e.clientX - at.x, y: e.clientY - at.y }
  }

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (drag.current) setOffset({ x: e.clientX - drag.current.x, y: e.clientY - drag.current.y })
  }

  const finish = () => {
    const canvas = document.createElement('canvas')

    canvas.width = canvas.height = ICON
    const pen = canvas.getContext('2d')
    if (!pen) return onDone(file)
    const k = ICON / STAGE

    pen.beginPath()
    pen.roundRect(0, 0, ICON, ICON, (round / 100) * (ICON / 2))
    pen.clip()
    pen.imageSmoothingQuality = 'high'

    pen.drawImage(
      picture,
      ICON / 2 + (at.x - size.width / 2) * k,
      ICON / 2 + (at.y - size.height / 2) * k,
      size.width * k,
      size.height * k,
    )

    canvas.toBlob((blob) => onDone(blob ? new File([blob], 'icon.png', { type: 'image/png' }) : file), 'image/png')
  }

  return (
    <Modal title="Arrange your app icon" onClose={onClose}>
      <div className="stack">
        <div className="icon-editor">
          <div
            className="icon-stage"
            style={{ width: STAGE, height: STAGE }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={() => {
              drag.current = null
            }}
            onWheel={(e) => zoomTo(zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08))}
          >
            <img
              src={picture.src}
              alt=""
              draggable={false}
              style={{ ...size, transform: `translate(calc(-50% + ${at.x}px), calc(-50% + ${at.y}px))` }}
            />
            {/* The line is the edge of the icon; what lies outside it is dimmed and will be cut away. */}
            <span className="icon-mask" style={{ borderRadius: `${round / 2}%` }} />
          </div>
          <label
            className="icon-round"
            htmlFor={roundId}
            title="How round the corners are: square at the bottom, a circle at the top"
          >
            <Circle aria-hidden="true" />
            <span className="icon-round-track" style={{ height: STAGE - 56 }}>
              <Slider id={roundId} min={0} max={100} value={round} onChange={setRound} />
            </span>
            <Square aria-hidden="true" />
            <span className="sr-only">Rounded corners</span>
          </label>
          <label className="icon-zoom" htmlFor={zoomId} title="Zoom">
            <ZoomOut aria-hidden="true" />
            <Slider
              id={zoomId}
              min={0}
              max={100}
              value={Math.round(((zoom - minZoom) / (MAX_ZOOM - minZoom)) * 100)}
              onChange={(value) => zoomTo(minZoom + (value / 100) * (MAX_ZOOM - minZoom))}
            />
            <ZoomIn aria-hidden="true" />
            <span className="sr-only">Zoom</span>
          </label>
        </div>
        <p className="muted small">
          Drag the picture to move it. The line shows the icon; the darkened parts are cut away. Phones round the
          corners of a square icon themselves.
        </p>
        <div className="modal-actions" style={{ marginTop: 4 }}>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={finish}>Use this icon</Button>
        </div>
      </div>
    </Modal>
  )
}
