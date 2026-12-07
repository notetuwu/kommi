import { type Editor, useEditorState } from '@tiptap/react'
import { EMAIL_WIDTH } from '../../shared/email-html'

const SIZES = [
  { name: 'Small', width: 160 },
  { name: 'Medium', width: 320 },
  { name: 'Large', width: EMAIL_WIDTH },
]

/** Size and description of the selected picture. */
export function PictureBar({ editor }: { editor: Editor }) {
  const picture = useEditorState({
    editor,
    selector: ({ editor }) =>
      editor.isActive('image')
        ? { width: Number(editor.getAttributes('image').width), alt: String(editor.getAttributes('image').alt ?? '') }
        : null,
  })

  if (!picture) return null

  /** Changes the picture and keeps it selected. */
  const change = (attributes: { width?: number; alt?: string }) =>
    editor.chain().updateAttributes('image', attributes).setNodeSelection(editor.state.selection.from).run()

  return (
    <div className="rich-bar">
      <fieldset className="segmented" aria-label="Size of the picture">
        {SIZES.map(({ name, width }) => (
          <button
            key={name}
            type="button"
            aria-pressed={picture.width === width}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => change({ width })}
          >
            {name}
          </button>
        ))}
      </fieldset>
      <input
        className="input"
        value={picture.alt}
        maxLength={120}
        onChange={(e) => change({ alt: e.target.value })}
        placeholder="Describe the picture, for when it is not shown"
        aria-label="Description of the picture"
      />
    </div>
  )
}
