import { Field } from '../../../../ui'

const FONTS: [string, string][] = [
  ['DM Sans Variable', 'DM Sans'],
  ['Fraunces Variable', 'Fraunces'],
  ['Fredoka Variable', 'Fredoka'],
  ['Arial', 'Arial'],
  ['Georgia', 'Georgia'],
  ['Courier New', 'Courier New'],
  ['Comic Sans MS', 'Comic Sans'],
  ['Impact', 'Impact'],
]

/** A font by name: one from the list, or any other installed on the streaming computer. */
export function FontField({ value, onChange }: { value: string; onChange: (font: string) => void }) {
  return (
    <Field label="Font" hint="Any font installed on your streaming computer works.">
      <input
        className="input"
        list="stream-fonts"
        value={value}
        maxLength={60}
        placeholder="Standard"
        onChange={(e) => onChange(e.target.value.replace(/[^\p{L}\p{N} _-]/gu, ''))}
      />
      <datalist id="stream-fonts">
        {FONTS.map(([font, name]) => (
          <option key={font} value={font}>
            {name}
          </option>
        ))}
      </datalist>
    </Field>
  )
}
