"use client"

import { useState } from "react"
import { Play } from "lucide-react"

export default function BlogVideo({ title, source, embed, poster, captions, link }: {
  title: string; source?: string; embed?: string; poster?: string; captions?: string; link?: string
}) {
  const [playing, setPlaying] = useState(false)
  return (
    <div className="blog-video">
      {playing ? source ? <video aria-label={title} controls autoPlay playsInline poster={poster} src={source}>
        {captions && <track kind="captions" label="Português" srcLang="pt-BR" src={captions} />}
      </video> : <iframe title={title} src={embed} allow="autoplay; encrypted-media; picture-in-picture"
        allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
        : <button type="button" onClick={() => setPlaying(true)} aria-label={`Reproduzir ${title}`}>
          {poster && <img src={poster} alt="" loading="lazy" />}
          <span><Play size={20} aria-hidden="true" /> {title}</span>
        </button>}
      <noscript><a href={link ?? source}>Abrir vídeo</a></noscript>
    </div>
  )
}
