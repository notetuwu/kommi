import { useState } from 'react'
import { showToast } from '../../../ui/toast'

/** Large enough to line things up with, and small enough to be kept. */
const MAX_EDGE = 1280

async function shrink(file: File): Promise<string> {
  const picture = await createImageBitmap(file)
  const scale = Math.min(1, MAX_EDGE / Math.max(picture.width, picture.height))
  const canvas = document.createElement('canvas')

  canvas.width = Math.round(picture.width * scale)
  canvas.height = Math.round(picture.height * scale)
  canvas.getContext('2d')?.drawImage(picture, 0, 0, canvas.width, canvas.height)

  return canvas.toDataURL('image/jpeg', 0.8)
}

/**
 * A screenshot behind the canvas, to line blocks up with one's own stream. It stays in this browser:
 * it is never uploaded and never on stream.
 */
export function useBackdrop(layoutId: number) {
  const key = `stream-backdrop-${layoutId}`
  const [backdrop, setBackdrop] = useState(() => {
    try {
      return localStorage.getItem(key) ?? ''
    } catch {
      return ''
    }
  })

  const keep = (next: string) => {
    setBackdrop(next)

    try {
      if (next) localStorage.setItem(key, next)
      else localStorage.removeItem(key)
    } catch {
      // Storage may be full or switched off; the picture then lasts until the page is closed.
    }
  }

  const choose = async (file: File | undefined) => {
    if (!file) return

    try {
      keep(await shrink(file))
    } catch {
      showToast('That picture could not be read.', 'error')
    }
  }

  return { backdrop, choose, clear: () => keep('') }
}
