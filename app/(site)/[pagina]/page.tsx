import Plans from "../../plans"
import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowUpRight, ChevronRight } from "lucide-react"
import { planCriteria, features, links, pages, type Slug } from "../../content"
import { demoVideoSettings, demoVideoTitleKey, getDemoPlaylist, getDemoSteps } from "../../demonstration"
import { pageBackgroundParallaxKey, pageBackgroundKey, pageBackgroundStyle } from "../../page-background"
import { aboutVideoKey } from "../../about"
import AboutBackground from "../../about-background"
import AboutPresentation from "../../about-presentation"
import { AboutStructuredData } from "../../site-structured-data"
import PageBackgroundParallax from "../../page-background-parallax"
import { DemonstrationSteps, DemonstrationVideo, LeadForm } from "../../ui"

type Props = { params: Promise<{ pagina: string }> }

export function generateStaticParams() {
  return links.filter((pagina) => pagina !== "blog").map((pagina) => ({ pagina }))
}

function getSlug(pagina: string) {
  const slug = links.find((link) => link === pagina)
  if (!slug || slug === "blog") notFound()
  return slug
}

import {content} from "../../store"
import {seo} from "../../seo"
export async function generateMetadata({params}:Props){const slug=getSlug((await params).pagina);return slug==="planos"?{...seo(slug),robots:{index:false,follow:false}}:seo(slug)}
function DetailList({ items, slug }: { slug:string; items: readonly (readonly [string, string])[] }) {
  return <ul className="detail-list">{items.map(([title, detail], index) => <li id={`recurso-${index + 1}`} key={title}><h2>{content()[slug+"."+index+".title"]}</h2><p>{content()[slug+"."+index+".text"]}</p></li>)}</ul>
}

function CallToDemo() {
  return <Link className="button primary" href="/demonstracao">Agendar demonstração <ArrowUpRight size={18} /></Link>
}

function PageContent({ slug }: { slug: Slug }) {
  const d=content()
  switch (slug) {
    case "funcionalidades":
      return <><DetailList slug={slug} items={features} /><div className="page-action"><CallToDemo /></div></>
    case "demonstracao": {
      const steps = getDemoSteps(d).filter(({ text }) => text.trim())
      return <div className="form-layout demo-layout">
        <aside>
          <DemonstrationVideo
            playlists={{ desktop: getDemoPlaylist(d, "desktop"), mobile: getDemoPlaylist(d, "mobile") }}
            autoplay={{ desktop: d[demoVideoSettings.desktop.autoplayKey] === "true", mobile: d[demoVideoSettings.mobile.autoplayKey] === "true" }}
            autoplaySound={{ desktop: d[demoVideoSettings.desktop.autoplaySoundKey] === "true", mobile: d[demoVideoSettings.mobile.autoplaySoundKey] === "true" }}
            label={d[demoVideoTitleKey]}
          />
          {steps.length > 0 && <>
            <h2>{d["demonstracao.Roteiro.0"]}</h2>
            <DemonstrationSteps steps={steps} />
          </>}
        </aside>
        <LeadForm demo />
      </div>
    }
    case "contato":
      return <div className="form-layout contact-layout">
        <aside>
          <Image src={d["contato.image"]} className="contact-image" width={1122} height={1402}
            sizes="(max-width: 780px) 90vw, (max-width: 1333px) 35vw, 462px" alt="" />
          <h2>{d["contato.Atendimento.0"]}</h2>
          <p>{d["contato.Atendimento.1"]}</p>
          <CallToDemo />
        </aside>
        <LeadForm demo={false} />
      </div>
    case "quem-somos":
      return <AboutPresentation copy={d} />
  }
}

export default async function InternalPage({ params }: Props) {
  const slug = getSlug((await params).pagina)
  const copy = content()
  if(slug==="planos")return <Plans d={Object.fromEntries(Object.entries(copy).filter(([k])=>k.startsWith("planos.")))}/>
  const page = pages[slug]
  const background = copy[pageBackgroundKey(slug)]
  const video = slug === "quem-somos" ? copy[aboutVideoKey] : ""
  const parallax = Boolean(background || video) && copy[pageBackgroundParallaxKey(slug)] === "true"
  return <>
    {slug === "quem-somos" && <AboutStructuredData copy={copy} />}
    <section className={`page-heading${background || video ? " page-heading-with-image" : ""}${parallax || video ? " page-heading-with-parallax" : ""}`}
      style={parallax || video ? undefined : pageBackgroundStyle(background)}>
      {video ? <AboutBackground photo={background} video={video} parallax={parallax} />
        : parallax && <PageBackgroundParallax src={background} />}
      <div className="wrap">
        <nav className="breadcrumbs" aria-label="Localização"><Link href="/">Início</Link><ChevronRight size={15} /><span aria-current="page">{page.label}</span></nav>
        <h1>{copy[slug+".title"]}</h1><p>{copy[slug+".description"]}</p>
      </div>
    </section>
    <div className={`wrap section page-body${slug === "demonstracao" ? " demo-page" : ""}`}><PageContent slug={slug} /></div>
  </>
}
