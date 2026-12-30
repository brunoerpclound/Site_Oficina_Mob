"use client"

import { useEffect, useRef } from "react"
import { blogEntrySource } from "./blog-traffic"

let trackedEntry = false

function send(params: Record<string, string>) {
  void fetch("/api/blog/eventos?" + new URLSearchParams(params), {
    method: "POST",
    keepalive: true,
    referrer: window.location.pathname,
    referrerPolicy: "same-origin",
  }).catch(() => { /* The article stays usable if measurement is unavailable. */ })
}

export default function BlogArticleEvents({ slug }: { slug: string }) {
  const viewed = useRef(false)

  useEffect(() => {
    const path = `/blog/${slug}`
    const trackView = () => {
      if (viewed.current || document.visibilityState !== "visible" || window.location.pathname !== path) return
      viewed.current = true
      const navigation = performance.getEntriesByType("navigation")[0]
      const entry = !trackedEntry && (!navigation || new URL(navigation.name).pathname === path)
      trackedEntry = true
      const source = entry ? blogEntrySource(document.referrer, new URL(window.location.href)) : "internal"
      send({ tipo: "visualizacao", origem: source })
    }

    const trackClick = (event: MouseEvent) => {
      if ((event.type === "auxclick" ? event.button !== 1 : event.button !== 0) ||
        window.location.pathname !== path || !(event.target instanceof Element)) return
      const link = event.target.closest<HTMLAnchorElement>("a[data-blog-related]")
      if (link?.dataset.blogRelated) send({ tipo: "relacionada", destino: link.dataset.blogRelated })
    }

    trackView()
    document.addEventListener("visibilitychange", trackView)
    document.addEventListener("click", trackClick, true)
    document.addEventListener("auxclick", trackClick, true)
    return () => {
      document.removeEventListener("visibilitychange", trackView)
      document.removeEventListener("click", trackClick, true)
      document.removeEventListener("auxclick", trackClick, true)
    }
  }, [slug])

  return null
}
