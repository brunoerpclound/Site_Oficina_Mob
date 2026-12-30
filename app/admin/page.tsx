import {session,snapshot} from "../store"
import {login} from "./actions"
import Dashboard from "./dashboard"
import "./admin.css"
export const metadata={title:"Administração",robots:{index:false,follow:false}}
export default async function Admin({searchParams}:{searchParams:Promise<{erro?:string}>}){
  if(await session()) return <Dashboard {...snapshot()}/>
  const {erro}=await searchParams
  return <main className="cms signin"><form action={login}>
    <img src="/marca/oficina-mob.png" width="175" alt="Oficina Mob"/>
    <h1>Área administrativa</h1>
    <label>Senha<input name="password" autoComplete="current-password" type="password" required /></label>
    {erro && <p role="alert">{erro==="espera"?"Aguarde um minuto e tente novamente.":"Senha incorreta."}</p>}
    <button className="apply">Entrar</button>
    <a href="/">Voltar ao site</a>
  </form></main>
}
