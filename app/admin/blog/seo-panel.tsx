"use client"

import { useState } from "react"
import type { BlogAiSuggestion } from "../../blog-ai"
import { blogMediaPath, blogSlug, type BlogCover, type BlogNode } from "../../blog-document"
import { blogSeoLimits, resolveBlogSeo, type BlogSeo, type BlogSeoText } from "../../blog-seo-fields"
import { optimizeBlogWithAi } from "./ai-actions"
import MediaDialog from "./media-dialog"

const fields: { key: BlogSeoText; label: string; multiline?: boolean }[] = [
  { key: "title", label: "Título SEO" },
  { key: "description", label: "Meta descrição", multiline: true },
  { key: "socialTitle", label: "Título de compartilhamento" },
  { key: "socialDescription", label: "Descrição de compartilhamento", multiline: true },
  { key: "summary", label: "Resumo para leitura rápida", multiline: true },
]

export default function SeoPanel({ title, slug, document, cover, value, onChange, aiConfigured, insertLink }: {
  title: string; slug: string; document: BlogNode; cover: BlogCover | null; value: BlogSeo
  onChange: (value: BlogSeo) => void; aiConfigured: boolean
  insertLink: (link: { title: string; slug: string }) => void
}) {
  const [imageOpen, setImageOpen] = useState(false)
  const [working, setWorking] = useState(false)
  const [error, setError] = useState("")
  const [suggestions, setSuggestions] = useState<BlogAiSuggestion | null>(null)
  const [appliedLinks, setAppliedLinks] = useState<string[]>([])
  const resolved = resolveBlogSeo(title || "Título da matéria", document, value, cover)
  const faq = value.faq ?? []
  const sources = value.sources ?? []

  function change<K extends keyof BlogSeo>(key: K, field: BlogSeo[K]) {
    onChange({ ...value, [key]: field })
  }

  async function optimize() {
    setWorking(true)
    setError("")
    setSuggestions(null)
    setAppliedLinks([])
    try {
      const result = await optimizeBlogWithAi(title, JSON.stringify(document), slug || blogSlug(title))
      if (result.suggestions) setSuggestions(result.suggestions)
      else setError(result.error || "A IA não retornou sugestões.")
    } catch {
      setError("A conexão falhou. Tente novamente.")
    } finally {
      setWorking(false)
    }
  }

  return <details>
    <summary>SEO e GEO</summary>
    <section className="blog-seo-panel">
      <div className="blog-seo-preview" aria-label="Prévia de busca">
        <p className="blog-seo-preview-label">Prévia de busca</p>
        <p>/blog/{slug || blogSlug(title) || "endereco-da-materia"}</p>
        <b>{resolved.title}</b>
        {resolved.description && <p>{resolved.description}</p>}
      </div>
      <p className="blog-admin-hint">O campo vazio usa o valor automático. Os ajustes manuais ficam salvos com a versão da matéria.</p>
      {fields.map(({ key, label, multiline }) => {
        const props = { id: `blog-seo-${key}`, value: value[key] ?? "", placeholder: resolved[key], maxLength: blogSeoLimits[key] }
        return <div className="blog-seo-field" key={key}>
          <label htmlFor={props.id}>{label}{multiline
            ? <textarea {...props} rows={key === "summary" ? 4 : 2} onChange={event => change(key, event.target.value)} />
            : <input {...props} onChange={event => change(key, event.target.value)} />}</label>
          <div className="blog-seo-field-meta">
            <span>{value[key]?.trim() ? `${value[key].length}/${blogSeoLimits[key]} · Manual` : "Automático"}</span>
            {value[key] && <button type="button" className="blog-seo-reset" aria-label={`Voltar ao automático em ${label}`}
              onClick={() => change(key, undefined)}>Voltar ao automático</button>}
          </div>
        </div>
      })}
      <label className="blog-check"><input type="checkbox" checked={Boolean(value.hideSummary)}
        onChange={event => change("hideSummary", event.target.checked)} />Ocultar bloco de resumo na abertura</label>

      <h2>Imagem de compartilhamento</h2>
      {resolved.image && <img className="blog-cover-preview" src={blogMediaPath(resolved.image.id, true)} alt={resolved.image.alt} />}
      <p className="blog-admin-hint">{value.image ? "Imagem personalizada" : cover ? "Automático · imagem de capa" : "Automático · sem imagem de capa"}</p>
      <div className="blog-admin-actions">
        <button type="button" onClick={() => setImageOpen(true)}>Escolher imagem de compartilhamento</button>
        {value.image && <button type="button" onClick={() => change("image", undefined)}>Usar imagem de capa</button>}
      </div>
      {imageOpen && <MediaDialog mode="cover" heading="Imagem de compartilhamento" current={value.image}
        close={() => setImageOpen(false)} apply={attrs => {
          change("image", { id: String(attrs.id), alt: String(attrs.alt) })
          setImageOpen(false)
        }} />}

      <div className="blog-seo-extra">
        <h2>Perguntas frequentes</h2>
        {faq.map((row, index) => <div key={index} className="blog-seo-row">
          <label>Pergunta {index + 1}<input value={row.question} maxLength={180} onChange={event =>
            change("faq", faq.map((item, i) => i === index ? { ...item, question: event.target.value } : item))} /></label>
          <label>Resposta {index + 1}<textarea value={row.answer} rows={3} maxLength={750} onChange={event =>
            change("faq", faq.map((item, i) => i === index ? { ...item, answer: event.target.value } : item))} /></label>
          <button type="button" onClick={() => change("faq", faq.filter((_, i) => i !== index))}>Remover pergunta {index + 1}</button>
        </div>)}
        <button type="button" disabled={faq.length >= 6} onClick={() => change("faq", [...faq, { question: "", answer: "" }])}>Adicionar pergunta</button>
      </div>

      <div className="blog-seo-extra">
        <h2>Fontes</h2>
        {sources.map((row, index) => <div key={index} className="blog-seo-row">
          <label>Nome da fonte {index + 1}<input value={row.label} maxLength={160} onChange={event =>
            change("sources", sources.map((item, i) => i === index ? { ...item, label: event.target.value } : item))} /></label>
          <label>Endereço da fonte {index + 1}<input value={row.href} maxLength={2000} onChange={event =>
            change("sources", sources.map((item, i) => i === index ? { ...item, href: event.target.value } : item))} /></label>
          <button type="button" onClick={() => change("sources", sources.filter((_, i) => i !== index))}>Remover fonte {index + 1}</button>
        </div>)}
        <button type="button" disabled={sources.length >= 8} onClick={() => change("sources", [...sources, { label: "", href: "" }])}>Adicionar fonte</button>
      </div>

      <div className="blog-seo-extra">
        <div className="blog-admin-actions"><button type="button" className="apply" onClick={() => void optimize()}
          disabled={!aiConfigured || working}>{working ? "Preparando sugestões…" : "Otimizar com IA"}</button></div>
        <p className="blog-admin-hint">{aiConfigured
          ? "Ao clicar, o título e até 12 mil caracteres do texto serão enviados à OpenAI para gerar sugestões. Revise antes de aplicar."
          : "A IA opcional ainda não está configurada. Os campos automáticos já funcionam."}</p>
        {error && <p className="blog-admin-error" role="alert">{error}</p>}
        {suggestions && <div className="blog-ai-suggestions">
          <h2>Sugestões para revisar</h2>
          {(["title", "description", "summary"] as const).map(key => suggestions[key] && <div key={key} className="blog-seo-row">
            <h3>{fields.find(field => field.key === key)?.label}</h3>
            <p>{suggestions[key]}</p>
            <button type="button" disabled={value[key] === suggestions[key]} onClick={() => change(key, suggestions[key])}>
              {value[key] === suggestions[key] ? "Aplicado" : "Aplicar sugestão"}
            </button>
          </div>)}
          {suggestions.clarity && <div className="blog-seo-row"><h3>Clareza do texto</h3><p>{suggestions.clarity}</p></div>}
          {suggestions.faq.map(row => <div key={row.question} className="blog-seo-row">
            <h3>{row.question}</h3><p>{row.answer}</p>
            <button type="button" disabled={faq.length >= 6 || faq.some(item => item.question === row.question)}
              onClick={() => change("faq", [...faq, row])}>Adicionar aos campos de perguntas</button>
          </div>)}
          {suggestions.links.map(link => <div key={link.slug} className="blog-seo-row">
            <h3>{link.title}</h3>
            <button type="button" disabled={appliedLinks.includes(link.slug)} onClick={() => {
              insertLink(link)
              setAppliedLinks(previous => [...previous, link.slug])
            }}>{appliedLinks.includes(link.slug) ? "Link inserido" : "Inserir link no texto"}</button>
          </div>)}
        </div>}
      </div>
    </section>
  </details>
}
