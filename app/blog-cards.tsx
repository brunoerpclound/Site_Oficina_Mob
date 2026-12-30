import Link from "next/link"
import { ArrowUpRight } from "lucide-react"
import type { BlogCard } from "./blog-discovery"
import BlogCover from "./blog-cover"

const blogDate = new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: "America/Sao_Paulo" })

export function BlogDate({ value }: { value: string }) {
  return <time dateTime={value}>{blogDate.format(new Date(value))}</time>
}

function CardCover({ article, featured }: { article: BlogCard; featured?: boolean }) {
  if (!article.cover) return null
  return (
    <div className="blog-card-cover">
      <BlogCover cover={article.cover} placement={featured ? "featured" : "card"} />
    </div>
  )
}

export function BlogFeatured({ article }: { article: BlogCard }) {
  return (
    <section aria-label="Matéria em destaque">
      <Link href={`/blog/${article.slug}`} prefetch={false} className={`blog-featured${article.cover ? " has-cover" : ""}`}>
        <div className="blog-featured-copy">
          <div className="blog-featured-label">Em destaque</div>
          <h2>{article.title}</h2>
          {article.excerpt && <p>{article.excerpt}</p>}
          <div className="blog-featured-meta">
            {article.category && <span>{article.category.name}</span>}
            <BlogDate value={article.publishedAt} />
          </div>
          <span className="blog-featured-action">Ler matéria <ArrowUpRight size={18} aria-hidden="true" /></span>
        </div>
        <CardCover article={article} featured />
      </Link>
    </section>
  )
}

export function BlogCardGrid({ articles, related = false }: { articles: BlogCard[]; related?: boolean }) {
  return (
    <ul className="blog-card-grid">
      {articles.map(article => (
        <li key={article.id}>
          <Link href={`/blog/${article.slug}`} prefetch={false} data-blog-related={related ? article.slug : undefined}
            className={`blog-card${article.cover ? " has-cover" : ""}`}>
            <CardCover article={article} />
            <div className="blog-card-copy">
              {article.category && <span className="blog-card-category">{article.category.name}</span>}
              <h3>{article.title}</h3>
              {article.excerpt && <p>{article.excerpt}</p>}
              <div className="blog-card-meta"><BlogDate value={article.publishedAt} /><ArrowUpRight size={18} aria-hidden="true" /></div>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  )
}
