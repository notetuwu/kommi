import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useParams } from 'react-router'
import { STREAM_HEIGHT, STREAM_WIDTH } from '../../shared/types'
import { streamPreviewUrl } from '../api'
import { queries } from '../api/queries'
import { BlockView } from '../stream/BlockView'

const scaleNow = () => Math.min(window.innerWidth / STREAM_WIDTH, window.innerHeight / STREAM_HEIGHT)

/** What a streaming program shows: the layout on a see-through page, kept up to date. */
export default function Stream() {
  const { token = '' } = useParams()
  const { data } = useQuery({ ...queries.stream(token), refetchInterval: 4000, refetchIntervalInBackground: true })
  const [scale, setScale] = useState(scaleNow)

  useEffect(() => {
    document.documentElement.classList.add('streaming')
    const onResize = () => setScale(scaleNow())
    window.addEventListener('resize', onResize)
    return () => {
      document.documentElement.classList.remove('streaming')
      window.removeEventListener('resize', onResize)
    }
  }, [])

  if (!data) return null
  return (
    <div className="stream-canvas" style={{ width: STREAM_WIDTH, height: STREAM_HEIGHT, scale: String(scale) }}>
      <style>{data.css}</style>
      {data.blocks.map((block) => (
        <BlockView key={block.id} block={block} data={data.data} previewUrl={(id) => streamPreviewUrl(token, id)} />
      ))}
    </div>
  )
}
