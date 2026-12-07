import type { StreamAdmin, StreamBlock } from '../../../../shared/types'
import { useSite } from '../../../site'
import { Button, Switch } from '../../../ui'
import { ContentFields } from './fields/ContentFields'
import { FontField } from './fields/FontField'
import { ColourField, NumberField, PickField, SliderField } from './fields/fields'
import { MovementField } from './fields/MovementField'
import { Section } from './fields/Section'
import { looks } from './templates/looks'

interface Props {
  block: StreamBlock
  onChange: (change: Partial<StreamBlock>) => void
  /** Shows the movement on the canvas. */
  onPlay: () => void
  stream: StreamAdmin
}

/** The settings of one block: what it shows first, finer points folded away. */
export function Inspector({ block: b, onChange, onPlay, stream }: Props) {
  const { accent } = useSite().site.settings
  const lettered = b.kind === 'text' || b.kind === 'queue' || (b.kind === 'progress' && b.steps)
  const image = b.kind === 'preview' || b.kind === 'picture'

  return (
    <>
      {b.kind !== 'box' && (
        <div className="stack tight">
          <ContentFields block={b} onChange={onChange} stream={stream} />
        </div>
      )}
      {b.kind !== 'qr' && (
        <div>
          <span className="label">Look</span>
          <div className="row wrap" style={{ gap: 4, marginTop: 4 }}>
            {looks(accent).map(({ name, part }) => (
              <Button key={name} variant="secondary" size="sm" onClick={() => onChange(part)}>
                {name}
              </Button>
            ))}
          </div>
        </div>
      )}
      <Section title="Position and size" open>
        <div className="stage-fields">
          <NumberField label="From the left" min={-3840} max={3840} value={b.x} onChange={(x) => onChange({ x })} />
          <NumberField label="From the top" min={-3840} max={3840} value={b.y} onChange={(y) => onChange({ y })} />
          <NumberField label="Width" min={10} max={3840} value={b.w} onChange={(w) => onChange({ w })} />
          <NumberField label="Height" min={10} max={3840} value={b.h} onChange={(h) => onChange({ h })} />
        </div>
      </Section>
      {lettered && (
        <Section title="Text style" open>
          <SliderField label="Size" min={8} max={200} value={b.size} onChange={(size) => onChange({ size })} />
          <FontField value={b.font} onChange={(font) => onChange({ font })} />
          <div className="stage-fields">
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
              label="Side"
              value={b.align}
              options={[
                ['left', 'Left'],
                ['center', 'Centre'],
                ['right', 'Right'],
              ]}
              onChange={(align) => onChange({ align })}
            />
            <PickField
              label="Height"
              value={b.valign}
              options={[
                ['top', 'Top'],
                ['middle', 'Middle'],
                ['bottom', 'Bottom'],
              ]}
              onChange={(valign) => onChange({ valign })}
            />
          </div>
          <Switch checked={b.shadow} onChange={(shadow) => onChange({ shadow })} title="Shadow" />
        </Section>
      )}
      <Section title="Colours and frame">
        {!image && b.kind !== 'box' && (
          <ColourField label="Main colour" value={b.color} onChange={(color) => onChange({ color })} />
        )}
        {(b.kind === 'progress' || b.kind === 'queue') && (
          <ColourField label="Highlight" value={b.accent} onChange={(value) => onChange({ accent: value })} />
        )}
        <ColourField label="Background" value={b.background} onChange={(background) => onChange({ background })} />
        <SliderField
          label="Background see-through"
          unit="%"
          min={0}
          max={100}
          value={100 - b.backgroundAlpha}
          onChange={(value) => onChange({ backgroundAlpha: 100 - value })}
        />
        <SliderField
          label="Round corners"
          min={0}
          max={200}
          value={b.radius}
          onChange={(radius) => onChange({ radius })}
        />
        <SliderField
          label="Inner space"
          min={0}
          max={100}
          value={b.padding}
          onChange={(padding) => onChange({ padding })}
        />
        <SliderField label="Frame" min={0} max={40} value={b.border} onChange={(border) => onChange({ border })} />
        {b.border > 0 && (
          <ColourField
            label="Frame colour"
            value={b.borderColor}
            onChange={(borderColor) => onChange({ borderColor })}
          />
        )}
        {b.kind !== 'box' && (
          <SliderField
            label="Whole block see-through"
            unit="%"
            min={0}
            max={100}
            value={100 - b.opacity}
            onChange={(v) => onChange({ opacity: 100 - v })}
          />
        )}
      </Section>
      <Section title="Movement">
        <MovementField
          value={b.animation}
          onPick={(animation) => {
            onChange({ animation })
            onPlay()
          }}
          onPlay={onPlay}
        />
      </Section>
    </>
  )
}
