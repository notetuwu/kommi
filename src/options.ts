/** Accent colours offered as one-click choices. Any other colour can be picked by hand. */
export const ACCENTS = ['#b8456b', '#d2603a', '#c08a1e', '#3f8f6b', '#2f7fa8', '#5b62c9', '#8a55b8', '#3b3340']

export const CURRENCIES = ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'NZD', 'CHF', 'SEK', 'NOK', 'DKK', 'PLN', 'JPY']

/** Ready-made looks: an accent colour plus, for some, a full set of custom colours. */
export const PRESETS: { name: string; accent: string; look: { scheme: 'auto' | 'custom'; background?: string; surface?: string; ink?: string } }[] = [
  { name: 'Paper', accent: '#b8456b', look: { scheme: 'auto' } },
  { name: 'Midnight', accent: '#8f9bff', look: { scheme: 'custom', background: '#11131f', surface: '#1a1d2e', ink: '#eceefb' } },
  { name: 'Sakura', accent: '#d4577d', look: { scheme: 'custom', background: '#fff3f5', surface: '#ffffff', ink: '#3a2430' } },
  { name: 'Forest', accent: '#3f8f6b', look: { scheme: 'custom', background: '#f1f5ef', surface: '#fbfdfa', ink: '#1d2a22' } },
  { name: 'Ink', accent: '#e0a341', look: { scheme: 'custom', background: '#0e0e10', surface: '#18181c', ink: '#f4f1ea' } },
  { name: 'Lavender', accent: '#8a55b8', look: { scheme: 'custom', background: '#f6f2fb', surface: '#ffffff', ink: '#2a2136' } },
]

/** Where this project lives, linked from the footer credit. Leave empty to show the credit without a link. */
export const PROJECT_URL = ''
export const PROJECT_NAME = 'Commissions'
