import { useState } from 'react'

interface Props {
  name: string
  onPick: (e: { shiftKey: boolean }) => void
  onRename: (name: string) => void
}

/** A name in the list. A click selects, a double-click changes the name. */
export function LayerName({ name, onPick, onRename }: Props) {
  const [typing, setTyping] = useState<string | null>(null)
  if (typing === null)
    return (
      <button
        type="button"
        className="name"
        title="Double-click to rename"
        onClick={onPick}
        onDoubleClick={() => setTyping(name)}
      >
        <span className="clamp1">{name}</span>
      </button>
    )
  const done = () => {
    setTyping(null)
    if (typing.trim() !== name) onRename(typing.trim())
  }
  return (
    <input
      className="input"
      value={typing}
      maxLength={40}
      autoFocus
      aria-label="Name"
      onFocus={(e) => e.target.select()}
      onChange={(e) => setTyping(e.target.value)}
      onBlur={done}
      onKeyDown={(e) => {
        if (e.key === 'Enter') done()
        if (e.key === 'Escape') setTyping(null)
      }}
    />
  )
}
