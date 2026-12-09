import type { CSSProperties } from 'react'
import type { CardLook } from '../../shared/types'
import { cardPictureUrl } from '../api'

/**
 * The card's own picture as a background, zoomed and moved as the artist set it. The picture has the
 * card's shape, so at 100% it fills the card exactly and only a zoomed-in one has room to move.
 */
export function cardPictureStyle(look: CardLook): CSSProperties | undefined {
  if (!look.picture) return undefined

  return {
    backgroundImage: `url("${cardPictureUrl(look.picture)}")`,
    backgroundSize: `${look.pictureZoom}%`,
    backgroundPosition: `${look.pictureX}% ${look.pictureY}%`,
  }
}
