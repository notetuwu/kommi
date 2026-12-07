import { Download, Images, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { CommissionDetail } from '../../../../shared/types'
import { api, attachmentDownloadUrl, attachmentUrl } from '../../../api'
import { useSaveCommission } from '../../../api/save'
import { Lightbox, UploadButton } from '../../../pictures/images'
import { ask } from '../../../ui'

/** The pictures the client sent along, or the artist added. */
export function References({ data }: { data: CommissionDetail }) {
  const [viewing, setViewing] = useState<number | null>(null)
  const images = data.attachments

  const upload = useSaveCommission(data.id, {
    save: (files: File[]) => api.addAttachments(data.id, files),
    done: (_data, files) => (files.length === 1 ? 'Image added' : `${files.length} images added`),
  })

  const remove = useSaveCommission(data.id, { save: api.deleteAttachment, done: 'Image deleted' })

  return (
    <div className="card pad">
      <div className="card-head">
        <h3>
          <Images /> Reference images
          {images.length > 0 && (
            <span className="muted" style={{ fontWeight: 400 }}>
              {images.length}
            </span>
          )}
        </h3>
        <UploadButton onFiles={(files) => upload.mutate(files)} busy={upload.isPending} label="Add" />
      </div>
      {images.length === 0 ? (
        <p className="muted small">
          No reference images. The client can upload them with their request, or you can add some here.
        </p>
      ) : (
        <div className="thumbs">
          {images.map((image, i) => (
            <div key={image.id} className="thumb">
              <button type="button" className="open" onClick={() => setViewing(i)} aria-label={`View ${image.name}`}>
                <img src={attachmentUrl(image.id, 'thumb')} alt={image.name} loading="lazy" />
              </button>
              <button
                type="button"
                className="remove"
                aria-label={`Delete ${image.name}`}
                onClick={async () => {
                  if (await ask(`Delete "${image.name}"?`)) remove.mutate(image.id)
                }}
              >
                <Trash2 />
              </button>
            </div>
          ))}
        </div>
      )}
      {images.length > 1 && (
        <p className="muted small" style={{ marginTop: 10 }}>
          <Download style={{ width: 13, height: 13, verticalAlign: -2, marginRight: 5 }} />
          Open an image to download it as a JPEG or PNG.
        </p>
      )}
      {viewing !== null && (
        <Lightbox
          items={images.map((image) => ({
            src: attachmentUrl(image.id, 'thumb'),
            full: attachmentUrl(image.id),
            thumb: attachmentUrl(image.id, 'thumb'),
            title: image.name,
            downloadUrl: attachmentDownloadUrl(image.id),
          }))}
          index={Math.min(viewing, images.length - 1)}
          onIndex={setViewing}
          onClose={() => setViewing(null)}
        />
      )}
    </div>
  )
}
