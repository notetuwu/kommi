import { Emotes } from '../../chat/emotes'
import { useSite } from '../../site'

/**
 * The artist's "about" text. The home page offers it in three places; it shows in the one the artist
 * chose (Settings -> Your page), laid out as chosen there.
 */
export function About({ at }: { at: 'hero' | 'below' | 'end' }) {
  const { bio, look } = useSite().site.settings
  const { place, width, align, panel } = look.about
  if (!bio || place !== at) return null

  const text = (
    <p className="prewrap about-text" style={{ textAlign: align }}>
      <Emotes>{bio}</Emotes>
    </p>
  )

  // Under the tagline it is simply the next paragraph of the top section.
  if (at === 'hero') return <div className={`about-hero ${panel ? 'card pad' : ''}`}>{text}</div>

  return (
    <section className="section" style={at === 'below' ? { paddingTop: 0 } : undefined}>
      <div className={`container ${width === 'narrow' ? 'narrow' : ''}`}>
        {panel ? <div className="card pad">{text}</div> : text}
      </div>
    </section>
  )
}
