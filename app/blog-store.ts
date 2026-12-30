import "server-only"
import { randomUUID } from "node:crypto"
import { blogDb, blogTransaction } from "./blog-db"
import { blogMediaRefs, blogSlug, plainBlogDocument, type BlogCover, type BlogEditorial } from "./blog-document"
import { adoptDueSchedule, type PublicationVersion } from "./blog-publication"
import { visibleBlogArticles } from "./blog-visibility"

type ArticleFields = { slug: string; title: string; body: string; editorial: BlogEditorial }

export type BlogDraft = ArticleFields & {
  id: string
  revision: number
  liveRevision: number | null
  publishedAt: string | null
  publicationRevision: number
  slugLocked: boolean
  withdrawnAt: string | null
  liveCover: BlogCover | null
  scheduledCover: BlogCover | null
  schedule: { at: string; revision: number } | null
}

export type BlogPost = ArticleFields & {
  publishedAt: string
  modifiedAt: string
}

function readEditorial(json: string | null, text: string): BlogEditorial {
  return json ? JSON.parse(json) as BlogEditorial
    : { document: plainBlogDocument(text), category: null, tags: [], author: null, cover: null }
}

type DraftStatus = Omit<BlogDraft, "body" | "editorial" | "slugLocked" | "schedule" | "liveCover" | "scheduledCover"> & {
  slugLocked: number
  scheduleAt: string | null
  scheduleRevision: number | null
  liveCover: string | null
  scheduledCover: string | null
}

function draftStatus<T extends DraftStatus>(row: T) {
  const { scheduleAt, scheduleRevision, slugLocked, liveCover, scheduledCover, ...rest } = row
  return { ...rest, slugLocked: Boolean(slugLocked),
    liveCover: liveCover ? JSON.parse(liveCover) as BlogCover : null,
    scheduledCover: scheduledCover ? JSON.parse(scheduledCover) as BlogCover : null,
    schedule: scheduleAt ? { at: scheduleAt, revision: scheduleRevision } : null }
}

const draftProjection = `a.id, a.slug, a.draft_title AS title, a.revision,
  v.revision AS liveRevision, v.publishedAt,
  a.publication_revision AS publicationRevision, a.withdrawn_at AS withdrawnAt,
  (a.slug_locked OR s.article_id IS NOT NULL) AS slugLocked,
  CASE WHEN s.publish_at > $now THEN s.publish_at END AS scheduleAt,
  s.draft_revision AS scheduleRevision, json_extract(v.editorial, '$.cover') AS liveCover,
  CASE WHEN s.publish_at > $now THEN json_extract(s.editorial, '$.cover') END AS scheduledCover`
const draftJoins = `FROM blog_articles a LEFT JOIN visible_blog v ON v.id = a.id
  LEFT JOIN blog_schedules s ON s.article_id = a.id`

export function listBlogDrafts(now = new Date().toISOString()) {
  const rows = blogDb().prepare(`${visibleBlogArticles}
    SELECT ${draftProjection} ${draftJoins} ORDER BY a.updated_at DESC, a.id
  `).all({ now }) as DraftStatus[]
  return rows.map(draftStatus)
}

export function getBlogDraft(id: string, now = new Date().toISOString()): BlogDraft | undefined {
  const row = blogDb().prepare(`${visibleBlogArticles}
    SELECT ${draftProjection}, a.draft_body AS body, a.draft_editorial AS editorial
    ${draftJoins} WHERE a.id = $id
  `).get({ id, now }) as (DraftStatus & { body: string; editorial: string | null }) | undefined
  return row ? { ...draftStatus(row), editorial: readEditorial(row.editorial, row.body) } : undefined
}

export function getBlogScheduledPreview(id: string) {
  const row = blogDb().prepare(`
    SELECT title, body, editorial, publish_at AS scheduledAt FROM blog_schedules WHERE article_id = ?
  `).get(id)
  return row ? {
    title: String(row.title), editorial: readEditorial(row.editorial as string | null, String(row.body)),
    scheduledAt: String(row.scheduledAt),
  } : undefined
}

export function listBlogPosts(now = new Date().toISOString()) {
  return blogDb().prepare(`${visibleBlogArticles}
    SELECT id, slug, title, publishedAt, modifiedAt FROM visible_blog ORDER BY publishedAt DESC, id
  `).all({ now }) as { id: string; slug: string; title: string; publishedAt: string; modifiedAt: string }[]
}

export function getBlogPost(slug: string, now = new Date().toISOString()) {
  const row = blogDb().prepare(`${visibleBlogArticles}
    SELECT slug, title, body, publishedAt, modifiedAt, editorial FROM visible_blog WHERE slug = $slug
  `).get({ slug, now }) as (Omit<BlogPost, "editorial"> & { editorial: string | null }) | undefined
  return row ? { ...row, editorial: readEditorial(row.editorial, row.body) } : undefined
}

