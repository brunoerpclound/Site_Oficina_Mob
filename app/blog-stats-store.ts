import "server-only"
import { blogDb, blogTransaction } from "./blog-db"
import { relatedBlogPosts } from "./blog-discovery"
import { getBlogPost } from "./blog-store"
import { normalizeBlogSource } from "./blog-traffic"
import { visibleBlogArticles } from "./blog-visibility"

const dayInBrasilia = new Intl.DateTimeFormat("en-CA", { dateStyle: "short", timeZone: "America/Sao_Paulo" })

export const blogStatsPeriods = [
  { key: "7", label: "7 dias" },
  { key: "30", label: "30 dias" },
  { key: "90", label: "90 dias" },
  { key: "todos", label: "Todo o período" },
] as const

type Period = typeof blogStatsPeriods[number]["key"]

export function recordBlogView(slug: string, source: string, now = new Date().toISOString()) {
  const day = dayInBrasilia.format(new Date(now))
  return blogDb().prepare(`${visibleBlogArticles}
    INSERT INTO blog_views (day, article_id, source, count)
    SELECT $day, id, $source, 1 FROM visible_blog WHERE slug = $slug
    ON CONFLICT(day, article_id, source) DO UPDATE SET count = count + 1
  `).run({ now, day, slug, source: normalizeBlogSource(source) }).changes === 1
}

export function recordBlogRelatedClick(slug: string, destination: string, now = new Date().toISOString()) {
  const db = blogDb()
  return blogTransaction(db, () => {
    const origin = getBlogPost(slug, now)
    if (!origin) return false
    const target = relatedBlogPosts(slug, origin.editorial.category, origin.editorial.tags, now)
      .find(article => article.slug === destination)
    if (!target) return false

    db.prepare(`
      INSERT INTO blog_related_clicks (day, article_id, related_id, count)
      VALUES (?, (SELECT id FROM blog_articles WHERE slug = ?), ?, 1)
      ON CONFLICT(day, article_id, related_id) DO UPDATE SET count = count + 1
    `).run(dayInBrasilia.format(new Date(now)), slug, target.id)
    return true
  })
}

export function readBlogStats(period: Period, now = new Date().toISOString()) {
  const db = blogDb()
  const through = dayInBrasilia.format(new Date(now))
  const firstDay = new Date(through + "T00:00:00Z")
  if (period !== "todos") firstDay.setUTCDate(firstDay.getUTCDate() - Number(period) + 1)
  const range = { since: period === "todos" ? "" : firstDay.toISOString().slice(0, 10), through }
  const articles = db.prepare(`${visibleBlogArticles},
    views AS (
      SELECT article_id, SUM(count) AS total FROM blog_views
      WHERE day BETWEEN $since AND $through GROUP BY article_id
    ),
    clicks AS (
      SELECT article_id, SUM(count) AS total FROM blog_related_clicks
      WHERE day BETWEEN $since AND $through GROUP BY article_id
    )
    SELECT a.id, COALESCE(v.title, a.slug) AS title, (v.id IS NOT NULL) AS published,
      COALESCE(views.total, 0) AS views, COALESCE(clicks.total, 0) AS relatedClicks
    FROM blog_articles a LEFT JOIN visible_blog v ON a.id = v.id
    LEFT JOIN views ON a.id = views.article_id LEFT JOIN clicks ON a.id = clicks.article_id
    WHERE v.id IS NOT NULL OR views.total IS NOT NULL OR clicks.total IS NOT NULL
    ORDER BY 4 DESC, 2 COLLATE NOCASE, a.id
  `).all({ ...range, now }) as { id: string; title: string; published: number; views: number; relatedClicks: number }[]
  const sources = db.prepare(`
    SELECT source, SUM(count) AS views FROM blog_views WHERE day BETWEEN $since AND $through
    GROUP BY source ORDER BY views DESC, source
  `).all(range) as { source: string; views: number }[]
  return {
    articles, sources,
    views: articles.reduce((total, article) => total + article.views, 0),
    relatedClicks: articles.reduce((total, article) => total + article.relatedClicks, 0),
    mostRead: articles.filter(article => article.views > 0).slice(0, 5),
  }
}
