export const blogSearchLimit = 120
export const blogPageSize = 12

function normalizedWords(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim()
}

export function blogExcerpt(value: string) {
  const first = value.trim().split(/\n\s*\n/)[0] ?? ""
  const text = first.replace(/\s+/g, " ")
  if (text.length <= 160) return text
  const end = text.lastIndexOf(" ", 159)
  return text.slice(0, end > 90 ? end : 159) + "…"
}

export function blogSearchScore(query: string, title: string, tags: string, body: string) {
  const phrase = normalizedWords(query)
  if (!phrase) return 0
  const terms = [...new Set(phrase.split(" "))]
  const inTitle = normalizedWords(title)
  const inTags = normalizedWords(tags)
  const inExcerpt = normalizedWords(blogExcerpt(body))
  const inBody = normalizedWords(body)
  let score = 0
  for (const term of terms) {
    const matches = (inTitle.includes(term) ? 16 : 0) + (inTags.includes(term) ? 8 : 0)
      + (inExcerpt.includes(term) ? 5 : 0) + (inBody.includes(term) ? 1 : 0)
    if (!matches) return 0
    score += matches
  }
  return score + (inTitle.includes(phrase) ? 8 : 0)
}

export type BlogIndexQuery = { q: string; category: string; page: number }

export function blogIndexHref(query: BlogIndexQuery, page = 1): string {
  const params = new URLSearchParams()
  if (query.q) params.set("q", query.q)
  if (query.category) params.set("categoria", query.category)
  if (page > 1) params.set("pagina", String(page))
  return params.size ? "/blog?" + params : "/blog"
}
