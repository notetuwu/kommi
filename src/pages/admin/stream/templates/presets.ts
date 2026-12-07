import { BarChart3, Image, ImagePlus, ListOrdered, type LucideIcon, QrCode, Square, Type } from 'lucide-react'
import type { BlockKind, StreamBlock } from '../../../../../shared/types'

export const newId = () => Math.random().toString(36).slice(2, 10) || 'a'

const base = (accent: string): Omit<StreamBlock, 'id' | 'kind'> => ({
  name: '',
  group: '',
  locked: false,
  x: 100,
  y: 100,
  w: 600,
  h: 90,
  text: '',
  font: '',
  size: 44,
  weight: 700,
  align: 'left',
  valign: 'middle',
  color: '#ffffff',
  accent,
  background: '#151218',
  backgroundAlpha: 0,
  border: 0,
  borderColor: '#ffffff',
  radius: 18,
  padding: 0,
  shadow: false,
  opacity: 100,
  animation: 'none',
  steps: false,
  source: 'all',
  left: '{place}. {title}',
  right: '{status}',
  count: 5,
  cover: true,
  picture: '',
  link: '',
})

export const KIND_LABEL: Record<BlockKind, string> = {
  text: 'Text',
  progress: 'Progress',
  queue: 'Queue',
  preview: 'Current picture',
  picture: 'Own picture',
  qr: 'QR code',
  box: 'Box',
}

export const KIND_ICON: Record<BlockKind, LucideIcon> = {
  text: Type,
  progress: BarChart3,
  queue: ListOrdered,
  preview: Image,
  picture: ImagePlus,
  qr: QrCode,
  box: Square,
}

const START: Record<BlockKind, Partial<StreamBlock>> = {
  text: { text: 'Now drawing: {title}', shadow: true, w: 900 },
  progress: { w: 700, h: 26, radius: 13 },
  queue: { w: 620, h: 340, size: 34, weight: 600, valign: 'top', padding: 24, backgroundAlpha: 75 },
  preview: { w: 420, h: 420 },
  picture: { w: 420, h: 420, cover: false },
  qr: { w: 240, h: 240, color: '#151218', background: '#ffffff', backgroundAlpha: 100, padding: 8 },
  box: { w: 620, h: 220, backgroundAlpha: 75 },
}

/** A new block in the middle of the canvas. */
export function makeBlock(kind: BlockKind, accent: string, canvas: { width: number; height: number }): StreamBlock {
  const block = { ...base(accent), ...START[kind], id: newId(), kind }
  block.w = Math.min(block.w, canvas.width - 80)

  return {
    ...block,
    x: Math.round((canvas.width - block.w) / 2),
    y: Math.round((canvas.height - block.h) / 2),
  }
}

export type Part = Partial<StreamBlock> & { kind: BlockKind }

/** Blocks from a template, with ids of their own. */
export const fromParts = (parts: Part[], accent: string): StreamBlock[] =>
  parts.map((part) => ({ ...base(accent), ...START[part.kind], ...part, id: newId() }))

/** What a block is called in the list: its own name, its text, or what kind it is. */
export const blockName = (block: StreamBlock): string =>
  block.name || (block.kind === 'text' && block.text) || KIND_LABEL[block.kind]

/** What a group is called: its own name, or else that of the first block in it that has one. */
export function groupName(
  draft: { groups: { id: string; name: string }[]; blocks: StreamBlock[] },
  id: string,
): string {
  const named = draft.blocks.find((b) => b.group === id && b.name)
  return draft.groups.find((g) => g.id === id)?.name || named?.name || 'Group'
}
