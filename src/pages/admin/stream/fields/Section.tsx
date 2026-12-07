import { ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'

/** A group of settings that can be folded away. */
export function Section({ title, open, children }: { title: string; open?: boolean; children: ReactNode }) {
  return (
    <details className="stage-section" open={open}>
      <summary>
        {title}
        <ChevronDown />
      </summary>
      <div className="stack tight">{children}</div>
    </details>
  )
}
