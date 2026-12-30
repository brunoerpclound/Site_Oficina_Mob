import type { ReactNode } from "react"
import { iconGroups } from "./journey"

function topicIcon(art: ReactNode) {
  return function TopicIcon({ size }: { size: number }) {
    return <svg width={size} height={size} viewBox="0 0 40 40" fill="none" stroke="currentColor"
      strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {art}
    </svg>
  }
}

const accent = "var(--green, #007c3a)"
const highlight = "var(--lime, #b0fa39)"

export const aboutIconGroups = {
  "Quem somos": {
    "Propósito": topicIcon(<>
      <path d="M15 29c0-5-6-6.5-6-13a11 11 0 1 1 22 0c0 6.5-6 8-6 13Z" />
      <path d="M20 29v-9m-4-4 4 4 4-4M5 8 3 6m32 2 2-2M5 18H2m33 0h3" stroke={accent} />
      <path d="M15 29h10v3a5 5 0 0 1-10 0Z" fill={highlight} />
      <path d="M15 33h10" />
    </>),
    "Alvo": topicIcon(<>
      <path d="M24 5.5a16 16 0 1 0 10.5 10.5" />
      <path d="M21 12.2a9 9 0 1 0 6.8 6.8" stroke={accent} />
      <circle cx="19" cy="21" r="2.5" fill={accent} stroke={accent} />
      <path d="m19 21 10-10" />
      <path d="M27 13V8l6-6v5h5l-6 6Z" fill={highlight} />
    </>),
    "Bússola": topicIcon(<>
      <circle cx="20" cy="20" r="17" />
      <path d="M20 3v3m17 14h-3M20 37v-3M3 20h3" />
      <path d="m10.5 29.5 5.5-13.5 8 8Z" fill={accent} stroke={accent} />
      <path d="M29.5 10.5 24 24l-8-8Z" fill={highlight} />
    </>),
  },
  ...iconGroups,
}

export const aboutIcons = new Map(Object.values(aboutIconGroups).flatMap(group => Object.entries(group)))
