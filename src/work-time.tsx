import { useEffect, useState } from 'react'

const two = (value: number) => String(value).padStart(2, '0')

/** Counts up from when the timer was started. */
export function RunningTime({ since }: { since: string }) {
  const [time, setTime] = useState(Date.now())
  useEffect(() => {
    const tick = setInterval(() => setTime(Date.now()), 1000)
    return () => clearInterval(tick)
  }, [])
  const seconds = Math.max(0, Math.floor((time - Date.parse(since)) / 1000))
  return (
    <span className="tnum">
      {Math.floor(seconds / 3600)}:{two(Math.floor(seconds / 60) % 60)}:{two(seconds % 60)}
    </span>
  )
}
