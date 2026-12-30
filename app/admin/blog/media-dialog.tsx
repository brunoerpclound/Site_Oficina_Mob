"use client"

import { useEffect, useId, useRef, useState } from "react"
import { blogMediaPath, blogVideoUrl } from "../../blog-document"
import { uploadBlogAsset } from "./actions"

type Attributes = Record<string, string | number | null>
type Mode = "image" | "cover" | "video"

export default function MediaDialog({ mode, heading, current, close, apply }: {
  mode: Mode; heading?: string; current?: Attributes; close: () => void; apply: (attrs: Attributes) => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const coverHint = useId()
  const [previewUrl, setPreviewUrl] = useState("")
  const [source, setSource] = useState(current?.id ? "upload" : "external")
  const [file, setFile] = useState<File | null>(null)
  const [poster, setPoster] = useState<File | null>(null)
  const [subtitles, setSubtitles] = useState<File | null>(null)
  const [alt, setAlt] = useState(String(current?.alt ?? ""))
  const [title, setTitle] = useState(String(current?.title ?? ""))
  const [caption, setCaption] = useState(String(current?.caption ?? ""))
  const [url, setUrl] = useState(String(current?.url ?? ""))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [savedFiles, setSavedFiles] = useState(new Map<File, string>())
  const isVideo = mode === "video"
  const imageAccept = "image/jpeg,image/png,image/webp"
  const label = heading ?? (mode === "cover" ? "Imagem de capa" : isVideo ? "Vídeo" : "Imagem")

  useEffect(() => { dialog.current?.showModal() }, [])

  useEffect(() => {
    if (mode !== "cover" || !file) {
      setPreviewUrl("")
      return
    }
    const objectUrl = URL.createObjectURL(file)
    setPreviewUrl(objectUrl)
    return () => URL.revokeObjectURL(objectUrl)
  }, [file, mode])

  async function send(selected: File | null, purpose: "image" | "video" | "captions") {
    if (!selected) return null
    const known = savedFiles.get(selected)
    if (known) return known
    const payload = new FormData()
    payload.set("purpose", purpose)
    payload.set("file", selected)
    const result = await uploadBlogAsset(payload)
    if (!result.id) throw new Error(result.error || "O envio não foi concluído.")
    setSavedFiles(previous => new Map(previous).set(selected, result.id))
    return result.id
  }

  async function confirm() {
    setError("")
    if (!isVideo && !file && !current?.id) return setError("Escolha uma imagem.")
    if (isVideo && !title.trim()) return setError("Informe o título do vídeo.")
    const external = isVideo && source === "external"
    const videoUrl = external ? blogVideoUrl(url) : null
    if (external && !videoUrl) return setError("Cole um link HTTPS de vídeo do YouTube ou Vimeo.")
    if (isVideo && !external && !file && !current?.id) return setError("Escolha um arquivo MP4.")
    setBusy(true)
    try {
      const id = external ? null : await send(file, isVideo ? "video" : "image") ?? current?.id ?? null
      if (isVideo) {
        const posterId = await send(poster, "image") ?? current?.poster ?? null
        const captions = external ? null : await send(subtitles, "captions") ?? (!file ? current?.captions ?? null : null)
        apply({ id, url: videoUrl, poster: posterId, captions, title: title.trim(), caption: caption.trim() })
      } else apply({ id, alt: alt.trim(), caption: caption.trim() })
    } catch (failure) {
      setError((failure as Error).message || "O envio falhou. Tente novamente.")
    } finally {
      setBusy(false)
    }
  }

  return <dialog className="blog-media-dialog" ref={dialog} aria-labelledby="blog-media-title"
    onCancel={event => { event.preventDefault(); if (!busy) close() }}>
    <h2 id="blog-media-title">{label}</h2>
    <fieldset disabled={busy}>
      {isVideo && <label>Origem do vídeo
        <select value={source} onChange={event => setSource(event.target.value)}>
          <option value="external">YouTube ou Vimeo</option><option value="upload">Arquivo MP4</option>
        </select>
      </label>}
      {isVideo && source === "external" ? <label>Link do YouTube ou Vimeo<input type="url" value={url} onChange={event => setUrl(event.target.value)} /></label>
        : <label>{isVideo ? "Arquivo MP4 · até 50 MB" : "Arquivo de imagem · até 10 MB"}
          <input type="file" accept={isVideo ? "video/mp4,.mp4" : imageAccept}
            aria-describedby={mode === "cover" ? coverHint : undefined} onChange={event => setFile(event.target.files?.[0] ?? null)} />
        </label>}
      {mode === "cover" && <p id={coverHint} className="blog-cover-hint">
        <strong>JPG, PNG ou WebP · até 10 MB</strong>
        <span>Use uma imagem horizontal de <b>1600 × 800 px</b> (proporção 2:1). Uma capa de 800 × 400 px também funciona. Mantenha o assunto principal no centro para o recorte.</span>
      </p>}
      {isVideo ? <>
        <label>Título do vídeo<input value={title} maxLength={300} onChange={event => setTitle(event.target.value)} /></label>
        <label>Capa do vídeo (opcional)<input type="file" accept={imageAccept} onChange={event => setPoster(event.target.files?.[0] ?? null)} /></label>
        {source === "upload" && <label>Legendas em português (VTT, opcional)
          <input type="file" accept=".vtt,text/vtt" onChange={event => setSubtitles(event.target.files?.[0] ?? null)} />
        </label>}
      </> : <>
        {mode === "cover" ? ((previewUrl || current?.id) && <img className="blog-cover-preview"
          src={previewUrl || blogMediaPath(String(current.id), true)} alt="Prévia do recorte da capa" />)
          : current?.id && <img className="blog-media-thumbnail" src={blogMediaPath(String(current.id), true)} alt="" />}
        <label>Texto alternativo<input value={alt} maxLength={300} onChange={event => setAlt(event.target.value)} /></label>
      </>}
      {mode !== "cover" && <label>{isVideo ? "Descrição do vídeo" : "Legenda da imagem"}
        <textarea rows={2} value={caption} maxLength={500} onChange={event => setCaption(event.target.value)} />
      </label>}
      {error && <p role="alert" className="blog-admin-error">{error}</p>}
      <div className="blog-admin-actions">
        <button type="button" onClick={close}>Cancelar</button>
        <button type="button" className="apply" onClick={confirm}>{busy ? "Enviando…" : current ? "Aplicar" : "Inserir"}</button>
      </div>
    </fieldset>
    {busy && <p role="status">Enviando arquivo…</p>}
  </dialog>
}
