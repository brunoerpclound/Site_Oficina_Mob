import Link from "next/link"
import { redirect } from "next/navigation"
import { blogStatsPeriods, readBlogStats } from "../../../blog-stats-store"
import { describeBlogSource } from "../../../blog-traffic"
import { session } from "../../../store"
import { BlogAdmin, blogAdminMetadata } from "../blog-admin"

export const metadata = { ...blogAdminMetadata, title: "Estatísticas do blog · Administração" }

const number = new Intl.NumberFormat("pt-BR")
const dashboard = "/admin/blog/estatisticas"

export default async function BlogStatsPage({ searchParams }: { searchParams: Promise<{ periodo?: string }> }) {
  if (!(await session())) redirect("/admin")
  const { periodo } = await searchParams
  const period = blogStatsPeriods.find(item => item.key === periodo)?.key ?? "30"
  const stats = readBlogStats(period)

  return (
    <BlogAdmin section="estatisticas">
      <div className="blog-admin-heading"><h1>Estatísticas</h1></div>
      <nav className="blog-list-filters" aria-label="Período das estatísticas">
        {blogStatsPeriods.map(({ key, label }) => (
          <Link key={key} href={`${dashboard}?periodo=${key}`} prefetch={false}
            aria-current={key === period ? "page" : undefined}>{label}</Link>
        ))}
      </nav>
      <p className="blog-admin-hint">Os períodos incluem hoje, no horário de Brasília. As prévias privadas ficam fora da contagem.</p>

      <dl className="blog-stats-totals">
        <div><dt>Visualizações de matérias</dt><dd>{number.format(stats.views)}</dd></div>
        <div><dt>Cliques em matérias relacionadas</dt><dd>{number.format(stats.relatedClicks)}</dd></div>
      </dl>
      {stats.views === 0 && stats.relatedClicks === 0 &&
        <p className="blog-stats-empty">Ainda não há acessos ou cliques registrados neste período.</p>}

      <div className="blog-stats-grid">
        <section aria-labelledby="blog-most-read">
          <h2 id="blog-most-read">Mais lidas</h2>
          {stats.mostRead.length ? <ol className="blog-stats-ranking">
            {stats.mostRead.map(article => (
              <li key={article.id}>
                <Link href={`/admin/blog/${article.id}`} prefetch={false}>{article.title}</Link>
                <span>{number.format(article.views)} {article.views === 1 ? "visualização" : "visualizações"}</span>
              </li>
            ))}
          </ol> : <p>Nenhuma visualização no período.</p>}
        </section>
        <section aria-labelledby="blog-source-heading">
          <h2 id="blog-source-heading">Origens de tráfego</h2>
          {stats.sources.length ? <table aria-labelledby="blog-source-heading" className="blog-stats-table">
            <thead><tr><th scope="col">Origem</th><th scope="col">Visualizações</th></tr></thead>
            <tbody>{stats.sources.map(({ source, views }) => {
              const { label, channel } = describeBlogSource(source)
              return <tr key={source}><th scope="row">{label}<small>{channel}</small></th><td>{number.format(views)}</td></tr>
            })}</tbody>
          </table> : <p>Nenhuma origem registrada no período.</p>}
          <p className="blog-admin-hint">Visitas de assistentes de IA aparecem quando o link ou o navegador informa a origem.</p>
        </section>
        <section className="blog-stats-articles" aria-labelledby="blog-article-stats">
          <h2 id="blog-article-stats">Visualizações e cliques por matéria</h2>
          {stats.articles.length ? <table aria-labelledby="blog-article-stats" className="blog-stats-table">
            <thead><tr><th scope="col">Matéria</th><th scope="col">Visualizações</th><th scope="col">Cliques em relacionadas</th></tr></thead>
            <tbody>{stats.articles.map(article => (
              <tr key={article.id}>
                <th scope="row"><Link href={`/admin/blog/${article.id}`} prefetch={false}>{article.title}</Link>
                  {!article.published && <small>Fora do ar</small>}</th>
                <td>{number.format(article.views)}</td><td>{number.format(article.relatedClicks)}</td>
              </tr>
            ))}</tbody>
          </table> : <p>Nenhuma matéria com estatísticas para exibir.</p>}
        </section>
      </div>
      <nav className="blog-stats-external" aria-label="Relatórios externos">
        <a href="https://analytics.google.com/analytics/web/" target="_blank" rel="noopener noreferrer">Google Analytics (nova aba)</a>
        <a href="https://search.google.com/search-console/" target="_blank" rel="noopener noreferrer">Google Search Console (nova aba)</a>
      </nav>
    </BlogAdmin>
  )
}
