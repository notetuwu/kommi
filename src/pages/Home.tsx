import { PublicShell, useSite } from '../site'
import { About } from './home/About'
import { Gallery } from './home/Gallery'
import { Hero } from './home/Hero'
import { Offers } from './home/Offers'
import { Queue, Reviews, Steps } from './home/Sections'
import { TrackBox } from './home/TrackBox'

export default function Home() {
  const { settings } = useSite().site
  return (
    <PublicShell home>
      <Hero />
      <About at="below" />

      <Gallery />
      <Offers />
      {settings.showSteps && <Steps />}
      <Reviews />
      {settings.showQueue && <Queue />}
      <About at="end" />
      <TrackBox />
    </PublicShell>
  )
}
