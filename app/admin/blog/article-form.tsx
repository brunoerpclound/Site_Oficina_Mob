"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { ExternalLink, Eye, Save } from "lucide-react"
import type { BlogEditorOptions } from "../../blog-catalog"
import { blogAuthor, blogMediaPath, plainBlogDocument, type BlogCover } from "../../blog-document"
import type { BlogSeo } from "../../blog-seo-fields"
import type { BlogDraft } from "../../blog-store"
import { brasiliaDate } from "../../blog-time"
import { readBlogPublication, saveBlogArticle, updateBlogPublication } from "./actions"
import { addBlogTag } from "./catalog-actions"
import MediaDialog from "./media-dialog"
import PublicationDialog, { type PublicationDialogIntent } from "./publication-dialog"
import VisualEditor from "./visual-editor"
import SeoPanel from "./seo-panel"

export default function ArticleForm({ draft, options, notes, aiConfigured }: {
  draft?: BlogDraft; options: BlogEditorOptions; notes?: string; aiConfigured: boolean
}) {
  const [fields, setFields] = useState(() => ({
    title: draft?.title ?? "", slug: draft?.slug ?? "", document: draft?.editorial.document ?? plainBlogDocument(""),
    authorId: draft?.editorial.author?.id ?? "", categoryId: draft?.editorial.category?.id ?? "",
    tagIds: draft?.editorial.tags.map(tag => tag.id) ?? [], cover: draft?.editorial.cover ?? null as BlogCover | null,
    seo: draft?.editorial.seo ?? {} as BlogSeo,
  }))
  const [editorSeed, setEditorSeed] = useState({ key: 0, document: fields.document })
  const [saved, setSaved] = useState(fields)
  const [current, setCurrent] = useState(draft)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState(draft ? "Rascunho salvo" : "")
  const [tags, setTags] = useState(options.tags)
  const [tagName, setTagName] = useState("")
  const [tagPending, setTagPending] = useState(false)
  const [tagError, setTagError] = useState("")
  const [coverOpen, setCoverOpen] = useState(false)
  const [publicationDialog, setPublicationDialog] = useState<PublicationDialogIntent | null>(null)
  const writing = useRef(false)
  const changed = fields !== saved
  const published = Boolean(current?.publishedAt)
  const scheduledAt = current?.schedule?.at

  useEffect(() => {
    if (!changed && !pending) return
    const confirm = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = "" }
    window.addEventListener("beforeunload", confirm)
    return () => window.removeEventListener("beforeunload", confirm)
  }, [changed, pending])

  const save = useCallback(async (publish: boolean) => {
    if (writing.current) return
    if (!fields.title.trim()) {
      const message = "Informe um título para salvar."
      setError(message)
      return message
    }
    writing.current = true
    setPending(true)
    setError("")
    try {
      const result = await saveBlogArticle(current?.id ?? null, {
        ...fields,
        document: JSON.stringify(fields.document),
        revision: current?.revision ?? 0,
        publicationRevision: current?.publicationRevision ?? 0,
        coverId: fields.cover?.id ?? "", coverAlt: fields.cover?.alt ?? "", publish,
      })
      if (!result.draft) {
        const message = result.error || "O salvamento não foi concluído. Tente novamente."
        setError(message)
        return message
      }
      if (!current) window.history.replaceState(null, "", `/admin/blog/${result.draft.id}`)
      setCurrent(result.draft)
      setSaved(fields)
      setNotice(publish ? "Matéria publicada" : "Rascunho salvo")
    } catch {
      const message = "A conexão falhou ao salvar. O texto continua no editor. Tente novamente."
      setError(message)
      return message
    } finally {
      writing.current = false
      setPending(false)
    }
  }, [fields, current])

  useEffect(() => {
    if (!changed || pending || error || publicationDialog || !fields.title.trim()) return
    const timer = window.setTimeout(() => void save(false), 2000)
    return () => window.clearTimeout(timer)
  }, [changed, pending, error, fields, save, publicationDialog])

  const articleId = current?.id
  useEffect(() => {
    if (!articleId || !scheduledAt || pending || publicationDialog) return
    let disposed = false
    let timer: ReturnType<typeof setTimeout>
    const wait = Math.min(2_147_000_000, Math.max(500, Date.parse(scheduledAt) - Date.now() + 250))
    async function check() {
      try {
        const status = await readBlogPublication(articleId)
        if (disposed || !status) return
        if (status.schedule?.at === scheduledAt) {
          const remaining = Date.parse(scheduledAt) - Date.now()
          timer = setTimeout(check, Math.max(15_000, Math.min(2_147_000_000, remaining + 250)))
        } else {
          setCurrent(old => old?.revision === status.revision && old.publicationRevision === status.publicationRevision
            ? { ...old, ...status } : old)
        }
      } catch {
        if (!disposed) timer = setTimeout(check, 15_000)
      }
    }
    timer = setTimeout(check, wait)
    return () => { disposed = true; clearTimeout(timer) }
  }, [articleId, scheduledAt, pending, publicationDialog])

  async function applyPublication(localTime: string) {
    if (publicationDialog === "publish-now") return save(true)
    if (!current || !publicationDialog || writing.current) return "Aguarde o salvamento."
    if (changed && ["schedule", "replace"].includes(publicationDialog)) return "Salve o rascunho antes de aprová-lo."
    writing.current = true
    setPending(true)
    try {
      const result = await updateBlogPublication(current.id, {
        revision: current.revision, publicationRevision: current.publicationRevision,
      }, publicationDialog, localTime)
      if (result.draft && !result.error) {
        setError("")
        setCurrent(result.draft)
        setNotice({
          schedule: "Publicação agendada", reschedule: "Publicação reagendada",
          replace: "Versão agendada atualizada", cancel: "Agendamento cancelado", withdraw: "Matéria despublicada",
        }[publicationDialog])
        return
      }
      if (result.draft && result.draft.revision === current.revision &&
          result.draft.publicationRevision === current.publicationRevision) setCurrent(result.draft)
      return result.error || "A alteração da publicação falhou. Tente novamente."
    } catch {
      return "A conexão falhou. A programação não pôde ser confirmada."
    } finally {
      writing.current = false
      setPending(false)
    }
  }

  function patch<K extends keyof typeof fields>(key: K, value: (typeof fields)[K]) {
    setFields(previous => ({ ...previous, [key]: value }))
  }

  async function createTag() {
    if (!tagName.trim() || tagPending) return
    setTagPending(true)
    setTagError("")
    try {
      const result = await addBlogTag(tagName)
      if (!result.term) return setTagError(result.message)
      const term = result.term
      setTags(previous => previous.some(tag => tag.id === term.id) ? previous : [...previous, term])
      setFields(previous => previous.tagIds.includes(term.id) ? previous : { ...previous, tagIds: [...previous.tagIds, term.id] })
      setTagName("")
    } catch {
      setTagError("O cadastro da tag falhou. Tente novamente.")
    } finally {
      setTagPending(false)
    }
  }

  return <div className="blog-article-form">
    {notes && <details><summary>Notas da pauta</summary><section className="blog-pauta-notes">{notes}</section></details>}
    <div className="blog-editor-actions">
      <span className="blog-editor-status" role="status">{pending ? "Salvando…" : error ? "Salvamento pendente" : changed ? "Alterações pendentes" : notice}</span>
      <div className="blog-admin-actions">
        {current && !changed && !pending && <a href={`/admin/blog/${current.id}/previa`} target="_blank" rel="noopener noreferrer">
          <Eye size={16} aria-hidden="true" /> Prévia
        </a>}
        <button type="button" onClick={() => void save(false)} disabled={pending}><Save size={16} aria-hidden="true" /> Salvar rascunho</button>
        <button type="button" className="apply" disabled={pending} onClick={() => scheduledAt ? setPublicationDialog("publish-now") : void save(true)}>
          {published ? "Publicar alterações" : "Publicar"}
        </button>
      </div>
    </div>
    {error && <p role="alert" className="blog-admin-error">{error}</p>}
    <section className="blog-publication-panel" aria-label="Agendamento">
      {scheduledAt ? <>
        <p><b>{published ? "Atualização agendada" : "Publicação agendada"}</b> · {brasiliaDate(scheduledAt)} · Horário de Brasília</p>
        {current.revision !== current.schedule.revision && <p>O rascunho tem alterações que ainda não fazem parte da versão agendada.</p>}
      </> : <p><b>{published ? "Matéria no ar" : current?.withdrawnAt ? "Matéria despublicada" : "Sem agendamento"}</b></p>}
      <div className="blog-admin-actions">
        {scheduledAt ? <>
          <a href={`/admin/blog/${current.id}/previa?versao=agendada`} target="_blank" rel="noopener noreferrer">Ver versão agendada</a>
          <button type="button" disabled={pending} onClick={() => setPublicationDialog("reschedule")}>Reagendar</button>
          {current.revision !== current.schedule.revision && <button type="button" disabled={pending || changed}
            onClick={() => setPublicationDialog("replace")}>Atualizar versão agendada</button>}
          <button type="button" disabled={pending} onClick={() => setPublicationDialog("cancel")}>Cancelar agendamento</button>
        </> : <button type="button" disabled={!current || changed || pending} onClick={() => setPublicationDialog("schedule")}>Agendar publicação</button>}
        {published && <button type="button" className="blog-delete" disabled={pending}
          onClick={() => setPublicationDialog("withdraw")}>Despublicar</button>}
      </div>
      {!scheduledAt && (!current || changed) && <p className="blog-admin-hint">Salve o rascunho para aprovar a versão que será agendada.</p>}
    </section>
    <article className="blog-edit-sheet">
      <label>Título<input value={fields.title} onChange={event => patch("title", event.target.value)} maxLength={180} /></label>
      <div className="blog-body-label">Texto da matéria</div>
      <VisualEditor key={editorSeed.key} document={editorSeed.document} onChange={value => patch("document", value)} />
    </article>
    <details>
      <summary>Publicação e autoria</summary>
      <section>
        <label>Endereço da matéria<input value={current?.slugLocked ? current.slug : fields.slug} readOnly={current?.slugLocked ?? false}
          onChange={event => patch("slug", event.target.value)} autoCapitalize="off" maxLength={96} /></label>
        {published ? <a className="blog-public-link" href={`/blog/${current.slug}`} target="_blank" rel="noopener noreferrer">Abrir matéria publicada <ExternalLink size={15} aria-hidden="true" /></a>
          : <p className="blog-admin-hint">{current?.slugLocked ? "O endereço foi reservado para esta matéria." : "Deixe em branco para gerar o endereço pelo título."}</p>}
        <label>Autor<select value={fields.authorId} onChange={event => patch("authorId", event.target.value)}>
          <option value="">{blogAuthor}</option>
          {options.authors.map(author => <option key={author.id} value={author.id}>{author.name}</option>)}
        </select></label>
      </section>
    </details>
    <details>
      <summary>Categoria e tags</summary>
      <section>
        <label>Categoria principal<select value={fields.categoryId} onChange={event => patch("categoryId", event.target.value)}>
          <option value="">Sem categoria</option>
          {options.categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select></label>
        <fieldset className="blog-tag-options">
          <legend>Tags da matéria</legend>
          {tags.length ? tags.map(tag => <label key={tag.id}><input type="checkbox" checked={fields.tagIds.includes(tag.id)}
            onChange={event => patch("tagIds", event.target.checked ? [...fields.tagIds, tag.id] : fields.tagIds.filter(id => id !== tag.id))} />{tag.name}</label>) : <p>Nenhuma tag cadastrada.</p>}
        </fieldset>
        <div className="blog-tag-add">
          <label>Nova tag<input value={tagName} maxLength={70} onChange={event => setTagName(event.target.value)} /></label>
          <button type="button" disabled={tagPending || !tagName.trim()} onClick={() => void createTag()}>Criar tag</button>
        </div>
        {tagError && <p role="alert" className="blog-admin-error">{tagError}</p>}
      </section>
    </details>
    <details>
      <summary>Imagem de capa</summary>
      <section>
        <div className="blog-cover-versions">
          <div><p><b>Capa do rascunho</b></p>{fields.cover
            ? <img className="blog-cover-preview" src={blogMediaPath(fields.cover.id, true)} alt={fields.cover.alt} />
            : <p>Sem capa</p>}</div>
          {published && <div><p><b>Capa no ar</b></p>{current.liveCover
            ? <img className="blog-cover-preview" src={blogMediaPath(current.liveCover.id)} alt={current.liveCover.alt} />
            : <p>Sem capa</p>}</div>}
          {scheduledAt && <div><p><b>Capa da versão agendada</b></p>{current.scheduledCover
            ? <img className="blog-cover-preview" src={blogMediaPath(current.scheduledCover.id, true)} alt={current.scheduledCover.alt} />
            : <p>Sem capa</p>}</div>}
        </div>
        {published && fields.cover?.id !== current.liveCover?.id && <p className="blog-admin-hint">A capa do rascunho passa a valer ao publicar as alterações ou quando a versão aprovada entrar no ar.</p>}
        <div className="blog-admin-actions">
          <button type="button" onClick={() => setCoverOpen(true)}>{fields.cover ? "Alterar capa" : "Escolher capa"}</button>
          {fields.cover && <button type="button" onClick={() => patch("cover", null)}>Remover capa</button>}
        </div>
      </section>
    </details>
    <SeoPanel title={fields.title} slug={current?.slugLocked ? current.slug : fields.slug} document={fields.document}
      cover={fields.cover} value={fields.seo} onChange={value => patch("seo", value)} aiConfigured={aiConfigured}
      insertLink={link => {
        const document = { ...fields.document, content: [...(fields.document.content ?? []), {
          type: "paragraph", content: [{ type: "text", text: link.title, marks: [{ type: "link", attrs: { href: `/blog/${link.slug}` } }] }],
        }] }
        patch("document", document)
        setEditorSeed(previous => ({ key: previous.key + 1, document }))
      }} />
    {coverOpen && <MediaDialog mode="cover" current={fields.cover ?? undefined} close={() => setCoverOpen(false)}
      apply={attrs => { patch("cover", { id: String(attrs.id), alt: String(attrs.alt) }); setCoverOpen(false) }} />}
    {publicationDialog && <PublicationDialog intent={publicationDialog} scheduledAt={scheduledAt}
      confirm={applyPublication} close={() => setPublicationDialog(null)} />}
  </div>
}
