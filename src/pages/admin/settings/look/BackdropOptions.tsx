import { Eye, EyeOff, Move } from 'lucide-react'
import { type PointerEvent, useRef } from 'react'
import type { Look } from '../../../../../shared/look'
import { Button, Switch, useTheme } from '../../../../ui'
import { Choice, Range } from '../LookParts'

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
    setLook({
      backgroundX: within(from.fromX - ((e.clientX - from.x) / box.width) * 100),
      backgroundY: within(from.fromY - ((e.clientY - from.y) / box.height) * 100),
    })
  }

  const column = Math.max(look.veil, Math.min(90, look.panelOpacity - 6))
  const place = fills ? `${look.backgroundX}% ${look.backgroundY}%` : 'center top'
  const moved = look.backgroundX !== 50 || look.backgroundY !== 0 || look.backgroundZoom !== 100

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
          className="backdrop-picture"
          style={{
            backgroundSize: fills ? 'cover' : '25%',
            backgroundRepeat: fills ? 'no-repeat' : 'repeat',
            backgroundPosition: place,
            transform: fills ? `scale(${look.backgroundZoom / 100})` : undefined,
            transformOrigin: place,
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
          {fills && moved && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setLook({ backgroundX: 50, backgroundY: 0, backgroundZoom: 100 })}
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
      <div className="form-grid">
        <div>
          <span className="label">The column behind your page</span>
          <div style={{ marginTop: 8 }}>
            <Choice
              label="The column behind your page"
              value={look.column}
              onPick={(column) => setLook({ column })}
              options={[
                ['soft', 'Soft edges'],
                ['straight', 'Straight'],
                ['floating', 'Floating'],
                ['none', 'None'],
              ]}
            />
          </div>
          <p className="muted small" style={{ marginTop: 8 }}>
            {look.column === 'soft' && 'A band of your page colour that fades into the picture at its sides.'}
            {look.column === 'straight' && 'A band with clean edges from the top of the page to the bottom.'}
            {look.column === 'floating' && 'A rounded panel with the picture showing all the way round it.'}
            {look.column === 'none' && 'No band: the picture runs behind everything, and only the panels cover it.'}
          </p>
        </div>
        {(look.column === 'straight' || look.column === 'floating') && (
          <div>
            <span className="label">Line along its edges</span>
            <div style={{ marginTop: 8 }}>
              <Choice
                label="Line along its edges"
                value={look.columnLine}
                onPick={(columnLine) => setLook({ columnLine })}
                options={[
                  ['none', 'None'],
                  ['sides', 'Left and right'],
                  ['around', 'All round'],
                ]}
              />
            </div>
          </div>
        )}
      </div>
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
