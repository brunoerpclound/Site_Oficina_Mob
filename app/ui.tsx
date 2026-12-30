"use client"

import type { FormEvent } from "react"
import { useEffect, useRef, useState } from "react"
import { ArrowLeft, ArrowRight, ArrowUpRight, CheckCircle2, ChevronDown, ChevronRight } from "lucide-react"
import Image from "next/image"
import type { DemoDevice, DemoStep, DemoVideo } from "./demonstration"
import DemoPlaylistPlayer from "./demo-playlist-player"
import { getFaqItems } from "./faq"
import { getJourney } from "./journey"
import { tourPoster } from "./hero-media"
type Copy = {copy:Record<string,string>}
function useMobileScreen() {
  const [isMobile, setIsMobile] = useState<boolean>()
  useEffect(() => {
    const screen = window.matchMedia("(max-width: 780px)")
    const select = () => setIsMobile(screen.matches)
    select()
    screen.addEventListener("change", select)
    return () => screen.removeEventListener("change", select)
  }, [])
  return isMobile
}

export function DemonstrationVideo({ playlists, autoplay, autoplaySound, label }: {
  playlists: Record<DemoDevice, DemoVideo[]>
  autoplay: Record<DemoDevice, boolean>
  autoplaySound: Record<DemoDevice, boolean>
  label: string
}) {
  const isMobile = useMobileScreen()
  if (!playlists.desktop.length && !playlists.mobile.length) return null
  if (isMobile === undefined) {
    const visibility = !playlists.desktop.length ? " demo-video-mobile-only" : !playlists.mobile.length ? " demo-video-desktop-only" : ""
    return <div className={`demo-video${visibility}`} aria-hidden="true" />
  }
  const device = isMobile ? "mobile" : "desktop"
  const videos = playlists[device]
  if (!videos.length) return null
  return <DemoPlaylistPlayer key={JSON.stringify([device, autoplay[device], autoplaySound[device], videos])}
    videos={videos} autoplay={autoplay[device]} autoplaySound={autoplaySound[device]} label={label} />
}

export function DemonstrationSteps({ steps }: { steps: DemoStep[] }) {
  const list = useRef<HTMLOListElement>(null)

  useEffect(() => {
    if (!list.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const observer = new IntersectionObserver(entries => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue
        target.classList.add("demo-step-visible")
        observer.unobserve(target)
      }
    }, { threshold: .15 })
    for (const card of list.current.children) observer.observe(card)
    return () => observer.disconnect()
  }, [steps])

  return <ol ref={list} className="demo-list" role="list">
    {steps.map(({ id, text }, index) => <li className="demo-step" key={id}
      style={{ animationDelay: `${(index % 4) * 60}ms` }}>
      <span className="demo-step-number" aria-hidden="true">{index + 1}</span>
      <span>{text}</span>
      <span className="demo-step-arrow" aria-hidden="true"><ChevronRight size={16} /></span>
    </li>)}
  </ol>
}

function TourVideo({ desktop, mobile, label }: { desktop: string; mobile: string; label: string }) {
  const player = useRef<HTMLVideoElement>(null)
  const isMobile = useMobileScreen()
  const src = isMobile === undefined ? undefined : isMobile ? mobile : desktop
  useEffect(() => {
    const video = player.current
    if (!video || !src || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let resume = true
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        if (resume) void video.play().catch(() => {})
      } else if (!video.paused) {
        video.pause()
        resume = true
      } else if (video.currentTime > 0) resume = false
    })
    observer.observe(video)
    return () => observer.disconnect()
  }, [src])

  const poster = tourPoster(src)
  return <div className="tour-video">
    <video ref={player} key={src} src={src} aria-label={"Demonstração de " + label}
      muted playsInline loop controls poster={poster} preload={poster ? "none" : "metadata"} />
  </div>
}

