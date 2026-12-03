import { type CSSProperties, useEffect, useState } from 'react'
import { PIPELINE, STATUS_LABEL, type StreamBlock, type StreamData } from '../../shared/types'
import { fillValues, progressOf } from './values'

const FLEX = { left: 'flex-start', center: 'center', right: 'flex-end' }
const VALIGN = { top: 'flex-start', middle: 'center', bottom: 'flex-end' }

const alpha = (hex: string, percent: number) =>
  `${hex}${Math.round((percent / 100) * 255)
    .toString(16)
    .padStart(2, '0')}`

/** Where a block is and how it looks. */
const styleOf = (b: StreamBlock): CSSProperties => ({
  left: b.x,
  top: b.y,
  width: b.w,
  height: b.h,
  justifyContent: FLEX[b.align],
  alignItems: VALIGN[b.valign],
  padding: b.padding,
  border: b.border ? `${b.border}px solid ${b.borderColor}` : undefined,
  borderRadius: b.radius,
  background: b.backgroundAlpha ? alpha(b.background, b.backgroundAlpha) : undefined,
  color: b.color,
  fontFamily: b.font ? `"${b.font}", var(--font)` : 'var(--font)',
  fontSize: b.size,
  fontWeight: b.weight,
  textAlign: b.align,
  textShadow: b.shadow ? '0 2px 8px rgb(0 0 0 / 0.75)' : undefined,
  opacity: b.opacity / 100,
})

function Progress({ block, data }: { block: StreamBlock; data: StreamData }) {
  const share = progressOf(data)
  if (!block.steps)
    return (
      <div className="stream-bar" style={{ background: alpha(block.color, 25), borderRadius: block.radius }}>
        <div style={{ width: `${share * 100}%`, background: block.accent }} />
      </div>
    )
  // Being requested is not a step worth showing on stream.
  const steps = PIPELINE.slice(1)
  const at = data.current ? steps.indexOf(data.current.status) : -1
  return (
    <div className="stream-steps">
      {steps.map((step, i) => (
        <div key={step} style={{ opacity: i <= at ? 1 : 0.45 }}>
          <span style={{ background: i <= at ? block.accent : alpha(block.color, 40) }} />
          {STATUS_LABEL[step]}
        </div>
      ))}
    </div>
  )
}

function Queue({ block, data }: { block: StreamBlock; data: StreamData }) {
  return (
    <div className="stream-queue">
      {data.queue.slice(0, block.count).map((entry, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: entries carry no id, and their place is what they are
        <div key={i} style={{ color: entry.current ? block.accent : undefined }}>
          <span>
            {i + 1}. {entry.label}
          </span>
          <span style={{ opacity: 0.75 }}>{STATUS_LABEL[entry.status]}</span>
        </div>
      ))}
    </div>
  )
}

function QrCode({ link, dark }: { link: string; dark: string }) {
  const [src, setSrc] = useState('')
  useEffect(() => {
    let moved = false
    void import('qrcode')
      .then(({ toDataURL }) => toDataURL(link, { margin: 2, width: 800, color: { dark, light: '#ffffff' } }))
      .then((url) => !moved && setSrc(url))
      .catch(() => {})
    return () => {
      moved = true
    }
  }, [link, dark])
  return src ? <img src={src} alt="" style={{ objectFit: 'contain' }} /> : null
}

interface Props {
  block: StreamBlock
  data: StreamData
  previewUrl: (imageId: number) => string
  /** The editor stands still, so blocks can be taken hold of. */
  still?: boolean
  /** Moves even in the editor, to show what it does. */
  play?: boolean
}

/** One block of a layout, as it appears on stream. */
export function BlockView({ block, data, previewUrl, still, play }: Props) {
  const fit: CSSProperties = { objectFit: block.cover ? 'cover' : 'contain', borderRadius: block.radius }
  const previewId = data.current?.previewId ?? null
  const inside = () => {
    if (block.kind === 'text') return <span className="stream-text">{fillValues(block.text, data)}</span>
    if (block.kind === 'progress') return <Progress block={block} data={data} />
    if (block.kind === 'queue') return <Queue block={block} data={data} />
    if (block.kind === 'qr') return <QrCode link={block.link || `${data.site}/request`} dark={block.color} />
    if (block.kind === 'picture')
      return block.picture ? <img src={`/api/public/stream-images/${block.picture}`} alt="" style={fit} /> : null
    if (block.kind === 'preview' && previewId !== null) return <img src={previewUrl(previewId)} alt="" style={fit} />
    return null
  }
  // Nothing is drawn around a picture that is not there.
  if (!still && block.kind === 'preview' && previewId === null) return null
  return (
    <div
      className={`stream-block ${block.kind} ${still && !play ? '' : `anim-${block.animation}`}`}
      id={`block-${block.id}`}
      style={styleOf(block)}
    >
      {inside()}
      {still && ((block.kind === 'preview' && previewId === null) || (block.kind === 'picture' && !block.picture)) && (
        <span className="stream-missing">{block.kind === 'preview' ? 'No preview picture' : 'No picture yet'}</span>
      )}
    </div>
  )
}
