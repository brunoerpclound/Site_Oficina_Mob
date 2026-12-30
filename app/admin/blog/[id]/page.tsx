import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import { blogEditorOptions, listBlogPautas } from "../../../blog-catalog"
import { blogAiConfigured } from "../../../blog-ai"
import { getBlogDraft } from "../../../blog-store"
import { session } from "../../../store"
import ArticleForm from "../article-form"
import { BlogAdmin, blogAdminMetadata } from "../blog-admin"

export const metadata = blogAdminMetadata

export default async function EditArticlePage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await session())) redirect("/admin")
  const draft = getBlogDraft((await params).id)
  if (!draft) notFound()
  const notes = listBlogPautas().find(pauta => pauta.articleId === draft.id)?.notes

  return (
    <BlogAdmin>
      <Link className="blog-admin-back" href="/admin/blog">Voltar às matérias</Link>
      <h1>Editar matéria</h1>
      <ArticleForm key={draft.id} draft={draft} options={blogEditorOptions()} notes={notes} aiConfigured={blogAiConfigured()} />
    </BlogAdmin>
  )
}
