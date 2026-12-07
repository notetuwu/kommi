import { X } from 'lucide-react'
import { type ReactNode, useEffect, useRef } from 'react'
import { Button } from './controls'

interface ModalProps {
  title: string
  onClose: () => void
  /** Room for a picture beside its notes. */
  wide?: boolean
  children: ReactNode
}

export function Modal({ title, onClose, wide, children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null)
  /** The mouse was pressed beside the window, not inside it: selecting text may end outside. */
  const pressedBeside = useRef(false)
  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: a click beside the window closes it; on the keyboard, the browser does that with Escape
    <dialog
      ref={ref}
      className={wide ? 'modal wide' : 'modal'}
      onClose={onClose}
      onPointerDown={(e) => {
        pressedBeside.current = e.target === ref.current
      }}
      onClick={(e) => {
        if (e.target === ref.current && pressedBeside.current) onClose()
      }}
    >
      <div className="modal-head">
        <h2>{title}</h2>
        <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close">
          <X />
        </Button>
      </div>
      <div className="modal-body">{children}</div>
    </dialog>
  )
}
