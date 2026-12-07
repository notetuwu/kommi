// Spots marked on a preview picture: the picture with its numbers, and the list of what to change.
import { MapPin } from 'lucide-react'
import { useState } from 'react'
import type { Update } from '../../shared/types'
import { t } from '../i18n'
import { Button, Checkbox, Modal } from '../ui'
import { PinnedPicture } from './pin-picture'

export type ImageUrl = (imageId: number, size: 'thumb' | 'full') => string

interface TabsProps {
  images: { id: number }[]
  imageUrl: ImageUrl
  current: number
  onPick: (imageId: number) => void
}

/** Small pictures to switch between, when there is more than one. */
export function PictureTabs({ images, imageUrl, current, onPick }: TabsProps) {
  if (images.length < 2) return null
  return (
    <div className="pin-tabs">
      {images.map((image, index) => (
        <button
          key={image.id}
          type="button"
          aria-pressed={image.id === current}
          aria-label={t('track.pins.picture', { number: index + 1 })}
          onClick={() => onPick(image.id)}
        >
          <img src={imageUrl(image.id, 'thumb')} alt="" />
        </button>
      ))}
    </div>
  )
}

interface ListProps {
  update: Update
  imageUrl: ImageUrl
  /** Given to the artist only, who ticks the pins off. */
  onTick?: (pinId: number, done: boolean) => void
}

function PinList({ update, imageUrl, onTick }: ListProps) {
  const [imageId, setImageId] = useState(update.pins[0].imageId)
  const [selected, setSelected] = useState<number | null>(null)
  const select = (id: number) => {
    const pin = update.pins.find((one) => one.id === id)
    if (pin) setImageId(pin.imageId)
    setSelected(id)
  }

  return (
    <div className="pin-layout">
      <div className="stack tight">
        <PinnedPicture
          key={imageId}
          src={imageUrl(imageId, 'full')}
          spots={update.pins.filter((pin) => pin.imageId === imageId).map((pin) => ({ ...pin, key: pin.id }))}
          selected={selected}
          onSelect={select}
        />
        <PictureTabs images={update.images} imageUrl={imageUrl} current={imageId} onPick={setImageId} />
      </div>
      <ol className="pin-list">
        {update.pins.map((pin) => (
          <li key={pin.id} className={`${pin.done ? 'done' : ''} ${pin.id === selected ? 'on' : ''}`}>
            <button type="button" className="pin-note" onClick={() => select(pin.id)}>
              <span className={`pin ${pin.done ? 'done' : ''}`}>{pin.number}</span>
              <span className="text">{pin.note}</span>
            </button>
            {onTick ? (
              <Checkbox
                checked={pin.done}
                onChange={(e) => onTick(pin.id, e.target.checked)}
                aria-label={`${t('track.pins.done')}: ${pin.note}`}
              />
            ) : (
              pin.done && <span className="chip">{t('track.pins.done')}</span>
            )}
          </li>
        ))}
      </ol>
    </div>
  )
}

/** Under an update with pins: how many are done, opening the picture with the list. */
export function PinsButton(props: ListProps) {
  const [open, setOpen] = useState(false)
  const { pins } = props.update
  if (!pins.length) return null

  return (
    <div style={{ marginTop: 8 }}>
      <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
        <MapPin />
        {t('track.pins.progress', { done: pins.filter((pin) => pin.done).length, total: pins.length })}
      </Button>
      {open && (
        <Modal title={t('track.pins.title')} wide onClose={() => setOpen(false)}>
          <PinList {...props} />
        </Modal>
      )}
    </div>
  )
}
