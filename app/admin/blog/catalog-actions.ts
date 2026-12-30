"use server"

import { randomUUID } from "node:crypto"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { blogDb, blogTransaction } from "../../blog-db"
import { blogSlug } from "../../blog-document"
import { saveBlogMedia } from "../../blog-media-store"
import { createArticleFromPauta } from "../../blog-store"
import { session } from "../../store"

export type CatalogType = "category" | "tag" | "author" | "pauta"
export type CatalogState = { message: string; error?: boolean; term?: { id: string; name: string } }

function catalogTerm(kind: "category" | "tag", id: string | null, name: string) {
  if (!name || name.length > 70 || !blogSlug(name)) return { message: "Informe um nome de até 70 caracteres.", error: true }
  const db = blogDb()
  const key = blogSlug(name)
  const found = db.prepare("SELECT id, name FROM blog_terms WHERE kind = ? AND name_key = ?").get(kind, key)
  if (found && found.id !== id) {
    if (!id) return { message: "Já cadastrada.", term: { id: String(found.id), name: String(found.name) } }
    return { message: "Já existe um item com esse nome.", error: true }
  }
  const term = { id: id ?? randomUUID(), name }
  if (id) db.prepare("UPDATE blog_terms SET name = ?, name_key = ? WHERE id = ? AND kind = ?").run(name, key, id, kind)
  else db.prepare("INSERT INTO blog_terms VALUES (?, ?, ?, ?)").run(term.id, kind, name, key)
  return { message: "Salvo.", term }
}

export async function addBlogTag(name: string): Promise<CatalogState> {
  if (!(await session())) return { message: "Entre no painel novamente.", error: true }
  const db = blogDb()
  return blogTransaction(db, () => catalogTerm("tag", null, name.trim()))
}

function removeCatalogItem(kind: CatalogType, id: string): CatalogState {
  const db = blogDb()
  return blogTransaction(db, () => {
    if (kind === "pauta") {
      db.prepare("DELETE FROM blog_pautas WHERE id = ?").run(id)
      return { message: "Pauta excluída." }
    }
    const used = kind === "tag" ? db.prepare(`
      SELECT 1 FROM blog_articles a
      WHERE EXISTS (SELECT 1 FROM json_each(a.draft_editorial,'$.tags') WHERE json_extract(value,'$.id') = ?)
         OR EXISTS (SELECT 1 FROM json_each(a.live_editorial,'$.tags') WHERE json_extract(value,'$.id') = ?)
      LIMIT 1
    `).get(id, id) : db.prepare(`
      SELECT 1 FROM blog_articles WHERE json_extract(draft_editorial,?) = ? OR json_extract(live_editorial,?) = ? LIMIT 1
    `).get(`$.${kind}.id`, id, `$.${kind}.id`, id)
    const scheduled = kind === "tag" ? db.prepare(`
      SELECT 1 FROM blog_schedules s, json_each(s.editorial,'$.tags') tag
      WHERE json_extract(tag.value,'$.id') = ? LIMIT 1
    `).get(id) : db.prepare("SELECT 1 FROM blog_schedules WHERE json_extract(editorial,?) = ? LIMIT 1").get(`$.${kind}.id`, id)
    if (used || scheduled || (kind === "category" && db.prepare("SELECT 1 FROM blog_pautas WHERE category_id = ?").get(id))) {
      return { message: "Este item está em uso. Altere as matérias ou pautas vinculadas antes de excluí-lo.", error: true }
    }
    if (kind === "author") db.prepare("DELETE FROM blog_authors WHERE id = ?").run(id)
    else db.prepare("DELETE FROM blog_terms WHERE id = ? AND kind = ?").run(id, kind)
    return { message: "Item excluído." }
  })
}

export async function saveCatalogItem(kind: CatalogType, id: string | null, _state: CatalogState, form: FormData): Promise<CatalogState> {
  if (!(await session())) return { message: "Entre no painel novamente.", error: true }
  if (!["category", "tag", "author", "pauta"].includes(kind)) return { message: "Tipo de registro inválido.", error: true }
  const value = (name: string) => String(form.get(name) ?? "").trim()
  const db = blogDb()
  let result: CatalogState = { message: "Salvo." }
  try {
    if (id && value("intent") === "delete") result = removeCatalogItem(kind, id)
    else if (kind === "category" || kind === "tag") result = blogTransaction(db, () => catalogTerm(kind, id, value("name")))
    else if (kind === "author") {
      const name = value("name")
      const bio = value("bio")
      if (!name || name.length > 100 || bio.length > 1000) return { message: "Confira o nome e a biografia do autor.", error: true }
      const current = id && db.prepare("SELECT photo_id FROM blog_authors WHERE id = ?").get(id)
      let photoId = current && current.photo_id ? String(current.photo_id) : null
      const photo = form.get("photo")
      if (value("removePhoto")) photoId = null
      if (photo instanceof File && photo.size) {
        const uploaded = await saveBlogMedia(photo, "photo")
        if (uploaded.error) return { message: uploaded.error, error: true }
        photoId = uploaded.id
      }
      if (id) db.prepare("UPDATE blog_authors SET name = ?, bio = ?, photo_id = ? WHERE id = ?").run(name, bio, photoId, id)
      else db.prepare("INSERT INTO blog_authors VALUES (?, ?, ?, ?)").run(randomUUID(), name, bio, photoId)
    } else {
      const title = value("title")
      const notes = value("notes")
      const category = value("category") || null
      if (!title || title.length > 180 || notes.length > 3000
        || (category && !db.prepare("SELECT 1 FROM blog_terms WHERE id = ? AND kind = 'category'").get(category))) {
        return { message: "Confira o título, as notas e a categoria da pauta.", error: true }
      }
      if (id) db.prepare("UPDATE blog_pautas SET title = ?, notes = ?, category_id = ? WHERE id = ?").run(title, notes, category, id)
      else db.prepare("INSERT INTO blog_pautas (id,title,notes,category_id) VALUES (?,?,?,?)").run(randomUUID(), title, notes, category)
    }
  } catch (error) {
    console.error("Falha no cadastro editorial", error)
    return { message: "Não foi possível concluir a alteração. Tente novamente.", error: true }
  }
  if (!result.error) {
    revalidatePath("/admin/blog/autores")
    revalidatePath("/admin/blog/classificacao")
    revalidatePath("/admin/blog/pautas")
  }
  return result
}

export async function startBlogPauta(id: string) {
  if (!(await session())) redirect("/admin")
  const article = createArticleFromPauta(id)
  if (!article) redirect("/admin/blog/pautas")
  redirect(`/admin/blog/${article}`)
}
