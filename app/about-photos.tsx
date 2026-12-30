"use client"

import { useEffect, useRef, type ReactNode } from "react"

export default function AboutPhotos({ pair, children }: { pair: boolean; children: ReactNode }) {
  const stack = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const element = stack.current
    if (!element) return
    if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      element.classList.add("is-ready")
      return
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < .2) return
      observer.disconnect()
      const images = Array.from(element.querySelectorAll("img"))
      Promise.allSettled(images.map(image => image.decode())).then(() => element.classList.add("is-ready"))
    }, { threshold: .2 })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return <div ref={stack} className={`about-photos${pair ? " about-photos-pair" : ""}`}>{children}</div>
}
