import "server-only"
import { blogDb } from "./blog-db"
import type { BlogAuthor, BlogTerm } from "./blog-document"

export type BlogPauta = {
  id: string
  title: string
  notes: string
  categoryId: string | null
  category: string | null
  articleId: string | null
}

export function listBlogTerms(kind: "category" | "tag") {
  return blogDb().prepare("SELECT id,name FROM blog_terms WHERE kind = ? ORDER BY name COLLATE NOCASE")
    .all(kind).map(row => ({ ...row }) as BlogTerm)
}

export function listBlogAuthors() {
  return blogDb().prepare("SELECT id,name,bio,photo_id AS photoId FROM blog_authors ORDER BY name COLLATE NOCASE")
    .all().map(row => ({ ...row }) as BlogAuthor)
}

export function listBlogPautas() {
  return blogDb().prepare(`
    SELECT p.id, p.title, p.notes, p.category_id AS categoryId, t.name AS category, p.article_id AS articleId
    FROM blog_pautas p LEFT JOIN blog_terms t ON t.id = p.category_id
    ORDER BY CASE WHEN p.id LIKE 'briefing-%' THEN 0 ELSE 1 END, p.id
  `).all().map(row => ({ ...row }) as BlogPauta)
}

export function blogEditorOptions() {
  return { authors: listBlogAuthors(), categories: listBlogTerms("category"), tags: listBlogTerms("tag") }
}

export type BlogEditorOptions = ReturnType<typeof blogEditorOptions>
