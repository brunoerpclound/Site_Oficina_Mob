"use client"

import { useRef, useState } from "react"

type Props = {
  sources: string[]
  autoplay: boolean
  loop: boolean
  className: string
  preview?: boolean
}

export function HeroVideoPlayer({ sources, autoplay, loop, className, preview }: Props) {
  const [index, setIndex] = useState(0)
  const nextVideo = useRef<HTMLVideoElement>(null)
  const hasNext = autoplay && !loop && index + 1 < sources.length
  const mounted = hasNext ? [index, index + 1] : [index]

  function playNext() {
    const video = nextVideo.current
    if (!video) return

    const showNext = () => setIndex(current => current === index ? index + 1 : current)
    if (typeof video.requestVideoFrameCallback === "function") {
      const callback = video.requestVideoFrameCallback(showNext)
      void video.play().catch(() => video.cancelVideoFrameCallback(callback))
    } else {
      void video.play().then(showNext, () => {})
    }
  }

  return mounted.map(position => {
    const active = position === index
    return <video
      key={position}
      ref={active ? undefined : nextVideo}
      className={active ? className : `${className} hero-video-next`}
      src={sources[position]}
      autoPlay={active && autoplay}
      muted={!preview || autoplay}
      loop={active && loop}
      controls={active && preview}
      playsInline
      preload={active ? "metadata" : "auto"}
      aria-hidden={(!active || !preview) || undefined}
      aria-label={active && preview ? "Prévia do vídeo de abertura" : undefined}
      onEnded={active && hasNext ? playNext : undefined}
    />
  })
}
