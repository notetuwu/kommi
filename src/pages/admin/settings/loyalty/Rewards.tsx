import { Gift, Plus, Trash2 } from 'lucide-react'
import type { Loyalty, Reward, RewardKind } from '../../../../../shared/types'
import { useSite } from '../../../../site'
import { Button, Dropdown } from '../../../../ui'
import { MoneyInput, WholeInput } from './fields'
import type { ChangeLoyalty } from './LoyaltyTab'

const KINDS: { value: RewardKind; name: string }[] = [
  { value: 'percent', name: 'Percent off' },
  { value: 'amount', name: 'Amount off' },
  { value: 'gift', name: 'Something else' },
]

/** Starting points for a card without rewards. */
const EXAMPLES: { name: string; rewards: (size: number) => Reward[] }[] = [
  {
    name: '10% off halfway, a gift when full',
    rewards: (size) => [
      { at: Math.ceil(size / 2), kind: 'percent', value: 10, text: '' },
      { at: size, kind: 'gift', value: 0, text: 'A free extra character' },
    ],
  },
  { name: 'A discount when full', rewards: (size) => [{ at: size, kind: 'percent', value: 20, text: '' }] },
]

/** What a reward starts at when its kind is picked. */
function startValue(kind: RewardKind): number {
  if (kind === 'percent') return 10
  if (kind === 'amount') return 500

  return 0
}

/** The first point without a reward, counting down from a full card. */
function freePoint({ size, rewards }: Loyalty): number {
  for (let at = size; at >= 1; at--) if (!rewards.some((reward) => reward.at === at)) return at

  return size
}

/** What clients get, and on which point. With none at all, the card simply counts. */
export function RewardsCard({ draft, change }: { draft: Loyalty; change: ChangeLoyalty }) {
  const { currency } = useSite().site.settings
  const rewards = draft.rewards
  const set = (at: number, part: Partial<Reward>) =>
    change({ rewards: rewards.map((reward, index) => (index === at ? { ...reward, ...part } : reward)) })

  const add = () => change({ rewards: [...rewards, { at: freePoint(draft), kind: 'percent', value: 10, text: '' }] })

  return (
    <div className="card pad stack">
      <div className="card-head" style={{ marginBottom: 0 }}>
        <h3>
          <Gift /> Rewards
        </h3>
        <Button variant="secondary" size="sm" onClick={add} disabled={rewards.length >= draft.size}>
          <Plus />
          Add reward
        </Button>
      </div>
      <p className="muted small">
        Put a reward on any point of the card: a discount, or anything you describe in words. When a client reaches it,
        you can use it on one of their commissions with a click; a discount then comes off its price. Without rewards,
        the card just counts.
      </p>

      {rewards.length === 0 && (
        <div className="row wrap">
          <span className="muted small">Start from an example:</span>
          {EXAMPLES.map((example) => (
            <Button
              key={example.name}
              variant="secondary"
              size="sm"
              onClick={() => change({ rewards: example.rewards(draft.size) })}
            >
              {example.name}
            </Button>
          ))}
        </div>
      )}

      {rewards.map((reward, at) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: rewards have no id, and editing one must not move the focus
        <div key={at} className={`reward-row ${reward.kind}`}>
          <div className="rw-point">
            <span className="muted small">Point</span>
            <WholeInput
              value={reward.at}
              min={1}
              max={draft.size}
              label="Point"
              onChange={(point) => set(at, { at: point })}
            />
          </div>
          <div className="rw-kind">
            <Dropdown
              label="Kind of reward"
              variant="field"
              value={reward.kind}
              options={KINDS}
              onPick={(kind) => set(at, { kind, value: startValue(kind) })}
            />
          </div>
          {reward.kind !== 'gift' && (
            <div className="rw-value rw-point">
              <span className="muted small">{reward.kind === 'percent' ? 'Percent' : currency}</span>
              {reward.kind === 'percent' && (
                <WholeInput
                  value={reward.value}
                  min={1}
                  max={100}
                  label="Percent off"
                  onChange={(value) => set(at, { value })}
                />
              )}
              {reward.kind === 'amount' && (
                <MoneyInput
                  value={reward.value}
                  label={`Amount off (${currency})`}
                  onChange={(value) => set(at, { value })}
                />
              )}
            </div>
          )}
          <input
            className="input rw-text"
            value={reward.text}
            maxLength={120}
            placeholder={reward.kind === 'gift' ? 'What it is, like a free sketch' : 'A note, optional'}
            aria-label={reward.kind === 'gift' ? 'What the reward is' : 'Note on the discount'}
            onChange={(e) => set(at, { text: e.target.value })}
          />
          <Button
            variant="ghost"
            size="icon"
            className="rw-remove"
            aria-label="Remove this reward"
            onClick={() => change({ rewards: rewards.filter((_, index) => index !== at) })}
          >
            <Trash2 />
          </Button>
        </div>
      ))}
    </div>
  )
}
