import { type Look, STANDARD_DARK, STANDARD_LIGHT } from '../shared/look'

/** Accent colours offered as one-click choices. Any other colour can be picked by hand. */
export const ACCENTS = ['#b8456b', '#d2603a', '#c08a1e', '#3f8f6b', '#2f7fa8', '#5b62c9', '#8a55b8', '#3b3340']

export const CURRENCIES = ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'NZD', 'CHF', 'SEK', 'NOK', 'DKK', 'PLN', 'JPY']

/**
 * Ready-made looks. Each has colours for light and for dark mode, so it works with whatever the
 * artist picks under "Light or dark". Paper is the built-in look.
 */
export interface Preset {
  name: string
  accent: string
  look: Pick<Look, 'colours' | 'light' | 'dark' | 'accentDark'>
}

const preset = (
  name: string,
  accent: string,
  light: [string, string, string],
  accentDark: string,
  dark: [string, string, string],
): Preset => ({
  name,
  accent,
  look: {
    colours: 'custom',
    light: { background: light[0], surface: light[1], ink: light[2] },
    dark: { background: dark[0], surface: dark[1], ink: dark[2] },
    accentDark,
  },
})

export const PRESETS: Preset[] = [
  {
    name: 'Paper',
    accent: '#b8456b',
    look: { colours: 'standard', light: STANDARD_LIGHT, dark: STANDARD_DARK, accentDark: '' },
  },
  preset('Midnight', '#5b62c9', ['#f3f4fb', '#ffffff', '#1b1d33'], '#8f9bff', ['#11131f', '#1a1d2e', '#eceefb']),
  preset('Sakura', '#d4577d', ['#fff3f5', '#ffffff', '#3a2430'], '#f08aa8', ['#1f151a', '#2a1d24', '#fbeaf0']),
  preset('Forest', '#3f8f6b', ['#f1f5ef', '#fbfdfa', '#1d2a22'], '#5fbf94', ['#111815', '#19231e', '#e6f1ea']),
  preset('Ink', '#b9791a', ['#f6f3ec', '#fffdf8', '#1a1814'], '#e0a341', ['#0e0e10', '#18181c', '#f4f1ea']),
  preset('Lavender', '#8a55b8', ['#f6f2fb', '#ffffff', '#2a2136'], '#b68ae0', ['#17131f', '#211b2c', '#efe8f8']),
  preset('Ocean', '#2f7fa8', ['#eff6f8', '#ffffff', '#16272e'], '#5cb0d6', ['#0e171b', '#152228', '#e3f1f5']),
  preset('Clay', '#d2603a', ['#f8f1ea', '#fffaf5', '#2e211a'], '#ec8a66', ['#191310', '#241b17', '#f5e9e1']),
]

/** Where this project lives, linked from the footer credit. Leave empty to show the credit without a link. */
export const PROJECT_URL = 'https://github.com/notetuwu/kommi'
export const PROJECT_NAME = 'Kommi'