export function writeBlogArticle(
  article: ArticleFields,
  publish: boolean,
  existing?: { id: string } & PublicationVersion,
  time?: string,
): { status: "saved"; id: string } | { status: "slug" | "conflict" } {
  const storage = blogDb()
  const id = existing?.id ?? randomUUID()
  try {
    return blogTransaction(storage, () => {
      const now = time ?? new Date().toISOString()
      const values = { id, ...article, editorial: JSON.stringify(article.editorial), now, publish: Number(publish) }
      if (existing) {
        const current = storage.prepare("SELECT revision, publication_revision FROM blog_articles WHERE id = ?").get(id)
        if (current?.revision !== existing.revision || current.publication_revision !== existing.publicationRevision) {
          return { status: "conflict" } as const
        }
        if (publish) adoptDueSchedule(storage, id, now)
        const result = storage.prepare(`
          UPDATE blog_articles SET
            slug = $slug, draft_title = $title, draft_body = $body, draft_editorial = $editorial, updated_at = $now,
            revision = revision + 1,
            live_title = CASE WHEN $publish THEN $title ELSE live_title END,
            live_body = CASE WHEN $publish THEN $body ELSE live_body END,
            live_editorial = CASE WHEN $publish THEN $editorial ELSE live_editorial END,
            live_revision = CASE WHEN $publish THEN revision + 1 ELSE live_revision END,
            published_at = CASE WHEN $publish THEN COALESCE(published_at, $now) ELSE published_at END,
            modified_at = CASE WHEN $publish THEN $now ELSE modified_at END,
            publication_revision = publication_revision + $publish,
            slug_locked = CASE WHEN $publish THEN 1 ELSE slug_locked END,
            withdrawn_at = CASE WHEN $publish THEN NULL ELSE withdrawn_at END
          WHERE id = $id AND (slug = $slug OR
            (slug_locked = 0 AND NOT EXISTS (SELECT 1 FROM blog_schedules WHERE article_id = $id)))
        `).run(values)
        if (result.changes !== 1) return { status: "conflict" } as const
      } else {
        storage.prepare(`
          INSERT INTO blog_articles (
            id, slug, draft_title, draft_body, revision, updated_at, draft_editorial,
            live_title, live_body, live_editorial, live_revision, published_at, modified_at, slug_locked, publication_revision
          ) VALUES ($id, $slug, $title, $body, 1, $now, $editorial,
            CASE WHEN $publish THEN $title END,
            CASE WHEN $publish THEN $body END,
            CASE WHEN $publish THEN $editorial END,
            CASE WHEN $publish THEN 1 END,
            CASE WHEN $publish THEN $now END,
            CASE WHEN $publish THEN $now END, $publish, $publish
          )
        `).run(values)
      }
      if (publish) storage.prepare("DELETE FROM blog_schedules WHERE article_id = ?").run(id)
      const refs = [...new Set(blogMediaRefs(article.editorial).map(ref => ref.id))]
      const clear = storage.prepare("DELETE FROM blog_article_media WHERE article_id = ? AND version = ?")
      const add = storage.prepare("INSERT INTO blog_article_media VALUES (?, ?, ?)")
      for (const version of (publish ? ["draft", "live"] : ["draft"])) {
        clear.run(id, version)
        for (const media of refs) add.run(id, version, media)
      }
      return { status: "saved", id } as const
    })
  } catch (error) {
    // SQLITE_CONSTRAINT_UNIQUE
    if ((error as { errcode?: number }).errcode === 2067) return { status: "slug" }
    throw error
  }
}

export function createArticleFromPauta(pautaId: string) {
  const db = blogDb()
  return blogTransaction(db, () => {
    const pauta = db.prepare(`
      SELECT p.title, p.article_id, t.id AS category_id, t.name AS category_name
      FROM blog_pautas p LEFT JOIN blog_terms t ON t.id = p.category_id WHERE p.id = ?
    `).get(pautaId)
    if (!pauta) return null
    if (pauta.article_id) return String(pauta.article_id)
    const title = String(pauta.title)
    const base = blogSlug(title) || "materia"
    let slug = base
    const checkSlug = db.prepare("SELECT 1 FROM blog_articles WHERE slug = ?")
    for (let suffix = 2; checkSlug.get(slug); suffix++) slug = `${base.slice(0, 88)}-${suffix}`
    const id = randomUUID()
    const editorial: BlogEditorial = {
      document: plainBlogDocument(""), author: null, tags: [], cover: null,
      category: pauta.category_id ? { id: String(pauta.category_id), name: String(pauta.category_name) } : null,
    }
    db.prepare(`
      INSERT INTO blog_articles (id, slug, draft_title, draft_body, revision, updated_at, draft_editorial)
      VALUES (?, ?, ?, '', 1, ?, ?)
    `).run(id, slug, title, new Date().toISOString(), JSON.stringify(editorial))
    db.prepare("UPDATE blog_pautas SET article_id = ? WHERE id = ?").run(id, pautaId)
    return id
  })
}
