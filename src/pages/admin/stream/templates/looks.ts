import type { StreamBlock } from '../../../../../shared/types'

/** Ready-made looks, so nobody has to set every value by hand. */
export const looks = (accent: string): { name: string; part: Partial<StreamBlock> }[] => [
  { name: 'Plain', part: { backgroundAlpha: 0, border: 0, color: '#ffffff', shadow: true } },
  { name: 'Dark', part: { background: '#151218', backgroundAlpha: 80, border: 0, color: '#ffffff', shadow: false } },
  { name: 'Light', part: { background: '#ffffff', backgroundAlpha: 92, border: 0, color: '#1f1a24', shadow: false } },
  { name: 'Colour', part: { background: accent, backgroundAlpha: 100, border: 0, color: '#ffffff', shadow: false } },
  {
    name: 'Outline',
    part: {
      background: '#151218',
      backgroundAlpha: 45,
      border: 4,
      borderColor: accent,
      color: '#ffffff',
      shadow: true,
    },
  },
]
