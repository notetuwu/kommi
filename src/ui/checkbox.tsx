import { Check, Minus } from 'lucide-react'
import { type ComponentProps, useEffect, useRef } from 'react'

interface Props extends Omit<ComponentProps<'input'>, 'type'> {
  /** Some but not all of what this box stands for is ticked. */
  partial?: boolean
}

/** A tick box in the site's own look. Underneath it is a normal one, so labels, forms and the keyboard work as usual. */
export function Checkbox({ partial = false, className = '', ref, ...rest }: Props) {
  const box = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (box.current) box.current.indeterminate = partial
  }, [partial])

  return (
    <span className={`checkbox ${className}`}>
      <input
        {...rest}
        type="checkbox"
        ref={(element) => {
          box.current = element

          if (typeof ref === 'function') ref(element)
          else if (ref) ref.current = element
        }}
      />
      {partial ? <Minus aria-hidden="true" /> : <Check aria-hidden="true" />}
    </span>
  )
}
