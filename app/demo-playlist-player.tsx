"use client"

import { useEffect, useRef, useState } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import type { DemoVideo } from "./demonstration"

export default function DemoPlaylistPlayer({ videos, autoplay, autoplaySound, label }: {
  videos: DemoVideo[]
  autoplay: boolean
  autoplaySound: boolean
  label: string
}) {
  const player = useRef<HTMLVideoElement>(null)
  const playOnChange = useRef(autoplay)
  const [index, setIndex] = useState(0)
  const [soundBlocked, setSoundBlocked] = useState(false)
  const video = videos[index]

  useEffect(() => {
    const element = player.current
    if (!playOnChange.current || !element) return
    let active = true
    void element.play().catch((error: DOMException) => {
      if (!active || error.name !== "NotAllowedError" || element.muted) return
      element.muted = true
      setSoundBlocked(true)
      void element.play().catch(() => {})
    })
    return () => { active = false }
  }, [index])

  function select(next: number, play: boolean) {
    const element = player.current
    if (!element || !videos[next]) return
    if (video.src === videos[next].src) element.currentTime = 0
    if (!play) element.pause()
    playOnChange.current = play
    setIndex(next)
  }

  function move(offset: number) {
    const element = player.current
    select(index + offset, !!element && !element.paused && !element.ended)
  }

  function playWithSound() {
    const element = player.current
    if (!element) return
    element.muted = false
    void element.play().catch((error: DOMException) => {
      if (error.name !== "NotAllowedError") return
      element.muted = true
      setSoundBlocked(true)
      void element.play().catch(() => {})
    })
  }

  return <div className="demo-playlist">
    <video ref={player} src={video.src} className="demo-video" aria-label={label}
      controls playsInline preload="metadata" muted={autoplay && !autoplaySound} loop={video.loop}
      onVolumeChange={event => { if (!event.currentTarget.muted) setSoundBlocked(false) }}
      onEnded={() => { if (!video.loop) select(index + 1, true) }} />
    {soundBlocked && <button type="button" className="demo-play-with-sound" onClick={playWithSound}>Reproduzir com som</button>}
    {videos.length > 1 && <div className="demo-playlist-nav" role="group" aria-label="Navegação dos vídeos">
      <button type="button" aria-label="Vídeo anterior" disabled={index === 0} onClick={() => move(-1)}><ChevronLeft size={18} aria-hidden="true" /></button>
      <span aria-live="polite">Vídeo {index + 1} de {videos.length}</span>
      <button type="button" aria-label="Próximo vídeo" disabled={index === videos.length - 1} onClick={() => move(1)}><ChevronRight size={18} aria-hidden="true" /></button>
    </div>}
  </div>
}
