import Link from "next/link"
import { redirect } from "next/navigation"
import { listBlogPautas, listBlogTerms } from "../../../blog-catalog"
import { session } from "../../../store"
import { BlogAdmin, blogAdminMetadata } from "../blog-admin"
import { startBlogPauta } from "../catalog-actions"
import CatalogForm from "../catalog-form"

export const metadata = blogAdminMetadata

export default async function PautasPage({ searchParams }: { searchParams: Promise<{ categoria?: string }> }) {
  if (!(await session())) redirect("/admin")
  const categories = listBlogTerms("category")
  const { categoria } = await searchParams
  const pautas = listBlogPautas()
  const filtered = categoria ? pautas.filter(pauta => pauta.categoryId === categoria) : pautas

  return <BlogAdmin section="pautas">
    <h1>Banco de pautas</h1>
    <details><summary>Nova pauta</summary><section><CatalogForm kind="pauta" categories={categories} /></section></details>
    <form className="blog-category-filter" action="/admin/blog/pautas">
      <label>Categoria<select name="categoria" defaultValue={categoria ?? ""}>
        <option value="">Todas as categorias</option>
        {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
      </select></label>
      <button type="submit">Filtrar</button>
      <span>{filtered.length} {filtered.length === 1 ? "pauta" : "pautas"}</span>
    </form>
    {!filtered.length && <p>Nenhuma pauta nesta categoria.</p>}
    {filtered.map(pauta => <details key={pauta.id} className="blog-pauta">
      <summary>{pauta.title}<small>{pauta.category ?? "Sem categoria"}</small></summary>
      <section>
        <div className="blog-admin-actions blog-pauta-action">
          {pauta.articleId ? <Link href={`/admin/blog/${pauta.articleId}`}>Continuar edição</Link>
            : <form action={startBlogPauta.bind(null, pauta.id)}><button className="apply">Criar matéria</button></form>}
        </div>
        <CatalogForm kind="pauta" item={pauta} categories={categories} />
      </section>
    </details>)}
  </BlogAdmin>
}
