import Image from '@tiptap/extension-image'
import { TextAlign } from '@tiptap/extension-text-align'
import { Color, TextStyle } from '@tiptap/extension-text-style'
import { StarterKit } from '@tiptap/starter-kit'
import { LINK_PLACEHOLDER } from '../../shared/email-html'

/** What can be written in an email. The server keeps exactly these things (server/mail/email-html.ts). */
export const extensions = [
  StarterKit.configure({
    heading: { levels: [1, 2, 3] },
    link: {
      openOnClick: false,
      HTMLAttributes: { target: null, rel: null, class: null },
      isAllowedUri: (url, context) => LINK_PLACEHOLDER.test(url) || context.defaultValidate(url),
    },
  }),
  TextStyle,
  Color,
  TextAlign.configure({ types: ['heading', 'paragraph'] }),
  // In the text like a letter, so a picture is centred with the line it is in.
  Image.configure({ inline: true }),
]
