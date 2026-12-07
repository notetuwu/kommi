import type { ReactNode } from 'react'
import { useSite } from '../../site'

const WORD = { fontFamily: 'Arial, Helvetica, sans-serif', fontWeight: 800, textAnchor: 'middle' as const }

const MARKS: Record<string, ReactNode> = {
  PayPal: (
    <text x="19" y="15.4" fontSize="9" fontStyle="italic" textLength="30" lengthAdjust="spacingAndGlyphs" {...WORD}>
      <tspan fill="#003087">Pay</tspan>
      <tspan fill="#0070e0">Pal</tspan>
    </text>
  ),
  Visa: (
    <text
      x="19"
      y="16.2"
      fontSize="12"
      fontStyle="italic"
      fill="#1434cb"
      textLength="26"
      lengthAdjust="spacingAndGlyphs"
      {...WORD}
    >
      VISA
    </text>
  ),
  Mastercard: (
    <>
      <circle cx="15" cy="12" r="7" fill="#eb001b" />
      <circle cx="23" cy="12" r="7" fill="#f79e1b" />
      <path d="M19 6.255a7 7 0 0 1 0 11.49 7 7 0 0 1 0-11.49Z" fill="#ff5f00" />
    </>
  ),
  SEPA: (
    <text x="19" y="15.8" fontSize="10.5" fill="#10298e" textLength="27" lengthAdjust="spacingAndGlyphs" {...WORD}>
      SEPA
    </text>
  ),
}

/**
 * The ways to pay the artist has set up, as the small marks shops show at their checkout. PayPal's own
 * checkout also takes cards and SEPA; a PayPal.Me link is PayPal only. Nothing where no way is set up.
 */
export function PayMarks() {
  const { settings, paypalClientId, stripe } = useSite().site

  const names: string[] = []
  if (paypalClientId || settings.paypalMe) names.push('PayPal')
  if (paypalClientId || stripe) names.push('Visa', 'Mastercard')
  if (paypalClientId) names.push('SEPA')
  if (!names.length) return null

  return (
    <div className="pay-marks">
      {names.map((name) => (
        <svg key={name} viewBox="0 0 38 24" role="img" aria-label={name}>
          <title>{name}</title>
          {MARKS[name]}
        </svg>
      ))}
    </div>
  )
}
