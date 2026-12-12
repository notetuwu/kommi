import { Link2, Plus } from 'lucide-react'
import { cleanLinks, MAX_LINKS, type SiteLink } from '../../../../../shared/types'
import { Button } from '../../../../ui'
import { LinkButtons } from '../../../home/LinkButtons'
import type { LookProps } from '../LookParts'
import { LinkRow } from './LinkRow'

/** Buttons to the artist's socials, shop or tip jar, shown with their "about" text. Saved with the other settings. */
export function LinksCard({ form, setForm }: LookProps) {
  const links = form.links ?? []
  const setLinks = (next: SiteLink[]) => setForm((f) => ({ ...f, links: next }))
  const change = (at: number, part: Partial<SiteLink>) =>
    setLinks(links.map((link, index) => (index === at ? { ...link, ...part } : link)))

  const move = (at: number, by: -1 | 1) => {
    const next = [...links]
    const [moved] = next.splice(at, 1)
    next.splice(at + by, 0, moved)

    setLinks(next)
  }

  // The preview shows the buttons as they will be saved: unusable addresses left out, the rest tidied.
  const shown = cleanLinks(links)

  return (
    <div className="card pad stack">
      <div className="card-head" style={{ marginBottom: 0 }}>
        <h3>
          <Link2 /> Link buttons
        </h3>
      </div>
      <p className="muted small" style={{ margin: 0 }}>
        Buttons to your socials, shop or tip jar, shown with your "about" text. A link to a well-known site gets its
        logo by itself. Tap the icon to pick another, or to upload a small picture of your own.
      </p>
      {links.map((link, at) => (
        <LinkRow
          // biome-ignore lint/suspicious/noArrayIndexKey: links have no identity of their own, and moving one swaps its place
          key={at}
          link={link}
          at={at}
          count={links.length}
          onChange={(part) => change(at, part)}
          onMove={(by) => move(at, by)}
          onRemove={() => setLinks(links.filter((_, index) => index !== at))}
        />
      ))}
      <div>
        <Button
          variant="secondary"
          size="sm"
          disabled={links.length >= MAX_LINKS}
          onClick={() => setLinks([...links, { label: '', url: '', icon: '' }])}
        >
          <Plus /> Add link
        </Button>
      </div>
      {shown.length > 0 && (
        <div>
          <span className="label">How they look</span>
          <div className="emote-preview" style={{ marginTop: 8 }}>
            <LinkButtons links={shown} align={form.look.about.align} />
          </div>
        </div>
      )}
    </div>
  )
}
