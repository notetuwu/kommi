import type { Look } from '../../../../../shared/look'
import { Choice } from '../LookParts'

/** The column of page colour the page's contents sit on, and the line along its edges. */
export function ColumnOptions({ look, setLook }: { look: Look; setLook: (change: Partial<Look>) => void }) {
  return (
    <div className="form-grid">
      <div>
        <span className="label">The column behind your page</span>
        <div style={{ marginTop: 8 }}>
          <Choice
            label="The column behind your page"
            value={look.column}
            onPick={(column) => setLook({ column })}
            options={[
              ['soft', 'Soft edges'],
              ['straight', 'Straight'],
              ['floating', 'Floating'],
              ['none', 'None'],
            ]}
          />
        </div>
        <p className="muted small" style={{ marginTop: 8 }}>
          {look.column === 'soft' && 'A band of your page colour that fades into the picture at its sides.'}
          {look.column === 'straight' && 'A band with clean edges from the top of the page to the bottom.'}
          {look.column === 'floating' && 'A rounded panel with the picture showing all the way round it.'}
          {look.column === 'none' && 'No band: the picture runs behind everything, and only the panels cover it.'}
        </p>
      </div>
      {(look.column === 'straight' || look.column === 'floating') && (
        <div>
          <span className="label">Line along its edges</span>
          <div style={{ marginTop: 8 }}>
            <Choice
              label="Line along its edges"
              value={look.columnLine}
              onPick={(columnLine) => setLook({ columnLine })}
              options={[
                ['none', 'None'],
                ['sides', 'Left and right'],
                ['around', 'All round'],
              ]}
            />
          </div>
        </div>
      )}
    </div>
  )
}
