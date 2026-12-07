import { Search } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { t } from '../../i18n'

/** Accepts a bare code or a pasted tracking link. */
export function extractCode(input: string): string {
  return (
    input
      .trim()
      .split(/[/?#\s]/)
      .filter(Boolean)
      .pop() ?? ''
  ).toLowerCase()
}

function TrackForm() {
  const navigate = useNavigate()
  const form = useForm({ defaultValues: { link: '' } })
  const submit = form.handleSubmit(({ link }) => {
    const code = extractCode(link)
    if (code) navigate(`/track/${code}`)
  })

  return (
    <form className="track-form" onSubmit={submit}>
      <input
        className="input"
        {...form.register('link')}
        placeholder={t('home.trackBox.placeholder')}
        aria-label={t('home.trackBox.placeholder')}
      />
      <button className="btn" type="submit">
        <Search />
        {t('home.trackBox.button')}
      </button>
    </form>
  )
}

/** Where a returning client types their tracking code. */
export function TrackBox() {
  return (
    <section className="section" id="track">
      <div className="container narrow">
        <div className="track-box card">
          <div>
            <h2 style={{ fontSize: '1.5rem' }}>{t('home.trackBox.title')}</h2>
            <p className="muted" style={{ marginTop: 4 }}>
              {t('home.trackBox.text')}{' '}
              <Link to="/find" style={{ fontWeight: 600 }}>
                {t('home.trackBox.lost')}
              </Link>
            </p>
          </div>
          <TrackForm />
        </div>
      </div>
    </section>
  )
}
