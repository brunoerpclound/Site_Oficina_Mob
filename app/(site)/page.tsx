import Link from "next/link"
import Image from "next/image"
import { ArrowUpRight, CalendarDays, ClipboardList, MessageCircle, Wrench } from "lucide-react"
import { Faq, ProductTour } from "../ui"
import { getJourney } from "../journey"

import {content, publicCopy} from "../store"
import {seo} from "../seo"
import {getHeroVideos} from "../hero-media"
import PageBackgroundParallax from "../page-background-parallax"
import {pageBackgroundParallaxKey} from "../page-background"
import {HeroVideoPlayer} from "../hero-video-player"
import { HeroSystemVideo } from "../hero-system-video"
import { systemButtonUrl } from "../hero-system"
export function generateMetadata(){return seo("inicio")}
export default function Home() {
  const d=content()
  const sources=getHeroVideos(d).map(video=>video.src)
  const parallax = !sources.length && d[pageBackgroundParallaxKey("inicio")] === "true"
  const videoParallax = d.heroVideoParallax === "true"
  const video = <HeroVideoPlayer key={JSON.stringify(sources)} className="hero-video" sources={sources}
    autoplay={d.heroAutoplay === "true"} loop={d.heroLoop === "true"} />
  const photo = <div className="hero-photo" style={{ "--hero-image": `url("${d.photo}")` } as React.CSSProperties}>
    <Image src={d.photo} alt={d.alt} fill priority unoptimized sizes="100vw" />
  </div>
  return <>
    <section className="hero">
      {sources.length
        ? videoParallax ? <PageBackgroundParallax className="hero-video-parallax">{video}</PageBackgroundParallax> : video
        : parallax ? <PageBackgroundParallax>{photo}</PageBackgroundParallax> : photo}
      <div className="wrap hero-copy">
        <h1>{d["hero.Abertura.0"]}<em>{d["hero.Abertura.1"]}</em>{d["hero.Abertura.2"]}<br />{d["hero.Abertura.3"]}</h1>
        <p className="hero-lead">{d["hero.Abertura.4"]}</p>
        <p>{d["hero.Abertura.5"]}</p>
        <div className="actions">
          <Link href="/planos" className="button bright">{d["hero.Abertura.6"]}</Link>
          {d.heroSystemAction==="video" && d.heroSystemVideo
            ? <HeroSystemVideo label={d["hero.Abertura.7"]} src={d.heroSystemVideo}
                autoplay={d.heroSystemAutoplay==="true"} sound={d.heroSystemSound==="true"} loop={d.heroSystemLoop==="true"}/>
            : <a href={systemButtonUrl(d.heroSystemUrl) || "#produto"} className="button outline"
                target={d.heroSystemTab==="new" ? "_blank" : undefined}
                rel={d.heroSystemTab==="new" ? "noopener noreferrer" : undefined}>{d["hero.Abertura.7"]}</a>}
        </div>
      </div>
      {sources.length > 0 && <div className="hero-process-space" aria-hidden="true" />}
    </section>
    <nav className="process" aria-label="Etapas da oficina">
      <div className="wrap">{getJourney(d).map(({ id, label, Icon, resource }) =>
        <Link key={id} href={"/funcionalidades/"+({cadastro:"cadastros",orcamento:"assinatura-digital#envio-do-orcamento",aprovacao:"assinatura-digital","ordem-de-servico":"ordem-de-servico",recebimento:"recebimento"} as Record<string,string>)[id]}>{label} <Icon size={22} aria-hidden="true" /></Link>
      )}</div>
    </nav>
    <section className="benefits section">
      <div className="wrap split">
        <div><h2>{d["inicio.Benefícios.0"]}<em>{d["inicio.Benefícios.1"]}</em></h2><p>{d["inicio.Benefícios.2"]}</p><Link className="text-link" href="/funcionalidades">{d["inicio.Benefícios.3"]}<ArrowUpRight size={19} /></Link></div>
        <ul className="benefit-list">
          <li><CalendarDays /><div><h3>{d["inicio.Benefícios.4"]}</h3><p>{d["inicio.Benefícios.5"]}</p></div></li>
          <li><ClipboardList /><div><h3>{d["inicio.Benefícios.6"]}</h3><p>{d["inicio.Benefícios.7"]}</p></div></li>
          <li><MessageCircle /><div><h3>{d["inicio.Benefícios.8"]}</h3><p>{d["inicio.Benefícios.9"]}</p></div></li>
        </ul>
      </div>
    </section>
    <ProductTour copy={publicCopy("tour.")} />
    <section className="section audiences">
      <div className="wrap split"><h2>{d["inicio.Segmentos.0"]}<em>{d["inicio.Segmentos.1"]}</em></h2><div className="audience-list">{d.segments.split("\n").filter(Boolean).map((name) => <div key={name}><Wrench size={18} />{name}</div>)}</div></div>
    </section>
    <Faq copy={publicCopy("faq.")} />
    <section className="closing"><div className="wrap">
      <h2>{d["inicio.Chamada final.0"]}<br /> <em>{d["inicio.Chamada final.1"]}</em></h2>
      <div className="actions"><Link href="/demonstracao" className="button bright">{d["inicio.Chamada final.2"]}<ArrowUpRight size={18} /></Link><Link href="/planos" className="button outline">{d["inicio.Chamada final.3"]}</Link></div>
    </div></section>
  </>
}

