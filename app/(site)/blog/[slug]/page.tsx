import type { Metadata } from "next"
import { headers } from "next/headers"
import { notFound } from "next/navigation"
import { cache } from "react"
import BlogArticle from "../../../blog-article"
import BlogArticleEvents from "../../../blog-article-events"
import { relatedBlogPosts } from "../../../blog-discovery"
import { blogPostMetadata, blogPostSchema, blogPublicOrigin } from "../../../blog-indexing"
import { getBlogPost } from "../../../blog-store"
import { StructuredData } from "../../../site-structured-data"

type Props = { params: Promise<{ slug: string }> }

const requestTime = cache(() => new Date().toISOString())
const previewOrigin = cache(async () => {
  const host = (await headers()).get("host")
  return host && /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/i.test(host) ? "http://" + host : undefined
})

const publishedArticle = cache((slug: string) => {
  const article = getBlogPost(slug, requestTime())
  if (!article) notFound()
  return article
})

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const article = publishedArticle((await params).slug)
  const origin = blogPublicOrigin()
  return blogPostMetadata(article, origin, origin ? undefined : await previewOrigin())
}

export default async function BlogArticlePage({ params }: Props) {
  const article = publishedArticle((await params).slug)
  const related = relatedBlogPosts(article.slug, article.editorial.category, article.editorial.tags, requestTime())
  return <>
    <BlogArticleEvents key={article.slug} slug={article.slug} />
    <StructuredData data={blogPostSchema(article, blogPublicOrigin() ?? await previewOrigin())} />
    <BlogArticle title={article.title} editorial={article.editorial} publishedAt={article.publishedAt}
      modifiedAt={article.modifiedAt} related={related} />
  </>
}
