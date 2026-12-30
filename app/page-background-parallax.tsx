"use client"

import { useEffect, useRef, type ReactNode } from "react"
import { pageBackgroundStyle } from "./page-background"

export default function PageBackgroundParallax({ src, children, className }: { src?: string; children?: ReactNode; className?: string }) {
  const layer = useRef<HTMLElement>(null)
  const layerClass = className ? `page-heading-parallax-image ${className}` : "page-heading-parallax-image"

  useEffect(() => {
    const image = layer.current
    if (!image) return

    const motion = window.matchMedia("(prefers-reduced-motion: no-preference)")
    let frame = 0

    function update() {
      frame = 0
      const offset = Math.max(0, window.scrollY) * 0.6
      image?.style.setProperty("--parallax-offset", `${offset}px`)
    }

    function scheduleUpdate() {
      if (motion.matches && !frame) frame = window.requestAnimationFrame(update)
    }

    scheduleUpdate()
    window.addEventListener("scroll", scheduleUpdate, { passive: true })
    motion.addEventListener("change", scheduleUpdate)
    return () => {
      window.removeEventListener("scroll", scheduleUpdate)
      motion.removeEventListener("change", scheduleUpdate)
      window.cancelAnimationFrame(frame)
    }
  }, [])

  return src
    ? <span ref={layer} className={layerClass} style={pageBackgroundStyle(src)} aria-hidden="true" />
    : <div ref={element => { layer.current = element }} className={layerClass}>{children}</div>
}
