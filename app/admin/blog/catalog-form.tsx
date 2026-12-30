"use client"

import { useActionState, useState } from "react"
import { blogMediaPath, type BlogTerm } from "../../blog-document"
import { saveCatalogItem, type CatalogState, type CatalogType } from "./catalog-actions"

export default function CatalogForm({ kind, item, categories = [] }: {
  kind: CatalogType
  item?: { id: string; name?: string; title?: string; bio?: string; notes?: string; categoryId?: string | null; photoId?: string | null }
  categories?: BlogTerm[]
}) {
  const [fields, setFields] = useState({ name: item?.name ?? "", title: item?.title ?? "", bio: item?.bio ?? "",
    notes: item?.notes ?? "", category: item?.categoryId ?? "" })
  const [state, action, pending] = useActionState(saveCatalogItem.bind(null, kind, item?.id ?? null), { message: "" } as CatalogState)
  const [confirm, setConfirm] = useState(false)
  const change = (name: keyof typeof fields, value: string) => setFields(previous => ({ ...previous, [name]: value }))
  return <form action={action}>
    <fieldset disabled={pending}>
      {kind === "pauta" ? <>
        <label>Título da pauta<input name="title" required maxLength={180} value={fields.title} onChange={event => change("title", event.target.value)} /></label>
        <label>Categoria sugerida<select name="category" value={fields.category} onChange={event => change("category", event.target.value)}>
          <option value="">Sem categoria</option>{categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select></label>
        <label>Notas da pauta<textarea name="notes" rows={3} maxLength={3000} value={fields.notes} onChange={event => change("notes", event.target.value)} /></label>
      </> : <label>{kind === "author" ? "Nome do autor" : kind === "category" ? "Nome da categoria" : "Nome da tag"}
        <input name="name" required maxLength={kind === "author" ? 100 : 70} value={fields.name} onChange={event => change("name", event.target.value)} />
      </label>}
      {kind === "author" && <>
        <label>Biografia<textarea name="bio" rows={3} maxLength={1000} value={fields.bio} onChange={event => change("bio", event.target.value)} /></label>
        {item?.photoId && <img className="blog-author-thumbnail" src={blogMediaPath(item.photoId, true)} alt="" />}
        <label>Foto do autor<input type="file" name="photo" accept="image/jpeg,image/png,image/webp" /></label>
        {item?.photoId && <label className="blog-check"><input type="checkbox" name="removePhoto" value="yes" />Remover foto atual</label>}
      </>}
      <div className="blog-admin-actions">
        <button className="apply" name="intent" value="save">{pending ? "Salvando…" : item ? "Salvar alterações" : "Cadastrar"}</button>
        {item && (confirm ? <>
          <button formNoValidate name="intent" value="delete" className="blog-delete">Confirmar exclusão</button>
          <button type="button" onClick={() => setConfirm(false)}>Cancelar</button>
        </> : <button type="button" onClick={() => setConfirm(true)}>Excluir</button>)}
      </div>
      {state.message && <p role={state.error ? "alert" : "status"} className={state.error ? "blog-admin-error" : "blog-editor-status"}>{state.message}</p>}
    </fieldset>
  </form>
}
