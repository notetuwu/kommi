import { useQuery } from '@tanstack/react-query'
import { CalendarDays, CalendarPlus, RefreshCw, X } from 'lucide-react'
import { api } from '../../../../api'
import { queries } from '../../../../api/queries'
import { useSave } from '../../../../api/save'
import { ask, Button, CopyButton } from '../../../../ui'

/** A private address that shows due dates in the artist's own calendar app. */
export function CalendarCard() {
  const { data } = useQuery(queries.calendar())
  const renew = useSave({ save: api.renewCalendar, stores: queries.calendar(), done: 'Calendar link ready' })
  const stop = useSave({ save: api.stopCalendar, stores: queries.calendar(), done: 'Calendar link switched off' })
  if (!data) return null

  return (
    <div className="card pad stack">
      <div className="card-head" style={{ marginBottom: 0 }}>
        <h3>
          <CalendarDays /> Calendar link
        </h3>
        {!data.url && (
          <Button variant="secondary" size="sm" loading={renew.isPending} onClick={() => renew.mutate()}>
            Make a link
          </Button>
        )}
      </div>
      <p className="muted small">
        Shows the due dates of your open commissions in your phone or Google calendar. Your calendar app decides how
        often it checks for changes; Google can take up to a day.
      </p>
      {data.url && (
        <>
          <div className="linkbox">
            <code>{data.url}</code>
            <CopyButton text={data.url} label="Copy" />
          </div>
          <p className="muted small">
            <strong>iPhone, Mac, Outlook:</strong> press "Add to calendar". <strong>Google:</strong> on a computer, open
            Google Calendar, press + next to "Other calendars", choose "From URL" and paste the link.
          </p>
          <p className="muted small">
            Anyone with this link can see your due dates, titles and client names. If it gets out, make a new one; the
            old link then stops working.
          </p>
          <div className="row wrap">
            <a className="btn secondary sm" href={data.url.replace(/^https?:/, 'webcal:')}>
              <CalendarPlus />
              Add to calendar
            </a>
            <Button
              variant="ghost"
              size="sm"
              loading={renew.isPending}
              onClick={async () => {
                if (await ask('Make a new link? Calendars using the old one stop updating.', 'New link')) renew.mutate()
              }}
            >
              <RefreshCw />
              New link
            </Button>
            <Button variant="ghost" size="sm" loading={stop.isPending} onClick={() => stop.mutate()}>
              <X />
              Switch off
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
