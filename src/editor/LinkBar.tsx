import type { Editor } from '@tiptap/react'
import { type KeyboardEvent, useState } from 'react'
import { Button, FormError } from '../ui'

const isAddress = (value: string) =>
  /^(?:https?:\/\/|mailto:)\S+$/i.test(value) || /^\{(?:link|unsubscribe)\}$/.test(value)

/** "mia.art" is meant as "https://mia.art", "me@mia.art" as an email address. */
function complete(value: string): string {
  if (isAddress(value)) return value

  return /^\S+@\S+\.\S+$/.test(value) ? `mailto:${value}` : `https://${value}`
}

/** Where the selected words lead. Opens under the toolbar. */
export function LinkBar({ editor, onClose }: { editor: Editor; onClose: () => void }) {
  const [address, setAddress] = useState((editor.getAttributes('link').href as string | undefined) ?? '')
  const [error, setError] = useState<string | null>(null)

  const apply = (to: string) => {
    const href = complete(to.trim())
    if (!to.trim() || !isAddress(href)) return setError('Enter an address, like https://example.com.')
    const chain = editor.chain().focus().extendMarkRange('link')
    // With nothing selected the address itself becomes the text.
    if (editor.state.selection.empty && !editor.isActive('link'))
      chain.insertContent({ type: 'text', text: to.trim(), marks: [{ type: 'link', attrs: { href } }] }).run()
    else
      chain
        .setLink({ href })
        // The cursor goes behind the link, so typing on does not replace it.
        .command(({ tr, commands }) => commands.setTextSelection(tr.selection.to))
        .run()

    onClose()
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      apply(address)
    } else if (e.key === 'Escape') onClose()
  }

  return (
    <div className="rich-bar">
      <input
        className="input"
        value={address}
        onChange={(e) => setAddress(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder="https://..."
        aria-label="Address of the link"
        autoFocus
      />
      <Button size="sm" onClick={() => apply(address)}>
        Set link
      </Button>
      <Button
        size="sm"
        variant="secondary"
        title="The client's own link for this email"
        onClick={() => apply('{link}')}
      >
        Client's link
      </Button>
      {editor.isActive('link') && (
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            editor.chain().focus().extendMarkRange('link').unsetLink().run()
            onClose()
          }}
        >
          Remove
        </Button>
      )}
      <FormError message={error} />
    </div>
  )
}
