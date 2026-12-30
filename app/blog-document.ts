import type { BlogSeo } from "./blog-seo-fields"

export type BlogMark = { type: string; attrs?: { href: string } }
export type BlogNode = {
  type: string
  text?: string
  attrs?: Record<string, string | number | null>
  content?: BlogNode[]
  marks?: BlogMark[]
}

export const blogAuthor = "Equipe Oficina MOB"
export const mediaIdPattern = /^[a-f0-9]{32}$/
export const blogCoverWidths = [320, 640, 960, 1280]

export type BlogAuthor = { id: string; name: string; bio: string; photoId: string | null }
export type BlogTerm = { id: string; name: string }
export type BlogCover = { id: string; alt: string }
export type BlogEditorial = {
  document: BlogNode
  author: BlogAuthor | null
  category: BlogTerm | null
  tags: BlogTerm[]
  cover: BlogCover | null
  seo?: BlogSeo
}

export function blogSlug(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").slice(0, 96).replace(/^-|-$/g, "")
}

export function plainBlogDocument(text: string): BlogNode {
  return {
    type: "doc",
    content: text.replace(/\r\n?/g, "\n").split(/\n(?:[^\S\r\n]*\n)+/).map(paragraph => ({
      type: "paragraph",
      content: paragraph.split("\n").flatMap((line, index) => [
        ...(index ? [{ type: "hardBreak" }] : []),
        ...(line ? [{ type: "text", text: line }] : []),
      ]),
    })),
  }
}

