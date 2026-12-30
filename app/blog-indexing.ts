import "server-only"
import { isIP } from "node:net"
import type { Metadata } from "next"
import { blogMediaPath, type BlogEditorial } from "./blog-document"
import { resolveBlogSeo } from "./blog-seo-fields"
import type { BlogPost } from "./blog-store"

export function blogPublicOrigin(value = process.env.SITE_URL) {
  try {
    const url = new URL(value ?? "")
    const host = url.hostname.toLowerCase().replace(/\.$/, "")
    if (url.protocol !== "https:" || url.username || url.password || !host.includes(".")
        || isIP(host) || /\.(?:localhost|local|test|invalid|internal|example)$/.test(host)) return undefined
    return url.origin
  } catch {
    return undefined
  }
}

export function blogPostMetadata(article: BlogPost, origin = blogPublicOrigin(), loopbackOrigin?: string): Metadata {
  const { editorial } = article
  const seo = resolveBlogSeo(article.title, editorial.document, editorial.seo, editorial.cover)
  const canonical = origin ? new URL(`/blog/${article.slug}`, origin).href : undefined
  const description = seo.description || undefined
  const mediaOrigin = origin ?? loopbackOrigin
  const image = seo.image && mediaOrigin
    ? { url: new URL(blogMediaPath(seo.image.id), mediaOrigin).href, alt: seo.image.alt }
    : undefined
  return {
    title: { absolute: seo.title }, description,
    alternates: canonical ? { canonical } : undefined,
    robots: { index: Boolean(origin), follow: Boolean(origin) },
    openGraph: {
      type: "article", title: seo.socialTitle, description: seo.socialDescription || undefined,
      url: canonical, locale: "pt_BR", siteName: "Oficina Mob",
      publishedTime: article.publishedAt, modifiedTime: article.modifiedAt,
      section: editorial.category?.name, tags: editorial.tags.map(tag => tag.name),
      images: image ? [image] : undefined,
    },
    twitter: {
      card: image ? "summary_large_image" : "summary", title: seo.socialTitle,
      description: seo.socialDescription || undefined, images: image ? [image] : undefined,
    },
  }
}

export function blogPostSchema(article: BlogPost, origin = blogPublicOrigin()) {
  const path = `/blog/${article.slug}`
  const url = (value: string) => origin ? new URL(value, origin).href : value
  const { editorial } = article
  const seo = resolveBlogSeo(article.title, editorial.document, editorial.seo, editorial.cover)
  const author = blogSchemaAuthor(editorial, url("/#organization"))
  const page = url(path)
  return {
    "@graph": [
      {
        "@type": "BlogPosting", "@id": page + "#article", url: page, mainEntityOfPage: { "@id": page },
        headline: article.title, description: seo.summary || seo.description || undefined, inLanguage: "pt-BR",
        datePublished: article.publishedAt, dateModified: article.modifiedAt,
        author, publisher: { "@id": url("/#organization") },
        image: editorial.cover ? [url(blogMediaPath(editorial.cover.id))] : undefined,
        articleSection: editorial.category?.name, keywords: editorial.tags.length ? editorial.tags.map(item => item.name) : undefined,
        citation: editorial.seo?.sources?.filter(item => item.label && item.href).map(item => url(item.href)),
      },
      {
        "@type": "BreadcrumbList", "@id": page + "#breadcrumb",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Início", item: url("/") },
          { "@type": "ListItem", position: 2, name: "Blog", item: url("/blog") },
          { "@type": "ListItem", position: 3, name: article.title, item: page },
        ],
      },
    ],
  }
}

function blogSchemaAuthor(editorial: BlogEditorial, organizationId: string) {
  return editorial.author
    ? { "@type": "Person", name: editorial.author.name }
    : { "@type": "Organization", name: "Equipe Oficina MOB", parentOrganization: { "@id": organizationId } }
}
