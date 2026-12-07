import { EditorContent, useEditor } from '@tiptap/react'
import { useEffect, useRef, useState } from 'react'
import { api } from '../api'
import { useSave } from '../api/save'
import { useImageFilter } from '../pictures/images'
import { extensions } from './extensions'
import { LinkBar } from './LinkBar'
import { PictureBar } from './PictureBar'
import { Toolbar } from './Toolbar'

interface Props {
  value: string
  onChange: (html: string) => void
  /** Name of the text for screen readers. */
  label: string
  /** Words filled in for each client, and what they stand for. */
  placeholders: Record<string, string>
}

/** The email editor: what you see is what is sent. The HTML behind it can be edited too. */
export default function RichText({ value, onChange, label, placeholders }: Props) {
  const [source, setSource] = useState(false)
  const [linking, setLinking] = useState(false)
  const filter = useImageFilter()
  /** The last text this editor handed on, to tell its own changes from ones made elsewhere. */
  const own = useRef(value)

  const upload = useSave({
    save: api.uploadEmailImage,
    onSaved: ({ src, width }) => editor?.chain().focus().setImage({ src, width }).run(),
  })

  const addPictures = (files: File[]) => {
    for (const file of filter(files, 8)) upload.mutate(file)
  }

  const editor = useEditor({
    extensions,
    content: value,
    onUpdate: ({ editor }) => {
      own.current = editor.getHTML()
      onChange(own.current)
    },
    editorProps: {
      attributes: { class: 'rich-text', role: 'textbox', 'aria-multiline': 'true', 'aria-label': label },
      handlePaste: (_view, event) => takeFiles(event.clipboardData, event),
      handleDrop: (_view, event) => takeFiles(event.dataTransfer, event),
    },
  })

  /** Pictures pasted or dropped in are uploaded; everything else is left to the editor. */
  const takeFiles = (data: DataTransfer | null, event: Event) => {
    const files = [...(data?.files ?? [])]
    if (!files.length) return false
    event.preventDefault()
    addPictures(files)

    return true
  }

  // Put back to the standard text, or saved and tidied up by the server.
  useEffect(() => {
    if (!editor || value === own.current) return
    own.current = value
    editor.commands.setContent(value, { emitUpdate: false })
  }, [editor, value])

  if (!editor) return null

  return (
    <div className="rich">
      <Toolbar
        editor={editor}
        source={source}
        onSource={() => setSource(!source)}
        onLink={() => setLinking(!linking)}
        onPictures={addPictures}
        uploading={upload.isPending}
      />
      {linking && !source && <LinkBar editor={editor} onClose={() => setLinking(false)} />}
      {!source && <PictureBar editor={editor} />}
      {source ? (
        <textarea
          className="rich-source"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={14}
          spellCheck={false}
          aria-label={`${label} as HTML`}
        />
      ) : (
        <EditorContent editor={editor} />
      )}
      {!source && (
        <div className="rich-words">
          <span className="muted small">Insert:</span>
          {Object.entries(placeholders).map(([name, meaning]) => (
            <button
              key={name}
              type="button"
              className="chip"
              onMouseDown={(e) => e.preventDefault()}
              title={`Filled in with ${meaning}`}
              onClick={() => editor.chain().focus().insertContent(`{${name}}`).run()}
            >
              {name}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
