import { useMemo } from 'react'
import { useSite } from '../../../../site'
import { BlockView } from '../../../../stream/BlockView'
import { withSample } from '../../../../stream/values'
import { fromParts } from './presets'
import type { Template } from './templates'

interface Props {
  template: Template
  disabled: boolean
  onPick: () => void
}

const WIDTH = 240
const HEIGHT = 136

/** A ready-made layout, drawn small. */
export function TemplateTile({ template, disabled, onPick }: Props) {
  const { accent, artistName } = useSite().site.settings
  const blocks = useMemo(() => fromParts(template.parts, accent), [template, accent])
  const scale = Math.min(WIDTH / template.width, HEIGHT / template.height)
  const data = withSample({
    artist: artistName,
    open: true,
    slotsLeft: 2,
    site: window.location.origin,
    current: null,
    queue: [],
  })

  return (
    <button type="button" className="template-tile" disabled={disabled} onClick={onPick}>
      <span className="picture" aria-hidden="true" style={{ height: HEIGHT }}>
        <span className="stage dark" style={{ width: template.width * scale, height: template.height * scale }}>
          <span
            className="stream-canvas"
            style={{ width: template.width, height: template.height, scale: String(scale) }}
          >
            {blocks.map((block) => (
              <BlockView key={block.id} block={block} data={data} previewUrl={() => ''} still />
            ))}
          </span>
        </span>
      </span>
      <strong>{template.name}</strong>
      <span className="muted small">{template.about}</span>
    </button>
  )
}
