import { type Editor, useEditorState } from '@tiptap/react'
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  CodeXml,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  LoaderCircle,
  type LucideIcon,
  Minus,
  Palette,
  Quote,
  Redo2,
  RemoveFormatting,
  Strikethrough,
  Underline,
  Undo2,
} from 'lucide-react'
import { IMAGE_ACCEPT } from '../images'
import { Dropdown } from '../ui'

interface Props {
  editor: Editor
  /** The HTML is shown instead of the finished text. */
  source: boolean
  onSource: () => void
  onLink: () => void
  onPictures: (files: File[]) => void
  uploading: boolean
}

const STYLES = [
  { value: 0, name: 'Text' },
  { value: 1, name: 'Large heading' },
  { value: 2, name: 'Heading' },
  { value: 3, name: 'Small heading' },
]

/** The buttons above the email editor. */
export function Toolbar({ editor, source, onSource, onLink, onPictures, uploading }: Props) {
  const is = useEditorState({
    editor,
    selector: ({ editor }) => ({
      heading: (editor.getAttributes('heading').level as number | undefined) ?? 0,
      bold: editor.isActive('bold'),
      italic: editor.isActive('italic'),
      underline: editor.isActive('underline'),
      strike: editor.isActive('strike'),
      bullets: editor.isActive('bulletList'),
      numbers: editor.isActive('orderedList'),
      quote: editor.isActive('blockquote'),
      link: editor.isActive('link'),
      center: editor.isActive({ textAlign: 'center' }),
      right: editor.isActive({ textAlign: 'right' }),
      colour: (editor.getAttributes('textStyle').color as string | undefined) ?? '',
      canUndo: editor.can().undo(),
      canRedo: editor.can().redo(),
    }),
  })
  const run = () => editor.chain().focus()
  const tool = (Icon: LucideIcon, label: string, action: () => void, on?: boolean, disabled?: boolean) => (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={on}
      disabled={disabled}
      // The cursor stays in the text, so typing can go straight on.
      onMouseDown={(e) => e.preventDefault()}
      onClick={action}
    >
      <Icon />
    </button>
  )

  return (
    <div className="rich-tools" role="toolbar" aria-label="Formatting">
      {!source && (
        <>
          <Dropdown
            label="Text style"
            value={is.heading}
            options={STYLES}
            onPick={(level) => {
              if (level === 0) run().setParagraph().run()
              else
                run()
                  .setHeading({ level: level as 1 | 2 | 3 })
                  .run()
            }}
          />
          {tool(Bold, 'Bold', () => run().toggleBold().run(), is.bold)}
          {tool(Italic, 'Italic', () => run().toggleItalic().run(), is.italic)}
          {tool(Underline, 'Underline', () => run().toggleUnderline().run(), is.underline)}
          {tool(Strikethrough, 'Crossed out', () => run().toggleStrike().run(), is.strike)}
          <label className={`rich-tool ${is.colour ? 'on' : ''}`} title="Text colour">
            <Palette style={{ color: is.colour || undefined }} />
            <input
              type="color"
              className="sr-only"
              value={/^#[0-9a-f]{6}$/i.test(is.colour) ? is.colour : '#000000'}
              onChange={(e) => run().setColor(e.target.value).run()}
              aria-label="Text colour"
            />
          </label>
          <i />
          {tool(AlignLeft, 'Left', () => run().setTextAlign('left').run(), !is.center && !is.right)}
          {tool(AlignCenter, 'Centred', () => run().setTextAlign('center').run(), is.center)}
          {tool(AlignRight, 'Right', () => run().setTextAlign('right').run(), is.right)}
          <i />
          {tool(List, 'List', () => run().toggleBulletList().run(), is.bullets)}
          {tool(ListOrdered, 'Numbered list', () => run().toggleOrderedList().run(), is.numbers)}
          {tool(Quote, 'Quote', () => run().toggleBlockquote().run(), is.quote)}
          {tool(Minus, 'Line', () => run().setHorizontalRule().run())}
          <i />
          {tool(Link2, 'Link', onLink, is.link)}
          <label className="rich-tool" title="Picture (you can also paste or drop one)">
            {uploading ? <LoaderCircle className="spin" /> : <ImagePlus />}
            <input
              type="file"
              accept={IMAGE_ACCEPT}
              multiple
              className="sr-only"
              aria-label="Add a picture"
              onChange={(e) => {
                onPictures([...(e.target.files ?? [])])
                e.target.value = ''
              }}
            />
          </label>
          <i />
          {tool(RemoveFormatting, 'Remove formatting', () => run().unsetAllMarks().clearNodes().unsetTextAlign().run())}
          {tool(Undo2, 'Undo', () => run().undo().run(), undefined, !is.canUndo)}
          {tool(Redo2, 'Redo', () => run().redo().run(), undefined, !is.canRedo)}
        </>
      )}
      <span className="grow" />
      {tool(CodeXml, source ? 'Back to the finished text' : 'Edit the HTML', onSource, source)}
    </div>
  )
}
