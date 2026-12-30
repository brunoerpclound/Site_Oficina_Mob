import { ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react"
import type { AboutItem } from "../about"
import { aboutIconGroups, aboutIcons } from "../about-icons"

export default function AboutEditor({ items, onChange }: {
  items: AboutItem[]
  onChange: (items: AboutItem[]) => void
}) {
  function edit(id: string, field: "title" | "description" | "icon", value: string) {
    onChange(items.map(item => item.id === id ? { ...item, [field]: value } : item))
  }

  function move(index: number, offset: number) {
    const next = [...items]
    const [item] = next.splice(index, 1)
    next.splice(index + offset, 0, item)
    onChange(next)
  }

  return <div className="faq-editor">
    {items.map(({ id, title, description, icon }, index) => {
      const Icon = aboutIcons.get(icon)
      return <fieldset key={id}>
        <legend>Tópico {index + 1}</legend>
        <label>Título<input value={title} onChange={event => edit(id, "title", event.target.value)} /></label>
        <label>Descrição<textarea rows={3} value={description} onChange={event => edit(id, "description", event.target.value)} /></label>
        <label>Ícone {Icon && <Icon size={20} aria-hidden="true" />}
          <select value={icon} onChange={event => edit(id, "icon", event.target.value)}>
            {Object.entries(aboutIconGroups).map(([group, options]) => <optgroup key={group} label={group}>
              {Object.keys(options).map(name => <option key={name}>{name}</option>)}
            </optgroup>)}
          </select>
        </label>
        <div className="faq-editor-actions">
          <button type="button" aria-label={"Subir tópico " + (index + 1)} disabled={!index} onClick={() => move(index, -1)}><ChevronUp size={16} aria-hidden="true" />Subir</button>
          <button type="button" aria-label={"Descer tópico " + (index + 1)} disabled={index === items.length - 1} onClick={() => move(index, 1)}><ChevronDown size={16} aria-hidden="true" />Descer</button>
          <button type="button" aria-label={"Excluir tópico " + (index + 1)} onClick={() => {
            if (window.confirm("Excluir o tópico " + (title || index + 1) + "?")) onChange(items.filter(item => item.id !== id))
          }}><Trash2 size={16} aria-hidden="true" />Excluir</button>
        </div>
      </fieldset>
    })}
    <button type="button" onClick={() => onChange([...items, {
      id: crypto.randomUUID(), title: "", description: "", icon: "Engrenagem",
    }])}><Plus size={16} aria-hidden="true" />Adicionar tópico</button>
  </div>
}
