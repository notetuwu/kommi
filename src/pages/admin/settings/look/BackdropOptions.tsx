import { Eye, EyeOff, Move } from 'lucide-react'
import { type PointerEvent, useRef } from 'react'
import type { Look } from '../../../../../shared/look'
import { turnedTransform } from '../../../../look/turned'
import { Button, Switch, useTheme } from '../../../../ui'
import { Choice, Range } from '../LookParts'
import { ColumnOptions } from './ColumnOptions'

interface Props {
  look: Look
  setLook: (change: Partial<Look>) => void
  /** The live preview of the whole site beside the settings. */
  preview: boolean
  onPreview: (open: boolean) => void
}

const within = (value: number) => Math.round(Math.min(100, Math.max(0, value)))

/** How a background picture is shown: where it sits, how much shows through, and the column the page lies on. */
export function BackdropOptions({ look, setLook, preview, onPreview }: Props) {
  const theme = useTheme()
  const fills = look.backgroundFit === 'cover'
  const drag = useRef<{ x: number; y: number; fromX: number; fromY: number } | null>(null)

  // Dragging the small picture moves the real one: pulling it right brings its left side into view.
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!fills) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { x: e.clientX, y: e.clientY, fromX: look.backgroundX, fromY: look.backgroundY }
  }

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const from = drag.current
    if (!from) return
    const box = e.currentTarget.getBoundingClientRect()
    // On a turned picture, "right" and "down" are turned with it.
    const angle = (look.backgroundRotate * Math.PI) / 180
    const [dx, dy] = [e.clientX - from.x, e.clientY - from.y]
    const across = dx * Math.cos(angle) + dy * Math.sin(angle)
    const down = dy * Math.cos(angle) - dx * Math.sin(angle)

    setLook({
      backgroundX: within(from.fromX - (across / box.width) * 100),
      backgroundY: within(from.fromY - (down / box.height) * 100),
    })
  }

  const column = Math.max(look.veil, Math.min(90, look.panelOpacity - 6))
  const place = fills ? `${look.backgroundX}% ${look.backgroundY}%` : 'center top'
  const turned = look.backgroundRotate !== 0
  const moved = look.backgroundX !== 50 || look.backgroundY !== 0 || look.backgroundZoom !== 100 || turned
  const zoomed = fills ? `scale(${look.backgroundZoom / 100})` : undefined

  return (
    <>
      <div className="row between wrap" style={{ gap: 8 }}>
        <span className="label">How it looks in {theme} mode</span>
        <Button variant="secondary" size="sm" aria-pressed={preview} onClick={() => onPreview(!preview)}>
          {preview ? <EyeOff /> : <Eye />}
          {preview ? 'Hide full preview' : 'Preview the whole page'}
        </Button>
      </div>
      <div
        className={`backdrop-preview ${fills ? 'movable' : ''}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={() => {
          drag.current = null
        }}
      >
        <span
          className={turned ? 'backdrop-picture turned' : 'backdrop-picture'}
          style={{
            backgroundSize: fills ? 'cover' : '25%',
            backgroundRepeat: fills ? 'no-repeat' : 'repeat',
            backgroundPosition: place,
            transform: turned ? turnedTransform(look) : zoomed,
            transformOrigin: turned ? 'center' : place,
          }}
        />
        <div
          className={`backdrop-column ${look.column} line-${look.columnLine}`}
          style={{ background: `color-mix(in srgb, var(--bg) ${column}%, transparent)` }}
        >
          <div
            className="card"
            style={{
              background: `color-mix(in srgb, var(--surface) ${look.panelOpacity}%, transparent)`,
              backdropFilter: look.panelBlur && look.panelOpacity < 100 ? 'blur(8px)' : 'none',
            }}
          >
            <strong>A panel on your page</strong>
            <p className="muted small">This is how text sits on top of your picture.</p>
          </div>
        </div>
        {fills && (
          <span className="backdrop-move">
            <Move /> Drag to move the picture
          </span>
        )}
      </div>
      <div>
        <span className="label">Size</span>
        <div className="row wrap" style={{ marginTop: 8, gap: 10 }}>
          <Choice
            label="Size"
            value={look.backgroundFit}
            onPick={(backgroundFit) => setLook({ backgroundFit })}
            options={[
              ['cover', 'Fill the screen'],
              ['tile', 'Repeat as a pattern'],
            ]}
          />
          {(fills ? moved : turned) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setLook({ backgroundX: 50, backgroundY: 0, backgroundZoom: 100, backgroundRotate: 0 })}
            >
              Put the picture back
            </Button>
          )}
        </div>
      </div>
      {fills && (
        <Range
          label="Zoom"
          hint="Brings the picture closer. Drag the small picture above to choose the part that stays in view."
          value={look.backgroundZoom}
          min={100}
          max={300}
          onChange={(backgroundZoom) => setLook({ backgroundZoom })}
        />
      )}
      <Range
        label="Rotate"
        hint="Turns the picture, to the right or to the left. It always reaches into every corner of the screen."
        value={look.backgroundRotate}
        min={-180}
        max={180}
        unit="°"
        onChange={(backgroundRotate) => setLook({ backgroundRotate })}
      />
      <div className="form-grid">
        <Range
          label="Soften the picture"
          hint="Lays your page colour over it, so text and panels stand out."
          value={look.veil}
          min={0}
          max={95}
          onChange={(veil) => setLook({ veil })}
        />
        <Range
          label="How solid the panels are"
          hint="Lower lets more of the picture show through them."
          value={look.panelOpacity}
          min={40}
          max={100}
          onChange={(panelOpacity) => setLook({ panelOpacity })}
        />
      </div>
      <ColumnOptions look={look} setLook={setLook} />
      <Switch
        checked={look.backgroundFixed}
        onChange={(backgroundFixed) => setLook({ backgroundFixed })}
        title="Keep the picture still"
        description="The page scrolls over it. When off, the picture scrolls along with the page."
      />
      <Switch
        checked={look.panelBlur}
        onChange={(panelBlur) => setLook({ panelBlur })}
        title="Frosted panels"
        description="Panels blur what is behind them, which keeps text easy to read."
      />
    </>
  )
}
