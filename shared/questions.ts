/* The artist's own questions on the request form, and the answers that come with a request. */

export interface Question {
  /** Stays the same when the question is reworded, so a half-filled form keeps its answers. */
  id: string
  label: string
  hint: string
  /** text: one line. long: several lines. choice: one of `options`. check: a box to tick. */
  kind: 'text' | 'long' | 'choice' | 'check'
  options: string[]
  required: boolean
  /** The commission types it is asked for, by id. None: asked for every request. */
  types: number[]
}

/** An answer, kept with the question as it was worded when it was asked. */
export interface Answer {
  question: string
  answer: string
}

export const MAX_QUESTIONS = 12
const KINDS = ['text', 'long', 'choice', 'check'] as const
const LIMIT = { text: 200, long: 2000, choice: 100, check: 3 }

const record = (value: unknown) => (value && typeof value === 'object' ? value : {}) as Record<string, unknown>
const tidy = (value: unknown, max: number) =>
  typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : ''

/** Whatever was sent, as a valid list of questions. Questions without wording, and choices without options, are dropped. */
export function cleanQuestions(input: unknown): Question[] {
  const questions: Question[] = []
  for (const entry of Array.isArray(input) ? input : []) {
    const data = record(entry)
    const kind = KINDS.includes(data.kind as Question['kind']) ? (data.kind as Question['kind']) : 'text'
    const options = kind === 'choice' && Array.isArray(data.options) ? data.options.map((o) => tidy(o, 80)) : []
    const question: Question = {
      id:
        typeof data.id === 'string' && /^[a-z0-9]{4,16}$/.test(data.id)
          ? data.id
          : Math.random().toString(36).slice(2, 10),
      label: tidy(data.label, 120),
      hint: tidy(data.hint, 200),
      kind,
      options: [...new Set(options.filter(Boolean))].slice(0, 20),
      required: data.required === true,
      types: Array.isArray(data.types)
        ? [...new Set(data.types.filter((id): id is number => Number.isInteger(id) && id > 0))].slice(0, 100)
        : [],
    }

    if (
      question.label &&
      (kind !== 'choice' || question.options.length) &&
      !questions.some((q) => q.id === question.id)
    )
      questions.push(question)
  }

  return questions.slice(0, MAX_QUESTIONS)
}

/** The questions asked for a request of this type (null: "something else", which gets the ones for every type). */
export const questionsFor = (questions: Question[], typeId: number | null): Question[] =>
  questions.filter((q) => !q.types.length || (typeId !== null && q.types.includes(typeId)))

/**
 * The answers to the questions as they are now, from what the form sent ({ [question id]: answer }). A
 * required question left empty, or a choice that was not offered, is refused with words for the client.
 */
export function readAnswers(questions: Question[], sent: unknown): { answers: Answer[] } | { error: string } {
  const given = record(sent)
  const answers: Answer[] = []
  for (const question of questions) {
    const raw = given[question.id]
    let answer =
      typeof raw === 'string'
        ? raw
            .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
            .trim()
            .slice(0, LIMIT[question.kind])
        : ''

    if (question.kind !== 'long') answer = answer.replace(/\s+/g, ' ')

    if (question.kind === 'check') {
      // A box that has to be ticked counts as unanswered while it is not.
      const unticked = question.required ? '' : 'No'
      answer = answer === 'yes' ? 'Yes' : unticked
    }

    if (question.kind === 'choice' && answer && !question.options.includes(answer))
      return { error: `Please pick one of the answers for "${question.label}".` }

    if (question.required && !answer) return { error: `Please answer "${question.label}".` }
    if (answer) answers.push({ question: question.label, answer })
  }

  return { answers }
}

/** Answers as they were stored; anything unreadable is left out. */
export function storedAnswers(raw: unknown): Answer[] {
  try {
    const list = typeof raw === 'string' ? JSON.parse(raw) : raw
    return (Array.isArray(list) ? list : [])
      .map(record)
      .filter((a) => typeof a.question === 'string' && typeof a.answer === 'string')
      .map((a) => ({ question: String(a.question), answer: String(a.answer) }))
  } catch {
    return []
  }
}
