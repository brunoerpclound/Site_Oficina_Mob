import { ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react"
import type { FaqItem } from "../faq"

export default function FaqEditor({items, onChange, disabled}: {
  items: FaqItem[]
  onChange: (items: FaqItem[]) => void
  disabled: boolean
}) {
  function edit(id: string, field: "question" | "answer", value: string) {
    onChange(items.map(item => item.id === id ? {...item, [field]: value} : item))
  }

  function move(index: number, offset: number) {
    const destination = index + offset
    if (destination < 0 || destination >= items.length) return
    const reordered = [...items]
    const [item] = reordered.splice(index, 1)
    reordered.splice(destination, 0, item)
    onChange(reordered)
  }

  return <div className="faq-editor">
    {!items.length && <p>Nenhuma pergunta cadastrada. A seção fica oculta no site ao salvar a lista vazia.</p>}
    {items.map(({id, question, answer}, index) => <fieldset key={id} disabled={disabled}>
      <legend>Item {index + 1}</legend>
      <label>Pergunta
        <input value={question} onChange={event => edit(id, "question", event.target.value)} />
      </label>
      <label>Resposta
        <textarea rows={3} value={answer} onChange={event => edit(id, "answer", event.target.value)} />
      </label>
      <div className="faq-editor-actions">
        <button type="button" aria-label={"Subir item " + (index + 1)} disabled={index === 0} onClick={() => move(index, -1)}><ChevronUp size={16} aria-hidden="true" />Subir</button>
        <button type="button" aria-label={"Descer item " + (index + 1)} disabled={index === items.length - 1} onClick={() => move(index, 1)}><ChevronDown size={16} aria-hidden="true" />Descer</button>
        <button type="button" aria-label={"Excluir item " + (index + 1)} onClick={() => onChange(items.filter(item => item.id !== id))}><Trash2 size={16} aria-hidden="true" />Excluir</button>
      </div>
    </fieldset>)}
    <button type="button" disabled={disabled} onClick={() => onChange([...items, {id: crypto.randomUUID(), question:"", answer:""}])}>
      <Plus size={16} aria-hidden="true" />Adicionar pergunta
    </button>
  </div>
}
