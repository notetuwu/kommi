import { Upload } from 'lucide-react'
import { api } from '../../../../api'
import { useSave } from '../../../../api/save'
import { IMAGE_ACCEPT, useImageFilter } from '../../../../pictures/images'

/** Uploads a picture for a block. */
export function PictureField({ onPicture }: { onPicture: (name: string) => void }) {
  const filter = useImageFilter()
  const upload = useSave({ save: api.uploadStreamImage, onSaved: ({ name }) => onPicture(name) })

  return (
    <label className="btn secondary sm" aria-disabled={upload.isPending}>
      <Upload />
      {upload.isPending ? 'Uploading…' : 'Choose a picture'}
      <input
        type="file"
        hidden
        accept={IMAGE_ACCEPT}
        disabled={upload.isPending}
        onChange={(e) => {
          const [file] = filter([...(e.target.files ?? [])], 1)
          if (file) upload.mutate(file)
          e.target.value = ''
        }}
      />
    </label>
  )
}
