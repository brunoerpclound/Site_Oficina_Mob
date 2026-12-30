import { published } from "./catalog-store"
import { blogPublicOrigin } from "./blog-indexing"
import { listBlogPosts } from "./blog-store"
export const dynamic = "force-dynamic"
import type { MetadataRoute } from "next"
import { links } from "./content"

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = process.env.SITE_URL
  if (!origin) return []
  const routes: MetadataRoute.Sitemap = [
    "/",
    ...published().items.map((x) => "/funcionalidades/" + x.slug),
    ...links.filter((slug) => slug !== "blog").map((slug) => `/${slug}`),
  ].map((path) => ({
    url: new URL(path, origin).href,
  }))
  const blogOrigin = blogPublicOrigin(origin)
  const articles = blogOrigin ? listBlogPosts() : []
  if (articles.length) {
    routes.push({ url: new URL("/blog", blogOrigin).href })
    for (const article of articles) routes.push({
      url: new URL(`/blog/${article.slug}`, blogOrigin).href,
      lastModified: article.modifiedAt,
    })
  }
  return routes
}
