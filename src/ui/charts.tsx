import { ChartLine, Table2 } from 'lucide-react'
import { type CSSProperties, type ReactNode, useState } from 'react'

/** Chart card with a switch between the chart and the same numbers as a table. */
export function ChartCard({
  title,
  subtitle,
  chart,
  table,
}: {
  title: string
  subtitle?: string
  chart: ReactNode
  table: ReactNode
}) {
  const [view, setView] = useState<'chart' | 'table'>('chart')
  return (
    <div className="card pad chart-card">
      <div className="card-head" style={{ alignItems: 'flex-start' }}>
        <div>
          <h3>{title}</h3>
          {subtitle && <p className="muted small">{subtitle}</p>}
        </div>
        <fieldset className="segmented" aria-label={`${title}: view`}>
          <button
            type="button"
            aria-pressed={view === 'chart'}
            onClick={() => setView('chart')}
            aria-label="Chart"
            title="Chart"
          >
            <ChartLine />
          </button>
          <button
            type="button"
            aria-pressed={view === 'table'}
            onClick={() => setView('table')}
            aria-label="Table"
            title="Table"
          >
            <Table2 />
          </button>
        </fieldset>
      </div>
      {view === 'chart' ? chart : table}
    </div>
  )
}

/** A round number at or above `max` that divides into `ticks` even steps. */
function niceScale(max: number, ticks = 4): { top: number; step: number } {
  if (max <= 0) return { top: ticks, step: 1 }
  const rough = max / ticks
  const magnitude = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= rough) ?? 10 * magnitude
  return { top: step * ticks, step }
}

export interface TrendDatum {
  /** Short axis label, e.g. "Nov". */
  label: string
  /** Full name for the tooltip and table, e.g. "November 2026". */
  name: string
  value: number
}

/**
 * One series over time, as a line with a soft fill. Hovering (or tabbing to) a period shows a
 * hairline and the value. `format` is used for values, `formatTick` for the axis.
 */
export function TrendChart({
  data,
  format,
  formatTick,
}: {
  data: TrendDatum[]
  format: (value: number) => string
  formatTick: (value: number) => string
}) {
  const [active, setActive] = useState<number | null>(null)
  const { top, step } = niceScale(Math.max(...data.map((d) => d.value), 0))
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step)
  const last = data.length - 1

  // Points sit at the centre of each period's band, in a 0-100 box that stretches to the plot.
  const x = (i: number) => ((i + 0.5) / data.length) * 100
  const y = (value: number) => 100 - (top ? (value / top) * 100 : 0)
  const line = data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(2)} ${y(d.value).toFixed(2)}`).join(' ')
  const area = `${line} L${x(last).toFixed(2)} 100 L${x(0).toFixed(2)} 100 Z`

  return (
    <div className="trend" onPointerLeave={() => setActive(null)}>
      <div className="trend-axis" aria-hidden="true">
        {[...ticks].reverse().map((tick) => (
          <span key={tick}>{formatTick(tick)}</span>
        ))}
      </div>
      <div className="trend-plot">
        <div className="trend-grid" aria-hidden="true">
          {ticks.map((tick) => (
            <i key={tick} />
          ))}
        </div>
        <svg className="trend-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path className="trend-area" d={area} />
          <path className="trend-line" d={line} />
        </svg>
        <ul className="trend-bands">
          {data.map((d, i) => (
            <li key={d.name}>
              <button
                type="button"
                className={`trend-band ${active === i ? 'active' : ''}`}
                aria-label={`${d.name}: ${format(d.value)}`}
                onPointerEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
              >
                <span className="trend-band-plot">
                  <span className="trend-point" style={{ bottom: `${100 - y(d.value)}%` }}>
                    {(active === i || (i === last && active === null)) && <i className="trend-dot" />}
                    {/* Only the latest period carries a printed value; the rest are on the axis, tooltip and table. */}
                    {i === last && active === null && <b className="trend-value">{format(d.value)}</b>}
                    {active === i && (
                      <span className={`chart-tip ${i > last / 2 ? 'left' : 'right'}`} role="tooltip">
                        <strong>{format(d.value)}</strong>
                        <span>{d.name}</span>
                      </span>
                    )}
                  </span>
                </span>
                <span className="trend-label" aria-hidden="true">
                  {d.label}
                </span>
              </button>{' '}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

export interface BarDatum {
  name: string
  value: number
  /** Secondary text shown under the name, e.g. "3 commissions". */
  note?: string
}

/** Ranked horizontal bars, largest first, one colour, value printed at each bar's end. */
export function BarList({ data, format }: { data: BarDatum[]; format: (value: number) => string }) {
  const max = Math.max(...data.map((d) => d.value), 0)
  return (
    <ul className="barlist">
      {data.map((d) => (
        <li key={d.name}>
          <span className="barlist-name">
            <span className="clamp1">{d.name}</span>
            {d.note && <small>{d.note}</small>}
          </span>
          <span className="barlist-track">
            <span className="barlist-bar" style={{ '--share': max ? d.value / max : 0 } as CSSProperties} />
            <span className="barlist-value">{format(d.value)}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}

/** The plain-table twin of a chart. */
export function DataTable({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <div className="table-wrap">
      <table className="table data-table">
        <thead>
          <tr>
            {head.map((h, i) => (
              <th key={h} className={i > 0 ? 'num' : ''}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={String(row[0])}>
              {row.map((cell, i) => (
                <td key={head[i]} className={i > 0 ? 'num' : ''}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
