import { Check, CircleAlert, Copy, LoaderCircle, type LucideIcon } from 'lucide-react'
import { type ButtonHTMLAttributes, type ReactNode, useState } from 'react'
import { t } from '../i18n'
import { useToast } from './toast'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'sm' | 'lg' | 'icon'
  block?: boolean
  loading?: boolean
}

export function Button({ variant = 'primary', size, block, loading, children, className = '', ...rest }: ButtonProps) {
  const classes = ['btn', variant === 'primary' ? '' : variant, size ?? '', block ? 'block' : '', className]
  return (
    <button type="button" {...rest} className={classes.filter(Boolean).join(' ')} disabled={rest.disabled || loading}>
      {loading && <LoaderCircle className="spin" />}
      {children}
    </button>
  )
}

export function Field({
  label,
  hint,
  optional,
  className = '',
  children,
}: {
  label: string
  hint?: string
  optional?: boolean
  className?: string
  children: ReactNode
}) {
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: the box it labels is passed in as `children`
    <label className={`field ${className}`}>
      <span className="label">
        {label}
        {optional && <span className="optional">{t('common.optional')}</span>}
      </span>
      {children}
      {hint && <span className="hint">{hint}</span>}
    </label>
  )
}

export function Switch({
  checked,
  onChange,
  title,
  description,
}: {
  checked: boolean
  onChange: (value: boolean) => void
  title: string
  description?: string
}) {
  return (
    <label className="switch">
      <span>
        <strong style={{ fontWeight: 600 }}>{title}</strong>
        {description && (
          <span className="muted small" style={{ display: 'block' }}>
            {description}
          </span>
        )}
      </span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="track" />
    </label>
  )
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <div className="form-error" role="alert">
      <CircleAlert />
      <span>{message}</span>
    </div>
  )
}

export function Loader() {
  return (
    <div className="loader" role="status" aria-label="Loading">
      <LoaderCircle className="spin" />
    </div>
  )
}

export function Empty({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <Icon />
      </div>
      <strong>{title}</strong>
      {children && <span className="small">{children}</span>}
    </div>
  )
}

export function CopyButton({ text, label = 'Copy link' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false)
  const toast = useToast()
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      toast('Could not copy - select the link and copy it by hand.', 'error')
    }
  }

  return (
    <Button variant="secondary" size="sm" onClick={copy}>
      {copied ? <Check /> : <Copy />}
      {copied ? 'Copied' : label}
    </Button>
  )
}
