import { blogDocumentText, blogLink, mediaIdPattern, type BlogCover, type BlogNode } from "./blog-document"

export const blogSeoLimits = { title: 70, description: 170, socialTitle: 95, socialDescription: 200, summary: 420 } as const
export type BlogSeoText = keyof typeof blogSeoLimits
export type BlogFaq = { question: string; answer: string }
export type BlogSource = { label: string; href: string }
export type BlogSeo = Partial<Record<BlogSeoText, string>> & {
  image?: BlogCover
  faq?: BlogFaq[]
  sources?: BlogSource[]
  hideSummary?: boolean
}

export function shortenBlogText(value: string, limit: number) {
  const text = value.trim().replace(/\s+/g, " ")
  if (text.length <= limit) return text
  const end = text.lastIndexOf(" ", limit - 1)
  return text.slice(0, end >= limit / 2 ? end : limit - 1) + "…"
}

export function blogIntro(document: BlogNode) {
  const paragraphs = (document.content ?? []).filter(node => node.type === "paragraph").map(blogDocumentText)
  return paragraphs.find(text => text.trim()) ?? blogDocumentText(document)
}

export function resolveBlogSeo(title: string, document: BlogNode, override: BlogSeo = {}, cover?: BlogCover | null) {
  const intro = blogIntro(document)
  const fullTitle = /\|\s*Oficina MOB$/i.test(title) ? title : title + " | Oficina MOB"
  const seoTitle = override.title || (fullTitle.length <= blogSeoLimits.title ? fullTitle : shortenBlogText(title, blogSeoLimits.title))
  const description = override.description || shortenBlogText(override.summary || intro, blogSeoLimits.description)
  return {
    title: seoTitle, description,
    summary: override.hideSummary ? "" : override.summary || shortenBlogText(intro, blogSeoLimits.summary),
    socialTitle: override.socialTitle || shortenBlogText(title, blogSeoLimits.socialTitle),
    socialDescription: override.socialDescription || description,
    image: override.image || cover || null,
  }
}

export function normalizeBlogSeo(value: unknown): BlogSeo {
  if (value == null) return {}
  if (typeof value !== "object" || Array.isArray(value)) throw new Error("Confira os campos de SEO e GEO.")
  const input = value as BlogSeo
  const seo: BlogSeo = {}
  for (const key of Object.keys(blogSeoLimits) as BlogSeoText[]) {
    const field = input[key]
    if (field == null) continue
    if (typeof field !== "string" || field.trim().length > blogSeoLimits[key]) throw new Error("Confira os limites dos campos de SEO e GEO.")
    if (field.trim()) seo[key] = field.trim()
  }
  if (input.hideSummary === true) seo.hideSummary = true
  if (input.image) {
    if (typeof input.image.id !== "string" || !mediaIdPattern.test(input.image.id) ||
        typeof input.image.alt !== "string" || input.image.alt.length > 300) throw new Error("Confira a imagem de compartilhamento.")
    seo.image = { id: input.image.id, alt: input.image.alt.trim() }
  }
  if (input.faq != null) {
    if (!Array.isArray(input.faq) || input.faq.length > 6) throw new Error("Adicione até seis perguntas frequentes.")
    seo.faq = input.faq.flatMap(row => {
      if (typeof row?.question !== "string" || typeof row?.answer !== "string") throw new Error("Confira as perguntas frequentes.")
      const question = row.question.trim(), answer = row.answer.trim()
      if (!question && !answer) return []
      if (question.length > 180 || answer.length > 750) throw new Error("Confira o tamanho das perguntas e respostas.")
      return [{ question, answer }]
    })
  }
  if (input.sources != null) {
    if (!Array.isArray(input.sources) || input.sources.length > 8) throw new Error("Adicione até oito fontes.")
    seo.sources = input.sources.flatMap(row => {
      if (typeof row?.label !== "string" || typeof row?.href !== "string") throw new Error("Confira as fontes da matéria.")
      const label = row.label.trim(), href = row.href.trim()
      if (!label && !href) return []
      if (label.length > 160 || (href && !blogLink(href))) throw new Error("Informe um endereço HTTP, HTTPS ou caminho do site válido para cada fonte.")
      return [{ label, href }]
    })
  }
  return seo
}
