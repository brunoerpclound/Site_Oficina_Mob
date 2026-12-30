"use server"

import { blogEditorOptions } from "../../blog-catalog"
import { blogDb } from "../../blog-db"
import { setBlogFeaturedId } from "../../blog-discovery"
import { blogDocumentText, blogMediaRefs, blogSlug, hasBlogContent, mediaIdPattern, validateBlogDocument } from "../../blog-document"
import { saveBlogMedia } from "../../blog-media-store"
import { changeBlogPublication, type PublicationIntent, type PublicationVersion } from "../../blog-publication"
import { getBlogDraft, writeBlogArticle, type BlogDraft } from "../../blog-store"
import { normalizeBlogSeo, type BlogSeo } from "../../blog-seo-fields"
import { parseBrasiliaTime } from "../../blog-time"
import { session } from "../../store"

export async function saveBlogFeatured(previous: { message: string; selected: string }, form: FormData) {
  if (!(await session())) return { ...previous, message: "Sua sessão expirou. Entre no painel novamente." }
  const value = form.get("article")
  if (typeof value !== "string") return { ...previous, message: "Escolha uma matéria para o destaque." }
  try {
    if (!setBlogFeaturedId(value || null)) return { ...previous, message: "Essa matéria saiu do ar. Escolha uma matéria publicada." }
  } catch {
    return { ...previous, message: "Não foi possível salvar o destaque. Tente novamente." }
  }
  return { message: "Destaque salvo.", selected: value }
}

export async function saveBlogArticle(id: string | null, input: {
  title: string; slug: string; document: string; revision: number; publicationRevision: number; publish: boolean
  authorId: string; categoryId: string; tagIds: string[]; coverId: string; coverAlt: string; seo?: BlogSeo
}) {
  if (!(await session())) return { error: "Sua sessão expirou. Entre no painel em outra aba e tente novamente." }
  const conflict = "A matéria mudou em outra aba. Abra a versão atual em outra aba para comparar."
  const draft = id ? getBlogDraft(id) : undefined
  if (id && (!draft || draft.revision !== input.revision || draft.publicationRevision !== input.publicationRevision)) return { error: conflict }
  const title = input.title.trim()
  if (!title || title.length > 180) return { error: "Informe um título de até 180 caracteres." }
  const slug = draft?.slugLocked ? draft.slug : blogSlug(input.slug.trim() || title)
  if (!slug) return { error: "Informe um endereço que contenha letras ou números." }
  let document
  try {
    document = validateBlogDocument(input.document)
  } catch (error) {
    return { error: error instanceof SyntaxError || error instanceof TypeError
      ? "Não foi possível ler o conteúdo do editor." : (error as Error).message }
  }
  if (input.publish && !hasBlogContent(document)) return { error: "Insira texto ou mídia antes de publicar." }
  let seo
  try {
    seo = normalizeBlogSeo(input.seo)
  } catch (error) {
    return { error: (error as Error).message }
  }
  if (input.coverId && (!mediaIdPattern.test(input.coverId) || input.coverAlt.length > 300)) {
    return { error: "Confira a imagem de capa e seu texto alternativo." }
  }
  const selectedTags = new Set(input.tagIds)
  if (selectedTags.size > 20) return { error: "Selecione até 20 tags por matéria." }
  const options = blogEditorOptions()
  const author = options.authors.find(item => item.id === input.authorId) ?? null
  const category = options.categories.find(item => item.id === input.categoryId) ?? null
  const tags = options.tags.filter(item => selectedTags.has(item.id))
  if ((input.authorId && !author) || (input.categoryId && !category) || tags.length !== selectedTags.size) {
    return { error: "Um autor, categoria ou tag não está mais disponível. Reabra a matéria para atualizar as opções." }
  }
  const editorial = {
    document, author, category, tags, seo,
    cover: input.coverId ? { id: input.coverId, alt: input.coverAlt.trim() } : null,
  }
  const getMedia = blogDb().prepare("SELECT kind FROM blog_media WHERE id = ?")
  if (!blogMediaRefs(editorial).every(ref => getMedia.get(ref.id)?.kind === ref.kind)) {
    return { error: "Um dos arquivos da matéria não está disponível. Envie o arquivo novamente." }
  }
  let result: ReturnType<typeof writeBlogArticle>
  try {
    result = writeBlogArticle({ title, body: blogDocumentText(document), slug, editorial },
      input.publish, id ? { id, revision: input.revision, publicationRevision: input.publicationRevision } : undefined)
  } catch (error) {
    console.error("Falha ao gravar matéria do blog", error)
    return { error: "Não foi possível salvar a matéria. Seu texto continua no editor. Tente novamente." }
  }
  if (result.status !== "saved") return { error: result.status === "slug"
    ? "Esse endereço já está em uso por outra matéria. Escolha um endereço diferente." : conflict }

  return { draft: getBlogDraft(result.id) }
}

export async function updateBlogPublication(id: string, version: PublicationVersion, intent: PublicationIntent,
  localTime: string): Promise<{ draft?: BlogDraft; error?: string }> {
  if (!(await session())) return { error: "Sua sessão expirou. Entre no painel em outra aba e tente novamente." }
  if (!["schedule", "reschedule", "replace", "cancel", "withdraw"].includes(intent)) {
    return { error: "Ação de publicação inválida." }
  }
  const at = intent === "schedule" || intent === "reschedule" ? parseBrasiliaTime(localTime) : null
  try {
    const result = changeBlogPublication(id, version, intent, at)
    if (result.status !== "saved") {
      const messages = {
        date: "Escolha uma data e hora futuras no horário de Brasília.",
        empty: "Insira texto ou mídia no rascunho antes de agendar.",
        elapsed: "A programação já terminou ou foi cancelada. Confira a situação atual da matéria.",
        conflict: "A matéria mudou em outra aba. Reabra a matéria para conferir o rascunho e a programação.",
      }
      return { error: messages[result.status], ...(result.status === "elapsed" ? { draft: getBlogDraft(id) } : {}) }
    }
    // These routes read publication state dynamically. Keeping the editor mounted preserves local edits.
    return { draft: getBlogDraft(id) }
  } catch (error) {
    console.error("Falha ao alterar a programação do blog", error)
    return { error: "A alteração da publicação falhou. Tente novamente." }
  }
}

export async function readBlogPublication(id: string) {
  if (!(await session())) return null
  const draft = getBlogDraft(id)
  if (!draft) return null
  const { revision, publicationRevision, publishedAt, liveRevision, withdrawnAt, slugLocked, schedule, liveCover, scheduledCover } = draft
  return { revision, publicationRevision, publishedAt, liveRevision, withdrawnAt, slugLocked, schedule, liveCover, scheduledCover }
}

export async function uploadBlogAsset(form: FormData) {
  if (!(await session())) return { error: "Entre no painel novamente para enviar o arquivo." }
  const purpose = form.get("purpose")
  const file = form.get("file")
  if (!(file instanceof File) || !["image", "video", "captions"].includes(String(purpose))) {
    return { error: "Escolha um arquivo e um tipo de mídia válido." }
  }
  try {
    return await saveBlogMedia(file, purpose as "image" | "video" | "captions")
  } catch {
    return { error: "Não foi possível armazenar o arquivo. Tente novamente." }
  }
}
