import Link from "next/link"

export default function NotFound() {
  return <div className="wrap section"><h1>Página não encontrada</h1><p>Confira o endereço ou volte à página inicial.</p><Link className="button primary" href="/">Voltar ao início</Link></div>
}
