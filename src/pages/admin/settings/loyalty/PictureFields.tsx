import { Download, Move, Trash2 } from 'lucide-react'
import { type PointerEvent, useRef } from 'react'
import { type Loyalty, type LoyaltyCards, lookOf } from '../../../../../shared/types'
import { api } from '../../../../api'
import { stampImageUrl } from '../../../../api/loyalty'
import { queries } from '../../../../api/queries'
import { useSave } from '../../../../api/save'
import { cardPictureStyle } from '../../../../loyalty/picture'
import { downloadCardTemplate } from '../../../../loyalty/template'
import { UploadButton } from '../../../../pictures/images'
import { useSite } from '../../../../site'
import { Button, useToast } from '../../../../ui'
import { Range } from '../LookParts'
import type { ChangeLoyalty } from './LoyaltyTab'

interface Props {
  draft: Loyalty
  change: ChangeLoyalty
}

const within = (value: number) => Math.round(Math.min(100, Math.max(0, value)))

type Upload = (cardId: number, image: File) => Promise<LoyaltyCards>
type Remove = (cardId: number) => Promise<LoyaltyCards>

/**
 * Uploading and removing one of the picked card's pictures. It is stored at once; the rest waits for Save.
 * The answer goes to the card it was for, even if another card was picked in the meantime.
 */
function usePicture(cardId: number, upload: Upload, remove: Remove, change: ChangeLoyalty) {
  const keep = ({ cards }: LoyaltyCards) => {
    const card = cards.find((one) => one.id === cardId)
    if (card) change({ picture: card.picture, stampImage: card.stampImage }, cardId)
  }
  const add = useSave({
    save: (image: File) => upload(cardId, image),
    stores: queries.loyalty(),
    done: 'Picture added',
    onSaved: keep,
  })
  const drop = useSave({ save: () => remove(cardId), stores: queries.loyalty(), onSaved: keep })

  return { add, drop, busy: add.isPending || drop.isPending }
}

/** The card's own picture: the template to paint it on, the upload, and how far it is zoomed and moved. */
export function CardPictureField({ draft, change }: Props) {
  const { currency } = useSite().site.settings
  const toast = useToast()
  const { add, drop, busy } = usePicture(draft.id, api.uploadCardPicture, api.removeCardPicture, change)
  const drag = useRef<{ x: number; y: number; fromX: number; fromY: number } | null>(null)
  const template = () =>
    downloadCardTemplate(lookOf(draft), currency).catch(() => toast('The template could not be made.', 'error'))

  // Dragging the small card moves the picture on it: pulling it right brings its left side into view.
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const from = drag.current
    if (!from) return
    const box = e.currentTarget.getBoundingClientRect()
    const room = (draft.pictureZoom - 100) / 100 || 1

    change({
      pictureX: within(from.fromX - ((e.clientX - from.x) / box.width / room) * 100),
      pictureY: within(from.fromY - ((e.clientY - from.y) / box.height / room) * 100),
    })
  }

  return (
    <div className="field">
      <span className="label">Your own picture</span>
      <span className="muted small">
        Without one, the card uses your colours. Download the template first: it is made for this card, with every
        circle where a stamp goes, so paint over it and upload the result. Change the number of points or the name
        setting and you need a new one.
      </span>
      <div className="row wrap" style={{ marginTop: 8 }}>
        <Button variant="secondary" size="sm" onClick={template}>
          <Download />
          Download template
        </Button>
        <UploadButton
          room={1}
          busy={busy}
          label={draft.picture ? 'Replace picture' : 'Upload picture'}
          onFiles={(files) => add.mutate(files[0])}
        />
        {draft.picture && (
          <Button variant="ghost" size="sm" disabled={busy} onClick={() => drop.mutate()}>
            <Trash2 />
            Remove
          </Button>
        )}
      </div>

      {draft.picture && (
        <div className="card-picture-fit">
          <div
            className={`card-picture-thumb ${draft.pictureZoom > 100 ? 'movable' : ''}`}
            style={cardPictureStyle(draft)}
            onPointerDown={(e) => {
              if (draft.pictureZoom === 100) return
              e.currentTarget.setPointerCapture(e.pointerId)
              drag.current = { x: e.clientX, y: e.clientY, fromX: draft.pictureX, fromY: draft.pictureY }
            }}
            onPointerMove={onPointerMove}
            onPointerUp={() => {
              drag.current = null
            }}
          >
            {draft.pictureZoom > 100 && (
              <span className="card-picture-move">
                <Move /> Drag to move
              </span>
            )}
          </div>
          <div className="stack tight grow">
            <Range
              label="Zoom"
              hint="Zoom in to show a part of your picture, then drag the small card to choose which."
              value={draft.pictureZoom}
              min={100}
              max={300}
              onChange={(pictureZoom) => change({ pictureZoom })}
            />
            <Range
              label="Dim the picture"
              hint="Darkens it, so the stamps and the writing stand out on a busy picture."
              value={draft.pictureDim}
              min={0}
              max={80}
              onChange={(pictureDim) => change({ pictureDim })}
            />
            {(draft.pictureZoom !== 100 || draft.pictureX !== 50 || draft.pictureY !== 50) && (
              <Button
                variant="ghost"
                size="sm"
                style={{ alignSelf: 'flex-start' }}
                onClick={() => change({ pictureZoom: 100, pictureX: 50, pictureY: 50 })}
              >
                Put the picture back
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

/** A stamp of the artist's own, such as a paw or a heart. See-through parts stay see-through. */
export function StampPictureField({ draft, change }: Props) {
  const { add, drop, busy } = usePicture(draft.id, api.uploadStampImage, api.removeStampImage, change)

  return (
    <div className="row wrap" style={{ gap: 12 }}>
      {draft.stampImage && <img className="stamp-picture-thumb" src={stampImageUrl(draft.stampImage)} alt="" />}
      <UploadButton
        room={1}
        busy={busy}
        label={draft.stampImage ? 'Replace stamp' : 'Upload stamp'}
        onFiles={(files) => add.mutate(files[0])}
      />
      {draft.stampImage && (
        <Button variant="ghost" size="sm" disabled={busy} onClick={() => drop.mutate()}>
          <Trash2 />
          Remove
        </Button>
      )}
      <span className="muted small">A square picture works best; a PNG keeps its see-through parts.</span>
    </div>
  )
}
