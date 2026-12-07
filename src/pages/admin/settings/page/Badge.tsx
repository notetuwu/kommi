import { BadgeCheck } from 'lucide-react'
import { BADGE_PATH } from '../../../../api'
import { useSite } from '../../../../site'
import { CopyButton } from '../../../../ui'

/** A small live picture that says whether commissions are open, to put on other pages and profiles. */
export function BadgeCard() {
  const { site } = useSite()
  const home = window.location.origin
  const image = `${home}${BADGE_PATH}`
  const alt = `${site.settings.artistName}: commissions`
  const snippets: [string, string, string][] = [
    [
      'Website or Toyhouse (HTML)',
      'Copy HTML',
      `<a href="${home}"><img src="${image}" alt="${alt.replace(/"/g, '&quot;')}" height="22"></a>`,
    ],
    ['GitHub and Reddit (Markdown)', 'Copy Markdown', `[![${alt.replace(/[[\]]/g, '')}](${image})](${home})`],
    ['Forums (BBCode)', 'Copy BBCode', `[url=${home}][img]${image}[/img][/url]`],
  ]

  return (
    <div className="card pad stack">
      <div className="card-head" style={{ marginBottom: 0 }}>
        <h3>
          <BadgeCheck /> Status badge
        </h3>
        {/* The settings and slot counts in play decide what it shows, so it is loaded fresh each time this tab opens. */}
        <img
          src={`${BADGE_PATH}?preview=${site.settings.open}-${site.full}-${site.slotsLeft}`}
          alt="Your status badge"
          height={22}
        />
      </div>
      <p className="muted small">
        Shows "open", how many slots are left, "full" or "closed", and keeps itself up to date within a few minutes.
        Paste it wherever pictures from other sites are allowed; it links back to your page.
      </p>
      {snippets.map(([label, copy, code]) => (
        <div key={label}>
          <span className="label">{label}</span>
          <div className="linkbox" style={{ marginTop: 6 }}>
            <code>{code}</code>
            <CopyButton text={code} label={copy} />
          </div>
        </div>
      ))}
    </div>
  )
}
