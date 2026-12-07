import { useQuery } from '@tanstack/react-query'
import { ArrowUpCircle, ExternalLink, History } from 'lucide-react'
import { queries } from '../../../../api/queries'
import { formatDate } from '../../../../lib'
import { Loader } from '../../../../ui'
import { Notes } from './notes'

const PROJECT = 'https://github.com/notetuwu/kommi'

/** What changed in each version of Kommi, and whether there is a newer one. */
export function ChangelogCards() {
  const { data } = useQuery(queries.changelog())
  if (!data) return <Loader />
  const { current, update, releases } = data

  return (
    <>
      <div className="card pad stack">
        <div className="card-head" style={{ marginBottom: 0 }}>
          <h3>
            {update ? <ArrowUpCircle /> : <History />} {update ? `Version ${update} is out` : "What's new"}
          </h3>
          <span className="muted small">You have {current}</span>
        </div>
        {update ? (
          <p className="muted small">
            <a href={`${PROJECT}#looking-after-your-site`} target="_blank" rel="noreferrer">
              How to update
            </a>
            . Your settings and commissions stay as they are.
          </p>
        ) : (
          <p className="muted small">
            {releases?.length ? 'You have the newest version.' : 'The list of changes comes from GitHub.'}
          </p>
        )}
        {!releases && (
          <p className="muted small">
            GitHub could not be reached just now. Try again later, or{' '}
            <a href={`${PROJECT}/releases`} target="_blank" rel="noreferrer">
              open the list there
            </a>
            .
          </p>
        )}
      </div>
      {releases?.map((release) => (
        <div key={release.version} className="card pad stack">
          <div className="card-head" style={{ marginBottom: 0 }}>
            <h3>
              {release.version}
              {release.version === current && <span className="badge">Installed</span>}
              {release.version === update && <span className="badge">New</span>}
            </h3>
            <a className="btn ghost sm" href={release.url} target="_blank" rel="noreferrer">
              <ExternalLink />
              {release.date ? formatDate(release.date.slice(0, 10)) : 'GitHub'}
            </a>
          </div>
          <Notes text={release.notes} />
        </div>
      ))}
    </>
  )
}
