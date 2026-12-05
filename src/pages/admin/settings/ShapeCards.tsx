import { Shapes, Type } from 'lucide-react'
import type { Look } from '../../../../shared/look'
import { Field, Switch } from '../../../ui'
import { Choice, type LookProps } from './LookParts'

/** Corners, buttons, panels and headings, and what the home page shows. */
export function ShapeCards({ form, setForm }: LookProps) {
  const look = form.look
  const setLook = (change: Partial<Look>) => setForm((f) => ({ ...f, look: { ...f.look, ...change } }))
  return (
    <>
      <div className="card pad stack">
        <div className="card-head" style={{ marginBottom: 0 }}>
          <h3>
            <Shapes /> Shapes and lettering
          </h3>
        </div>
        <div className="form-grid">
          <div>
            <span className="label">Corners</span>
            <div style={{ marginTop: 8 }}>
              <Choice
                label="Corners"
                value={look.corners}
                onPick={(corners) => setLook({ corners })}
                options={[
                  ['sharp', 'Sharp'],
                  ['soft', 'Soft'],
                  ['round', 'Round'],
                ]}
              />
            </div>
          </div>
          <div>
            <span className="label">Buttons</span>
            <div style={{ marginTop: 8 }}>
              <Choice
                label="Buttons"
                value={look.buttons}
                onPick={(buttons) => setLook({ buttons })}
                options={[
                  ['pill', 'Pill'],
                  ['match', 'Like the corners'],
                ]}
              />
            </div>
          </div>
          <div>
            <span className="label">Panels</span>
            <div style={{ marginTop: 8 }}>
              <Choice
                label="Panels"
                value={look.panels}
                onPick={(panels) => setLook({ panels })}
                options={[
                  ['flat', 'Flat'],
                  ['soft', 'Soft shadow'],
                  ['raised', 'Raised'],
                ]}
              />
            </div>
          </div>
          <div>
            <span className="label">Headings</span>
            <div style={{ marginTop: 8 }}>
              <Choice
                label="Headings"
                value={look.headings}
                onPick={(headings) => setLook({ headings })}
                options={[
                  ['serif', 'Classic serif'],
                  ['sans', 'Clean sans'],
                  ['rounded', 'Rounded'],
                ]}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="card pad stack">
        <div className="card-head" style={{ marginBottom: 0 }}>
          <h3>
            <Type /> Home page
          </h3>
        </div>
        <Field
          label="Main heading"
          optional
          hint={`Empty shows "Art commissions by ${form.artistName}", in each visitor's language. Your own text is shown as written; {name} puts in your name.`}
        >
          <input
            className="input"
            value={form.heroTitle}
            onChange={(e) => setForm((f) => ({ ...f, heroTitle: e.target.value }))}
            maxLength={80}
            placeholder={`Art commissions by ${form.artistName}`}
          />
        </Field>
        <Switch
          checked={look.heroGlow}
          onChange={(heroGlow) => setLook({ heroGlow })}
          title="Glow of colour at the top"
          description="A soft wash of your accent colour behind the main heading."
        />
        <Switch
          checked={form.showSteps}
          onChange={(showSteps) => setForm((f) => ({ ...f, showSteps }))}
          title='Show the "How it works" section'
          description="Three short steps that explain commissioning to new visitors."
        />
        <Switch
          checked={form.showCredit}
          onChange={(showCredit) => setForm((f) => ({ ...f, showCredit }))}
          title='Show "Made with ♥ using Kommi" in the footer'
          description="A small thank-you that helps other artists find this project. Entirely up to you."
        />
      </div>
    </>
  )
}
