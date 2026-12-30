import { redirect } from "next/navigation"
import { listBlogAuthors } from "../../../blog-catalog"
import { blogAuthor } from "../../../blog-document"
import { session } from "../../../store"
import { BlogAdmin, blogAdminMetadata } from "../blog-admin"
import CatalogForm from "../catalog-form"

export const metadata = blogAdminMetadata

export default async function AuthorsPage() {
  if (!(await session())) redirect("/admin")
  const authors = listBlogAuthors()
  return <BlogAdmin section="autores">
    <h1>Autores</h1>
    <article><h2>{blogAuthor}</h2><p>Assinatura padrão das matérias.</p></article>
    <details><summary>Novo autor</summary><section><CatalogForm kind="author" /></section></details>
    {authors.map(author => <details key={author.id}>
      <summary>{author.name}</summary><section><CatalogForm kind="author" item={author} /></section>
    </details>)}
  </BlogAdmin>
}
