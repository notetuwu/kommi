import { useQuery } from '@tanstack/react-query'
import { Images, MessageSquareHeart, Plus } from 'lucide-react'
import { useState } from 'react'
import { api, workUrl } from '../../api'
import { queries } from '../../api/queries'
import { useSaveShowcase } from '../../api/save'
import { Lightbox, UploadButton } from '../../images'
import { Button, Empty, Loader } from '../../ui'
import { MediaCard } from './showcase/MediaCard'
import { ReviewEditor, ReviewRow } from './showcase/Reviews'
import { WorkCard } from './showcase/WorkCard'

export default function Showcase() {
  const { data } = useQuery(queries.showcase())
  const [viewing, setViewing] = useState<number | null>(null)
  const [addingReview, setAddingReview] = useState(false)

  const upload = useSaveShowcase({
    save: api.addWorks,
    done: (_data, files: File[]) => (files.length === 1 ? 'Image added' : `${files.length} images added`),
  })
  const rename = useSaveShowcase({
    save: ({ id, title }: { id: number; title: string }) => api.updateWork(id, title),
    done: 'Title saved',
  })
  const remove = useSaveShowcase({ save: api.deleteWork, done: 'Image removed' })

  if (!data) return <Loader />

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
            <Images /> Past work
          </h3>
          <UploadButton onFiles={(files) => upload.mutate(files)} busy={upload.isPending} label="Add images" />
        </div>
        {data.works.length === 0 ? (
          <Empty icon={Images} title="No artwork yet">
            Add a few finished pieces. The newest three also appear at the top of your home page.
          </Empty>
        ) : (
          <div className="work-grid">
            {data.works.map((work, i) => (
              <WorkCard
                key={work.id}
                work={work}
                onOpen={() => setViewing(i)}
                onTitle={(title) => rename.mutate({ id: work.id, title })}
                onDelete={() => {
                  if (window.confirm('Remove this image from your gallery?')) remove.mutate(work.id)
                }}
              />
            ))}
          </div>
        )}
      </div>

      <MediaCard data={data} />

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
          items={data.works.map((work) => ({
            src: workUrl(work.id, 'thumb'),
            full: workUrl(work.id),
            thumb: workUrl(work.id, 'thumb'),
            title: work.title,
          }))}
          index={viewing}
          onIndex={setViewing}
          onClose={() => setViewing(null)}
        />
      )}
      {addingReview && <ReviewEditor onClose={() => setAddingReview(false)} />}
    </div>
  )
}
