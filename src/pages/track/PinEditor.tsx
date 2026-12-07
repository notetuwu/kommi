import { X } from 'lucide-react'
import { useRef, useState } from 'react'
import { MAX_PINS } from '../../../shared/schemas/track'
import { t } from '../../i18n'
import { PinnedPicture } from '../../pictures/pin-picture'
import { type ImageUrl, PictureTabs } from '../../pictures/pins'
import { Button } from '../../ui'

/** A pin that has not been sent yet. */
export interface DraftPin {
  key: number
  imageId: number
  x: number
  y: number
  note: string
}

interface Props {
  images: { id: number }[]
  imageUrl: ImageUrl
  pins: DraftPin[]
  onPins: (pins: DraftPin[]) => void
}

/** The client clicks spots on the pictures and writes what should change at each. */
export function PinEditor({ images, imageUrl, pins, onPins }: Props) {
  const [imageId, setImageId] = useState(images[0].id)
  const [selected, setSelected] = useState<number | null>(null)
  const notes = useRef(new Map<number, HTMLInputElement>())
  const full = pins.length >= MAX_PINS

  const place = (x: number, y: number) => {
    const key = Math.max(0, ...pins.map((pin) => pin.key)) + 1
    onPins([...pins, { key, imageId, x, y, note: '' }])
    setSelected(key)
  }

  const move = (key: number, x: number, y: number) => {
    setSelected(key)
    onPins(pins.map((pin) => (pin.key === key ? { ...pin, x, y } : pin)))
  }

  const write = (key: number, note: string) => onPins(pins.map((pin) => (pin.key === key ? { ...pin, note } : pin)))

  return (
    <div className="pin-layout">
      <div className="stack tight">
        <PinnedPicture
          key={imageId}
          src={imageUrl(imageId, 'full')}
          spots={pins.map((pin, index) => ({ ...pin, number: index + 1 })).filter((pin) => pin.imageId === imageId)}
          selected={selected}
          onSelect={(key) => notes.current.get(key)?.focus()}
          onMove={move}
          onPlace={full ? undefined : place}
        />
        <PictureTabs images={images} imageUrl={imageUrl} current={imageId} onPick={setImageId} />
      </div>
      <div className="stack tight">
        <p className="muted small">{t(full ? 'track.pins.full' : 'track.pins.hint')}</p>
        {pins.map((pin, index) => (
          <div key={pin.key} className="pin-draft">
            <span className={`pin ${pin.key === selected ? 'on' : ''}`}>{index + 1}</span>
            <input
              ref={(element) => {
                if (element) notes.current.set(pin.key, element)
                else notes.current.delete(pin.key)
              }}
              className="input"
              value={pin.note}
              onChange={(e) => write(pin.key, e.target.value)}
              onFocus={() => {
                setSelected(pin.key)
                setImageId(pin.imageId)
              }}
              // A pin that was just placed is written on straight away.
              autoFocus={pin.key === selected}
              maxLength={300}
              aria-label={t('track.pins.note', { number: index + 1 })}
              placeholder={t('track.pins.note', { number: index + 1 })}
            />
            <Button
              variant="ghost"
              size="icon"
              aria-label={t('track.pins.remove', { number: index + 1 })}
              onClick={() => onPins(pins.filter((one) => one.key !== pin.key))}
            >
              <X />
            </Button>
          </div>
        ))}
      </div>
    </div>
  )
}
