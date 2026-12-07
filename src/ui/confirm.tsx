import { useEffect, useState } from 'react'
import { Button } from './controls'
import { Modal } from './modal'

/* Asking "are you sure?" in a window of the page's own, instead of the browser's. */

interface Question {
  text: string
  yes: string
  answer: (yes: boolean) => void
}

/** Set while the window is on the page; without it the browser asks, so nothing goes unasked. */
let open: (text: string, yes: string) => Promise<boolean> = async (text) => window.confirm(text)

/** Words that take something away for good: their button is drawn as a warning. */
const LOSSY = ['Delete', 'Remove', 'Decline', 'Disconnect', 'Replace', 'Block']

/**
 * Asks before something that is hard to undo, and resolves to whether the person agreed. The button
 * says what will happen: the question's first word ("Delete", "Remove"), unless `yes` names it.
 */
export const ask = (text: string, yes = text.split(/[\s?]/)[0]): Promise<boolean> => open(text, yes)

export function ConfirmHost() {
  const [question, setQuestion] = useState<Question | null>(null)

  useEffect(() => {
    open = (text, yes) => new Promise((answer) => setQuestion({ text, yes, answer }))
  }, [])

  if (!question) return null

  const close = (yes: boolean) => {
    question.answer(yes)
    setQuestion(null)
  }

  return (
    <Modal title="Are you sure?" onClose={() => close(false)}>
      <p className="prewrap">{question.text}</p>
      <div className="modal-actions">
        <Button variant="secondary" onClick={() => close(false)}>
          Cancel
        </Button>
        <Button variant={LOSSY.includes(question.yes) ? 'danger' : undefined} onClick={() => close(true)} autoFocus>
          {question.yes}
        </Button>
      </div>
    </Modal>
  )
}
