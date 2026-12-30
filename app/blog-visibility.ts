// Both article queries and file authorization use the approved version effective at $now.
export const visibleBlogArticles = `
  WITH visible_blog AS (
    SELECT a.id, a.slug,
      CASE WHEN s.article_id IS NULL THEN a.live_title ELSE s.title END AS title,
      CASE WHEN s.article_id IS NULL THEN a.live_body ELSE s.body END AS body,
      CASE WHEN s.article_id IS NULL THEN a.live_editorial ELSE s.editorial END AS editorial,
      CASE WHEN s.article_id IS NULL THEN a.live_revision ELSE s.draft_revision END AS revision,
      COALESCE(a.published_at, s.publish_at) AS publishedAt,
      COALESCE(s.publish_at, a.modified_at) AS modifiedAt,
      CASE WHEN s.article_id IS NULL THEN 'live' ELSE 'scheduled' END AS mediaVersion
    FROM blog_articles a
    LEFT JOIN blog_schedules s ON s.article_id = a.id AND s.publish_at <= $now
    WHERE a.published_at IS NOT NULL OR s.article_id IS NOT NULL
  )
`
