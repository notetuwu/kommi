import type { Addon, Commission } from '../shared/types'
import { language, t } from './i18n'

export function money(amount: number, currency: string): string {
  const whole = amount % 100 === 0
  try {
    return new Intl.NumberFormat(language(), {
      style: 'currency',
      currency,
      minimumFractionDigits: whole ? 0 : 2,
      maximumFractionDigits: whole ? 0 : 2,
    }).format(amount / 100)
  } catch {
    return `${(amount / 100).toFixed(whole ? 0 : 2)} ${currency}`
  }
}

/** What an extra costs on top of a type's starting price `base`, for one of them. */
export const addonAmount = (addon: Pick<Addon, 'price' | 'percent'>, base: number): number =>
  addon.price + Math.round((base * addon.percent) / 100)

/** An extra's price as it is listed: "+€10", "+50% of the price", "+€10 each". Empty when it is free. */
export function addonLabel(addon: Addon, currency: string): string {
  const parts = [
    addon.price > 0 ? money(addon.price, currency) : '',
    addon.percent > 0 ? t('home.offers.ofPrice', { percent: addon.percent }) : '',
  ].filter(Boolean)

  if (!parts.length) return ''

  return `+${parts.join(' + ')}${addon.multiple ? ` ${t('home.offers.each')}` : ''}`
}

/** "12.50" or "12,50" -> 1250. Returns null for anything that is not a sensible amount. */
export function toCents(input: string): number | null {
  const cleaned = input.trim().replace(',', '.')
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null

  return Math.round(parseFloat(cleaned) * 100)
}

export function fromCents(amount: number | null): string {
  if (amount === null) return ''

  return amount % 100 === 0 ? String(amount / 100) : (amount / 100).toFixed(2)
}

/** Accepts full timestamps and plain YYYY-MM-DD dates (read as local days). */
const parse = (iso: string) => new Date(iso.length === 10 ? `${iso}T00:00` : iso)

export const formatDate = (iso: string): string =>
  parse(iso).toLocaleDateString(language(), { day: 'numeric', month: 'short', year: 'numeric' })

/** A day with its time, such as "9 Dec, 18:00". */
export const formatDateTime = (iso: string): string =>
  parse(iso).toLocaleString(language(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

export const formatShortDate = (iso: string): string =>
  parse(iso).toLocaleDateString(language(), { day: 'numeric', month: 'short' })

export function today(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Whole days from today until the given date (negative when it has passed). */
export const daysUntil = (iso: string): number =>
  Math.round((parse(iso).getTime() - parse(today()).getTime()) / 86_400_000)

export function timeAgo(iso: string): string {
  const seconds = Math.max(0, (Date.now() - parse(iso).getTime()) / 1000)
  if (seconds < 60) return t('common.time.justNow')
  if (seconds < 3600) return t('common.time.minutes', { count: Math.floor(seconds / 60) })
  if (seconds < 86_400) return t('common.time.hours', { count: Math.floor(seconds / 3600) })
  const days = Math.floor(seconds / 86_400)
  if (days === 1) return t('common.time.yesterday')
  if (days < 14) return t('common.time.days', { count: days })

  return formatDate(iso)
}

export type PayState = 'none' | 'unpaid' | 'partial' | 'paid'

export function payState(c: Pick<Commission, 'price' | 'paid'>): PayState {
  if (c.price === null) return c.paid > 0 ? 'partial' : 'none'
  if (c.paid >= c.price) return 'paid'

  return c.paid > 0 ? 'partial' : 'unpaid'
}

export const PAY_LABEL: Record<PayState, string> = {
  none: 'No price yet',
  unpaid: 'Unpaid',
  partial: 'Part paid',
  paid: 'Paid',
}

export const owed = (c: Pick<Commission, 'price' | 'paid'>): number => Math.max(0, (c.price ?? 0) - c.paid)

export const trackUrl = (code: string): string => `${window.location.origin}/track/${code}`

/** Black or white, whichever reads better on the given hex colour. */
export function readableOn(hex: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })

  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b

  return luminance > 0.45 ? '#1c1820' : '#ffffff'
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(bytes < 10 * 1024 * 1024 ? 1 : 0)} MB`

  return `${(bytes / 1024 / 1024 / 1024).toFixed(1)} GB`
}
