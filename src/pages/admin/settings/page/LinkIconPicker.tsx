import { LINK_BRANDS, LINK_ICONS, ownIconKey } from '../../../../../shared/types'
import { api } from '../../../../api'
import { useSave } from '../../../../api/save'
import { UploadButton } from '../../../../pictures/images'
import { BRAND_SHAPES, BrandIcon } from '../../../home/brand-icons'
import { LinkIconShape } from '../../../home/LinkButtons'
import { LINK_ICON_SHAPES } from '../../../home/link-icons'

interface Props {
  icon: string
  onPick: (icon: string) => void
}

/** The built-in icons to pick from, and the artist's own picture, such as the logo of a social site. */
export function LinkIconPicker({ icon, onPick }: Props) {
  const upload = useSave({
    save: (files: File[]) => api.uploadLinkIcon(files[0]),
    onSaved: ({ key }) => onPick(`own:${key}`),
  })

  return (
    <div className="link-icon-picker">
      <span className="label">Sites</span>
      <div className="link-icon-grid">
        {LINK_BRANDS.map(({ id }) => {
          const { name } = BRAND_SHAPES[id]

          return (
            <button
              key={id}
              type="button"
              className="link-icon-tile"
              aria-pressed={icon === id}
              aria-label={name}
              title={name}
              onClick={() => onPick(id)}
            >
              <BrandIcon brand={id} />
            </button>
          )
        })}
      </div>
      <span className="label">Other icons</span>
      <div className="link-icon-grid">
        {ownIconKey(icon) && (
          <button
            type="button"
            className="link-icon-tile"
            aria-pressed
            aria-label="Your own picture"
            title="Your own picture"
            onClick={() => onPick(icon)}
          >
            <LinkIconShape icon={icon} />
          </button>
        )}
        {LINK_ICONS.map((id) => {
          const { Icon, name } = LINK_ICON_SHAPES[id]
          const picked = icon === id || (!icon && id === 'link')

          return (
            <button
              key={id}
              type="button"
              className="link-icon-tile"
              aria-pressed={picked}
              aria-label={name}
              title={name}
              onClick={() => onPick(id === 'link' ? '' : id)}
            >
              <Icon />
            </button>
          )
        })}
      </div>
      <div className="row">
        <UploadButton
          onFiles={(files) => upload.mutate(files)}
          busy={upload.isPending}
          label={ownIconKey(icon) ? 'Upload another' : 'Upload your own'}
          room={1}
        />
        <span className="hint">A small picture, for a site that is not listed here.</span>
      </div>
    </div>
  )
}
