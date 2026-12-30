import "server-only"
import { mkdirSync } from "node:fs"
import { DatabaseSync } from "node:sqlite"
import { blogSlug } from "./blog-document"
import { blogCategories, blogPautaSeed } from "./blog-seed"
import { blogSearchScore } from "./blog-search"
import { cmsPath } from "./cms-path"

let connection: DatabaseSync | undefined

export function blogTransaction<T>(db: DatabaseSync, run: () => T): T {
  db.exec("BEGIN IMMEDIATE")
  try {
    const result = run()
    db.exec("COMMIT")
    return result
  } catch (error) {
    db.exec("ROLLBACK")
    throw error
  }
}

export function blogDb() {
  if (connection) return connection
  mkdirSync(cmsPath(""), { recursive: true })
  const db = new DatabaseSync(cmsPath("blog.sqlite"))
  try {
    db.exec("PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON;")
    db.function("blog_score", { deterministic: true }, (q, title, tags, body) =>
      blogSearchScore(String(q ?? ""), String(title ?? ""), String(tags ?? ""), String(body ?? "")))
    blogTransaction(db, () => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS blog_articles (
          id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE,
          draft_title TEXT NOT NULL, draft_body TEXT NOT NULL,
          revision INTEGER NOT NULL, updated_at TEXT NOT NULL,
          live_title TEXT, live_body TEXT, live_revision INTEGER, published_at TEXT, modified_at TEXT
        );
        CREATE INDEX IF NOT EXISTS blog_articles_by_publication ON blog_articles(published_at DESC);
        CREATE TABLE IF NOT EXISTS blog_migrations (name TEXT PRIMARY KEY);
        CREATE TABLE IF NOT EXISTS blog_terms (
          id TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK (kind IN ('category','tag')),
          name TEXT NOT NULL, name_key TEXT NOT NULL, UNIQUE(kind, name_key)
        );
        CREATE TABLE IF NOT EXISTS blog_media (
          id TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK (kind IN ('image','video','captions')),
          mime TEXT NOT NULL, filename TEXT NOT NULL, bytes BLOB NOT NULL
        );
        CREATE TABLE IF NOT EXISTS blog_cover_variants (
          media_id TEXT NOT NULL REFERENCES blog_media(id) ON DELETE CASCADE,
          width INTEGER NOT NULL,
          bytes BLOB NOT NULL,
          PRIMARY KEY(media_id, width)
        ) WITHOUT ROWID;
        CREATE TABLE IF NOT EXISTS blog_authors (
          id TEXT PRIMARY KEY, name TEXT NOT NULL, bio TEXT NOT NULL,
          photo_id TEXT REFERENCES blog_media(id)
        );
        CREATE TABLE IF NOT EXISTS blog_pautas (
          id TEXT PRIMARY KEY, title TEXT NOT NULL, notes TEXT NOT NULL DEFAULT '',
          category_id TEXT REFERENCES blog_terms(id), article_id TEXT UNIQUE REFERENCES blog_articles(id)
        );
        CREATE TABLE IF NOT EXISTS blog_article_media (
          article_id TEXT NOT NULL REFERENCES blog_articles(id) ON DELETE CASCADE,
          version TEXT NOT NULL CHECK(version IN ('draft','live')),
          media_id TEXT NOT NULL REFERENCES blog_media(id),
          PRIMARY KEY(article_id,version,media_id)
        );
        CREATE INDEX IF NOT EXISTS blog_public_media ON blog_article_media(media_id,version);
        CREATE TABLE IF NOT EXISTS blog_featured (
          slot INTEGER PRIMARY KEY CHECK (slot = 1),
          article_id TEXT REFERENCES blog_articles(id) ON DELETE SET NULL
        );
        CREATE TABLE IF NOT EXISTS blog_views (
          day TEXT NOT NULL,
          article_id TEXT NOT NULL REFERENCES blog_articles(id) ON DELETE CASCADE,
          source TEXT NOT NULL,
          count INTEGER NOT NULL,
          PRIMARY KEY(day, article_id, source)
        ) WITHOUT ROWID;
        CREATE TABLE IF NOT EXISTS blog_related_clicks (
          day TEXT NOT NULL,
          article_id TEXT NOT NULL REFERENCES blog_articles(id) ON DELETE CASCADE,
          related_id TEXT NOT NULL REFERENCES blog_articles(id) ON DELETE CASCADE,
          count INTEGER NOT NULL,
          PRIMARY KEY(day, article_id, related_id)
        ) WITHOUT ROWID;
      `)
      const migrated = db.prepare("SELECT 1 FROM blog_migrations WHERE name = ?")
      if (!migrated.get("editorial-v1")) {
        const columns = db.prepare("PRAGMA table_info(blog_articles)").all()
        for (const column of ["draft_editorial", "live_editorial"]) {
          if (!columns.some(row => row.name === column)) db.exec(`ALTER TABLE blog_articles ADD COLUMN ${column} TEXT`)
        }
        const category = db.prepare("INSERT OR IGNORE INTO blog_terms VALUES (?, 'category', ?, ?)")
        for (const [id, name] of blogCategories) category.run(id, name, blogSlug(name))
        const pauta = db.prepare("INSERT OR IGNORE INTO blog_pautas (id, title, category_id) VALUES (?, ?, ?)")
        blogPautaSeed.forEach(([categoryId, title], index) => pauta.run(`briefing-${String(index + 1).padStart(2, "0")}`, title, categoryId))
        db.prepare("INSERT INTO blog_migrations VALUES (?)").run("editorial-v1")
      }
      if (!migrated.get("publication-v1")) {
        db.exec(`
          ALTER TABLE blog_articles ADD COLUMN publication_revision INTEGER NOT NULL DEFAULT 0;
          ALTER TABLE blog_articles ADD COLUMN slug_locked INTEGER NOT NULL DEFAULT 0;
          ALTER TABLE blog_articles ADD COLUMN withdrawn_at TEXT;
          UPDATE blog_articles SET slug_locked = 1 WHERE published_at IS NOT NULL;
          CREATE TABLE blog_schedules (
            article_id TEXT PRIMARY KEY REFERENCES blog_articles(id) ON DELETE CASCADE,
            publish_at TEXT NOT NULL, draft_revision INTEGER NOT NULL,
            title TEXT NOT NULL, body TEXT NOT NULL, editorial TEXT
          );
          CREATE TABLE blog_scheduled_media (
            article_id TEXT NOT NULL REFERENCES blog_schedules(article_id) ON DELETE CASCADE,
            media_id TEXT NOT NULL REFERENCES blog_media(id),
            PRIMARY KEY(article_id, media_id)
          );
          CREATE INDEX blog_scheduled_media_by_file ON blog_scheduled_media(media_id);
        `)
        db.prepare("INSERT INTO blog_migrations VALUES (?)").run("publication-v1")
      }
    })
  } catch (error) {
    db.close()
    throw error
  }
  connection = db
  return connection
}
