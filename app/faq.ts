import { faqs } from "./content"

export type FaqItem = { id: string; question: string; answer: string }

export function parseFaqItems(value: string): FaqItem[] | null {
  try {
    const items = JSON.parse(value)
    if (!Array.isArray(items)) return null
    const ids = new Set<string>()
    for (const item of items) {
      if (!item || typeof item.id !== "string" || !item.id || ids.has(item.id)
        || typeof item.question !== "string" || typeof item.answer !== "string") return null
      ids.add(item.id)
    }
    return items
  } catch {
    return null
  }
}

export function getFaqItems(copy: Record<string, string>): FaqItem[] {
  return parseFaqItems(copy["faq.items"] ?? "") ?? faqs.map(([question, answer], index) => ({
    id: "original-" + index,
    question: copy["faq." + index + ".title"] ?? question,
    answer: copy["faq." + index + ".text"] ?? answer,
  }))
}
