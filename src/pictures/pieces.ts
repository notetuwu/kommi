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

/** The gallery tab a piece is in, or null. */
export const pieceTab = (piece: Piece) => (piece.kind === 'image' ? piece.work.tab : piece.media.tab)

/** The pieces in one tab, or all of them when no tab is picked. */
export const inTab = (pieces: Piece[], tab: number | null) =>
  tab === null ? pieces : pieces.filter((piece) => pieceTab(piece) === tab)
