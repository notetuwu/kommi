import { Check, Hourglass, MessageSquareText, PencilLine, Stamp, ThumbsUp } from 'lucide-react'
import { useState } from 'react'
import type { UpdateInput, WithImages } from '../../../../shared/schemas/request'
import type { CommissionDetail } from '../../../../shared/types'
import {
  adminUpdateImageDownloadUrl,
  adminUpdateImageUrl,
  adminUpdateMediaUrl,
  api,
  uploadUpdateMedia,
} from '../../../api'
import { useSaveCommission } from '../../../api/save'
import { Composer } from '../../../chat/composer'
import { Thread } from '../../../chat/thread'
import { PinsButton } from '../../../pictures/pins'
import { useSite } from '../../../site'
import { ask } from '../../../ui'
import { MediaTool } from './MediaTool'

/** The conversation with the client, and the box for posting a new update. */
/** Where a preview stands with the client: waiting, approved, or sent back. */
function ApprovalNote({ approval, first }: { approval: string; first: string }) {
  if (approval === 'pending')
    return (
      <>
        <Hourglass />
        {`Waiting for ${first} to approve`}
      </>
    )

  if (approval === 'approved')
    return (
      <>
        <Check />
        {`${first} approved this`}
      </>
    )

  return (
    <>
      <PencilLine />
      {`${first} asked for changes`}
    </>
  )
}

export function Updates({ data }: { data: CommissionDetail }) {
  const { site } = useSite()
  const [message, setMessage] = useState('')
  const [images, setImages] = useState<File[]>([])
  /** A sound or video file; an update carries either pictures or one of these. */
  const [media, setMedia] = useState<File | null>(null)
  const [progress, setProgress] = useState<number | null>(null)
  const [watermark, setWatermark] = useState(true)
  /** The update asks the client to approve it before work goes on. */
  const [approval, setApproval] = useState(false)
  const first = data.clientName.split(' ')[0]
  const stamp = site.settings.watermarkText || site.settings.artistName

  const post = useSaveCommission(data.id, {
    save: (form: WithImages<UpdateInput>) =>
      media
        ? uploadUpdateMedia(data.id, media, { message: form.message ?? '', approval: !!form.approval }, setProgress)
        : api.addUpdate(data.id, form),
    done: approval ? `Sent to ${first} for approval` : 'Update posted',
    onSaved: () => {
      setMessage('')
      setImages([])
      setMedia(null)
      setApproval(false)
    },
    onFailed: () => setProgress(null),
  })

  const tick = useSaveCommission(data.id, {
    save: ({ id, done }: { id: number; done: boolean }) => api.tickPin(data.id, id, done),
  })
  const remove = useSaveCommission(data.id, { save: (updateId: number) => api.deleteUpdate(data.id, updateId) })

  const submit = () => {
    if (!message.trim() && !images.length && !media) return
    post.mutate({ message, images, watermark: watermark ? '1' : '', approval: approval ? '1' : '' })
  }

  return (
    <div className="card pad">
      <div className="card-head">
        <h3>
          <MessageSquareText /> Updates and messages
        </h3>
        {data.revisions > 0 && (
          <span
            className={`chip ${data.revisionsUsed >= data.revisions ? 'warn' : ''}`}
            title="Counted each time the client answers an update with a request for changes"
          >
            Changes: {data.revisionsUsed} of {data.revisions} rounds used
          </span>
        )}
      </div>
      {data.updates.length > 0 && (
        <div style={{ marginBottom: 14 }}>
          <Thread
            updates={data.updates}
            imageUrl={adminUpdateImageUrl}
            mediaUrl={adminUpdateMediaUrl}
            downloadUrl={adminUpdateImageDownloadUrl}
            names={{ artist: 'You', client: first }}
            me="artist"
            footer={(u) =>
              u.approval && (
                <>
                  <span className={`approval-state ${u.approval}`}>
                    <ApprovalNote approval={u.approval} first={first} />
                  </span>
                  <PinsButton
                    update={u}
                    imageUrl={adminUpdateImageUrl}
                    onTick={(id, done) => tick.mutate({ id, done })}
                  />
                </>
              )
            }
            onDelete={async (u) => {
              if (await ask(u.author === 'client' ? `Delete this message from ${first}?` : 'Delete this update?')) {
                remove.mutate(u.id)
              }
            }}
          />
        </div>
      )}
      <Composer
        value={message}
        onChange={setMessage}
        files={images}
        onFiles={(files) => {
          setImages(files)
          if (files.length) setMedia(null)
        }}
        ready={!!media}
        maxFiles={6}
        maxLength={1000}
        placeholder={`Write an update for ${first}…`}
        label="New update"
        busy={post.isPending}
        onSend={submit}
        tools={
          <>
            <button
              type="button"
              className={`composer-tool text ${approval ? 'on' : ''}`}
              aria-pressed={approval}
              onClick={() => setApproval(!approval)}
              title={
                approval
                  ? `${first} gets two buttons under this update: approve it, or ask for changes. Click to send it as a plain update.`
                  : `Click to ask ${first} to approve this update (a sketch, say) before you carry on.`
              }
            >
              <ThumbsUp />
              {approval ? 'Asking for approval' : 'Ask for approval'}
            </button>
            {!images.length && (
              <MediaTool
                file={media}
                progress={post.isPending ? progress : null}
                onFile={(file) => {
                  setMedia(file)
                  setProgress(null)
                }}
              />
            )}
            {images.length > 0 && (
              <button
                type="button"
                className={`composer-tool text ${watermark ? 'on' : ''}`}
                aria-pressed={watermark}
                onClick={() => setWatermark(!watermark)}
                title={
                  watermark
                    ? `"${stamp}" is stamped across each picture, and only the stamped copy is stored. Click to send them as they are.`
                    : 'The pictures are sent as they are. Click to watermark them.'
                }
              >
                <Stamp />
                {watermark ? 'Watermark on' : 'No watermark'}
              </button>
            )}
          </>
        }
      />
    </div>
  )
}
