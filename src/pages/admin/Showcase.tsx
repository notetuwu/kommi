import { useQuery } from '@tanstack/react-query'
import { ImagePlus, Images, MessageSquareHeart, Plus, Star } from 'lucide-react'
import { useState } from 'react'
import { api } from '../../api'
import { queries } from '../../api/queries'
import { useSaveShowcase } from '../../api/save'
import { Lightbox, UploadButton } from '../../pictures/images'
import { isFeatured, type Piece, pieceKey, piecesOf, toLightbox } from '../../pictures/pieces'
import { ask, Button, Empty, Loader } from '../../ui'
import { MediaUploadButton } from './showcase/MediaCard'
import { PieceGrid } from './showcase/PieceGrid'
import { ReviewEditor, ReviewRow } from './showcase/Reviews'

/** How many pieces fit at the top of the home page. The server holds to the same number. */
const MAX_HIGHLIGHTS = 3

export default function Showcase() {
  const { data } = useQuery(queries.showcase())
  const room = MAX_HIGHLIGHTS - piecesOf(data?.works ?? [], data?.media ?? []).filter(isFeatured).length
  const [viewing, setViewing] = useState<number | null>(null)
  const [addingReview, setAddingReview] = useState(false)

  const upload = useSaveShowcase({
    save: api.addWorks,
    done: (_data, files: File[]) => (files.length === 1 ? 'Image added' : `${files.length} images added`),
  })

  /** Pictures added straight to the highlights: stored like any other, then starred, as far as there is room. */
  const uploadHighlights = useSaveShowcase({
    save: async (files: File[]) => {
      const before = new Set((data?.works ?? []).map((work) => work.id))
      let showcase = await api.addWorks(files)
      const added = showcase.works.filter((work) => !before.has(work.id)).slice(0, room)

      for (const work of added) showcase = await api.featurePiece({ key: `w${work.id}`, featured: true })
      return showcase
    },
    done: 'Added to your highlights',
  })

  const rename = useSaveShowcase({
    save: ({ id, title }: { id: number; title: string }) => api.updateWork(id, title),
    done: 'Title saved',
  })

  const remove = useSaveShowcase({ save: api.deleteWork, done: 'Image removed' })

  if (!data) return <Loader />
  const pieces = piecesOf(data.works, data.media)
  const highlights = pieces.filter(isFeatured)
  const pastWork = pieces.filter((piece) => !isFeatured(piece))
  /** A grid counts within its own section; the viewer goes through everything. */
  const view = (piece: Piece) => setViewing(pieces.findIndex((other) => pieceKey(other) === pieceKey(piece)))
  const grid = (section: Piece[]) => (
    <PieceGrid
      pieces={section}
      onOpen={(index) => view(section[index])}
      onTitle={(id, title) => rename.mutate({ id, title })}
      onDelete={async (id) => {
        if (await ask('Remove this image from your showcase?')) remove.mutate(id)
      }}
    />
  )

  const pending = data.reviews.filter((r) => !r.approved)
  const published = data.reviews.filter((r) => r.approved)

  return (
    <div className="stack" style={{ maxWidth: 980, margin: '0 auto' }}>
      <div>
        <h1 className="admin-title">Showcase</h1>
        <p className="muted" style={{ marginTop: 4 }}>
          What visitors see on your home page: your past work and what clients say about you.
        </p>
      </div>

      <div className="card pad">
        <div className="card-head">
          <h3>
            <Star /> Highlights
          </h3>
          {room > 0 ? (
            <UploadButton
              onFiles={(files) => uploadHighlights.mutate(files)}
              busy={uploadHighlights.isPending}
              label="Add highlight"
              room={room}
            />
          ) : (
            <Button variant="secondary" size="sm" disabled title="Remove a highlight to add another">
              <ImagePlus />
              All {MAX_HIGHLIGHTS} in use
            </Button>
          )}
        </div>
        <p className="muted small" style={{ marginBottom: 12 }}>
          Up to {MAX_HIGHLIGHTS} pictures for the top of your home page. They are separate from your past work: add them
          here, and they are not shown again in the gallery. Without any, the example card is shown instead.
        </p>
        {highlights.length > 0 && grid(highlights)}
      </div>

      <div className="card pad">
        <div className="card-head">
          <h3>
            <Images /> Past work
          </h3>
          <div className="row">
            <MediaUploadButton />
            <UploadButton onFiles={(files) => upload.mutate(files)} busy={upload.isPending} label="Add images" />
          </div>
        </div>
        {pastWork.length === 0 ? (
          <Empty icon={Images} title="No artwork yet">
            Add finished pieces: pictures, or recordings and videos. They make up the gallery on your home page.
          </Empty>
        ) : (
          <>
            <p className="muted small" style={{ marginBottom: 12 }}>
              The gallery on your home page. Drag a piece to move it.
            </p>
            {grid(pastWork)}
          </>
        )}
      </div>

      <div className="card pad">
        <div className="card-head">
          <h3>
            <MessageSquareHeart /> Reviews
          </h3>
          <Button variant="secondary" size="sm" onClick={() => setAddingReview(true)}>
            <Plus />
            Add review
          </Button>
        </div>
        <p className="muted small" style={{ marginBottom: 6 }}>
          Clients can leave a review from their tracking page once a commission is completed. Nothing shows on your page
          until you approve it.
        </p>

        {pending.length > 0 && (
          <>
            <p className="small" style={{ fontWeight: 650, margin: '14px 0 2px' }}>
              Waiting for your approval
            </p>
            {pending.map((review) => (
              <ReviewRow key={review.id} review={review} />
            ))}
          </>
        )}
        {published.length > 0 && (
          <>
            <p className="small" style={{ fontWeight: 650, margin: '14px 0 2px' }}>
              On your page
            </p>
            {published.map((review) => (
              <ReviewRow key={review.id} review={review} />
            ))}
          </>
        )}
        {data.reviews.length === 0 && <p className="muted small">No reviews yet.</p>}
      </div>

      {viewing !== null && (
        <Lightbox
          items={pieces.map(toLightbox)}
          index={viewing}
          onIndex={setViewing}
          onClose={() => setViewing(null)}
        />
      )}
      {addingReview && <ReviewEditor onClose={() => setAddingReview(false)} />}
    </div>
  )
}
