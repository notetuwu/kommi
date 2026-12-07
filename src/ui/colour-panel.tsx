import { useEffect, useState } from 'react'
import { ACCENTS } from '../look/options'
import { DragArea, EyeDropper } from './colour'
import { isHex, readHex, toHex, toHsv } from './colour-math'

const PLAIN = ['#ffffff', '#151218']

/** The inside of the colour picker. */
export function ColourPanel({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const safe = isHex(value) ? value.toLowerCase() : '#000000'
  // Kept apart from the value: a grey has no hue, and the handle must not jump when one is passed through.
  const [hsv, setHsv] = useState(() => toHsv(safe))
  const [text, setText] = useState(safe)

  useEffect(() => {
    setText(safe)
    setHsv((was) => (toHex(was) === safe ? was : toHsv(safe)))
  }, [safe])

  const pick = (next: Partial<typeof hsv>) => {
    const full = { ...hsv, ...next }
    setHsv(full)
    onChange(toHex(full))
  }

  const pure = toHex({ h: hsv.h, s: 1, v: 1 })

  return (
    <>
      <DragArea
        className="colour-field"
        label="Strength and brightness"
        x={hsv.s}
        y={1 - hsv.v}
        background={`linear-gradient(transparent, #000), linear-gradient(90deg, #fff, ${pure})`}
        handle={safe}
        onMove={(s, y) => pick({ s, v: 1 - y })}
      />
      <DragArea
        className="colour-hue"
        label="Colour"
        x={hsv.h / 360}
        background="linear-gradient(90deg, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)"
        handle={pure}
        // A full turn would be the same red as the start, and jump back to it.
        onMove={(x) => pick({ h: Math.min(359.9, x * 360) })}
      />
      <div className="colour-row">
        <input
          className="input"
          value={text}
          maxLength={7}
          spellCheck={false}
          aria-label="Colour code"
          onChange={(e) => {
            setText(e.target.value)
            // Short codes are understood too, but only once the box is left: they are also the start of long ones.
            const raw = e.target.value.trim().replace(/^#/, '')
            const hex = raw.length === 6 ? readHex(raw) : null
            if (hex) onChange(hex)
          }}
          onBlur={() => {
            const hex = readHex(text)
            if (hex) onChange(hex)
            else setText(safe)
          }}
        />
        <EyeDropper onPick={onChange} />
      </div>
      <div className="colour-swatches">
        {[...PLAIN, ...ACCENTS].map((colour) => (
          <button
            key={colour}
            type="button"
            style={{ background: colour }}
            aria-label={`Use ${colour}`}
            aria-pressed={safe === colour}
            onClick={() => onChange(colour)}
          />
        ))}
      </div>
    </>
  )
}
