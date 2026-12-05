import type { ShowcaseMedia } from '../../../shared/types'
import { showcaseMediaUrl } from '../../api'

/** Recordings and videos in the portfolio: a player each, with its title. */
export function MediaPieces({ media }: { media: ShowcaseMedia[] }) {
  return (
    <div className="media-pieces">
      {media.map((piece) => (
        <figure key={piece.id} className={`media-piece card ${piece.kind}`}>
          {piece.kind === 'video' ? (
            // biome-ignore lint/a11y/useMediaCaption: the artist's own recordings come without captions
            <video src={showcaseMediaUrl(piece.id)} controls preload="metadata" />
          ) : (
            // biome-ignore lint/a11y/useMediaCaption: the artist's own recordings come without captions
            <audio src={showcaseMediaUrl(piece.id)} controls preload="metadata" />
          )}
          {piece.title && <figcaption>{piece.title}</figcaption>}
        </figure>
      ))}
    </div>
  )
}
