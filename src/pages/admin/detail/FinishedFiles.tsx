import { Download, FileArchive, PackageCheck, Trash2, Upload } from 'lucide-react'
import { useState } from 'react'
import type { CommissionDetail } from '../../../../shared/types'
import { adminFileUrl, api, MAX_FILE_BYTES, uploadFinishedFile } from '../../../api'
import { useSaveCommission } from '../../../api/save'
import { formatBytes, timeAgo } from '../../../lib'
import { ask, Button, Switch, useToast } from '../../../ui'

/** Final artwork and source files for the client to download from their tracking page. */
/** What holding the files means for the client right now. */
function holdNote(held: boolean, paidUp: boolean): string {
  if (!held) return 'The client can download these files right now.'
  if (paidUp) return 'Paid in full - the client can download these files.'

  return 'The client sees that files are waiting, and can download them once nothing is owed.'
}

export function FinishedFiles({ data }: { data: CommissionDetail }) {
  const toast = useToast()
  const [uploading, setUploading] = useState<{ name: string; fraction: number } | null>(null)
  const send = useSaveCommission(data.id, {
    save: (file: File) => uploadFinishedFile(data.id, file, (fraction) => setUploading({ name: file.name, fraction })),
  })
  const remove = useSaveCommission(data.id, { save: api.deleteFinishedFile, done: 'File deleted' })
  const hold = useSaveCommission(data.id, {
    save: (holdFiles: boolean) => api.updateCommission(data.id, { holdFiles }),
    done: (_data, holdFiles) => (holdFiles ? 'Files held until paid' : 'Files available to the client'),
  })

  const paidUp = data.price !== null && data.paid >= data.price

  const upload = async (files: File[]) => {
    for (const file of files) {
      if (file.size > MAX_FILE_BYTES) {
        toast(`"${file.name}" is larger than ${formatBytes(MAX_FILE_BYTES)}.`, 'error')
        continue
      }

      setUploading({ name: file.name, fraction: 0 })

      try {
        await send.mutateAsync(file)
      } catch {
        // The problem is on screen as a toast; the files after this one are not sent.
        break
      }
    }

    setUploading(null)
  }

  return (
    <div className="card pad">
      <div className="card-head">
        <h3>
          <PackageCheck /> Finished files
          {data.files.length > 0 && (
            <span className="muted" style={{ fontWeight: 400 }}>
              {data.files.length}
            </span>
          )}
        </h3>
        <label
          className="btn secondary sm"
          style={{ cursor: uploading ? 'progress' : 'pointer', opacity: uploading ? 0.6 : 1 }}
        >
          <Upload />
          Upload
          <input
            type="file"
            multiple
            disabled={!!uploading}
            className="sr-only"
            onChange={(e) => {
              const chosen = [...(e.target.files ?? [])]
              e.target.value = ''
              if (chosen.length) void upload(chosen)
            }}
          />
        </label>
      </div>

      {uploading && (
        <div style={{ marginBottom: 12 }}>
          <div className="row between small" style={{ marginBottom: 5 }}>
            <span className="clamp1">Uploading {uploading.name}</span>
            <span className="tnum muted">{Math.round(uploading.fraction * 100)}%</span>
          </div>
          <div className="paybar">
            <span style={{ width: `${uploading.fraction * 100}%`, background: 'var(--accent)' }} />
          </div>
        </div>
      )}

      {data.files.length === 0 && !uploading ? (
        <p className="muted small">
          Upload the final artwork here - images, zips, source files, up to {formatBytes(MAX_FILE_BYTES)} each. The
          client downloads them from their tracking page.
        </p>
      ) : (
        data.files.map((file) => (
          <div key={file.id} className="line-item">
            <FileArchive style={{ width: 18, height: 18, flex: 'none', color: 'var(--muted)' }} />
            <div className="grow">
              <strong className="clamp1" style={{ display: 'block', fontWeight: 600 }}>
                {file.name}
              </strong>
              <div className="muted small">
                {formatBytes(file.size)} · {timeAgo(file.createdAt)}
              </div>
            </div>
            <a
              className="btn ghost icon"
              style={{ opacity: 1 }}
              href={adminFileUrl(file.id)}
              download
              aria-label={`Download ${file.name}`}
              title="Download"
            >
              <Download />
            </a>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Delete ${file.name}`}
              onClick={async () => {
                if (await ask(`Delete "${file.name}"? The client will no longer be able to download it.`)) {
                  remove.mutate(file.id)
                }
              }}
            >
              <Trash2 />
            </Button>
          </div>
        ))
      )}

      <hr className="divider" />
      <Switch
        checked={data.holdFiles}
        onChange={(holdFiles) => hold.mutate(holdFiles)}
        title="Hold until paid in full"
        description={holdNote(data.holdFiles, paidUp)}
      />
    </div>
  )
}
