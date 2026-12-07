import { useQuery } from '@tanstack/react-query'
import { Monitor, Moon, Smartphone, Sun, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { Mode, SiteSettings } from '../../../../../shared/types'
import { queries } from '../../../../api/queries'
import { currentTheme } from '../../../../look/look'
import { PREVIEW_FRAME, usePreviewSender } from '../../../../look/preview'
import { Button } from '../../../../ui'
import { Choice } from '../LookParts'

/** Whether the preview is open, and how the cards that offer it open and close it. */
export interface PreviewProps {
  preview: boolean
  onPreview: (open: boolean) => void
}

/** How wide the page is drawn before it is shrunk to fit the pane. */
const WIDTHS = { desktop: 1180, phone: 412 }

/**
 * The real site beside the settings, drawn with the colours being edited before they are saved.
 * It is the site itself in a frame, so every page can be visited in it.
 */
export function LookPreview({ form, onClose }: { form: Pick<SiteSettings, 'accent' | 'look'>; onClose: () => void }) {
  const [page, setPage] = useState('/')
  const [device, setDevice] = useState<keyof typeof WIDTHS>('desktop')
  const [chosen, setChosen] = useState<Mode>(currentTheme)
  const mode = form.look.scheme === 'auto' ? chosen : form.look.scheme
  // A real commission, so the tracking page can be looked at too.
  const code = useQuery(queries.overview()).data?.commissions[0]?.code

  const frame = useRef<HTMLIFrameElement>(null)
  const target = useCallback(() => frame.current?.contentWindow, [])

  usePreviewSender(target, { accent: form.accent, look: form.look, mode })

  // The settings move over while the pane is open, so nothing lies underneath it.
  useEffect(() => {
    document.body.classList.add('previewing')
    return () => document.body.classList.remove('previewing')
  }, [])

  const stage = useRef<HTMLDivElement>(null)
  const [room, setRoom] = useState({ width: 0, height: 0 })
  useEffect(() => {
    const box = stage.current
    if (!box) return
    const watch = new ResizeObserver(() => setRoom({ width: box.clientWidth, height: box.clientHeight }))

    watch.observe(box)

    return () => watch.disconnect()
  }, [])

  const width = WIDTHS[device]
  const scale = room.width ? Math.min(1, room.width / width) : 1

  const pages: [string, string][] = [
    ['/', 'Home'],
    ['/request', 'Request form'],
    ...(code ? ([[`/track/${code}`, 'Tracking page']] as [string, string][]) : []),
  ]

  return (
    <aside className="look-preview" aria-label="Preview of your site">
      <div className="look-preview-bar">
        <Choice label="Page to preview" value={page} onPick={setPage} options={pages} />
        <span className="row" style={{ gap: 2, marginLeft: 'auto' }}>
          {form.look.scheme === 'auto' && (
            <Button
              variant="ghost"
              size="icon"
              title={`Preview ${mode === 'dark' ? 'light' : 'dark'} mode`}
              aria-label={`Preview ${mode === 'dark' ? 'light' : 'dark'} mode`}
              onClick={() => setChosen(mode === 'dark' ? 'light' : 'dark')}
            >
              {mode === 'dark' ? <Sun /> : <Moon />}
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            title={device === 'phone' ? 'Preview on a computer' : 'Preview on a phone'}
            aria-label={device === 'phone' ? 'Preview on a computer' : 'Preview on a phone'}
            onClick={() => setDevice(device === 'phone' ? 'desktop' : 'phone')}
          >
            {device === 'phone' ? <Monitor /> : <Smartphone />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            title="Close the preview"
            aria-label="Close the preview"
            onClick={onClose}
          >
            <X />
          </Button>
        </span>
      </div>
      <div className="look-preview-stage" ref={stage}>
        <iframe
          ref={frame}
          // A new frame per page, so picking one always goes there, also after clicking around inside.
          key={page}
          name={PREVIEW_FRAME}
          title="Preview of your site"
          src={page}
          style={{
            width,
            height: room.height / scale,
            transform: `scale(${scale})`,
            marginLeft: Math.max(0, (room.width - width * scale) / 2),
          }}
        />
      </div>
      <p className="muted small look-preview-note">
        Shown with the colours as they are now, also before you save. Visitors see them once you save.
      </p>
    </aside>
  )
}
