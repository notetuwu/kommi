import { useQuery } from '@tanstack/react-query'
import { LayoutTemplate } from 'lucide-react'
import { type AboutLayout, cleanLinks } from '../../../../../shared/types'
import { queries } from '../../../../api/queries'
import { Emotes } from '../../../../chat/emotes'
import { Switch } from '../../../../ui'
import { LinkButtons } from '../../../home/LinkButtons'
import { Choice, type LookProps } from '../LookParts'

/** Where the "about you" text goes on the home page, with the text as visitors will see it. */
export function AboutLayoutCard({ form, setForm }: LookProps) {
  const about = form.look.about
  const set = (change: Partial<AboutLayout>) =>
    setForm((f) => ({ ...f, look: { ...f.look, about: { ...f.look.about, ...change } } }))
  const hasEmotes = Object.keys(useQuery(queries.emotes()).data ?? {}).length > 0
  const links = cleanLinks(form.links)

  return (
    <div className="card pad stack">
      <div className="card-head" style={{ marginBottom: 0 }}>
        <h3>
          <LayoutTemplate /> Where your "about" text goes
        </h3>
      </div>
      <div className="form-grid">
        <div className="full">
          <span className="label">Place</span>
          <div style={{ marginTop: 8 }}>
            <Choice
              label="Place"
              value={about.place}
              onPick={(place) => set({ place })}
              options={[
                ['hero', 'Under your tagline'],
                ['below', 'Below the top section'],
                ['end', 'After your offers'],
              ]}
            />
          </div>
        </div>
        {about.place !== 'hero' && (
          <div>
            <span className="label">Width</span>
            <div style={{ marginTop: 8 }}>
              <Choice
                label="Width"
                value={about.width}
                onPick={(width) => set({ width })}
                options={[
                  ['narrow', 'Narrow column'],
                  ['wide', 'Full width'],
                ]}
              />
            </div>
          </div>
        )}
        <div>
          <span className="label">Text</span>
          <div style={{ marginTop: 8 }}>
            <Choice
              label="Text"
              value={about.align}
              onPick={(align) => set({ align })}
              options={[
                ['left', 'Left'],
                ['center', 'Centred'],
              ]}
            />
          </div>
        </div>
      </div>
      <Switch
        checked={about.panel}
        onChange={(panel) => set({ panel })}
        title="In a panel"
        description="Puts the text in a box like your commission types, which helps on a busy background picture."
      />
      {form.bio || links.length ? (
        <div>
          <span className="label">How it reads{hasEmotes ? ', with your emotes' : ''}</span>
          <div className={about.panel ? 'card pad' : 'emote-preview'} style={{ marginTop: 8 }}>
            {form.bio && (
              <p className="prewrap about-text" style={{ textAlign: about.align }}>
                <Emotes>{form.bio}</Emotes>
              </p>
            )}
            <LinkButtons links={links} align={about.align} />
          </div>
        </div>
      ) : (
        <p className="muted small">Write something under "About you" above and it shows here.</p>
      )}
    </div>
  )
}