export function blogLink(value: string): string | null {
  const href = value.trim()
  if (href.length > 2000 || /[\\\x00-\x20\x7f]/.test(href)) return null
  if (/^\/(?!\/)/.test(href) || /^#[\w-]+$/.test(href)) return href
  if (!/^https?:\/\//i.test(href)) return null
  try {
    const url = new URL(href)
    return !url.username && !url.password ? url.href : null
  } catch {
    return null
  }
}

export function blogVideoUrl(value: string) {
  const href = blogLink(value)
  if (!href?.startsWith("https://")) return null
  const url = new URL(href)
  const parts = url.pathname.split("/").filter(Boolean)
  if (["www.youtube.com", "youtube.com", "m.youtube.com", "youtu.be"].includes(url.hostname)) {
    const id = url.hostname === "youtu.be" && parts.length === 1 ? parts[0]
      : parts.join("/") === "watch" ? url.searchParams.get("v")
      : ["shorts", "embed", "live"].includes(parts[0]) && parts.length === 2 ? parts[1] : null
    if (id && /^[\w-]{11}$/.test(id)) return `https://www.youtube.com/watch?v=${id}`
  }
  if (["www.vimeo.com", "vimeo.com", "player.vimeo.com"].includes(url.hostname)) {
    const [id, token] = (parts[0] === "video" ? parts.slice(1) : parts)
    const hash = url.searchParams.get("h") || token
    if (/^\d{1,15}$/.test(id ?? "") && (!hash || /^[a-z0-9]{6,32}$/i.test(hash))) {
      return `https://vimeo.com/${id}${hash ? `/${hash}` : ""}`
    }
  }
  return null
}

export function blogMediaPath(id: string, preview = false) {
  return `${preview ? "/admin/blog/midia" : "/blog/midia"}/${id}`
}

type MediaKind = "image" | "video" | "captions"
export function blogMediaRefs(editorial: BlogEditorial) {
  const refs: { id: string; kind: MediaKind }[] = []
  const add = (id: unknown, kind: MediaKind) => {
    if (typeof id === "string" && mediaIdPattern.test(id)) refs.push({ id, kind })
  }
  function visit(node: BlogNode) {
    if (node.type === "blogImage") add(node.attrs?.id, "image")
    if (node.type === "blogVideo") {
      add(node.attrs?.id, "video")
      add(node.attrs?.poster, "image")
      add(node.attrs?.captions, "captions")
    }
    node.content?.forEach(visit)
  }
  visit(editorial.document)
  add(editorial.cover?.id, "image")
  add(editorial.seo?.image?.id, "image")
  add(editorial.author?.photoId, "image")
  return refs
}

const inline = ["text", "hardBreak"]
const blocks = ["paragraph", "heading", "bulletList", "orderedList", "blockquote", "horizontalRule", "blogImage", "blogVideo"]
const childrenByType: Record<string, string[]> = {
  doc: blocks,
  paragraph: inline,
  heading: inline,
  bulletList: ["listItem"],
  orderedList: ["listItem"],
  listItem: blocks,
  blockquote: blocks,
}

function attrText(attrs: Record<string, unknown>, name: string, max = 300) {
  const value = attrs[name]
  return typeof value === "string" ? value.trim().slice(0, max) : ""
}

export function validateBlogDocument(raw: string) {
  if (raw.length > 550_000) throw new Error("O conteúdo excede o tamanho permitido.")
  let textLength = 0
  let nodes = 0
  function read(value: BlogNode, allowed: string[], depth: number): BlogNode {
    if (++nodes > 10_000 || depth > 20 || !value || !allowed.includes(value.type)) {
      throw new Error("Há um bloco de conteúdo inválido na matéria.")
    }
    const { type } = value
    const attrs = (value.attrs ?? {}) as Record<string, unknown>
    switch (type) {
      case "text": {
        if (typeof value.text !== "string" || !value.text) throw new Error("Há um trecho de texto inválido.")
        textLength += value.text.length
        if (textLength > 100_000) throw new Error("O texto pode ter até 100 mil caracteres.")
        const marks = (value.marks ?? []).flatMap((mark): BlogMark[] => {
          if (["bold", "italic", "underline", "strike", "code"].includes(mark?.type)) return [{ type: mark.type }]
          const href = mark?.type === "link" && typeof mark.attrs?.href === "string" && blogLink(mark.attrs.href)
          return href ? [{ type: "link", attrs: { href } }] : []
        })
        return { type, text: value.text, ...(marks.length ? { marks } : {}) }
      }
      case "blogImage": {
        const id = attrText(attrs, "id")
        if (!mediaIdPattern.test(id)) throw new Error("Adicione uma imagem pela opção Imagem do editor.")
        return { type, attrs: { id, alt: attrText(attrs, "alt"), caption: attrText(attrs, "caption", 500) } }
      }
      case "blogVideo": {
        const id = attrText(attrs, "id")
        const url = blogVideoUrl(attrText(attrs, "url", 2000))
        const poster = attrText(attrs, "poster")
        const captions = attrText(attrs, "captions")
        const title = attrText(attrs, "title")
        if ((!mediaIdPattern.test(id) && !url) || !title
          || (poster && !mediaIdPattern.test(poster)) || (captions && !mediaIdPattern.test(captions))) {
          throw new Error("Confira o vídeo e informe um título para a reprodução.")
        }
        return { type, attrs: {
          id: url ? null : id, url, poster: poster || null, captions: url ? null : captions || null,
          title, caption: attrText(attrs, "caption", 500),
        } }
      }
      case "hardBreak":
      case "horizontalRule":
        return { type }
      default: {
        const content = (value.content ?? []).map(child => read(child, childrenByType[type], depth + 1))
        if (type === "listItem" && content[0]?.type !== "paragraph") throw new Error("Confira a formatação de uma lista.")
        if (["bulletList", "orderedList", "blockquote"].includes(type) && !content.length) {
          throw new Error("Confira os blocos de lista e citação.")
        }
        if (type === "heading") return { type, attrs: { level: Number(attrs.level) === 3 ? 3 : 2 }, content }
        if (type === "orderedList") {
          const start = Number(attrs.start)
          return { type, attrs: { start: Number.isInteger(start) && start >= 1 && start <= 999 ? start : 1 }, content }
        }
        return { type, content: type === "doc" && !content.length ? [{ type: "paragraph" }] : content }
      }
    }
  }
  return read(JSON.parse(raw), ["doc"], 0)
}

export function blogDocumentText(node: BlogNode): string {
  if (node.type === "text") return node.text ?? ""
  if (node.type === "hardBreak") return "\n"
  const children = node.content ?? []
  const separator = ["paragraph", "heading"].includes(node.type) ? "" : "\n\n"
  return children.map(blogDocumentText).join(separator)
}

export function hasBlogContent(node: BlogNode): boolean {
  return ["blogImage", "blogVideo"].includes(node.type)
    || Boolean(node.text?.trim()) || Boolean(node.content?.some(hasBlogContent))
}

