import { useQuery } from '@tanstack/react-query'
import { Fragment } from 'react'
import { queries } from '../api/queries'

export const emoteUrl = (id: string) => `/api/public/emotes/${id}`

/**
 * Text with the site's 7TV emotes drawn in: a word that is exactly the name of an emote becomes its
 * picture. Everything else, spaces and line breaks included, stays as it was typed.
 *
 *   <Emotes>{settings.tagline}</Emotes>
 */
export function Emotes({ children }: { children: string }) {
  const { data: emotes } = useQuery(queries.emotes())
  if (!emotes || !children) return children
  let found = false
  const parts = children.split(/(\s+)/).map((word, index) => {
    const id = Object.hasOwn(emotes, word) ? emotes[word] : undefined
    if (!id) return word
    found = true

    return (
      // biome-ignore lint/suspicious/noArrayIndexKey: the words of one text never change places
      <Fragment key={index}>
        <img className="emote" src={emoteUrl(id)} alt={word} title={word} loading="lazy" />
      </Fragment>
    )
  })

  return found ? parts : children
}
