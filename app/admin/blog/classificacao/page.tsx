import { redirect } from "next/navigation"
import { listBlogTerms } from "../../../blog-catalog"
import { session } from "../../../store"
import { BlogAdmin, blogAdminMetadata } from "../blog-admin"
import CatalogForm from "../catalog-form"

export const metadata = blogAdminMetadata

export default async function ClassificationPage() {
  if (!(await session())) redirect("/admin")
  return <BlogAdmin section="classificacao">
    <h1>Categorias e tags</h1>
    <div className="blog-catalog-columns">
      <section>
        <h2>Categorias</h2>
        <details><summary>Nova categoria</summary><section><CatalogForm kind="category" /></section></details>
        {listBlogTerms("category").map(item => <details key={item.id}>
          <summary>{item.name}</summary><section><CatalogForm kind="category" item={item} /></section>
        </details>)}
      </section>
      <section>
        <h2>Tags</h2>
        <details><summary>Nova tag</summary><section><CatalogForm kind="tag" /></section></details>
        {listBlogTerms("tag").map(item => <details key={item.id}>
          <summary>{item.name}</summary><section><CatalogForm kind="tag" item={item} /></section>
        </details>)}
      </section>
    </div>
  </BlogAdmin>
}
