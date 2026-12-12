import { LINK_ICONS, type LinkIcon, ownIconKey, type SiteLink } from '../../../shared/types'
import { linkIconUrl } from '../../api'
import { BrandIcon, isBrand } from './brand-icons'
import { LINK_ICON_SHAPES } from './link-icons'

const isBuiltIn = (icon: string): icon is LinkIcon => (LINK_ICONS as readonly string[]).includes(icon)

/** A link's icon: the artist's own picture, a site's logo, one of the built-in ones, or the plain link icon. */
export function LinkIconShape({ icon }: { icon: string }) {
  const own = ownIconKey(icon)
  if (own) return <img className="link-icon" src={linkIconUrl(own)} alt="" />

  if (isBrand(icon)) return <BrandIcon brand={icon} />

  const { Icon } = LINK_ICON_SHAPES[isBuiltIn(icon) ? icon : 'link']

  return <Icon />
}

/** The artist's link buttons, under their "about" text. Web links open in a new tab. */
export function LinkButtons({ links, align }: { links: SiteLink[]; align: 'left' | 'center' }) {
  if (!links.length) return null

  return (
    <ul className={`link-buttons ${align === 'center' ? 'center' : ''}`}>
      {links.map((link, at) => {
        const web = link.url.startsWith('http')

        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: two links may share an address, and their order is the artist's
          <li key={at}>
            <a
              className="btn secondary social-button"
              href={link.url}
              target={web ? '_blank' : undefined}
              rel={web ? 'noopener noreferrer' : undefined}
            >
              <LinkIconShape icon={link.icon} />
              <span>{link.label}</span>
            </a>
          </li>
        )
      })}
    </ul>
  )
}
