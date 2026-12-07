import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Images, MessageCircleQuestion, Pencil, Plus, Sparkles, Tags } from 'lucide-react'
import { useState } from 'react'
import { type Addon, addonFits, type CommissionType, type Question, questionsFor } from '../../../../../shared/types'
import { queries } from '../../../../api/queries'
import { addonLabel, money } from '../../../../lib'
import { useSite } from '../../../../site'
import { Button } from '../../../../ui'
import type { LookProps } from '../LookParts'
import { AddonEditor } from './AddonEditor'
import { OfferingStages } from './OfferingStages'
import { QuestionEditor } from './QuestionEditor'
import { blankQuestion, KIND_NAME } from './Questions'
import { TypeEditor } from './TypeEditor'
import { TypeExamples } from './TypeExamples'

interface Props extends LookProps {
  type: CommissionType
  onBack: () => void
}

/** Whether something is for every type or only for some, in a word. */
const reach = (types: number[], typeId: number) => {
  if (!types.length) return 'All types'
  return types.length === 1 && types[0] === typeId ? 'Only this type' : `${types.length} types`
}

/**
 * Everything about one commission type in one place: its details, its examples, and the questions, extras
 * and stages a request of this type gets. What is shared with other types is marked as such.
 */
export function Offering({ type, form, setForm, onBack }: Props) {
  const { site } = useSite()
  const { currency } = site.settings
  const { data: addons = [] } = useQuery(queries.addons())
  const [editing, setEditing] = useState(false)
  const [question, setQuestion] = useState<Question | null>(null)
  const [extra, setExtra] = useState<Addon | 'new' | null>(null)

  const asked = questionsFor(form.questions, type.id)
  const offered = addons.filter((addon) => addonFits(addon, type.id))

  const saveQuestion = (saved: Question) =>
    setForm((f) => ({
      ...f,
      questions: f.questions.some((q) => q.id === saved.id)
        ? f.questions.map((q) => (q.id === saved.id ? saved : q))
        : [...f.questions, saved],
    }))

  return (
    <>
      <div>
        <button type="button" className="back-link text-link" onClick={onBack}>
          <ArrowLeft /> All types
        </button>
        <h2 className="admin-title">{type.name}</h2>
      </div>

      <div className="card pad">
        <div className="card-head">
          <h3>
            <Tags /> Details
          </h3>
          <Button variant="secondary" size="sm" onClick={() => setEditing(true)}>
            <Pencil /> Edit
          </Button>
        </div>
        <p className="prewrap">{type.description || <span className="muted">No description yet.</span>}</p>
        <p className="muted small" style={{ marginTop: 8 }}>
          {type.onRequest ? 'Price on request' : `From ${money(type.price, currency)}`}
          {type.slots !== null && ` · ${type.slotsLeft} of ${type.slots} slots free`}
          {type.shipping !== null && ` · ships for ${money(type.shipping, currency)}`}
          {!type.active && ' · hidden from your site'}
        </p>
      </div>

      <div className="card pad">
        <div className="card-head">
          <h3>
            <Images /> Examples
          </h3>
        </div>
        <TypeExamples typeId={type.id} />
      </div>

      <div className="card pad">
        <div className="card-head">
          <h3>
            <MessageCircleQuestion /> Questions
          </h3>
          <Button variant="secondary" size="sm" onClick={() => setQuestion({ ...blankQuestion(), types: [type.id] })}>
            <Plus /> Add question
          </Button>
        </div>
        {asked.length === 0 && <p className="muted small">A request of this type is asked only the standard things.</p>}
        {asked.map((q) => (
          <div key={q.id} className="line-item">
            <div className="grow">
              <strong>{q.label}</strong>
              <div className="muted small">
                {KIND_NAME[q.kind]}
                {q.kind === 'choice' && `: ${q.options.join(', ')}`}
                {q.required ? ' · required' : ' · optional'}
              </div>
            </div>
            <span className="chip">{reach(q.types, type.id)}</span>
            <Button variant="ghost" size="icon" aria-label={`Change "${q.label}"`} onClick={() => setQuestion(q)}>
              <Pencil />
            </Button>
          </div>
        ))}
      </div>

      <div className="card pad">
        <div className="card-head">
          <h3>
            <Sparkles /> Extras
          </h3>
          <Button variant="secondary" size="sm" onClick={() => setExtra('new')}>
            <Plus /> Add extra
          </Button>
        </div>
        {offered.length === 0 && <p className="muted small">No extras can be added to this type.</p>}
        {offered.map((addon) => (
          <div key={addon.id} className="line-item">
            <div className="grow">
              <strong>{addon.name}</strong>
              <div className="muted small clamp1">{addon.description || 'No description'}</div>
            </div>
            <span className="tnum small">
              <strong>{addonLabel(addon, currency) || 'Free'}</strong>
            </span>
            <span className="chip">{reach(addon.types, type.id)}</span>
            <Button variant="ghost" size="icon" aria-label={`Edit ${addon.name}`} onClick={() => setExtra(addon)}>
              <Pencil />
            </Button>
          </div>
        ))}
      </div>

      <OfferingStages typeId={type.id} form={form} setForm={setForm} />

      {editing && (
        <TypeEditor
          type={type}
          currency={currency}
          onClose={() => setEditing(false)}
          onSaved={() => setEditing(false)}
        />
      )}
      {question && (
        <QuestionEditor
          question={question}
          onClose={() => setQuestion(null)}
          onSave={(saved) => {
            saveQuestion(saved)
            setQuestion(null)
          }}
        />
      )}
      {extra && (
        <AddonEditor
          addon={extra === 'new' ? null : extra}
          forType={type.id}
          currency={currency}
          onClose={() => setExtra(null)}
          onSaved={() => setExtra(null)}
        />
      )}
    </>
  )
}
