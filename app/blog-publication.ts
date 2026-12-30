import "server-only"
import type { DatabaseSync } from "node:sqlite"
import { blogDb, blogTransaction } from "./blog-db"
import { hasBlogContent, plainBlogDocument, type BlogEditorial } from "./blog-document"

export type PublicationIntent = "schedule" | "reschedule" | "replace" | "cancel" | "withdraw"
export type PublicationVersion = { revision: number; publicationRevision: number }

// Public reads see a due schedule immediately. Promote it when a later mutation needs a new baseline.
export function adoptDueSchedule(db: DatabaseSync, id: string, now: string) {
  const approved = db.prepare(`
    SELECT publish_at, draft_revision, title, body, editorial
    FROM blog_schedules WHERE article_id = ? AND publish_at <= ?
  `).get(id, now)
  if (!approved) return
  db.prepare(`
    UPDATE blog_articles SET published_at = COALESCE(published_at, ?), modified_at = ?,
      live_revision = ?, live_title = ?, live_body = ?, live_editorial = ?, slug_locked = 1, withdrawn_at = NULL
    WHERE id = ?
  `).run(approved.publish_at, approved.publish_at, approved.draft_revision, approved.title, approved.body, approved.editorial, id)
  db.prepare("DELETE FROM blog_article_media WHERE article_id = ? AND version = 'live'").run(id)
  db.prepare(`
    INSERT INTO blog_article_media (article_id, version, media_id)
    SELECT article_id, 'live', media_id FROM blog_scheduled_media WHERE article_id = ?
  `).run(id)
  db.prepare("DELETE FROM blog_schedules WHERE article_id = ?").run(id)
}

export function changeBlogPublication(id: string, version: PublicationVersion, intent: PublicationIntent, at: string | null, time?: string) {
  const db = blogDb()
  return blogTransaction(db, () => {
    const now = time ?? new Date().toISOString()
    const article = db.prepare(`
      SELECT a.slug, a.revision, a.publication_revision, a.draft_title, a.draft_body, a.draft_editorial,
        a.published_at, s.publish_at
      FROM blog_articles a LEFT JOIN blog_schedules s ON s.article_id = a.id WHERE a.id = ?
    `).get(id)
    if (!article || article.revision !== version.revision || article.publication_revision !== version.publicationRevision) {
      return { status: "conflict" } as const
    }
    const queued = typeof article.publish_at === "string" && article.publish_at > now
    const due = typeof article.publish_at === "string" && !queued
    if ((intent === "schedule" || intent === "reschedule") && (!at || at <= now)) return { status: "date" } as const
    if (intent === "schedule" && queued) return { status: "conflict" } as const
    if ((intent === "replace" || intent === "cancel" || intent === "reschedule") && !queued) {
      return { status: "elapsed" } as const
    }
    if (intent === "withdraw" && !article.published_at && !due) return { status: "conflict" } as const
    if (intent === "schedule" || intent === "replace") {
      const document = article.draft_editorial ? (JSON.parse(String(article.draft_editorial)) as BlogEditorial).document
        : plainBlogDocument(String(article.draft_body))
      if (!hasBlogContent(document)) return { status: "empty" } as const
    }

    adoptDueSchedule(db, id, now)
    switch (intent) {
      case "schedule":
      case "replace":
        db.prepare("DELETE FROM blog_schedules WHERE article_id = ?").run(id)
        db.prepare(`
          INSERT INTO blog_schedules (article_id, publish_at, draft_revision, title, body, editorial)
          VALUES (?, ?, ?, ?, ?, ?)
        `).run(id, intent === "schedule" ? at : article.publish_at, article.revision, article.draft_title,
          article.draft_body, article.draft_editorial)
        db.prepare(`
          INSERT INTO blog_scheduled_media (article_id, media_id)
          SELECT article_id, media_id FROM blog_article_media WHERE article_id = ? AND version = 'draft'
        `).run(id)
        break
      case "reschedule":
        db.prepare("UPDATE blog_schedules SET publish_at = ? WHERE article_id = ?").run(at, id)
        break
      case "cancel":
        db.prepare("DELETE FROM blog_schedules WHERE article_id = ?").run(id)
        break
      case "withdraw":
        db.prepare("DELETE FROM blog_schedules WHERE article_id = ?").run(id)
        db.prepare("DELETE FROM blog_article_media WHERE article_id = ? AND version = 'live'").run(id)
        db.prepare(`
          UPDATE blog_articles SET published_at = NULL, modified_at = NULL, live_revision = NULL,
            live_title = NULL, live_body = NULL, live_editorial = NULL, withdrawn_at = ?, slug_locked = 1
          WHERE id = ?
        `).run(now, id)
        break
    }
    db.prepare("UPDATE blog_articles SET publication_revision = publication_revision + 1, updated_at = ? WHERE id = ?").run(now, id)
    return { status: "saved", slug: String(article.slug) } as const
  })
}
