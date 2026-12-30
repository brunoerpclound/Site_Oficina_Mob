import { notFound } from "next/navigation"
import BlogArticle from "../../../../blog-article"
import { getBlogDraft, getBlogScheduledPreview } from "../../../../blog-store"
import { brasiliaDate } from "../../../../blog-time"
import SiteFrame from "../../../../site-frame"
import { session } from "../../../../store"

export const dynamic = "force-dynamic"
export const metadata = { title: "Prévia privada", robots: { index: false, follow: false } }

export default async function BlogPreview({ params, searchParams }: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ versao?: string }>
}) {
  if (!(await session())) notFound()
  const { id } = await params
  const { versao } = await searchParams
  const approved = versao === "agendada" ? getBlogScheduledPreview(id) : null
  const draft = versao === "agendada" ? null : getBlogDraft(id)
  const article = approved ?? draft
  if (!article) notFound()

  return (
    <SiteFrame>
      <BlogArticle title={article.title} editorial={article.editorial} publishedAt={draft?.publishedAt ?? undefined}
        preview={{
          href: `/admin/blog/${id}`,
          label: approved ? `Versão aprovada para ${brasiliaDate(approved.scheduledAt)} (Brasília)` : undefined,
        }} />
    </SiteFrame>
  )
}
