"use server"

import { blogAiConfigured, requestBlogSuggestions } from "../../blog-ai"
import { blogDocumentText, validateBlogDocument } from "../../blog-document"
import { listBlogPosts } from "../../blog-store"
import { session } from "../../store"

export async function optimizeBlogWithAi(title: string, raw: string, currentSlug: string) {
  if (!(await session())) return { error: "Entre no painel novamente para usar a IA." }
  if (!blogAiConfigured()) return { error: "A IA ainda não está configurada." }
  if (typeof title !== "string" || !title.trim() || title.length > 180 || typeof raw !== "string") {
    return { error: "Preencha o título e o texto da matéria antes de pedir sugestões." }
  }
  let body: string
  try {
    body = blogDocumentText(validateBlogDocument(raw)).trim()
  } catch {
    return { error: "Confira o texto da matéria antes de pedir sugestões." }
  }
  if (!body) return { error: "Escreva o texto da matéria antes de pedir sugestões." }
  const candidates = listBlogPosts().filter(item => item.slug !== currentSlug).slice(0, 24)
    .map(({ slug, title }) => ({ slug, title }))
  try {
    return { suggestions: await requestBlogSuggestions(title, body, candidates) }
  } catch {
    return { error: "Não foi possível obter sugestões da IA. Confira a configuração ou tente novamente." }
  }
}
