import { useEffect, useState } from "react"
import { ChevronDown, ChevronUp } from "lucide-react"
import { demoVideoSettings, originalDemoVideo, type DemoDevice } from "../demonstration"
import type { VideoFile } from "../hero-media"
import Switch from "./switch"

export type DraftDemoVideo = { id: string; media: File | VideoFile; loop: boolean }

export default function DemoPlaylistEditor({ device, videos, autoplay, onAutoplay, autoplaySound, onAutoplaySound, validate, onChange, onUndo }: {
  device: DemoDevice
  videos: DraftDemoVideo[]
  autoplay: boolean
  onAutoplay: (enabled: boolean) => void
  autoplaySound: boolean
  onAutoplaySound: (enabled: boolean) => void
  validate: (files: File[]) => boolean
  onChange: (videos: DraftDemoVideo[]) => void
  onUndo?: () => void
}) {
  const { label, ratio, original } = demoVideoSettings[device]
  const [selectedId, select] = useState<string>()
  const selected = videos.find(video => video.id === selectedId) ?? videos[0]
  const media = selected?.media
  const file = media instanceof File ? media : undefined
  const [preview, setPreview] = useState<{ file: File; url: string }>()
  useEffect(() => {
    if (!file) return
    const url = URL.createObjectURL(file)
    setPreview({ file, url })
    return () => URL.revokeObjectURL(url)
  }, [file])
  const src = media instanceof File ? (preview?.file === media ? preview.url : undefined) : media?.src
  const isOriginal = videos.length === 1 && !file && src === original && !selected.loop

  function move(index: number, to: number) {
    const reordered = [...videos]
    const [video] = reordered.splice(index, 1)
    reordered.splice(to, 0, video)
    onChange(reordered)
  }

  return <div className="tour-upload demo-playlist-editor" data-device={device}>
    <div className="demo-playlist-heading"><strong>Vídeo {label}</strong><small>{ratio} · MP4 até 50 MB por arquivo</small></div>
    {src && <video key={src} src={src} aria-label={`Prévia do vídeo para ${label}`} controls playsInline muted preload="metadata" />}
    {videos.length ? <ol className="demo-video-list">
      {videos.map(({ id, media, loop }, index) => <li key={id}>
        <button type="button" className="demo-video-preview" aria-pressed={selected.id === id} onClick={() => select(id)}>
          {media.name || "Vídeo salvo"}{media instanceof File && <small>Pendente de salvar</small>}
        </button>
        <div className="tour-actions">
          <button type="button" aria-label={`Subir vídeo ${index + 1} de ${label}`} disabled={index === 0} onClick={() => move(index, index - 1)}><ChevronUp size={16} aria-hidden="true" /></button>
          <button type="button" aria-label={`Descer vídeo ${index + 1} de ${label}`} disabled={index === videos.length - 1} onClick={() => move(index, index + 1)}><ChevronDown size={16} aria-hidden="true" /></button>
          <label className="select-video demo-video-replace">Substituir
            <input type="file" accept="video/mp4,.mp4" aria-label={`Substituir vídeo ${index + 1} de ${label}`} onChange={event => {
              const next = event.target.files?.[0]
              event.target.value = ""
              if (!next || !validate([next])) return
              onChange(videos.map(item => item.id === id ? { ...item, media: next } : item))
              select(id)
            }} />
          </label>
          <button type="button" aria-label={`Remover vídeo ${index + 1} de ${label}`} onClick={() => onChange(videos.filter(item => item.id !== id))}>Remover</button>
        </div>
        <div className="demo-video-toggle">
          <span>Repetir este vídeo</span>
          <Switch label={`Repetir vídeo ${index + 1} de ${label}`} checked={loop}
            onChange={enabled => onChange(videos.map(item => item.id === id ? { ...item, loop: enabled } : item))} />
        </div>
      </li>)}
    </ol> : <p>Sem vídeos na lista.</p>}
    <div className="demo-video-autoplay">
      <div className="demo-video-toggle">
        <span>Reprodução automática ao abrir a página</span>
        <Switch label={`Reprodução automática para ${label}`} checked={autoplay} onChange={onAutoplay} />
      </div>
      <div className="demo-video-toggle">
        <span>Som na reprodução automática</span>
        <Switch label={`Som na reprodução automática para ${label}`} checked={autoplaySound} onChange={onAutoplaySound} />
      </div>
    </div>
    <div className="tour-actions">
      <label className="select-video">Adicionar vídeos
        <input type="file" accept="video/mp4,.mp4" multiple aria-label={`Adicionar vídeos para ${label}`} onChange={event => {
          const files = Array.from(event.target.files ?? [])
          event.target.value = ""
          if (!validate(files)) return
          const added = files.map(media => ({ id: crypto.randomUUID(), media, loop: false }))
          onChange([...videos, ...added])
          select(added[0].id)
        }} />
      </label>
      {!isOriginal && <button type="button" onClick={() => onChange([{ id: crypto.randomUUID(), media: originalDemoVideo(device), loop: false }])}>Restaurar original</button>}
      {onUndo && <button type="button" onClick={onUndo}>Desfazer alterações da lista</button>}
    </div>
  </div>
}
