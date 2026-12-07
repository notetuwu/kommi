import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useParams } from 'react-router'
import { streamPreviewUrl } from '../api'
import { queries } from '../api/queries'
import { BlockView } from '../stream/BlockView'

/** What a streaming program shows: the layout on a see-through page, kept up to date. */
export default function Stream() {
  const { token = '' } = useParams()
  const { data } = useQuery({ ...queries.stream(token), refetchInterval: 4000, refetchIntervalInBackground: true })
  const [view, setView] = useState({ width: window.innerWidth, height: window.innerHeight })

  useEffect(() => {
    document.documentElement.classList.add('streaming')
    const onResize = () => setView({ width: window.innerWidth, height: window.innerHeight })
    window.addEventListener('resize', onResize)

    return () => {
      document.documentElement.classList.remove('streaming')
      window.removeEventListener('resize', onResize)
    }
  }, [])

  if (!data) return null
  const scale = Math.min(view.width / data.width, view.height / data.height)

  return (
    <div className="stream-canvas" style={{ width: data.width, height: data.height, scale: String(scale) }}>
      <style>{data.css}</style>
      {data.blocks.map((block) => (
        <BlockView key={block.id} block={block} data={data.data} previewUrl={(id) => streamPreviewUrl(token, id)} />
      ))}
    </div>
  )
}
