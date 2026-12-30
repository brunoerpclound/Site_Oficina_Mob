import Link from "next/link"
import { cache } from "react"
import { ArrowLeft, ArrowRight, ChevronRight, Search } from "lucide-react"
import { BlogCardGrid, BlogFeatured } from "../../blog-cards"
import { readBlogIndex } from "../../blog-discovery"
import { blogPublicOrigin } from "../../blog-indexing"
import { blogIndexHref, blogSearchLimit } from "../../blog-search"
import { pageBackgroundKey, pageBackgroundParallaxKey, pageBackgroundStyle } from "../../page-background"
import PageBackgroundParallax from "../../page-background-parallax"
import { seo } from "../../seo"
import { content } from "../../store"
import "../../blog.css"

type Params = Record<string, string | string[] | undefined>
const first = (value: Params[string]) => Array.isArray(value) ? value[0] : value
const readIndex = cache((q: string, category: string, page: number) => readBlogIndex({ q, category, page }))
function indexParams(params: Params) {
  return [first(params.q) ?? "", first(params.categoria) ?? "", Number(first(params.pagina) ?? "1")] as const
}

export async function generateMetadata({ searchParams }: { searchParams: Promise<Params> }) {
  const args = indexParams(await searchParams)
  const origin = blogPublicOrigin()
  const result = origin ? readIndex(...args) : null
  const index = Boolean(result && !result.filtered && (result.featured || result.count) && args[2] === result.page)
  const canonical = origin && result && !result.filtered ? new URL(blogIndexHref(result.query, result.page), origin).href : undefined
  return {
    ...seo("blog"),
    alternates: canonical ? { canonical } : undefined,
    robots: { index, follow: Boolean(origin) },
  }
}

export default async function BlogPage({ searchParams }: { searchParams: Promise<Params> }) {
  const copy = content()
  const { query, filtered, page, pages, count, selectedCategory, categories, featured, articles } = readIndex(...indexParams(await searchParams))
  const background = copy[pageBackgroundKey("blog")]
  const parallax = Boolean(background) && copy[pageBackgroundParallaxKey("blog")] === "true"

  return (
    <>
      <section className={`page-heading blog-heading blog-index-heading${background ? " page-heading-with-image" : ""}${parallax ? " page-heading-with-parallax" : ""}`}
        style={parallax ? undefined : pageBackgroundStyle(background)}>
        {parallax && <PageBackgroundParallax src={background} />}
        <div className="wrap">
          <nav className="breadcrumbs" aria-label="Localização">
            <Link href="/">Início</Link><ChevronRight size={15} aria-hidden="true" /><span aria-current="page">Blog</span>
          </nav>
          <h1>{copy["blog.title"]}</h1>
          <p>{copy["blog.description"]}</p>
        </div>
      </section>
      <div className="wrap blog-index">
        <form action="/blog" method="get" className="blog-finder" aria-label="Encontrar matérias">
          <div className="blog-finder-field">
            <label htmlFor="blog-search">Buscar matérias</label>
            <input type="search" id="blog-search" name="q" defaultValue={query.q} maxLength={blogSearchLimit}
              placeholder="Ex.: estoque, orçamento, agenda" />
          </div>
          <div className="blog-finder-field">
            <label htmlFor="blog-category">Categoria</label>
            <select id="blog-category" name="categoria" defaultValue={query.category}>
              <option value="">Todas as categorias</option>
              {query.category && !selectedCategory && <option value={query.category}>Categoria indisponível</option>}
              {categories.map(category => <option key={category.id} value={category.key}>{category.name}</option>)}
            </select>
          </div>
          <button type="submit"><Search size={18} aria-hidden="true" /> Buscar</button>
        </form>
        {filtered && (
          <div className="blog-results">
            <div>
              <h2>Resultados {query.q && <>para “{query.q}”</>}</h2>
              <p>{count} {count === 1 ? "matéria encontrada" : "matérias encontradas"}{selectedCategory && <> em {selectedCategory.name}</>}</p>
            </div>
            <Link href="/blog" prefetch={false}>Limpar filtros</Link>
          </div>
        )}
        {featured && <BlogFeatured article={featured} />}
        {articles.length > 0 && (
          <section aria-label={filtered ? "Matérias encontradas" : undefined} aria-labelledby={filtered ? undefined : "blog-latest"}>
            {!filtered && <h2 className="blog-grid-heading" id="blog-latest">Últimas matérias</h2>}
            <BlogCardGrid articles={articles} />
          </section>
        )}
        {!featured && articles.length === 0 && (
          <div className="blog-empty">
            <p>{filtered ? "Nenhuma matéria corresponde à busca. Tente outro termo ou categoria." : "Ainda não há matérias publicadas."}</p>
          </div>
        )}
        {pages > 1 && (
          <nav className="blog-pagination" aria-label="Paginação das matérias">
            {page > 1 && <Link href={blogIndexHref(query, page - 1)} prefetch={false}><ArrowLeft size={16} aria-hidden="true" /> Anterior</Link>}
            <span aria-current="page">Página {page} de {pages}</span>
            {page < pages && <Link href={blogIndexHref(query, page + 1)} prefetch={false}>Próxima <ArrowRight size={16} aria-hidden="true" /></Link>}
          </nav>
        )}
      </div>
    </>
  )
}
