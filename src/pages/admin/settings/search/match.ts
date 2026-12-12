import { PLACES, type Place } from './places'

/** The most results shown at once. */
const MOST = 8

const wordsOf = (text: string) =>
  text
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)

/** Whether a searched word is the start of one of the words, forgiving a plural ("slots" finds "slot"). */
const found = (word: string, words: string[]) => {
  const single = word.length > 3 && word.endsWith('s') ? word.slice(0, -1) : word

  return words.some((one) => one.startsWith(word) || one.startsWith(single))
}

/** How well a place fits the search: 0 when a word is missing, more when the words are in its name. */
function score(place: Place, searched: string[], tabLabel: string) {
  const name = wordsOf(place.name ?? place.card)
  const around = wordsOf(`${place.card} ${tabLabel}`)
  const more = wordsOf(place.words)
  let total = 0

  for (const word of searched) {
    if (found(word, name)) total += 3
    else if (found(word, around)) total += 2
    else if (found(word, more)) total += 1
    else return 0
  }

  return total
}

/** The places that fit what was typed, best first. Words may come in any order. */
export function searchPlaces(query: string, tabLabel: (tab: string) => string): Place[] {
  const searched = wordsOf(query)
  if (searched.length === 0) return []

  const scored = PLACES.map((place) => ({ place, score: score(place, searched, tabLabel(place.tab)) }))
  const fitting = scored.filter((one) => one.score > 0).sort((a, b) => b.score - a.score)

  return fitting.slice(0, MOST).map((one) => one.place)
}
