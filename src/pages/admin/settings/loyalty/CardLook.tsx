import { Palette } from 'lucide-react'
import { type Loyalty, type LoyaltyProgress, lookOf } from '../../../../../shared/types'
import { LoyaltyView } from '../../../../loyalty/LoyaltyView'
import { Switch } from '../../../../ui'
import { Choice } from '../LookParts'
import type { ChangeLoyalty } from './LoyaltyTab'
import { CardPictureField, StampPictureField } from './PictureFields'

const SAMPLE_TITLES = ['Profile picture', 'Emote set', 'Character sheet', 'Birthday sketch', 'Banner']

/** A client a little under halfway through their card, with this commission still to come. */
function sample(card: Loyalty): LoyaltyProgress {
  const filled = Math.max(1, Math.floor(card.size * 0.4))
  const rewards = card.rewards.map((reward) => ({
    ...reward,
    round: 1,
    state: reward.at <= filled ? ('ready' as const) : ('locked' as const),
  }))

  // A finished commission every few weeks, the last one a week ago.
  const stamps = Array.from({ length: filled }, (_, at) => ({
    title: SAMPLE_TITLES[at % SAMPLE_TITLES.length],
    finishedAt: new Date(Date.now() - (filled - at) * 21 * 86_400_000).toISOString(),
  }))
  const cards = [{ round: 1, filled, rewards, stamps }]

  return { cards, look: lookOf(card), total: filled, round: 1, filled, coming: 1, rewards, ready: [] }
}

/** How the card looks to clients, with a preview as they see it. */
export function CardLookCard({ draft, change }: { draft: Loyalty; change: ChangeLoyalty }) {
  return (
    <div className="card pad stack">
      <div className="card-head" style={{ marginBottom: 0 }}>
        <h3>
          <Palette /> How it looks
        </h3>
      </div>
      <Choice
        label="How the card is shown"
        value={draft.style}
        options={[
          ['card', 'Stamp card'],
          ['tracker', 'Row of points'],
        ]}
        onPick={(style) => change({ style })}
      />

      {draft.style === 'card' && (
        <>
          <div className="field">
            <span className="label">A collected point shows</span>
            <Choice
              label="What a stamp looks like"
              value={draft.stamp}
              options={[
                ['tick', 'A tick'],
                ['icon', 'Your icon'],
                ['own', 'Your own picture'],
              ]}
              onPick={(stamp) => change({ stamp })}
            />
            {draft.stamp === 'own' && <StampPictureField draft={draft} change={change} />}
          </div>
          <Switch
            checked={draft.showName}
            onChange={(showName) => change({ showName })}
            title="Write the card's name and yours on it"
            description="Switch it off when your picture has them already."
          />

          <CardPictureField draft={draft} change={change} />
        </>
      )}

      <div className="field">
        <span className="label">Preview</span>
        <span className="muted small">
          A client a little under halfway, with their running commission still to come.
        </span>
      </div>
      <div className="loyalty-preview">
        <LoyaltyView progress={sample(draft)} />
      </div>
    </div>
  )
}
