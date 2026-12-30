"use client"

import Script from "next/script"
import { usePathname } from "next/navigation"
import { useEffect, useRef, useState } from "react"

declare global {
  interface Window {
    dataLayer?: unknown[]
    gtag?: (...values: unknown[]) => void
  }
}

const configured = new Set<string>()

export default function BlogGoogleAnalytics({ id, origin }: { id: string; origin: string }) {
  const pathname = usePathname()
  const [enabled, setEnabled] = useState(false)
  const previousLocation = useRef<string | undefined>(undefined)

  useEffect(() => {
    if (location.origin !== origin || (pathname !== "/blog" && !/^\/blog\/[a-z0-9-]+$/.test(pathname))) return
    window.dataLayer ??= []
    window.gtag ??= function () { window.dataLayer?.push(arguments) }
    if (!configured.has(id)) {
      window.gtag("js", new Date())
      window.gtag("config", id, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false })
      configured.add(id)
    }

    const pageLocation = new URL(pathname, origin).href
    if (previousLocation.current !== pageLocation) {
      window.gtag("event", "page_view", {
        send_to: id,
        page_location: pageLocation,
        page_referrer: previousLocation.current ?? document.referrer,
        page_title: document.title,
      })
      previousLocation.current = pageLocation
    }
    setEnabled(true)
  }, [id, origin, pathname])

  return enabled ? <Script src={`https://www.googletagmanager.com/gtag/js?id=${id}`} strategy="afterInteractive" /> : null
}
