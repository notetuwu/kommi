import { ImageMinus, MonitorUp } from 'lucide-react'
import { IMAGE_ACCEPT } from '../../../pictures/images'
import { Button } from '../../../ui'

interface Props {
  on: boolean
  onChoose: (file: File | undefined) => void
  onClear: () => void
}

/** Puts a screenshot of the stream behind the canvas, or takes it away. */
export function BackdropButton({ on, onChoose, onClear }: Props) {
  const about = 'Screenshot of your stream behind the canvas (only here, not on stream)'
  if (on)
    return (
      <Button
        variant="ghost"
        size="icon"
        title="Remove the screenshot"
        aria-label="Remove the screenshot"
        onClick={onClear}
      >
        <ImageMinus />
      </Button>
    )

  return (
    <label className="btn ghost sm icon" title={about} aria-label={about}>
      <MonitorUp />
      <input
        type="file"
        hidden
        accept={IMAGE_ACCEPT}
        onChange={(e) => {
          onChoose(e.target.files?.[0])
          e.target.value = ''
        }}
      />
    </label>
  )
}
