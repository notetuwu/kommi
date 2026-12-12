import type { ShowcaseMedia, Work } from '../../shared/types'
import { showcaseMediaUrl, workUrl } from '../api'
import type { LightboxItem } from './lightbox'

/** One piece of the portfolio: a picture, or a recording or video. */
export type Piece = { kind: 'image'; work: Work } | { kind: 'audio' | 'video'; media: ShowcaseMedia }

/** Pictures, recordings and videos together, in the order set in Showcase (newest first where none was set). */
export function piecesOf(works: Work[], media: ShowcaseMedia[]): Piece[] {
  const all: Piece[] = [
    ...works.map((work) => ({ kind: 'image' as const, work })),
    ...media.map((m) => ({ kind: m.kind, media: m })),
  ]

  const of = (piece: Piece) => (piece.kind === 'image' ? piece.work : piece.media)

  return all.sort((a, b) => of(a).sort - of(b).sort || of(b).createdAt.localeCompare(of(a).createdAt))
}

export const pieceKey = (piece: Piece) => (piece.kind === 'image' ? `w${piece.work.id}` : `m${piece.media.id}`)
export const pieceTitle = (piece: Piece) => (piece.kind === 'image' ? piece.work.title : piece.media.title)

/** A piece as the viewer shows it. */
export const toLightbox = (piece: Piece): LightboxItem =>
  piece.kind === 'image'
    ? {
        src: workUrl(piece.work.id, 'thumb'),
        full: workUrl(piece.work.id),
        thumb: workUrl(piece.work.id, 'thumb'),
        title: piece.work.title,
      }
    : { src: showcaseMediaUrl(piece.media.id), title: piece.media.title, media: piece.kind }

/** Starred to be shown at the top of the home page. */
export const isFeatured = (piece: Piece) => (piece.kind === 'image' ? piece.work.featured : piece.media.featured)

/** The tab of the gallery page a piece is in, or null for past work on the front page. */
export const pieceTab = (piece: Piece) => (piece.kind === 'image' ? piece.work.tab : piece.media.tab)

/** Shown on the gallery page: in a tab, and not starred (a highlight is only a highlight). */
export const inGallery = (piece: Piece) => !isFeatured(piece) && pieceTab(piece) !== null

/** Past work on the front page: neither a highlight nor in a tab of the gallery page. */
export const isPastWork = (piece: Piece) => !isFeatured(piece) && pieceTab(piece) === null

/** The pieces in one tab of the gallery page. */
export const inTab = (pieces: Piece[], tab: number | null) => pieces.filter((piece) => pieceTab(piece) === tab)
