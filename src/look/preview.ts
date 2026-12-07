import { useEffect, useState } from 'react'
import { type Look, type Mode, storedLook } from '../../shared/types'

/* The live preview in Settings -> Appearance: the site in a frame, drawn with colours that are not saved yet. */

/** The name of the frame the preview runs in. A page knows by it that it is being previewed. */
export const PREVIEW_FRAME = 'look-preview'
const LOOK = 'preview-look'
const READY = 'preview-ready'

export interface PreviewLook {
  accent: string
  look: Look
  /** Light or dark, whatever this device remembers. */
  mode: Mode
}

/** Settings side: hands the look being edited to the page in the frame, now and whenever that page asks. */
export function usePreviewSender(frame: () => Window | null | undefined, look: PreviewLook) {
  const { accent, mode } = look
  const text = JSON.stringify(look.look)
  useEffect(() => {
    const send = () => frame()?.postMessage({ type: LOOK, accent, mode, look: JSON.parse(text) }, location.origin)
    const onMessage = (e: MessageEvent) => {
      if (e.origin === location.origin && e.source === frame() && e.data?.type === READY) send()
    }

    send()
    window.addEventListener('message', onMessage)

    return () => window.removeEventListener('message', onMessage)
  }, [frame, accent, mode, text])
}

/** Page side: the look to draw in place of the saved one. null on a page that is not being previewed. */
export function usePreviewLook(): PreviewLook | null {
  const [look, setLook] = useState<PreviewLook | null>(null)
  useEffect(() => {
    if (window.name !== PREVIEW_FRAME || window.parent === window) return

    const onMessage = (e: MessageEvent) => {
      // Only the Settings page of this same site may restyle the page.
      if (e.origin !== location.origin || e.source !== window.parent || e.data?.type !== LOOK) return
      const { accent, mode } = e.data
      if (typeof accent !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(accent)) return
      setLook({ accent, look: storedLook(e.data.look), mode: mode === 'dark' ? 'dark' : 'light' })
    }

    window.addEventListener('message', onMessage)
    window.parent.postMessage({ type: READY }, location.origin)

    return () => window.removeEventListener('message', onMessage)
  }, [])

  return look
}
