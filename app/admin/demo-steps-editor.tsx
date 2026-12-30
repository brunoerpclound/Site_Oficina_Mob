import { Plus, Trash2 } from "lucide-react"
import type { DemoStep } from "../demonstration"

export default function DemoStepsEditor({ steps, onChange }: {
  steps: DemoStep[]
  onChange: (steps: DemoStep[]) => void
}) {
  return <div className="demo-steps-editor">
    {steps.map(({id, text}, index) => <div className="demo-step-field" key={id}>
      <label>Etapa {index + 1}
        <input value={text} onChange={event => {
          const value = event.target.value
          onChange(steps.map(step => step.id === id ? {...step, text: value} : step))
        }} />
      </label>
      <button type="button" aria-label={`Remover etapa ${index + 1}`}
        onClick={() => onChange(steps.filter(step => step.id !== id))}>
        <Trash2 size={16} aria-hidden="true" />
      </button>
    </div>)}
    <button type="button" onClick={() => onChange([...steps, {id: crypto.randomUUID(), text: ""}])}>
      <Plus size={16} aria-hidden="true" />Adicionar etapa
    </button>
  </div>
}
