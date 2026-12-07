// The chat input: one rounded box holding the attached pictures, a text area that
// grows with what is written, and a row of tools with the paperclip on the left and the send button on the right.
// Enter sends, Shift+Enter starts a new line; pictures can also be pasted in or dropped on the box.
import { ArrowUp, LoaderCircle, Paperclip, X } from 'lucide-react'
import { type ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { IMAGE_ACCEPT, useImageFilter } from '../pictures/images'
import { Lightbox } from '../pictures/lightbox'

export function Composer({
  value,
  onChange,
  files,
  onFiles,
  maxFiles,
  maxLength,
  placeholder,
  label,
  busy,
  onSend,
  tools,
  ready,
}: {
  value: string
  onChange: (value: string) => void
  files: File[]
  onFiles: (files: File[]) => void
  maxFiles: number
  maxLength: number
  placeholder: string
  /** Name of the text area for screen readers. */
  label: string
  busy: boolean
  onSend: () => void
  /** Extra controls for the tools row, between the paperclip and the send button. */
  tools?: ReactNode
  /** Something else to send is attached, such as a sound file: sending is allowed without text or pictures. */
  ready?: boolean
}) {
  const filter = useImageFilter()
  const box = useRef<HTMLTextAreaElement>(null)
  const [over, setOver] = useState(false)
  const [viewing, setViewing] = useState<number | null>(null)
  const previews = useMemo(() => files.map((file) => URL.createObjectURL(file)), [files])
  useEffect(
    () => () => {
      for (const url of previews) URL.revokeObjectURL(url)
    },
    [previews],
  )

  const canSend = !busy && (!!ready || !!value.trim() || files.length > 0)
  const send = () => canSend && onSend()
  const add = (incoming: File[]) => {
    const added = filter(incoming, maxFiles - files.length)
    if (added.length) onFiles([...files, ...added])
    box.current?.focus()
  }

  // The text area is as tall as its text, up to a limit; after that it scrolls.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the height depends on the text, which is read from the page
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`
  }, [value])

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: a shortcut for the mouse; the keyboard reaches the text area directly
    <form
      className={`composer ${over ? 'over' : ''}`}
      onSubmit={(e) => {
        e.preventDefault()
        send()
      }}
      onClick={(e) => {
        // A click on the box's own padding puts the cursor in the text.
        if (e.target === e.currentTarget || (e.target as HTMLElement).classList.contains('composer-fill'))
          box.current?.focus()
      }}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('Files')) {
          e.preventDefault()
          setOver(true)
        }
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false)
      }}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        add([...e.dataTransfer.files])
      }}
    >
      {files.length > 0 && (
        <div className="composer-attach">
          {files.map((file, i) => (
            <span key={previews[i]} className="composer-thumb">
              <button
                type="button"
                className="view"
                title="See it big"
                aria-label={`View ${file.name}`}
                onClick={() => setViewing(i)}
              >
                <img src={previews[i]} alt="" />
              </button>
              <button
                type="button"
                className="remove"
                title="Remove"
                aria-label={`Remove ${file.name}`}
                onClick={() => onFiles(files.filter((_, n) => n !== i))}
              >
                <X />
              </button>
            </span>
          ))}
        </div>
      )}
      <textarea
        ref={box}
        data-emotes
        rows={1}
        value={value}
        maxLength={maxLength}
        placeholder={placeholder}
        aria-label={label}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault()
            send()
          }
        }}
        onPaste={(e) => {
          const pasted = [...e.clipboardData.files]
          if (pasted.length) {
            e.preventDefault()
            add(pasted)
          }
        }}
      />
      <div className="composer-tools">
        <label
          className="composer-tool"
          title={`Attach pictures - up to ${maxFiles}, 10 MB each (you can also paste or drop them)`}
        >
          <Paperclip />
          <input
            type="file"
            accept={IMAGE_ACCEPT}
            multiple
            hidden
            aria-label="Attach pictures"
            onChange={(e) => {
              add([...(e.target.files ?? [])])
              e.target.value = ''
            }}
          />
        </label>
        {tools}
        <span className="composer-fill" />
        <button
          className="composer-send"
          type="submit"
          disabled={!canSend}
          title="Send (Enter) · new line with Shift+Enter"
          aria-label="Send"
        >
          {busy ? <LoaderCircle className="spin" /> : <ArrowUp />}
        </button>
      </div>
      {viewing !== null && previews[viewing] && (
        <Lightbox
          items={previews.map((src, i) => ({ src, title: files[i]?.name }))}
          index={viewing}
          onIndex={setViewing}
          onClose={() => setViewing(null)}
        />
      )}
    </form>
  )
}
