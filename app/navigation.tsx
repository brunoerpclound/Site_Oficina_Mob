"use client"

import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Menu, X } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { pages } from "./content"

function Logo({src,background}:{src:string;background:string}) {
  return <Image src={src} unoptimized alt="Oficina Mob" width={166} height={43} className={background === "false" ? "logo no-background" : "logo"} />
}

export function Header({data}:{data:Record<string,string>}) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const navRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const nav = navRef.current
    if (!nav) return
    let active = true
    const resize = () => {
      if (!active) return
      const factor = data.menuButtonSize === "small" ? 0.5 : data.menuButtonSize === "medium" ? 0.75 : 1
      nav.querySelectorAll<HTMLElement>(".header-cta").forEach(button => {
        button.style.removeProperty("width")
        button.style.removeProperty("height")
        button.classList.remove("header-cta-sized")
        if (factor === 1) return
        const clone = button.cloneNode(true) as HTMLElement
        clone.style.cssText = "position:fixed;visibility:hidden;inset:auto;display:inline-flex;width:max-content;max-width:none"
        document.body.appendChild(clone)
        const width = clone.getBoundingClientRect().width
        const height = clone.getBoundingClientRect().height
        clone.remove()
        button.style.width = width * factor + "px"
        button.style.height = height * factor + "px"
        button.classList.add("header-cta-sized")
      })
    }
    resize()
    document.fonts.ready.then(resize)
    window.addEventListener("resize", resize)
    return () => { active = false; window.removeEventListener("resize", resize) }
  }, [data.menuButtonSize, data.extraText, data.extraEnabled, data["menuVisible.demo"]])

  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 30)
    update()
    window.addEventListener("scroll", update, { passive: true })
    return () => window.removeEventListener("scroll", update)
  }, [])

  const overlay = pathname === "/" && !scrolled && !open
  const visibleLinks = data.menuOrder.split(",").filter(slug => data["menuVisible."+slug] !== "false") as (keyof typeof pages)[]
  const hasMenu = visibleLinks.length > 0 || data["menuVisible.demo"] !== "false" || data.extraEnabled === "true"
  return <header className={overlay ? "site-header overlay" : "site-header"} onKeyDown={(event) => {
    if (event.key === "Escape" && open) {
      setOpen(false)
      document.getElementById("menu-toggle")?.focus()
    }
  }}>
    <div className={`wrap header-row logo-${data.logoSize}`}>
      <Link href="/" onClick={() => setOpen(false)}><Logo src={data.logo} background={data.logoBackground} /></Link>
      {hasMenu && <button className="menu-toggle" id="menu-toggle" aria-controls="site-nav" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? <X size={22} /> : <Menu size={22} />} <span>{open ? "Fechar" : "Menu"}</span>
      </button>}
      {hasMenu && <nav ref={navRef} className={open ? "header-links open" : "header-links"} id="site-nav" aria-label="Menu principal" data-button-size={data.menuButtonSize}>
        {visibleLinks.map((slug) => (
          <Link key={slug} className={slug === "contato" ? "contact-link" : undefined} href={`/${slug}`} aria-current={pathname === `/${slug}` ? "page" : undefined} onClick={() => setOpen(false)}>{pages[slug].label}</Link>
        ))}
        {data.buttonOrder.split(",").map(id => id === "demo" ? data["menuVisible.demo"] !== "false" && <Link key={id} className={`button header-cta ${data.demoStyle}`} href="/demonstracao" aria-current={pathname === "/demonstracao" ? "page" : undefined} onClick={() => setOpen(false)}><span>Agendar demonstração</span></Link> : data.extraEnabled === "true" && <a key={id} className={`button header-cta ${data.extraStyle}`} href={data.extraUrl} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)}><span>{data.extraText}</span></a>)}
      </nav>}
    </div>
  </header>
}

export function Footer({data}:{data:Record<string,string>}) {
  const footerLinks = data.menuOrder.split(",").filter(slug => data["footerVisible."+slug] !== "false") as (keyof typeof pages)[]
  return <footer className="site-footer">
    <div className="wrap footer-grid">
      <div><Link href="/"><Logo src={data.logo} background={data.logoBackground} /></Link><p>{data.caption}</p></div>
      {footerLinks.length > 0 && <nav aria-label="Links do rodapé">{footerLinks.map((slug) => <Link key={slug} href={`/${slug}`}>{pages[slug].label}</Link>)}</nav>}
    </div>
    <div className="wrap footer-bottom">Oficina Mob <span>Brasil · Português</span></div>
  </footer>
}
