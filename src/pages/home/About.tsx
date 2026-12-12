import { Emotes } from '../../chat/emotes'
import { useSite } from '../../site'
import { LinkButtons } from './LinkButtons'

/**
 * The artist's "about" text and their link buttons. The home page offers them in three places; they show
 * in the one the artist chose (Settings -> Your page), laid out as chosen there.
 */
export function About({ at }: { at: 'hero' | 'below' | 'end' }) {
  const { bio, links, look } = useSite().site.settings
  const { place, width, align, panel } = look.about
  if ((!bio && !links.length) || place !== at) return null

  const text = (
    <>
      {bio && (
        <p className="prewrap about-text" style={{ textAlign: align }}>
          <Emotes>{bio}</Emotes>
        </p>
      )}
      <LinkButtons links={links} align={align} />
    </>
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
