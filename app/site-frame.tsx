import type { ReactNode } from "react"
import { palette } from "./palette"
import { Header, Footer } from "./navigation"
import { SoftwareStructuredData } from "./site-structured-data"
import { content } from "./store"

export default function SiteFrame({ children }: { children: ReactNode }) {
  const copy = content()
  const colors = Object.fromEntries(palette.map(({ key }) => ["--" + key, copy[key]]))
  return (
    <div className="public-site" style={colors as React.CSSProperties}>
      <SoftwareStructuredData copy={copy} />
      <a className="skip" href="#conteudo">Ir para o conteúdo</a>
      <Header data={copy} />
      <main id="conteudo" tabIndex={-1}>{children}</main>
      <Footer data={copy} />
    </div>
  )
}
