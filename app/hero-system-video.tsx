"use client"

import { useRef, useState } from "react"

export function HeroSystemVideo({ label, src, autoplay, sound, loop }: {
  label: string
  src: string
  autoplay: boolean
  sound: boolean
  loop: boolean
}) {
  const trigger = useRef<HTMLButtonElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const player = useRef<HTMLVideoElement>(null)
  const playback = useRef(0)
  const [muted, setMuted] = useState(false)
  const [failed, setFailed] = useState(false)

  function open() {
    const modal = dialog.current
    const video = player.current
    if (!modal || !video || modal.open) return

    const attempt = ++playback.current
    setFailed(false)
    video.muted = autoplay && !sound
    setMuted(video.muted)
    video.src = src
    modal.showModal()

    if (autoplay) {
      void video.play().catch(error => {
        if (error.name !== "NotAllowedError" || playback.current !== attempt || video.muted) return
        video.muted = true
        setMuted(true)
        void video.play().catch(() => {})
      })
    }
  }

  function close() {
    const video = player.current
    playback.current++
    if (video) {
      video.pause()
      video.removeAttribute("src")
      video.load()
    }
    dialog.current?.close()
    trigger.current?.focus()
  }

  return <>
    <button type="button" className="button outline" ref={trigger} aria-haspopup="dialog" onClick={open}>{label}</button>
    <dialog ref={dialog} className="hero-system-modal" aria-label={label}
      onCancel={event => { event.preventDefault(); close() }}
      onClick={event => { if (event.target === event.currentTarget) close() }}>
      <div className="hero-system-modal-content">
        <button type="button" className="hero-system-close" aria-label="Fechar vídeo" onClick={close}>
          <span aria-hidden="true">×</span>
        </button>
        <div className="hero-system-player">
          <video ref={player} controls playsInline loop={loop} preload="metadata"
            onLoadedMetadata={event => {
              const { videoWidth, videoHeight } = event.currentTarget
              if (videoWidth && videoHeight) {
                dialog.current?.style.setProperty("--video-aspect-ratio", String(videoWidth / videoHeight))
              }
            }}
            onVolumeChange={event => setMuted(event.currentTarget.muted)}
            onError={() => { if (dialog.current?.open) setFailed(true) }}/>
          {muted && !failed && <button className="hero-system-unmute" type="button" onClick={() => {
            const video = player.current
            if (video) video.muted = false
          }}>Ativar som</button>}
        </div>
        {failed && <p role="status">Não foi possível carregar o vídeo.</p>}
      </div>
    </dialog>
  </>
}
