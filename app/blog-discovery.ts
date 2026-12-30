import "server-only"
import { blogDb, blogTransaction } from "./blog-db"
import { blogSlug, type BlogCover, type BlogTerm } from "./blog-document"
import { blogExcerpt, blogPageSize, blogSearchLimit, type BlogIndexQuery } from "./blog-search"
import { visibleBlogArticles } from "./blog-visibility"

export type BlogCard = {
  id: string
  slug: string
  title: string
  publishedAt: string
  excerpt: string
  category: BlogTerm | null
  cover: BlogCover | null
}

type CardRow = {
  id: string
  slug: string
  title: string
  publishedAt: string
  teaser: string
  category: string | null
  cover: string | null
}

const cardFields = `id, slug, title, publishedAt, substr(COALESCE(json_extract(editorial, '$.seo.summary'), body), 1, 440) AS teaser,
  json_extract(editorial, '$.cover') AS cover, json_extract(editorial, '$.category') AS category`
const toCard = ({ teaser, category, cover, ...fields }: CardRow): BlogCard => ({
  ...fields,
  excerpt: blogExcerpt(teaser),
  category: category ? JSON.parse(category) as BlogTerm : null,
  cover: cover ? JSON.parse(cover) as BlogCover : null,
})

function publishedCategories(now: string) {
  const rows = blogDb().prepare(`${visibleBlogArticles},
    article_categories AS (
      SELECT json_extract(editorial, '$.category.id') AS id, json_extract(editorial, '$.category.name') AS name,
        row_number() OVER (PARTITION BY json_extract(editorial, '$.category.id') ORDER BY modifiedAt DESC, slug) AS position
      FROM visible_blog WHERE json_extract(editorial, '$.category.id') IS NOT NULL
    )
    SELECT id,name FROM article_categories WHERE position = 1
  `).all({ now }) as BlogTerm[]
  const keys = new Map<string, number>()
  for (const row of rows) {
    const key = blogSlug(row.name)
    keys.set(key, (keys.get(key) ?? 0) + 1)
  }
  const ids = new Set(rows.map(row => row.id))
  return rows.map(row => {
    const slug = blogSlug(row.name)
    const key = slug && keys.get(slug) === 1 && (!ids.has(slug) || slug === row.id) ? slug : row.id
    return { ...row, key }
  }).sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))
}

export function getBlogFeaturedId() {
  return blogDb().prepare("SELECT article_id FROM blog_featured WHERE slot = 1").get()?.article_id as string | null | undefined
}

export function setBlogFeaturedId(id: string | null) {
  const db = blogDb()
  return blogTransaction(db, () => {
    if (id && !db.prepare(`${visibleBlogArticles} SELECT 1 FROM visible_blog WHERE id = $id`)
      .get({ id, now: new Date().toISOString() })) return false
    db.prepare(`INSERT INTO blog_featured (slot, article_id) VALUES (1, ?)
      ON CONFLICT(slot) DO UPDATE SET article_id = excluded.article_id`).run(id)
    return true
  })
}

export function readBlogIndex(input: BlogIndexQuery, now = new Date().toISOString()) {
  const db = blogDb()
  const q = input.q.trim().slice(0, blogSearchLimit)
  const category = input.category.trim().slice(0, 120)
  const filtered = Boolean(q || category)
  const categories = publishedCategories(now)
  const selectedCategory = categories.find(item => item.key === category || item.id === category)
  const highlight = filtered ? undefined : db.prepare(`${visibleBlogArticles}
    SELECT ${cardFields} FROM visible_blog
    ORDER BY (id IS (SELECT article_id FROM blog_featured WHERE slot = 1)) DESC, publishedAt DESC, id LIMIT 1
  `).get({ now }) as CardRow | undefined

  const ranking = `${visibleBlogArticles}, eligible AS (
    SELECT *, CASE WHEN $q = '' THEN 1 ELSE blog_score($q, title,
      (SELECT group_concat(json_extract(tag.value, '$.name'), ' ') FROM json_each(editorial, '$.tags') tag),
      coalesce(json_extract(editorial, '$.seo.summary') || char(10) || char(10), '') || body) END AS relevance
    FROM visible_blog
    WHERE ($category = '' OR json_extract(editorial, '$.category.id') = $categoryId)
      AND id <> $exclude
  )`
  const values = { now, q, category, categoryId: selectedCategory?.id ?? null, exclude: highlight?.id ?? "" }
  const count = Number(db.prepare(`${ranking} SELECT count(*) AS total FROM eligible WHERE relevance > 0`).get(values).total)
  const pages = Math.max(1, Math.ceil(count / blogPageSize))
  const page = Number.isSafeInteger(input.page) ? Math.max(1, Math.min(pages, input.page)) : 1
  const articles = db.prepare(`${ranking}
    SELECT ${cardFields} FROM eligible WHERE relevance > 0 ORDER BY relevance DESC, publishedAt DESC, id
    LIMIT $limit OFFSET $offset
  `).all({ ...values, limit: blogPageSize, offset: (page - 1) * blogPageSize }) as CardRow[]
  const query = { q, category: selectedCategory?.key ?? category, page }
  return {
    query, filtered, page, pages, count, categories, selectedCategory,
    featured: highlight && page === 1 ? toCard(highlight) : null,
    articles: articles.map(toCard),
  }
}

export function relatedBlogPosts(slug: string, category: BlogTerm | null, tags: BlogTerm[], now = new Date().toISOString()) {
  if (!category && !tags.length) return []
  const rows = blogDb().prepare(`${visibleBlogArticles}, similar AS (
    SELECT *, CASE WHEN json_extract(editorial, '$.category.id') = $category THEN 4 ELSE 0 END
      + 3 * (SELECT count(*) FROM json_each(editorial, '$.tags') tag
        WHERE json_extract(tag.value, '$.id') IN (SELECT value FROM json_each($tags))) AS relevance
    FROM visible_blog WHERE slug <> $slug
  )
  SELECT ${cardFields} FROM similar WHERE relevance > 0 ORDER BY relevance DESC, publishedAt DESC, id LIMIT 3`)
    .all({ now, slug, category: category?.id ?? null, tags: JSON.stringify(tags.map(tag => tag.id)) }) as CardRow[]
  return rows.map(toCard)
}
