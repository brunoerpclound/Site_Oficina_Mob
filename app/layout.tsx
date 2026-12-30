import type { Metadata } from "next"
import "@fontsource-variable/manrope"
import "@fontsource/anton/latin-400.css"
import "./globals.css"

const origin = process.env.SITE_URL
export const metadata: Metadata = {
  title: { default: "Oficina Mob | Gestão para oficinas mecânicas e auto centers", template: "%s | Oficina Mob" },
  description: "Organize clientes, veículos, orçamentos, ordens de serviço, agenda, estoque e financeiro operacional da sua oficina.",
  ...(origin ? { metadataBase: new URL(origin) } : { robots: { index: false, follow: false } }),
  openGraph: { siteName: "Oficina Mob", locale: "pt_BR", type: "website" },
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR"><body>
    {children}
  </body></html>
}
