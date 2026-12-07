import type { ReactNode } from 'react'

/** Bold, code and links inside a line. Everything else stays plain text. */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https:\/\/[^)\s]+\))/).map((part, i) => {
    const link = /^\[([^\]]+)\]\((https:\/\/[^)\s]+)\)$/.exec(part)
    const key = `${i}${part}`
    if (link)
      return (
        <a key={key} href={link[2]} target="_blank" rel="noreferrer">
          {link[1]}
        </a>
      )

    if (/^\*\*.+\*\*$/.test(part)) return <strong key={key}>{part.slice(2, -2)}</strong>
    if (/^`.+`$/.test(part)) return <code key={key}>{part.slice(1, -1)}</code>

    return part
  })
}

/** One paragraph, heading, list or block of commands. */
function block(text: string, key: string): ReactNode {
  if (text.startsWith('```')) return <pre key={key}>{text.replace(/^```.*\n/, '').replace(/\n?```$/, '')}</pre>
  if (text.startsWith('#')) return <h4 key={key}>{inline(text.replace(/^#+\s*/, ''))}</h4>

  if (/^[-*] /.test(text))
    return (
      <ul key={key}>
        {text.split(/\n(?=[-*] )/).map((item) => (
          <li key={item}>{inline(item.slice(2))}</li>
        ))}
      </ul>
    )

  return <p key={key}>{inline(text)}</p>
}

/** Shows the Markdown that release notes use, without ever putting HTML on the page. */
export function Notes({ text }: { text: string }) {
  const blocks = text.match(/```[\s\S]*?```|(?:(?!```)\S[^\n]*(?:\n(?!\n|```)[^\n]*)*)/g) ?? []
  return <div className="notes">{blocks.map((part, i) => block(part.trim(), `${i}${part.slice(0, 20)}`))}</div>
}
