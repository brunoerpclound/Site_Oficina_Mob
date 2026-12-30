"use client"

import { useId, type ReactNode } from "react"

type Props = {
  label: string
  background?: boolean
  src?: string
  status: string
  chooseLabel: string
  onSelect: (file: File) => void
  onError: (message: string) => void
  onReset?: () => void
  resetLabel?: string
  children?: ReactNode
}

export default function ImageField({
  label, background, src, status, chooseLabel, onSelect, onError, onReset, resetLabel, children,
}: Props) {
  const id = useId()
  return <div className="tour-upload">
    <label htmlFor={id}>{label}<small>{background ? "Imagem horizontal" : "Recomendado 4:5"} · PNG, JPEG ou WebP · até 10 MB</small></label>
    {src && <img className={background ? "page-background-preview" : "portrait-preview"}
      src={src} alt={background ? "Prévia do fundo do cabeçalho" : label} />}
    <div className="tour-filename">{status}</div>
    <div className="tour-actions">
      <label className="select-video">{chooseLabel}
        <input id={id} type="file" aria-label={label} accept="image/png,image/jpeg,image/webp" onChange={event => {
          const file = event.target.files?.[0]
          event.target.value = ""
          if (!file) return
          if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || !file.size || file.size > 10 * 1024 * 1024) {
            onError("Escolha uma imagem PNG, JPEG ou WebP de até 10 MB.")
            return
          }
          onSelect(file)
        }} />
      </label>
      {onReset && <button type="button" onClick={onReset}>{resetLabel}</button>}
    </div>
    {children}
  </div>
}
