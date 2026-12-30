import Link from "next/link"
import { ArrowLeft, ChartNoAxesColumnIncreasing, ClipboardList, ExternalLink, LogOut, Newspaper, Tags, UsersRound } from "lucide-react"
import type { ReactNode } from "react"
import { content } from "../../store"
import { logout } from "../actions"
import "../admin.css"
import "./blog-admin.css"

export const blogAdminMetadata = { title: "Blog · Administração", robots: { index: false, follow: false } }

export function BlogAdmin({ children, section = "materias" }: { children: ReactNode; section?: string }) {
  const copy = content()
  return (
    <div className="cms blog-admin">
      <aside>
        <div className="brand">
          <img src={copy.logo} className={copy.logoBackground === "false" ? "no-background" : ""} alt="Oficina Mob" />
        </div>
        <nav aria-label="Administração do blog">
          <Link href="/admin"><ArrowLeft size={18} aria-hidden="true" /> Painel</Link>
          <Link href="/admin/blog" prefetch={false} aria-current={section === "materias" ? "page" : undefined}><Newspaper size={18} aria-hidden="true" /> Matérias</Link>
          <Link href="/admin/blog/pautas" aria-current={section === "pautas" ? "page" : undefined}><ClipboardList size={18} aria-hidden="true" /> Banco de pautas</Link>
          <Link href="/admin/blog/autores" aria-current={section === "autores" ? "page" : undefined}><UsersRound size={18} aria-hidden="true" /> Autores</Link>
          <Link href="/admin/blog/classificacao" aria-current={section === "classificacao" ? "page" : undefined}><Tags size={18} aria-hidden="true" /> Categorias e tags</Link>
          <Link href="/admin/blog/estatisticas" prefetch={false} aria-current={section === "estatisticas" ? "page" : undefined}><ChartNoAxesColumnIncreasing size={18} aria-hidden="true" /> Estatísticas</Link>
        </nav>
        <form action={logout}><button><LogOut size={18} aria-hidden="true" /> Sair</button></form>
      </aside>
      <div className="workspace">
        <header>
          <span>Oficina Mob / <b>Blog</b></span>
          <Link href="/blog" target="_blank" rel="noopener noreferrer">Ver blog <ExternalLink size={15} aria-hidden="true" /></Link>
        </header>
        <main>{children}</main>
      </div>
    </div>
  )
}
