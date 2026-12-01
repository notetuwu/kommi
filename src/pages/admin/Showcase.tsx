import { Images, MessageSquareHeart, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { Showcase as ShowcaseData } from '../../../shared/types'
import { api, workUrl } from '../../api'
import { Lightbox, UploadButton } from '../../images'
import { useSite } from '../../site'
import { Button, Empty, Loader, useToast } from '../../ui'
import { ReviewEditor, ReviewRow, type Run } from './showcase/Reviews'
import { WorkCard } from './showcase/WorkCard'

export default function Showcase() {
  const toast = useToast()
  const { reload } = useSite()
  const [data, setData] = useState<ShowcaseData | null>(null)
  const [uploading, setUploading] = useState(false)
  const [viewing, setViewing] = useState<number | null>(null)
  const [addingReview, setAddingReview] = useState(false)

  useEffect(() => {
    api
      .showcase()
      .then(setData)
      .catch((err: Error) => toast(err.message, 'error'))
  }, [toast])

  if (!data) return <Loader />

  /** Runs a change, shows the fresh data, and refreshes what the public page shows. */
  const run: Run = async (action, done) => {
    try {
      setData(await action())
      if (done) toast(done)
      void reload()
      return true
    } catch (err) {
      toast((err as Error).message, 'error')
      return false
    }
  }

  const upload = async (files: File[]) => {
    setUploading(true)
    await run(() => api.addWorks(files), files.length === 1 ? 'Image added' : `${files.length} images added`)
    setUploading(false)
  }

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
          <UploadButton onFiles={(files) => void upload(files)} busy={uploading} label="Add images" />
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
                onTitle={(title) => void run(() => api.updateWork(work.id, title), 'Title saved')}
                onDelete={() => {
                  if (window.confirm('Remove this image from your gallery?')) void run(() => api.deleteWork(work.id), 'Image removed')
                }}
              />
            ))}
          </div>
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
          Clients can leave a review from their tracking page once a commission is completed. Nothing shows on your
          page until you approve it.
        </p>

        {pending.length > 0 && (
          <>
            <p className="small" style={{ fontWeight: 650, margin: '14px 0 2px' }}>
              Waiting for your approval
            </p>
            {pending.map((review) => (
              <ReviewRow key={review.id} review={review} run={run} />
            ))}
          </>
        )}
        {published.length > 0 && (
          <>
            <p className="small" style={{ fontWeight: 650, margin: '14px 0 2px' }}>
              On your page
            </p>
            {published.map((review) => (
              <ReviewRow key={review.id} review={review} run={run} />
            ))}
          </>
        )}
        {data.reviews.length === 0 && <p className="muted small">No reviews yet.</p>}
      </div>

      {viewing !== null && (
        <Lightbox
          items={data.works.map((work) => ({ src: workUrl(work.id, 'thumb'), full: workUrl(work.id), thumb: workUrl(work.id, 'thumb'), title: work.title }))}
          index={viewing}
          onIndex={setViewing}
          onClose={() => setViewing(null)}
        />
      )}
      {addingReview && (
        <ReviewEditor
          onClose={() => setAddingReview(false)}
          onSave={async (input) => {
            const ok = await run(() => api.addReview(input), 'Review added')
            if (ok) setAddingReview(false)
            return ok
          }}
        />
      )}
    </div>
  )
}
