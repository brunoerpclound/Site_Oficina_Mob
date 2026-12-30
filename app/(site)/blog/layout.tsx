import localFont from "next/font/local"
import type { ReactNode } from "react"
import BlogGoogleAnalytics from "../../blog-google-analytics"
import { blogPublicOrigin } from "../../blog-indexing"
import { content } from "../../store"

const heading = localFont({
  src: "../../../node_modules/@fontsource/anton/files/anton-latin-400-normal.woff2",
  variable: "--blog-heading-font",
  display: "optional",
})

const body = localFont({
  src: "../../../node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2",
  weight: "200 800",
  variable: "--blog-body-font",
  display: "optional",
})

export default function BlogLayout({ children }: { children: ReactNode }) {
  const origin = blogPublicOrigin()
  const id = content().ga.trim()
  return <div className={`blog-layout ${heading.variable} ${body.variable}`}>
    {origin && /^G-[A-Z0-9]+$/.test(id) && <BlogGoogleAnalytics id={id} origin={origin} />}
    {children}
  </div>
}
