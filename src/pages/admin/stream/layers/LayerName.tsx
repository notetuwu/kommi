import { useState } from 'react'

interface Props {
  name: string
  /** For a folder: whether it is open. */
  unfolded?: boolean
  onRename: (name: string) => void
}

/** A name in the list. A click is left to its row; a double-click changes the name. */
export function LayerName({ name, unfolded, onRename }: Props) {
  const [typing, setTyping] = useState<string | null>(null)
  if (typing === null)
    return (
      <button
        type="button"
        className="name"
        title="Double-click to rename"
        aria-expanded={unfolded}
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
      onClick={(e) => e.stopPropagation()}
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
