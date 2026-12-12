import { useState } from 'react'
import { Scan, ImageOff } from 'lucide-react'
import { getMediaUrl } from '../lib/media'
import '../styles/gesture-photo.css'

interface GesturePhotoProps {
  file: string
  alt: string
  overlay?: boolean
  thumbnail?: boolean
  onFailure?: () => void
}

export function GesturePhoto({ file, alt, overlay, thumbnail, onFailure }: GesturePhotoProps) {
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')

  async function reveal(image: HTMLImageElement) {
    try {
      await image.decode()
    } catch {
      // Some browsers reject decode() even when a loaded image is drawable.
      if (!image.isConnected) return
      if (!image.naturalWidth) return fail()
    }
    setState('ready')
  }

  function fail() {
    setState('failed')
    onFailure?.()
  }

  return <span className="gesture-photo" data-state={state} data-overlay={overlay}>
    <img src={getMediaUrl(file)} alt={alt} width="704" height="768" decoding="async"
      loading={thumbnail ? 'lazy' : 'eager'} onLoad={event => void reveal(event.currentTarget)} onError={fail} />
    {state === 'loading' && <span className="photo-scan" role="status">
      {!overlay && <Scan aria-hidden="true" strokeWidth={1.2} />}
      <span className="photo-beam" aria-hidden="true" />
      {!thumbnail && <span className="photo-status">正在加载实拍</span>}
    </span>}
    {state === 'failed' && <ImageOff aria-label="实拍加载失败" />}
  </span>
}
