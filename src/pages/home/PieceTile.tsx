import { Music, Play } from 'lucide-react'
import { showcaseMediaUrl, workUrl } from '../../api'
import type { Piece } from '../../pictures/pieces'

/** What a piece looks like in the grid: the picture, a video's first frame, or a recording's title. */
export function PieceTile({ piece }: { piece: Piece }) {
  if (piece.kind === 'image') {
    const { work } = piece
    return (
      <img src={workUrl(work.id, 'thumb')} alt={work.title} width={work.width} height={work.height} loading="lazy" />
    )
  }

  if (piece.kind === 'video') {
    return (
      <span className="piece-video">
        {/* A frame from just after the start, as its picture. */}
        <video src={`${showcaseMediaUrl(piece.media.id)}#t=0.5`} preload="metadata" muted playsInline tabIndex={-1} />
        <Play className="piece-play" />
      </span>
    )
  }

  return (
    <span className="piece-audio">
      <Music />
      {piece.media.title && <span className="piece-audio-title">{piece.media.title}</span>}
    </span>
  )
}
