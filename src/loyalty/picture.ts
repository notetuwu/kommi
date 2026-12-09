import type { CSSProperties } from 'react'
import type { CardLook } from '../../shared/types'
import { cardPictureUrl } from '../api'

/**
 * The card's own picture as a background, zoomed, moved and dimmed as the artist set it. The picture has
 * the card's shape, so at 100% it fills the card exactly and only a zoomed-in one has room to move. The
 * dimming is a dark layer over it, so stamps and writing stand out on a busy picture.
 */
export function cardPictureStyle(look: CardLook): CSSProperties | undefined {
  if (!look.picture) return undefined

  const veil = `rgb(0 0 0 / ${look.pictureDim / 100})`

  return {
    backgroundImage: `linear-gradient(${veil}, ${veil}), url("${cardPictureUrl(look.picture)}")`,
    backgroundSize: `100%, ${look.pictureZoom}%`,
    backgroundPosition: `0 0, ${look.pictureX}% ${look.pictureY}%`,
    backgroundRepeat: 'no-repeat',
  }
}
