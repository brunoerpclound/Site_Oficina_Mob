"use client"

import { useEffect, useRef, useState, type FormEvent } from "react"
import { brasiliaDate, brasiliaInput } from "../../blog-time"
import type { PublicationIntent } from "../../blog-publication"

export type PublicationDialogIntent = PublicationIntent | "publish-now"

const copy: Record<PublicationDialogIntent, { title: string; detail: string }> = {
  schedule: { title: "Agendar publicação", detail: "O rascunho salvo ficará aprovado para esta data. Edições posteriores continuarão no rascunho." },
  reschedule: { title: "Reagendar", detail: "A versão aprovada será mantida. Você vai alterar apenas a data e a hora." },
  replace: { title: "Atualizar versão agendada", detail: "O rascunho salvo substituirá a versão aprovada. A data e a hora continuam as mesmas." },
  cancel: { title: "Cancelar agendamento", detail: "A programação será removida. O rascunho e qualquer versão que já esteja no ar serão mantidos." },
  withdraw: { title: "Despublicar matéria", detail: "A matéria sairá do blog e continuará disponível no painel." },
  "publish-now": { title: "Publicar agora", detail: "O conteúdo atual entrará no ar e o agendamento pendente será cancelado." },
}

export default function PublicationDialog({ intent, scheduledAt, confirm, close }: {
  intent: PublicationDialogIntent
  scheduledAt?: string
  confirm: (localTime: string) => Promise<string | undefined>
  close: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [time, setTime] = useState(() => scheduledAt ? brasiliaInput(scheduledAt) : "")
  const [error, setError] = useState("")
  const [pending, setPending] = useState(false)
  const hasTime = intent === "schedule" || intent === "reschedule"
  const { title, detail } = copy[intent]

  useEffect(() => { dialog.current?.showModal() }, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setError("")
    const failure = await confirm(time)
    if (failure) {
      setError(failure)
      setPending(false)
    } else close()
  }

  return (
    <dialog className="blog-media-dialog" ref={dialog} aria-labelledby="blog-publication-title"
      onCancel={event => { event.preventDefault(); if (!pending) close() }}>
      <form onSubmit={submit}>
        <h2 id="blog-publication-title">{title}</h2>
        <p>{detail}{intent === "withdraw" && scheduledAt && " O agendamento pendente também será cancelado."}</p>
        {scheduledAt && !hasTime && <p>Agendamento atual em {brasiliaDate(scheduledAt)}, horário de Brasília.</p>}
        <fieldset disabled={pending}>
          {hasTime && <label>Data e hora (Brasília)
            <input type="datetime-local" required value={time} onChange={event => setTime(event.target.value)} />
          </label>}
          <div className="blog-admin-actions">
            <button type="button" onClick={close}>Voltar</button>
            <button type="submit" className={intent === "withdraw" || intent === "cancel" ? "blog-delete" : "apply"}>
              {pending ? "Salvando…" : title}
            </button>
          </div>
        </fieldset>
        {error && <p role="alert" className="blog-admin-error">{error}</p>}
      </form>
    </dialog>
  )
}
