import type { ShowcaseMedia, Work } from '../shared/types'
import { showcaseMediaUrl, workUrl } from './api'
import type { LightboxItem } from './lightbox'

/** One piece of the portfolio: a picture, or a recording or video. */
export type Piece = { kind: 'image'; work: Work } | { kind: 'audio' | 'video'; media: ShowcaseMedia }

/** Pictures, recordings and videos together, newest first. */
export function piecesOf(works: Work[], media: ShowcaseMedia[]): Piece[] {
  const all: Piece[] = [
    ...works.map((work) => ({ kind: 'image' as const, work })),
    ...media.map((m) => ({ kind: m.kind, media: m })),
  ]
  const when = (piece: Piece) => (piece.kind === 'image' ? piece.work.createdAt : piece.media.createdAt)
  return all.sort((a, b) => when(b).localeCompare(when(a)))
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
