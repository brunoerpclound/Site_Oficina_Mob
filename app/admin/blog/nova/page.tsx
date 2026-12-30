import Link from "next/link"
import { redirect } from "next/navigation"
import { blogEditorOptions } from "../../../blog-catalog"
import { blogAiConfigured } from "../../../blog-ai"
import { session } from "../../../store"
import ArticleForm from "../article-form"
import { BlogAdmin, blogAdminMetadata } from "../blog-admin"

export const metadata = blogAdminMetadata

export default async function NewArticlePage() {
  if (!(await session())) redirect("/admin")
  return (
    <BlogAdmin>
      <Link className="blog-admin-back" href="/admin/blog">Voltar às matérias</Link>
      <h1>Nova matéria</h1>
      <ArticleForm options={blogEditorOptions()} aiConfigured={blogAiConfigured()} />
    </BlogAdmin>
  )
}
