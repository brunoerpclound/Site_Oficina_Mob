"use client"

import { useActionState } from "react"
import { saveBlogFeatured } from "./actions"

export default function FeaturedForm({ selected, articles }: {
  selected: string; articles: { id: string; title: string }[]
}) {
  const [result, action, pending] = useActionState(saveBlogFeatured, { message: "", selected })
  return <form action={action} className="blog-featured-form">
    <label>Matéria em destaque
      <select key={result.selected} name="article" defaultValue={result.selected} disabled={pending}>
        <option value="">Automático · matéria mais recente</option>
        {articles.map(article => <option key={article.id} value={article.id}>{article.title}</option>)}
      </select>
    </label>
    <div className="blog-admin-actions"><button type="submit" className="apply" disabled={pending}>Salvar destaque</button></div>
    {result.message && <p role="status" className="blog-editor-status">{result.message}</p>}
  </form>
}
