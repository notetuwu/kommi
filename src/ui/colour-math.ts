/** A colour as people pick it: hue from 0 to 360, strength and brightness from 0 to 1. */
export interface Hsv {
  h: number
  s: number
  v: number
}

export const isHex = (text: string): boolean => /^#[0-9a-f]{6}$/i.test(text)

export function toHsv(hex: string): Hsv {
  const [r, g, b] = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255)
  const v = Math.max(r, g, b)
  const span = v - Math.min(r, g, b)
  let h = 0
  if (span > 0) {
    if (v === r) h = ((g - b) / span) % 6
    else if (v === g) h = (b - r) / span + 2
    else h = (r - g) / span + 4
  }

  return { h: (h * 60 + 360) % 360, s: v ? span / v : 0, v }
}

export function toHex({ h, s, v }: Hsv): string {
  const part = (n: number) => {
    const k = (n + h / 60) % 6
    return Math.round((v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255)
      .toString(16)
      .padStart(2, '0')
  }
  return `#${part(5)}${part(3)}${part(1)}`
}

/** "abc", "#abc" or "aabbcc" as a full colour; null for anything else. */
export function readHex(text: string): string | null {
  const raw = text.trim().replace(/^#/, '').toLowerCase()
  const full = /^[0-9a-f]{3}$/.test(raw) ? [...raw].map((sign) => sign + sign).join('') : raw

  return isHex(`#${full}`) ? `#${full}` : null
}
