import Link from "next/link"
import { ChevronRight } from "lucide-react"
import { BlogCardGrid, BlogDate } from "./blog-cards"
import BlogCover from "./blog-cover"
import type { BlogCard } from "./blog-discovery"
import { blogAuthor, blogLink, blogMediaPath, hasBlogContent, type BlogEditorial } from "./blog-document"
import { blogIntro, resolveBlogSeo } from "./blog-seo-fields"
import BlogRichContent from "./blog-rich-content"
import "./blog.css"

export default function BlogArticle({
  title, editorial, publishedAt, modifiedAt, preview, related = [],
}: {
  title: string
  editorial: BlogEditorial
  publishedAt?: string
  modifiedAt?: string
  preview?: { href: string; label?: string }
  related?: BlogCard[]
}) {
  const { document, cover, author, category, tags } = editorial
  const { summary } = resolveBlogSeo(title, document, editorial.seo, cover)
  const intro = blogIntro(document).trim().replace(/\s+/g, " ")
  const faq = editorial.seo?.faq?.filter(row => row.question && row.answer) ?? []
  const sources = editorial.seo?.sources?.filter(row => row.label && blogLink(row.href)) ?? []
  return (
    <article className="blog-article">
      <div className="page-heading blog-heading">
        <div className="wrap">
          <nav className="breadcrumbs" aria-label="Localização">
            <Link href="/">Início</Link><ChevronRight size={15} aria-hidden="true" />
            <Link href="/blog">Blog</Link>
          </nav>
          {category && <p className="blog-category">{category.name}</p>}
          <h1>{title}</h1>
          <p>Por {author?.name ?? blogAuthor}{publishedAt && <> · <BlogDate value={publishedAt} /></>}</p>
          {modifiedAt && modifiedAt !== publishedAt && <p className="blog-updated">Atualizado em <BlogDate value={modifiedAt} /></p>}
        </div>
      </div>
      <div className="wrap section">
        {preview && <div className="blog-preview-note">
          <div><b>Prévia privada</b> <span>· {preview.label ?? "Rascunho salvo"}</span></div>
          <Link href={preview.href}>Voltar para edição</Link>
        </div>}
        {cover && <BlogCover className="blog-article-cover" cover={cover} placement="article" preview={Boolean(preview)} />}
        <div className="blog-reading">
          {summary && summary.replace(/\s+/g, " ") !== intro && <p className="blog-visible-summary">{summary}</p>}
          {hasBlogContent(document) ? <BlogRichContent node={document} preview={Boolean(preview)} /> : <p>O texto desta matéria ainda está vazio.</p>}
          {faq.length > 0 && <section className="blog-editorial-section" aria-label="Perguntas frequentes">
            <h2>Perguntas frequentes</h2>
            {faq.map(({ question, answer }, index) => <div key={index}><h3>{question}</h3><p>{answer}</p></div>)}
          </section>}
          {sources.length > 0 && <section className="blog-editorial-section" aria-label="Fontes">
            <h2>Fontes</h2>
            <ul>{sources.map(({ label, href }, index) => <li key={index}><a href={blogLink(href)}>{label}</a></li>)}</ul>
          </section>}
          {tags.length > 0 && <ul className="blog-article-tags" aria-label="Tags">
            {tags.map(tag => <li key={tag.id}>{tag.name}</li>)}
          </ul>}
          {author && (author.photoId || author.bio) && <section className="blog-author-credit" aria-label="Sobre a autoria">
            {author.photoId && <img src={blogMediaPath(author.photoId, Boolean(preview))} alt="" width={64} height={64} loading="lazy" />}
            <div><b>{author.name}</b>{author.bio && <p>{author.bio}</p>}</div>
          </section>}
        </div>
      </div>
      {!preview && related.length > 0 && <section className="wrap blog-related" aria-labelledby="blog-related-title">
        <h2 id="blog-related-title">Matérias relacionadas</h2>
        <BlogCardGrid articles={related} related />
      </section>}
    </article>
  )
}