export function ProductTour({copy}:Copy) {
  const [active, setActive] = useState(0)
  const journey = getJourney(copy)
  const slide = journey[active]
  const move = (direction: number) => setActive((index) => (index + direction + journey.length) % journey.length)

  return <section id="produto" aria-labelledby="tour-title" className="tour section">
    <div className="wrap">
      <h2 id="tour-title">Do primeiro atendimento<br className="desktop-break" /> à entrega do veículo.</h2>
      <div className="steps" role="group" aria-label="Etapas da rotina">
        {journey.map(({ id, label, Icon }, index) => <button type="button" key={id} aria-pressed={index === active} onClick={() => setActive(index)}>
          {label} <Icon size={22} aria-hidden="true" />
        </button>)}
      </div>
      <div className="tour-panel">
        <div className="tour-copy">
          <div aria-live="polite" aria-atomic="true"><h3>{copy["tour."+active+".title"]}</h3><p>{copy["tour."+active+".text"]}</p></div>
          <div className="tour-controls">
            <button type="button" aria-label="Etapa anterior" onClick={() => move(-1)}><ArrowLeft size={20} /></button>
            <button type="button" aria-label="Próxima etapa" onClick={() => move(1)}><ArrowRight size={20} /></button>
          </div>
        </div>
        <TourVideo key={slide.id} label={slide.label}
          desktop={copy["tour."+active+".desktop"]} mobile={copy["tour."+active+".mobile"]} />
      </div>
    </div>
  </section>
}

export function Faq({copy}:Copy) {
  const items = getFaqItems(copy)
  if (!items.length) return null
  return <section id="faq" className="section faq" aria-labelledby="faq-title">
    <div className="wrap faq-layout">
      <Image src={copy["faq.image"]} width={1122} height={1402}
        sizes="(max-width: 780px) 90vw, (max-width: 1200px) 38vw, 460px" alt="" />
      <div>
        <span className="faq-label">{copy["faq.label"]}</span>
        <h2 id="faq-title">{copy["faq.heading"]}</h2>
        <p className="faq-intro">{copy["faq.description"]}</p>
        {items.map(({id, question, answer},i) => <details key={id} name="perguntas" open={i===0}>
          <summary>
            <span>{question}</span>
            <span className="faq-chevron" aria-hidden="true"><ChevronDown size={16} /></span>
          </summary>
          <p>{answer}</p>
        </details>)}
      </div>
    </div>
  </section>
}

export function LeadForm({ demo }: { demo: boolean }) {
  const [sent, setSent] = useState(false)
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSent(true)
  }

  return <form className="lead-form" onSubmit={submit}>
    <h2>{demo ? "Solicite uma demonstração" : "Envie uma mensagem"}</h2>
    <p className="preview-note">Prévia do site. Use dados de exemplo. O envio é simulado.</p>
    <div className="form-grid">
      <label>Nome completo<input name="nome" autoComplete="name" required maxLength={100} /></label>
      <label>Nome da oficina<input name="oficina" autoComplete="organization" required maxLength={120} /></label>
      <label>WhatsApp ou telefone<input name="telefone" type="tel" autoComplete="tel" required minLength={8} maxLength={24} /></label>
      {!demo && <label>E-mail<input name="email" type="email" autoComplete="email" required maxLength={150} /></label>}
      <label>Cidade<input name="cidade" autoComplete="address-level2" required maxLength={100} /></label>
      <label>Estado<select name="estado" autoComplete="address-level1" required defaultValue=""><option value="">Selecione</option>{["AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO"].map((uf) => <option key={uf}>{uf}</option>)}</select></label>
      <label>Tipo de oficina<select name="tipo" required defaultValue=""><option value="">Selecione</option>{["Mecânica geral","Auto center","Centro automotivo","Funilaria","Troca de óleo","Oficina especializada","Outro"].map((tipo) => <option key={tipo}>{tipo}</option>)}</select></label>
      <label>Tamanho da equipe (opcional)<input name="equipe" type="number" min={1} max={10000} /></label>
      {demo ? <label>Melhor período (opcional)<select name="periodo"><option value="">Selecione</option><option>Manhã</option><option>Tarde</option></select></label> : <label>Assunto<input name="assunto" required maxLength={120} /></label>}
    </div>
    <label>{demo ? "Qual processo você mais precisa organizar?" : "Mensagem"}<textarea name="mensagem" rows={4} required maxLength={2000} /></label>
    <label className="consent"><input name="consentimento" type="checkbox" required /> Estou ciente de que este formulário é uma simulação e não envia meus dados.</label>
    {sent ? <div className="form-success" role="status"><CheckCircle2 size={21} /> Simulação concluída. Nenhum dado foi enviado.</div> : <button className="button primary" type="submit">{demo ? "Quero conhecer o sistema" : "Enviar mensagem"} <ArrowUpRight size={18} /></button>}
  </form>
}
