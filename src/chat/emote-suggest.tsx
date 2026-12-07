import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { queries } from '../api/queries'
import { useSite } from '../site'
import { emoteUrl } from './emotes'

type Box = HTMLTextAreaElement | HTMLInputElement

interface Offer {
  box: Box
  /** Where the word being typed starts. */
  start: number
  names: string[]
  picked: number
}

const MOST = 8
/** How far an arrow key moves the pick. */
const ARROW_STEPS: Record<string, number> = { ArrowDown: 1, ArrowUp: -1 }
const boxOf = (target: EventTarget | null) =>
  target instanceof HTMLElement && target.matches('textarea[data-emotes], input[data-emotes]') ? (target as Box) : null

/** Puts text into a box the way typing does, so the form around it notices. */
function type(box: Box, text: string, caret: number) {
  const kind = box instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(kind, 'value')?.set?.call(box, text)
  box.setSelectionRange(caret, caret)
  box.dispatchEvent(new Event('input', { bubbles: true }))
}

/**
 * Emote suggestions while typing. Mounted once for the whole site: it watches every text box marked
 * with `data-emotes`, and when the word being typed begins like an emote's name it offers the matching
 * emotes under the box. Arrow keys choose, Enter or Tab takes one, Escape closes the list.
 */
export function EmoteSuggest() {
  const { settings } = useSite().site
  const { data: emotes } = useQuery(queries.emotes())
  const [offer, setOffer] = useState<Offer | null>(null)
  const list = useRef<HTMLDivElement>(null)
  const current = useRef(offer)

  current.current = offer
  const on = settings.emoteSuggest && !!emotes && Object.keys(emotes).length > 0

  useEffect(() => {
    if (!on || !emotes) return
    const all = Object.keys(emotes)
    const look = (box: Box) => {
      const caret = box.selectionStart ?? 0
      const word = /\S+$/.exec(box.value.slice(0, caret))?.[0] ?? ''
      const typed = word.toLowerCase()
      if (typed.length < 2) return setOffer(null)
      const begins = all.filter((name) => name.toLowerCase().startsWith(typed))
      const holds = all.filter((name) => !begins.includes(name) && name.toLowerCase().includes(typed))
      const names = [...begins, ...holds].slice(0, MOST)
      // Nothing to offer, or the emote is already written out in full.
      if (!names.length || (names.length === 1 && names[0] === word)) return setOffer(null)
      setOffer({ box, start: caret - word.length, names, picked: 0 })
    }

    const take = (name: string) => {
      const now = current.current
      if (!now) return
      const caret = now.box.selectionStart ?? 0
      const after = now.box.value.slice(caret)
      const text = `${now.box.value.slice(0, now.start)}${name}${after.startsWith(' ') ? '' : ' '}${after}`

      setOffer(null)
      type(now.box, text, now.start + name.length + 1)
    }

    const onInput = (e: Event) => {
      const box = boxOf(e.target)
      if (box) look(box)
    }

    const onKey = (e: KeyboardEvent) => {
      const now = current.current
      if (!now || e.target !== now.box) return
      const step = ARROW_STEPS[e.key] ?? 0
      if (step) setOffer({ ...now, picked: (now.picked + step + now.names.length) % now.names.length })
      else if (e.key === 'Enter' || e.key === 'Tab') take(now.names[now.picked])
      else if (e.key === 'Escape') setOffer(null)
      else return

      // The key was for the list: it must not also send the message, leave the box or close a window.
      e.preventDefault()
      e.stopPropagation()
    }

    const onLeave = (e: FocusEvent) => {
      if (current.current && e.target === current.current.box) setOffer(null)
    }
    const onPick = (e: PointerEvent) => {
      const name =
        e.target instanceof Element ? e.target.closest<HTMLElement>('[data-emote]')?.dataset.emote : undefined
      if (!name) return
      // Keeps the text box in focus.
      e.preventDefault()
      take(name)
    }

    document.addEventListener('input', onInput, true)
    document.addEventListener('keydown', onKey, true)
    document.addEventListener('focusout', onLeave, true)
    document.addEventListener('pointerdown', onPick, true)

    return () => {
      document.removeEventListener('input', onInput, true)
      document.removeEventListener('keydown', onKey, true)
      document.removeEventListener('focusout', onLeave, true)
      document.removeEventListener('pointerdown', onPick, true)
    }
  }, [on, emotes])

  // The list lies above everything, also above an open window, right under the box (or over it near the bottom).
  useEffect(() => {
    const el = list.current
    if (!el || !offer) return
    el.showPopover()
    const box = offer.box.getBoundingClientRect()
    const below = window.innerHeight - box.bottom > el.offsetHeight + 12

    el.style.top = `${below ? box.bottom + 4 : Math.max(8, box.top - el.offsetHeight - 4)}px`
    el.style.left = `${Math.max(8, Math.min(box.left, window.innerWidth - el.offsetWidth - 8))}px`

    return () => {
      if (el.matches(':popover-open')) el.hidePopover()
    }
  }, [offer])

  if (!offer || !emotes) return null

  return (
    <div ref={list} popover="manual" className="emote-suggest" role="listbox" aria-label="Emotes">
      {offer.names.map((name, index) => (
        <div key={name} role="option" aria-selected={index === offer.picked} data-emote={name} tabIndex={-1}>
          <img className="emote" src={emoteUrl(emotes[name])} alt="" /> {name}
        </div>
      ))}
    </div>
  )
}
