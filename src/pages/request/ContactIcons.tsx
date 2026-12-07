import type { ReactNode } from 'react'

/* The marks of the places a client can be reached at, drawn as lines like the other icons of the site. */

const MARKS: Record<string, ReactNode> = {
  Discord: (
    <>
      <path d="M8.2 5 7.6 6.2Q5.4 6.6 3.6 7.6 1.6 11.8 2 17q2.4 1.9 5.2 2.6l1.2-2q3.6 1 7.2 0l1.2 2q2.8-.7 5.2-2.6.4-5.2-1.6-9.4-1.8-1-4-1.4L15.8 5l-1.2 1q-2.6-.4-5.2 0z" />
      <ellipse cx="9" cy="12.6" rx="1.2" ry="1.4" fill="currentColor" stroke="none" />
      <ellipse cx="15" cy="12.6" rx="1.2" ry="1.4" fill="currentColor" stroke="none" />
    </>
  ),
  Twitter: (
    <path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z" />
  ),
  Instagram: (
    <>
      <rect x="2" y="2" width="20" height="20" rx="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <path d="M17.5 6.5h.01" />
    </>
  ),
  Twitch: <path d="M21 2H3v16h5v4l4-4h5l4-4V2zm-10 9V7m5 4V7" />,
  YouTube: (
    <>
      <rect x="2" y="5" width="20" height="14" rx="4.5" />
      <path d="m10 9 5 3-5 3z" fill="currentColor" />
    </>
  ),
}

/** The mark of a place by its name; nothing for a place without one. */
export function ContactIcon({ place }: { place: string }) {
  if (!MARKS[place]) return null

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {MARKS[place]}
    </svg>
  )
}
