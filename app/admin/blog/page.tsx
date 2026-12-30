import Link from "next/link"
import { FileText, Plus } from "lucide-react"
import { redirect } from "next/navigation"
import { getBlogFeaturedId } from "../../blog-discovery"
import { listBlogDrafts, listBlogPosts } from "../../blog-store"
import { brasiliaDate } from "../../blog-time"
import { session } from "../../store"
import { BlogAdmin, blogAdminMetadata } from "./blog-admin"
import FeaturedForm from "./featured-form"

export const metadata = blogAdminMetadata

export default async function BlogAdminPage({ searchParams }: { searchParams: Promise<{ situacao?: string }> }) {
  if (!(await session())) redirect("/admin")
  const now = new Date().toISOString()
  const articles = listBlogDrafts(now)
  const scheduled = (await searchParams).situacao === "agendadas"
  const visible = scheduled ? articles.filter(article => article.schedule) : articles
  const published = scheduled ? [] : listBlogPosts(now)
  const featuredId = published.length ? getBlogFeaturedId() : null
  const selected = published.find(article => article.id === featuredId)?.id ?? ""

  return (
    <BlogAdmin>
      <div className="blog-admin-heading">
        <h1>Matérias</h1>
        <Link className="apply" href="/admin/blog/nova"><Plus size={18} aria-hidden="true" /> Nova matéria</Link>
      </div>
      {!scheduled && published.length > 0 && <details>
        <summary>Destaque do blog</summary>
        <section><FeaturedForm selected={selected} articles={published.map(({ id, title }) => ({ id, title }))} /></section>
      </details>}
      <nav className="blog-list-filters" aria-label="Situação das matérias">
        <Link href="/admin/blog" prefetch={false} aria-current={!scheduled ? "page" : undefined}>Todas</Link>
        <Link href="/admin/blog?situacao=agendadas" prefetch={false} aria-current={scheduled ? "page" : undefined}>Agendadas</Link>
      </nav>
      {visible.length ? (
        <ul className="blog-admin-list">
          {visible.map(article => (
            <li key={article.id}>
              <Link href={`/admin/blog/${article.id}`} prefetch={false}><FileText size={18} aria-hidden="true" /> {article.title}</Link>
              <span className="blog-list-status">
                <span className="badge">{article.schedule ? (article.publishedAt ? "Atualização agendada" : "Agendada") :
                  article.publishedAt ? (article.liveRevision === article.revision ? "Publicada" : "Publicada com rascunho") :
                  article.withdrawnAt ? "Despublicada" : "Rascunho"}</span>
                {article.schedule && <time dateTime={article.schedule.at}>{brasiliaDate(article.schedule.at)} · Brasília</time>}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <article>{scheduled ? <h2>Nenhuma matéria agendada</h2> :
          <><h2>Nenhuma matéria cadastrada</h2><p>Crie uma matéria para começar a escrever.</p></>}</article>
      )}
    </BlogAdmin>
  )
}
