const two = (value: number) => String(value).padStart(2, '0')

/** "2 h 05 min", or "12 min" for less than an hour. */
export function duration(seconds: number): string {
  const minutes = Math.round(seconds / 60)
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${two(minutes % 60)} min`
}

/** Typed as "1:30", "1.5" (hours) or "45m"; in minutes. null for anything else. */
export function toMinutes(text: string): number | null {
  const input = text.trim().toLowerCase().replace(',', '.')
  const clock = input.match(/^(\d{1,2}):([0-5]\d)$/)
  const only = input.match(/^(\d+)\s*m(in)?$/)
  const hours = input.match(/^(\d+(?:\.\d+)?)\s*h?$/)
  const minutes = clock
    ? Number(clock[1]) * 60 + Number(clock[2])
    : only
      ? Number(only[1])
      : hours
        ? Math.round(Number(hours[1]) * 60)
        : null
  return minutes !== null && minutes >= 1 && minutes <= 24 * 60 ? minutes : null
}
