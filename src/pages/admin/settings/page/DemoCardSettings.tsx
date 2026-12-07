import { Sparkle } from 'lucide-react'
import type { DemoCard } from '../../../../../shared/types'
import { t } from '../../../../i18n'
import { useStages } from '../../../../stages/stages'
import { Field } from '../../../../ui'
import { Choice, type LookProps } from '../LookParts'

/** The example card at the top of the home page: which stage it shows, and its own words. */
export function DemoCardSettings({ form, setForm }: LookProps) {
  const demo = form.demo
  const stages = useStages()
  const set = (change: Partial<DemoCard>) => setForm((f) => ({ ...f, demo: { ...f.demo, ...change } }))

  return (
    <div className="card pad stack">
      <div className="card-head" style={{ marginBottom: 0 }}>
        <h3>
          <Sparkle /> Example card on your home page
        </h3>
      </div>
      <p className="muted small">
        The small card beside your heading that shows visitors what following a commission looks like. It is shown until
        you add pictures to your gallery; then your newest pictures take its place. Empty boxes keep the standard
        wording, in each visitor's language.
      </p>
      <div>
        <span className="label">Stage it shows</span>
        <div style={{ marginTop: 8 }}>
          <Choice
            label="Stage it shows"
            value={demo.status}
            onPick={(status) => set({ status })}
            options={stages.pipeline(demo.status).map((status) => [status, stages.label(status)])}
          />
        </div>
      </div>
      <div className="form-grid">
        <Field label="Tag">
          <input
            className="input"
            value={demo.tag}
            onChange={(e) => set({ tag: e.target.value })}
            maxLength={30}
            placeholder={stages.label(demo.status)}
          />
        </Field>
        <Field label="Title">
          <input
            className="input"
            value={demo.title}
            onChange={(e) => set({ title: e.target.value })}
            maxLength={60}
            placeholder={t('home.hero.demoTitle')}
          />
        </Field>
        <Field label="Line under it" className="full">
          <input
            className="input"
            value={demo.text}
            onChange={(e) => set({ text: e.target.value })}
            maxLength={200}
            placeholder={t('home.hero.demoText')}
          />
        </Field>
      </div>
    </div>
  )
}
