"use client"

import { useRef, useState, useSyncExternalStore } from "react"
import { Pause, Play } from "lucide-react"
import PageBackgroundParallax from "./page-background-parallax"
import { pageBackgroundStyle } from "./page-background"

const motionQuery = "(prefers-reduced-motion: no-preference)"
function subscribe(onChange: () => void) {
  const preference = window.matchMedia(motionQuery)
  preference.addEventListener("change", onChange)
  return () => preference.removeEventListener("change", onChange)
}

export default function AboutBackground({ photo, video, parallax }: {
  photo: string
  video: string
  parallax: boolean
}) {
  const allowMotion = useSyncExternalStore(subscribe, () => window.matchMedia(motionQuery).matches, () => false)
  return <BackgroundLayer key={allowMotion ? video : ""} photo={photo}
    video={allowMotion ? video : ""} parallax={parallax} />
}

function BackgroundLayer({ photo, video, parallax }: { photo: string; video: string; parallax: boolean }) {
  const player = useRef<HTMLVideoElement>(null)
  const [ready, setReady] = useState(false)
  const [paused, setPaused] = useState(false)
  const [failed, setFailed] = useState(false)

  function togglePlayback() {
    const element = player.current
    if (!element) return
    if (element.paused) void element.play().catch(() => setFailed(true))
    else element.pause()
  }

  const media = <div className="about-background-media" style={pageBackgroundStyle(photo)} aria-hidden="true">
    {video && !failed && <video ref={player} src={video} autoPlay muted loop playsInline
      className={ready ? "is-playing" : undefined}
      onPlaying={() => { setReady(true); setPaused(false) }}
      onPause={() => setPaused(true)}
      onError={() => setFailed(true)} />}
  </div>

  return <>
    {parallax ? <PageBackgroundParallax>{media}</PageBackgroundParallax> : media}
    {ready && !failed && <button type="button" className="about-background-control"
      onClick={togglePlayback} aria-label={paused ? "Reproduzir vídeo de fundo" : "Pausar vídeo de fundo"}>
      {paused ? <Play aria-hidden="true" size={18} /> : <Pause aria-hidden="true" size={18} />}
    </button>}
  </>
}
