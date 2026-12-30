import { about } from "./content"
import { aboutIcons } from "./about-icons"

export const aboutItemsKey = "quem-somos.items"
export const aboutVideoKey = "quem-somos.backgroundVideo"
export const aboutPhotoKeys = ["quem-somos.photo1", "quem-somos.photo2"] as const
const initialIcons = ["Propósito", "Alvo", "Bússola"]

export type AboutItem = { id: string; title: string; description: string; icon: string }

export function parseAboutItems(value: string): AboutItem[] | null {
  try {
    const items: unknown = JSON.parse(value)
    if (!Array.isArray(items)) return null
    const ids = new Set<string>()
    for (const item of items) {
      if (!item || typeof item.id !== "string" || !item.id || ids.has(item.id)
        || typeof item.title !== "string" || typeof item.description !== "string" || !aboutIcons.has(item.icon)) return null
      ids.add(item.id)
    }
    return items
  } catch {
    return null
  }
}

export function getAboutItems(copy: Record<string, string>): AboutItem[] {
  return parseAboutItems(copy[aboutItemsKey] ?? "") ?? about.map(([title, description], index) => ({
    id: "original-" + index,
    title: copy["quem-somos." + index + ".title"] ?? title,
    description: copy["quem-somos." + index + ".text"] ?? description,
    icon: initialIcons[index],
  }))
}
