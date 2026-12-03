import { ArrowDown, ArrowUp, Copy, Trash2 } from 'lucide-react'
import { STREAM_VALUES, type StreamBlock } from '../../../../shared/types'
import { Button, Field, Switch } from '../../../ui'
import { ColourField, NumberField, PickField } from './fields'
import { PictureField } from './PictureField'
import { KIND_LABEL } from './presets'

interface Props {
  block: StreamBlock
  onChange: (change: Partial<StreamBlock>) => void
  onCopy: () => void
  onRemove: () => void
  /** To the front, or to the back. */
  onLayer: (front: boolean) => void
}

const FONTS: [string, string][] = [
  ['DM Sans Variable', 'DM Sans'],
  ['Fraunces Variable', 'Fraunces'],
  ['Fredoka Variable', 'Fredoka'],
  ['Arial', 'Arial'],
  ['Georgia', 'Georgia'],
  ['Courier New', 'Courier New'],
  ['Comic Sans MS', 'Comic Sans'],
  ['Impact', 'Impact'],
]

/** Everything that can be set on the selected block. */
export function Inspector({ block: b, onChange, onCopy, onRemove, onLayer }: Props) {
  const lettered = b.kind === 'text' || b.kind === 'queue' || (b.kind === 'progress' && b.steps)
  const image = b.kind === 'preview' || b.kind === 'picture'
  return (
    <div className="card pad stack">
      <div className="row between">
        <h3>{KIND_LABEL[b.kind]}</h3>
        <span className="row" style={{ gap: 2 }}>
          <Button
            variant="ghost"
            size="icon"
            title="To the front"
            aria-label="To the front"
            onClick={() => onLayer(true)}
          >
            <ArrowUp />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            title="To the back"
            aria-label="To the back"
            onClick={() => onLayer(false)}
          >
            <ArrowDown />
          </Button>
          <Button variant="ghost" size="icon" title="Duplicate" aria-label="Duplicate" onClick={onCopy}>
            <Copy />
          </Button>
          <Button variant="ghost" size="icon" title="Delete" aria-label="Delete" onClick={onRemove}>
            <Trash2 />
          </Button>
        </span>
      </div>

      {b.kind === 'text' && (
        <Field label="Text" hint="Press a live value to add it.">
          <textarea
            className="input"
            rows={3}
            maxLength={500}
            value={b.text}
            onChange={(e) => onChange({ text: e.target.value })}
          />
          <span className="row wrap" style={{ gap: 4, marginTop: 6 }}>
            {Object.entries(STREAM_VALUES).map(([name, meaning]) => (
              <button
                key={name}
                type="button"
                className="chip stage-value"
                title={meaning}
                onClick={() => onChange({ text: `${b.text}{${name}}` })}
              >
                {name}
              </button>
            ))}
          </span>
        </Field>
      )}
      {b.kind === 'qr' && (
        <Field label="Leads to" hint="Empty leads to your request form.">
          <input
            className="input"
            maxLength={300}
            value={b.link}
            onChange={(e) => onChange({ link: e.target.value })}
          />
        </Field>
      )}
      {b.kind === 'picture' && <PictureField onPicture={(picture) => onChange({ picture })} />}
      {image && (
        <Switch
          checked={b.cover}
          onChange={(cover) => onChange({ cover })}
          title="Fill the block"
          description="Parts that stick out are cut off."
        />
      )}
      {b.kind === 'progress' && (
        <Switch
          checked={b.steps}
          onChange={(steps) => onChange(steps ? { steps, h: Math.max(b.h, 70) } : { steps })}
          title="Show every step"
          description="Off shows one bar."
        />
      )}

      <div className="stage-fields">
        {lettered && (
          <>
            <Field label="Font">
              <input
                className="input"
                list="stream-fonts"
                value={b.font}
                maxLength={60}
                placeholder="Standard"
                onChange={(e) => onChange({ font: e.target.value.replace(/[^\p{L}\p{N} _-]/gu, '') })}
              />
              <datalist id="stream-fonts">
                {FONTS.map(([value, name]) => (
                  <option key={value} value={value}>
                    {name}
                  </option>
                ))}
              </datalist>
            </Field>
            <NumberField label="Size" min={8} max={400} value={b.size} onChange={(size) => onChange({ size })} />
            <PickField
              label="Thickness"
              value={b.weight}
              options={[
                [300, 'Thin'],
                [500, 'Normal'],
                [600, 'Medium'],
                [700, 'Bold'],
                [900, 'Heavy'],
              ]}
              onChange={(weight) => onChange({ weight })}
            />
            <PickField
              label="Across"
              value={b.align}
              options={[
                ['left', 'Left'],
                ['center', 'Centre'],
                ['right', 'Right'],
              ]}
              onChange={(align) => onChange({ align })}
            />
            <PickField
              label="Up and down"
              value={b.valign}
              options={[
                ['top', 'Top'],
                ['middle', 'Middle'],
                ['bottom', 'Bottom'],
              ]}
              onChange={(valign) => onChange({ valign })}
            />
          </>
        )}
        {b.kind === 'queue' && (
          <NumberField label="Entries" min={1} max={20} value={b.count} onChange={(count) => onChange({ count })} />
        )}
        {!image && b.kind !== 'box' && (
          <ColourField label="Colour" value={b.color} onChange={(color) => onChange({ color })} />
        )}
        {(b.kind === 'progress' || b.kind === 'queue') && (
          <ColourField label="Highlight" value={b.accent} onChange={(accent) => onChange({ accent })} />
        )}
        <ColourField label="Background" value={b.background} onChange={(background) => onChange({ background })} />
        <NumberField
          label="Background %"
          min={0}
          max={100}
          value={b.backgroundAlpha}
          onChange={(backgroundAlpha) => onChange({ backgroundAlpha })}
        />
        <NumberField label="Border" min={0} max={40} value={b.border} onChange={(border) => onChange({ border })} />
        <ColourField
          label="Border colour"
          value={b.borderColor}
          onChange={(borderColor) => onChange({ borderColor })}
        />
        <NumberField
          label="Round corners"
          min={0}
          max={500}
          value={b.radius}
          onChange={(radius) => onChange({ radius })}
        />
        <NumberField
          label="Inner space"
          min={0}
          max={200}
          value={b.padding}
          onChange={(padding) => onChange({ padding })}
        />
        <NumberField
          label="Visible %"
          min={0}
          max={100}
          value={b.opacity}
          onChange={(opacity) => onChange({ opacity })}
        />
        <PickField
          label="Movement"
          value={b.animation}
          options={[
            ['none', 'None'],
            ['fade', 'Fade in'],
            ['slide', 'Slide in'],
            ['pulse', 'Pulse'],
            ['float', 'Float'],
          ]}
          onChange={(animation) => onChange({ animation })}
        />
        <NumberField label="Left" min={-1920} max={1920} value={b.x} onChange={(x) => onChange({ x })} />
        <NumberField label="Top" min={-1080} max={1080} value={b.y} onChange={(y) => onChange({ y })} />
        <NumberField label="Width" min={10} max={3840} value={b.w} onChange={(w) => onChange({ w })} />
        <NumberField label="Height" min={10} max={2160} value={b.h} onChange={(h) => onChange({ h })} />
      </div>
      {lettered && (
        <Switch checked={b.shadow} onChange={(shadow) => onChange({ shadow })} title="Shadow behind the text" />
      )}
      <p className="muted small">
        In custom CSS, this block is <code>#block-{b.id}</code>.
      </p>
    </div>
  )
}
