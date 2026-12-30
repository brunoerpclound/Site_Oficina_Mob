"use client"

import { Node, type Editor } from "@tiptap/core"
import { NodeSelection } from "@tiptap/pm/state"
import { EditorContent, NodeViewWrapper, ReactNodeViewRenderer, useEditor, type NodeViewProps } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import { Bold, ImageIcon, Italic, Link2, List, ListOrdered, Quote, Redo2, Undo2, Video } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { blogLink, blogMediaPath, type BlogNode } from "../../blog-document"
import MediaDialog from "./media-dialog"

function EditorMedia({ node, selected }: NodeViewProps) {
  const image = node.type.name === "blogImage"
  const poster = image ? node.attrs.id : node.attrs.poster
  return <NodeViewWrapper className={`blog-inline-media${selected ? " is-selected" : ""}`} contentEditable={false}>
    {poster && <img src={blogMediaPath(poster, true)} alt={image ? node.attrs.alt : ""} />}
    <span>{image ? node.attrs.alt || "Imagem" : node.attrs.title || "Vídeo"}</span>
  </NodeViewWrapper>
}

const makeMediaNode = (name: "blogImage" | "blogVideo", keys: string[]) => Node.create({
  name, group: "block", atom: true, selectable: true, draggable: true,
  addAttributes() { return Object.fromEntries(keys.map(key => [key, { default: null, rendered: false }])) },
  renderHTML() { return ["div", { "data-blog-block": name }, name === "blogImage" ? "Imagem" : "Vídeo"] },
  addNodeView() { return ReactNodeViewRenderer(EditorMedia) },
})

const extensions = [
  StarterKit.configure({
    heading: { levels: [2, 3] }, codeBlock: false,
    link: { openOnClick: false, autolink: false, linkOnPaste: false, HTMLAttributes: { target: null } },
  }),
  makeMediaNode("blogImage", ["id", "alt", "caption"]),
  makeMediaNode("blogVideo", ["id", "url", "poster", "captions", "title", "caption"]),
]

function LinkDialog({ editor, close }: { editor: Editor; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [href, setHref] = useState(String(editor.getAttributes("link").href ?? ""))
  const [label, setLabel] = useState("")
  const [error, setError] = useState("")
  const needsLabel = editor.state.selection.empty && !editor.isActive("link")
  useEffect(() => { dialog.current?.showModal() }, [])
  function apply() {
    const safe = blogLink(href)
    if (!safe) return setError("Informe um link HTTP, HTTPS ou um caminho do site.")
    if (needsLabel && !label.trim()) return setError("Informe o texto do link.")
    const chain = editor.chain().focus()
    if (needsLabel) chain.insertContent({ type: "text", text: label.trim(), marks: [{ type: "link", attrs: { href: safe } }] }).run()
    else chain.extendMarkRange("link").setLink({ href: safe }).run()
    close()
  }
  return <dialog ref={dialog} className="blog-media-dialog" aria-labelledby="blog-link-title"
    onCancel={event => { event.preventDefault(); close() }}>
    <h2 id="blog-link-title">Link</h2>
    {needsLabel && <label>Texto do link<input value={label} onChange={event => setLabel(event.target.value)} /></label>}
    <label>Endereço do link<input value={href} onChange={event => setHref(event.target.value)} /></label>
    {error && <p className="blog-admin-error" role="alert">{error}</p>}
    <div className="blog-admin-actions">
      <button type="button" onClick={close}>Cancelar</button>
      {editor.isActive("link") && <button type="button" onClick={() => { editor.chain().focus().extendMarkRange("link").unsetLink().run(); close() }}>Remover link</button>}
      <button className="apply" type="button" onClick={apply}>Aplicar link</button>
    </div>
  </dialog>
}

export default function VisualEditor({ document, onChange }: { document: BlogNode; onChange: (value: BlogNode) => void }) {
  const [media, setMedia] = useState<"image" | "video" | null>(null)
  const [linkOpen, setLinkOpen] = useState(false)
  const editor = useEditor({
    extensions, content: document, immediatelyRender: false, shouldRerenderOnTransaction: true,
    editorProps: { attributes: { "aria-label": "Texto da matéria", role: "textbox", "aria-multiline": "true" } },
    onUpdate: ({ editor }) => onChange(editor.getJSON()),
  })
  if (!editor) return <p role="status">Carregando editor…</p>
  const selected = editor.state.selection instanceof NodeSelection ? editor.state.selection.node : null
  const mediaType = media === "image" ? "blogImage" : "blogVideo"
  const editingMedia = selected?.type.name === mediaType ? selected : null

  return <div className="blog-editor">
    <div className="blog-editor-toolbar" role="group" aria-label="Formatação do texto">
      <select aria-label="Estilo do texto" value={editor.isActive("heading", {level: 2}) ? "2" : editor.isActive("heading", {level: 3}) ? "3" : "p"}
        onChange={event => {
          const chain = editor.chain().focus()
          if (event.target.value === "p") chain.setParagraph().run()
          else chain.setHeading({ level: event.target.value === "2" ? 2 : 3 }).run()
        }}>
        <option value="p">Parágrafo</option><option value="2">Subtítulo</option><option value="3">Subseção</option>
      </select>
      <button type="button" aria-label="Negrito" title="Negrito" aria-pressed={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()}><Bold size={17} /></button>
      <button type="button" aria-label="Itálico" title="Itálico" aria-pressed={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic size={17} /></button>
      <button type="button" aria-label="Lista com marcadores" title="Lista com marcadores" aria-pressed={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()}><List size={18} /></button>
      <button type="button" aria-label="Lista numerada" title="Lista numerada" aria-pressed={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()}><ListOrdered size={18} /></button>
      <button type="button" aria-label="Citação" title="Citação" aria-pressed={editor.isActive("blockquote")} onClick={() => editor.chain().focus().toggleBlockquote().run()}><Quote size={17} /></button>
      <button type="button" aria-label="Link" title="Link" aria-pressed={editor.isActive("link")} onClick={() => setLinkOpen(true)}><Link2 size={18} /></button>
      <button type="button" onClick={() => setMedia("image")}><ImageIcon size={17} /> Imagem</button>
      <button type="button" onClick={() => setMedia("video")}><Video size={17} /> Vídeo</button>
      <button type="button" aria-label="Desfazer" title="Desfazer" disabled={!editor.can().undo()} onClick={() => editor.chain().focus().undo().run()}><Undo2 size={17} /></button>
      <button type="button" aria-label="Refazer" title="Refazer" disabled={!editor.can().redo()} onClick={() => editor.chain().focus().redo().run()}><Redo2 size={17} /></button>
    </div>
    <EditorContent editor={editor} />
    {linkOpen && <LinkDialog editor={editor} close={() => setLinkOpen(false)} />}
    {media && <MediaDialog mode={media} current={editingMedia?.attrs} close={() => setMedia(null)} apply={attrs => {
      const chain = editor.chain().focus()
      if (editingMedia) chain.updateAttributes(mediaType, attrs).run()
      else chain.insertContent([{ type: mediaType, attrs }, { type: "paragraph" }]).run()
      setMedia(null)
    }} />}
  </div>
}
