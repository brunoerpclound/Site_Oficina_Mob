"use client"
import Editor from "./editor"
import ImageField from "./image-field"
import AboutEditor from "./about-editor"
import { aboutPhotoKeys, getAboutItems } from "../about"
import FaqEditor from "./faq-editor"
import DemoStepsEditor from "./demo-steps-editor"
import DemoPlaylistEditor, { type DraftDemoVideo } from "./demo-playlist-editor"
import Switch from "./switch"
import { getFaqItems } from "../faq"
import { demoDevices, demoVideoSettings, getDemoPlaylist, getDemoSteps, type DemoDevice, type DemoVideo } from "../demonstration"
import {useState,useEffect,useRef} from "react"
import {LayoutDashboard,Files,ImageIcon,Inbox,Search,Globe,ChartNoAxesCombined,Settings,LogOut,ExternalLink,Save,ChevronDown,ChevronUp,MousePointerClick,Eye,Send,Menu,Newspaper} from "lucide-react"
import {iconGroups} from "../journey"
import {names as tiers, quote, money, empty} from "../pricing"
import { systemButtonUrl } from "../hero-system"
import {contentVideoKeys,defaults,groups,names} from "../schema"
import {pageBackgroundParallaxKey} from "../page-background"
import {getHeroVideos,heroMediaName,tourPoster,videoLimit,isVideoFile,type VideoFile} from "../hero-media"
import {HeroVideoPlayer} from "../hero-video-player"
import { palette, normalizeHex } from "../palette"
import {save,logout,uploadVideo,uploadAboutPhoto} from "./actions"

const menu=["Visão geral","Conteúdo","Hero","Leads","SEO","GEO","Performance","Configurações"]
const icons=[LayoutDashboard,Files,ImageIcon,Inbox,Search,Globe,ChartNoAxesCombined,Settings]
const periods=["Hoje","Ontem","Últimos 3 dias","Últimos 7 dias","Últimos 14 dias","Últimos 30 dias"]
const leads=[
 ["Marina Costa","Oficina Horizonte","Demonstração","Hoje","Quero acompanhar os orçamentos da equipe."],
 ["Rafael Silva","Box Central","Contato","Ontem","Como funciona a agenda?"],
 ["Ana Lima","Auto Center Norte","Demonstração","Há 3 dias","Gostaria de conhecer o controle de estoque."]
]
type Data=Record<string,string>
type VideoDraftItem={id:number;media:File|VideoFile}
function Metrics({overview,go}:{overview:boolean;go:(n:number)=>void}){
 const [period,setPeriod]=useState(3)
 const days=Array.from({length:[1,1,3,7,14,30][period]},(_,i)=>i+(period===1?1:0)).reverse()
 const values=days.map(i=>[124+(i*47+89)%156,29+(i*13+4)%43,3+(i*5+2)%12])
 return <>
  <div className="row"><span className="badge">Dados simulados</span><select aria-label="Período" value={period} onChange={e=>setPeriod(+e.target.value)}>{periods.map((p,i)=><option value={i} key={p}>{p}</option>)}</select></div>
  <div className="metrics">{[Eye,MousePointerClick,Send].map((Icon,i)=><article key={i}><Icon/><span>{["Acessos","Cliques","Formulários recebidos"][i]}</span><strong>{values.reduce((sum,v)=>sum+v[i],0).toLocaleString("pt-BR")}</strong></article>)}</div>
  <article><h2>Acessos por dia</h2><div className="bars">{days.map((day,i)=>{
    const date=new Date()
    date.setDate(date.getDate()-day)
    const label=date.toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit"})
    return <div key={day} title={label+" · "+values[i][0]+" acessos"}><b style={{height:values[i][0]/3+"%"}}/>{days.length<=7||i%5===0?<small>{label}</small>:null}</div>
  })}</div></article>
  {overview&&<article><h2>Acesso rápido</h2><div className="tabs">{[1,2,3,4].map(i=><button key={i} onClick={()=>go(i)}>{menu[i]}</button>)}</div></article>}
 </>
}

function Leads({data,change}:{data:Data;change:(k:string,v:string)=>void}){
 const [filter,set]=useState("")
 const [q,search]=useState("")
 const rows=leads.map((lead,i)=>({lead,i})).filter(({lead})=>lead[2].includes(filter)&&lead.join(" ").toLowerCase().includes(q.toLowerCase()))
 return <>
  <p className="badge">Registros simulados · avisos por e-mail e WhatsApp pendentes de integração</p>
  <div className="row"><input placeholder="Buscar nome ou oficina" aria-label="Buscar leads" value={q} onChange={e=>search(e.target.value)}/><select aria-label="Origem" onChange={e=>set(e.target.value)}><option value="">Todas as origens</option><option>Contato</option><option>Demonstração</option></select></div>
  {rows.map(({lead:[name,shop,source,date,msg],i})=><details key={name}><summary><Inbox size={18}/>{name} · {shop}<small>{data["lead"+i]||"Novo"}</small><ChevronDown size={16}/></summary>
  <section><p>{source} · {date}</p><p>{msg}</p><label>Atendimento<select value={data["lead"+i]} onChange={e=>change("lead"+i,e.target.value)}><option>Novo</option><option>Em atendimento</option><option>Concluído</option></select></label></section></details>)}
  {!rows.length&&<article>Nenhum contato encontrado.</article>}
 </>
}

export default function Dashboard({data,revision}:{data:Data;revision:number}){
 const [tab,go]=useState(0),[slug,page]=useState("inicio"),[config,select]=useState(0)
 const [changes,set]=useState<Data>({}),[files,upload]=useState<Record<string,File>>({})
 const [message,notify]=useState(""),[busy,pending]=useState(false),[open,toggle]=useState(false)
 const [version,advance]=useState(revision)
 const [saved,commit]=useState(data)
 const [videoDraft,setVideoDraft]=useState<VideoDraftItem[]>()
 const [demoDraft,setDemoDraft]=useState<Partial<Record<DemoDevice,DraftDemoVideo[]>>>({})
 const videoId=useRef(0)
 const [previewUrls,setPreviewUrls]=useState(new Map<File,string>())
 const addVideoInput=useRef<HTMLInputElement>(null)
 const d={...saved,...changes}
 const demoSteps=getDemoSteps(d)
 const heroPhoto=files.photo
 const videos=videoDraft ?? getHeroVideos(d).map((media,i)=>({id:-(i+1),media}))
 const sources=videos.map(({media})=>media instanceof File ? previewUrls.get(media) : media.src)
 const autoplay=d.heroAutoplay==="true"
 const loop=d.heroLoop==="true"
 const invalidColor = palette.some(({key}) => !normalizeHex(d[key]))
 const dirty=!!(Object.keys(changes).length||Object.keys(files).length||videoDraft||Object.keys(demoDraft).length)
 useEffect(()=>{
   const urls=new Map<File,string>()
   const localFiles=[...(videoDraft ?? []).map(item=>item.media),...Object.values(files)]
   for(const file of localFiles){
     if(file instanceof File && !urls.has(file))urls.set(file,URL.createObjectURL(file))
   }
   setPreviewUrls(urls)
   return ()=>urls.forEach(url=>URL.revokeObjectURL(url))
 },[videoDraft,files])
 useEffect(()=>{
   if(!dirty)return
   function warn(e:BeforeUnloadEvent){e.preventDefault();e.returnValue=true}
   window.addEventListener("beforeunload",warn)
   return ()=>window.removeEventListener("beforeunload",warn)
 },[dirty])
 function change(k:string,v:string){notify("");set(old=>({...old,[k]:v}))}
 function discardFile(key:string){
   notify("")
   upload(old=>{const next={...old};delete next[key];return next})
 }
 function changeVideoSource(key:string,src:string){
   notify("")
   set(old=>({...old,[key]:src,["filename."+key]:""}))
 }
 function validVideos(selected:File[]){
   if(!selected.length)return false
   if(selected.some(file=>!file.size||!isVideoFile(file))){notify("Escolha arquivos MP4 que não estejam vazios.");return false}
   if(selected.some(file=>file.size>videoLimit)){notify("Cada vídeo MP4 deve ter até 50 MB.");return false}
   notify("")
   return true
 }
 function addVideos(selected:File[], replaceFirst=false){
   if(!validVideos(selected))return
   upload(({photo,...otherFiles})=>otherFiles)
   const additions=selected.map(media=>({id:++videoId.current,media}))
   setVideoDraft(replaceFirst ? [...additions,...videos.slice(1)] : [...videos,...additions])
   notify("")
 }
 function moveVideo(from:number,to:number){
   const reordered=[...videos]
   const [video]=reordered.splice(from,1)
   reordered.splice(to,0,video)
   setVideoDraft(reordered)
   notify("")
 }
 const systemLinkInvalid=d.heroSystemAction==="link" && !systemButtonUrl(d.heroSystemUrl)
 const systemVideoMissing=d.heroSystemAction==="video" && !files.heroSystemVideo && !d.heroSystemVideo
 async function publish(){
   if(systemLinkInvalid){notify("Confira a URL de destino do botão do sistema.");return}
   if(systemVideoMissing){notify("Envie um vídeo MP4 para o botão do sistema.");return}
   pending(true)
   const form=new FormData()
   const updates={...changes}
   const total=Object.keys(files).filter(key=>contentVideoKeys.has(key) && (key!=="heroSystemVideo" || d.heroSystemAction==="video")).length +
     (videoDraft?.filter(({media})=>media instanceof File).length ?? 0) +
     Object.values(demoDraft).flat().filter(({media})=>media instanceof File).length
   let uploaded=0
   async function sendVideo(file:File){
     notify(`Enviando vídeo ${++uploaded} de ${total}…`)
     const videoForm=new FormData()
     videoForm.set("video",file)
     const result=await uploadVideo(videoForm)
     if(typeof result==="string"){notify(`${file.name} · ${result}`);return}
     return result
   }
   try{
     for(const [key,file] of Object.entries(files)){
       if(key==="heroSystemVideo" && d.heroSystemAction!=="video")continue
       if (aboutPhotoKeys.some(photoKey => photoKey === key)) {
         notify("Enviando " + file.name + "…")
         const photoForm = new FormData()
         photoForm.set("photo", file)
         const result = await uploadAboutPhoto(photoForm)
         if (typeof result === "string") { notify(file.name + " · " + result); return }
         updates[key] = result.src
         continue
       }
       if(!contentVideoKeys.has(key)){form.set(key,file);continue}
       const result=await sendVideo(file)
       if(!result)return
       updates[key]=result.src
       updates["filename."+key]=result.name
     }
     const publishedVideos:VideoFile[]=[]
     for(const {media} of videoDraft ?? []){
       const video=media instanceof File ? await sendVideo(media) : media
       if(!video)return
       publishedVideos.push(video)
     }
     for(const device of demoDevices){
       const draft=demoDraft[device]
       if(!draft)continue
       const playlist:DemoVideo[]=[]
       for(const {media,loop} of draft){
         const video=media instanceof File ? await sendVideo(media) : media
         if(!video)return
         playlist.push({...video,loop})
       }
       updates[demoVideoSettings[device].playlistKey]=JSON.stringify(playlist)
     }
     const result=await save(version,updates,form,videoDraft ? publishedVideos : undefined)
     if(typeof result==="string"){notify(result);return}
     commit(result.data);advance(result.revision);set({});upload({});setVideoDraft(undefined);setDemoDraft({});notify("Alterações salvas.")
   }catch{notify("Falha ao salvar. Confira a sessão e o tamanho dos arquivos.")}
   finally{pending(false)}
 }
 const group=[null,slug,"hero",null,"seo-"+slug,"geo",null,config===2?"scripts":null][tab]
 const route=[1,4].includes(tab)&&slug!=="inicio"?"/"+slug:"/"
 return <div className="cms">
  <aside className={open?"expanded":""}>
    <div className="brand"><img src={d.logo} className={d.logoBackground === "false" ? "no-background" : ""} alt="Oficina Mob"/><button aria-label="Menu administrativo" onClick={()=>toggle(!open)}><Menu/></button></div>
    <nav>{menu.map((name,i)=>{
      const Icon=icons[i]
      return <button key={name} aria-current={tab===i?"page":undefined} onClick={()=>{go(i);toggle(false);notify("")}}><Icon size={18}/>{name}</button>
    })}<a className="cms-nav-link" href="/admin/blog"><Newspaper size={18} aria-hidden="true" />Blog</a></nav>
    <form action={logout}><button><LogOut size={18}/>Sair</button></form>
  </aside>
  <div className="workspace">
    <header><span>Oficina Mob / <b>{menu[tab]}</b></span><a href={route} target="_blank" rel="noreferrer">Ver site <ExternalLink size={15}/></a>
      <button hidden={group==="funcionalidades"} className="apply" disabled={!dirty||busy||invalidColor} onClick={publish}><Save size={16}/>{busy?"Salvando…":"Salvar"}</button></header>
    <main><div role="status">{invalidColor ? "Corrija a cor inválida em Configurações → Design." : message || (dirty?"Há alterações pendentes.":"")}</div>
      <h1>{menu[tab]}</h1>
      <fieldset disabled={busy}>
      {tab===0||tab===6?<Metrics overview={tab===0} go={go}/>:null}
      {tab===3&&<Leads data={d} change={change}/>}
      {[1,4].includes(tab)&&<div className="tabs">{Object.entries(names).map(([id,name])=><button key={id} aria-pressed={slug===id} onClick={()=>page(id)}>{name}</button>)}</div>}
      {tab===1&&slug==="inicio"&&<button className="shortcut" onClick={()=>go(2)}><ImageIcon size={18}/>Editar a abertura no Hero</button>}
      {tab===1&&slug==="blog"&&<a className="shortcut cms-nav-link" href="/admin/blog"><Newspaper size={18} aria-hidden="true" />Gerenciar matérias</a>}
      {tab===7&&<div className="tabs">{["Logo e favicon","Design","Scripts personalizados","Menu principal"].map((name,i)=><button key={name} aria-pressed={config===i} onClick={()=>select(i)}>{name}</button>)}</div>}
      {tab===7&&config===0&&<article><div className="menu-item"><span>Usar background</span><Switch label="Usar background" checked={d.logoBackground==="true"} onChange={value=>change("logoBackground",String(value))}/></div><label>Tamanho do logo no cabeçalho<select value={d.logoSize} onChange={e=>change("logoSize",e.target.value)}><option value="small">Pequeno</option><option value="medium">Médio (+50%)</option><option value="large">Grande (+100%)</option></select></label></article>}
      {tab===7&&config===3&&<article className="menu-settings">
        <h2>Ordem dos links</h2>
        <div className="menu-column-headings" aria-hidden="true"><span>Menu principal</span><span>Rodapé</span></div>
        {d.menuOrder.split(",").map((id,i,items)=><div className="menu-item" key={id}>
          <span>{names[id]}</span><div className="menu-controls">
            <button type="button" aria-label={"Subir "+names[id]} disabled={i===0} onClick={()=>{const next=[...items]; [next[i-1],next[i]]=[next[i],next[i-1]]; change("menuOrder",next.join(","))}}><ChevronUp size={19}/></button>
            <button type="button" aria-label={"Descer "+names[id]} disabled={i===items.length-1} onClick={()=>{const next=[...items]; [next[i+1],next[i]]=[next[i],next[i+1]]; change("menuOrder",next.join(","))}}><ChevronDown size={19}/></button>
            <div className="menu-visibility"><Switch label={"Exibir "+names[id]+" no menu principal"} checked={d["menuVisible."+id]!=="false"} onChange={value=>change("menuVisible."+id,String(value))}/></div>
            <div className="menu-visibility"><Switch label={"Exibir "+names[id]+" no rodapé"} checked={d["footerVisible."+id]!=="false"} onChange={value=>change("footerVisible."+id,String(value))}/></div>
          </div>
        </div>)}
        <h2>Botões</h2>
        <label>Tamanho dos botões do menu<select value={d.menuButtonSize} onChange={e=>change("menuButtonSize",e.target.value)}><option value="large">Grande (atual)</option><option value="medium">Médio (-25%)</option><option value="small">Pequeno (-50%)</option></select></label>
        <label>Ordem<select value={d.buttonOrder} onChange={e=>change("buttonOrder",e.target.value)}><option value="demo,extra">Agendar demonstração primeiro</option><option value="extra,demo">Segundo botão primeiro</option></select></label>
        <div className="menu-item"><span>Agendar demonstração</span><Switch label="Exibir Agendar demonstração" checked={d["menuVisible.demo"]!=="false"} onChange={value=>change("menuVisible.demo",String(value))}/></div>
        <label>Estilo de Agendar demonstração<select value={d.demoStyle} onChange={e=>change("demoStyle",e.target.value)}><option value="bright">Preenchido</option><option value="outline">Contornado</option></select></label>
        <div className="menu-item"><span>Segundo botão</span><Switch label="Exibir segundo botão" checked={d.extraEnabled==="true"} onChange={value=>change("extraEnabled",String(value))}/></div>
        <label>Texto do segundo botão<input value={d.extraText} onChange={e=>change("extraText",e.target.value)}/></label>
        <label>Link externo<input type="url" value={d.extraUrl} onChange={e=>change("extraUrl",e.target.value)} placeholder="https://"/></label>
        <label>Estilo do segundo botão<select value={d.extraStyle} onChange={e=>change("extraStyle",e.target.value)}><option value="bright">Preenchido</option><option value="outline">Contornado</option></select></label>
      </article>}
      {tab===7&&config===1&&<article><h2>Paleta do site</h2>
        <p>Digite seis dígitos hexadecimais ou clique na amostra para escolher uma cor.</p>
        <div className="palette">
          {palette.map(({key,label,initial}) => {
            const hex = normalizeHex(d[key])
            return <div key={key}>
              <label htmlFor={"hex-"+key}>{label}</label>
              <input type="color" aria-label={"Escolher cor de "+label} value={hex || saved[key]}
                onChange={e=>change(key,e.target.value.toUpperCase())}/>
              <input id={"hex-"+key} autoComplete="off" spellCheck={false} placeholder={initial}
                aria-invalid={!hex} value={d[key]} onChange={e=>change(key,e.target.value)}
                onBlur={()=>{if(hex && hex!==d[key]) change(key,hex)}}/>
              {!hex && <small>Exemplo: {initial}</small>}
            </div>
          })}
        </div>
        <button className="shortcut" onClick={()=>palette.forEach(({key,initial})=>change(key,initial))}>Restaurar paleta original</button>
        <h2>Tipografia</h2><p style={{fontFamily:"Anton",fontSize:32}}>ANTON · TÍTULOS</p><p>Manrope · Textos, navegação e formulários</p></article>}
      {tab===2&&<article className="hero-media" key={version}>
        <label htmlFor="hero-media">Mídia de abertura · PNG, JPEG, WebP ou MP4</label>
        {videos.length
          ? sources.every(source=>source!==undefined) && <HeroVideoPlayer key={JSON.stringify([sources,autoplay,loop])} sources={sources} autoplay={autoplay} loop={loop} className="media photo" preview/>
          : <img className="media photo" src={(heroPhoto && previewUrls.get(heroPhoto)) || d.photo} alt="Prévia da imagem de abertura"/>}
        <input id="hero-media" type="file" accept="image/png,image/jpeg,image/webp,video/mp4,.mp4" onChange={event=>{
          const file=event.target.files?.[0]
          event.target.value=""
          if(!file)return
          if(isVideoFile(file)){addVideos([file],true);return}
          notify("")
          upload(old=>({...old,photo:file}))
          setVideoDraft([])
        }}/>
        {!videos.length&&<div className="hero-filename">
          {heroPhoto ? `${heroPhoto.name} · Pendente de salvar` : `${d.heroPhotoName || heroMediaName(d.photo) || "Imagem salva"} · Aplicada`}
        </div>}
        {videos.length>0&&<>
          <ol className="hero-video-list">
            {videos.map(({id,media:video},i)=><li key={id}>
              <span className="hero-filename">
                {video.name || "Vídeo salvo"}{video instanceof File ? " · Pendente de salvar" : ""}
              </span>
              <div className="hero-video-actions">
                <button type="button" aria-label={`Subir vídeo ${i+1}`} disabled={i===0} onClick={()=>moveVideo(i,i-1)}><ChevronUp size={18}/></button>
                <button type="button" aria-label={`Descer vídeo ${i+1}`} disabled={i===videos.length-1} onClick={()=>moveVideo(i,i+1)}><ChevronDown size={18}/></button>
                <button type="button" aria-label={`Remover vídeo ${i+1}`} onClick={()=>{
                  setVideoDraft(videos.filter(item=>item.id!==id))
                  notify("")
                }}>Remover</button>
              </div>
            </li>)}
          </ol>
          <div className="menu-item">
            <span>Reprodução automática</span>
            <Switch label="Reprodução automática" checked={d.heroAutoplay==="true"} onChange={value=>change("heroAutoplay",String(value))}/>
          </div>
          <div className="menu-item">
            <span>Repetir vídeo</span>
            <Switch label="Repetir vídeo" checked={d.heroLoop==="true"} onChange={value=>change("heroLoop",String(value))}/>
          </div>
          <div className="menu-item">
            <span>Efeito parallax na rolagem</span>
            <Switch label="Efeito parallax na rolagem" checked={d.heroVideoParallax==="true"}
              onChange={value=>change("heroVideoParallax",String(value))}/>
          </div>
        </>}
        <input ref={addVideoInput} type="file" accept="video/mp4,.mp4" multiple hidden onChange={event=>{
          const selected=Array.from(event.target.files ?? [])
          event.target.value=""
          addVideos(selected)
        }}/>
        <button type="button" onClick={()=>addVideoInput.current?.click()}>Adicionar vídeos</button>
        <button type="button" onClick={()=>{
          upload(({photo,...otherFiles})=>otherFiles)
          setVideoDraft([])
          notify("")
          set(old=>({...old,photo:defaults.photo,heroPhotoName:defaults.heroPhotoName,heroAutoplay:defaults.heroAutoplay,heroLoop:defaults.heroLoop,heroVideoParallax:defaults.heroVideoParallax}))
        }}>Restaurar original</button>
      </article>}
      {tab===7&&config===0&&<article key={version}>{["logo","icon"].map(key=><label key={key}>{({logo:"Logo",icon:"Favicon"})[key]} · PNG, JPEG ou WebP
       <img className={"media "+key} src={d[key]} alt="Imagem atual"/>
       <input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{
         const file=e.target.files?.[0]
         if(file)upload(old=>({...old,[key]:file}))
       }}/>{files[key]?.name}
       <button onClick={()=>{upload(old=>{const next={...old};delete next[key];return next});change(key,defaults[key])}}>Restaurar original</button>
      </label>)}</article>}
      {group==="scripts"&&<p>Em Google Analytics, informe o ID de medição GA4 (G-…). A tag do blog só é carregada no domínio oficial configurado. Os demais scripts ficam armazenados para revisão.</p>}
      {tab===5&&<p>Esses campos alimentam a localização e os dados estruturados da plataforma nas sete páginas.</p>}
      {group==="planos"&&<article><strong>Prévia local · Dados simulados</strong><p>Integração comercial pendente. Salve para conferir as alterações nos dois temas.</p><a href="/planos" target="_blank">Abrir prévia ↗</a><p>{tiers.slice(0,3).map((name,i)=>name+" "+money(quote(i,false,empty).total)).join(" · ")} por mês</p></article>}
      <div hidden={group!=="funcionalidades"}><Editor/></div>{group&&group!=="funcionalidades"&&Object.entries(groups[group]).filter(([section])=>group!=="blog"||section==="Cabeçalho").map(([section,fields],i)=><details key={group+section} open={i===0&&tab!==1}>
        <summary><Files size={17}/>{section}<small>{group==="demonstracao"&&section==="Roteiro"?demoSteps.length+(demoSteps.length===1?" etapa":" etapas"):section==="Perguntas frequentes"?getFaqItems(d).length+" perguntas":Object.keys(fields).length+" campos"}</small><ChevronDown size={17}/></summary>
        <section className={section==="Demonstração do produto"||section==="Vídeo da demonstração"?"tour-fields":undefined}>
          {Object.entries(fields).map(([key,[label,value,type,stage]])=>{
            if(key==="planos.order")return <div key={key}>Ordem dos cartões{d[key].split(",").map((v,i,a)=><div key={v} style={{display:'flex',gap:12,padding:8}}>{tiers[+v]}{[-1,1].map(n=><button key={n} type="button" disabled={!a[i+n]} onClick={()=>{const order=[...a];order[i]=a[i+n];order[i+n]=v;change(key,order.join(","))}}>{n<0?"↑ Subir":"↓ Descer"}</button>)}</div>)}</div>
            if(key==="planos.focus"||key.startsWith("planos.icon"))return <label key={key}>{label}<select value={d[key]} onChange={e=>change(key,e.target.value)}>{(key==="planos.focus"?tiers:["Escudo","Raio","Coroa","Ajustes","Estrela"]).map((v,i)=><option key={v} value={i}>{v}</option>)}</select></label>
            if(key==="hero.Abertura.7")return <div key={key} className="system-button-settings">
              <label>{label}<input value={d[key]} onChange={e=>change(key,e.target.value)}/></label>
              <label>Ação do botão<select value={d.heroSystemAction} onChange={e=>change("heroSystemAction",e.target.value)}>
                <option value="link">Abrir link</option><option value="video">Exibir vídeo</option>
              </select></label>
              {d.heroSystemAction==="link" ? <div className="system-button-settings" key="link">
                <label>URL de destino<input value={d.heroSystemUrl} placeholder="https://exemplo.com ou #produto"
                  aria-invalid={systemLinkInvalid} aria-describedby={systemLinkInvalid?"hero-system-url-error":undefined}
                  onChange={e=>change("heroSystemUrl",e.target.value)}/></label>
                {systemLinkInvalid && <p id="hero-system-url-error">Informe uma URL HTTP ou HTTPS, um caminho interno ou uma âncora.</p>}
                <label>Abrir em<select value={d.heroSystemTab} onChange={e=>change("heroSystemTab",e.target.value)}>
                  <option value="same">Mesma guia</option><option value="new">Nova guia</option>
                </select></label>
              </div> : <div className="system-button-settings" key="video">
                <label>Vídeo do botão (MP4, até 50 MB)
                  <input type="file" accept="video/mp4,.mp4" aria-describedby="hero-system-video-file"
                    onChange={e=>{
                      const file=e.currentTarget.files?.[0]
                      e.currentTarget.value=""
                      if(file && validVideos([file]))upload(old=>({...old,heroSystemVideo:file}))
                    }}/>
                </label>
                <p id="hero-system-video-file">{files.heroSystemVideo?.name || d["filename.heroSystemVideo"] || "Selecione o vídeo para exibir no modal."}</p>
                <div className="system-button-toggle"><span aria-hidden="true">Iniciar ao abrir o vídeo</span><Switch label="Iniciar ao abrir o vídeo" checked={d.heroSystemAutoplay==="true"}
                  onChange={value=>change("heroSystemAutoplay",String(value))}/></div>
                {d.heroSystemAutoplay==="true" && <div className="system-button-toggle"><span aria-hidden="true">Começar com som</span><Switch label="Começar com som" checked={d.heroSystemSound==="true"}
                  onChange={value=>change("heroSystemSound",String(value))}/></div>}
                <div className="system-button-toggle"><span aria-hidden="true">Repetir vídeo</span><Switch label="Repetir vídeo" checked={d.heroSystemLoop==="true"}
                  onChange={value=>change("heroSystemLoop",String(value))}/></div>
              </div>}
            </div>
            if(type==="stepLabel") return <label key={key}>{label}
              <input maxLength={32} value={d[key]} placeholder={value} onChange={e=>change(key,e.target.value)}/>
            </label>
            if(type==="stepIcon") return <fieldset key={key} className="step-icons">
              <legend>{label} · {d[key]}</legend>
              {Object.entries(iconGroups).map(([category,options])=><div className="icon-category" key={category}>
                <span>{category}</span>
                {Object.entries(options).map(([name,Icon])=><button type="button" key={name} title={name} aria-label={name}
                aria-pressed={d[key]===name} onClick={()=>change(key,name)}><Icon size={21} aria-hidden="true"/></button>)}
              </div>)}
            </fieldset>
            if(type==="aboutItems") return <AboutEditor key={key} items={getAboutItems(d)}
              onChange={items=>change(key,JSON.stringify(items))} />
            if(type==="faqItems") return <FaqEditor key={key} items={getFaqItems(d)} disabled={busy}
              onChange={items=>change(key,JSON.stringify(items))} />
            if(type==="demoSteps") return <DemoStepsEditor key={key} steps={demoSteps}
              onChange={steps=>change(key,JSON.stringify(steps))} />
            if(type==="parallaxSwitch") return <div className="page-background-option" key={key}>
              <span>{label}</span>
              <Switch label={label} checked={d[key]==="true"} onChange={enabled=>change(key,String(enabled))} />
            </div>
            if(type==="portraitImage" || type==="pageBackground" || type==="aboutPhoto"){
              const file=files[key]
              const background=type==="pageBackground"
              const optionalImage=background || type==="aboutPhoto"
              const changed=Object.hasOwn(changes,key)
              const original=d[key]===defaults[key]
              const src=file ? previewUrls.get(file) : d[key]
              const status=file ? file.name+" · Pendente de salvar" : changed
                ? (optionalImage?"Remoção":"Original")+" · Pendente de salvar"
                : original ? (optionalImage?"Sem imagem":"Imagem original") : "Imagem salva"
              return <ImageField key={key} label={label} background={background} src={src} status={status}
                chooseLabel={optionalImage&&!d[key]&&!file?"Escolher imagem":"Substituir imagem"}
                onError={notify} onSelect={next=>{
                  notify("")
                  upload(old=>({...old,[key]:next}))
                }}
                onReset={file || !original || changed ? ()=>{
                  notify("")
                  if(file) discardFile(key)
                  else if(changed) set(old=>{const next={...old};delete next[key];return next})
                  else change(key,defaults[key])
                } : undefined}
                resetLabel={file || changed ? "Desfazer escolha" : optionalImage ? "Remover imagem" : "Restaurar original"}
              >
                {background && <div className="page-background-option">
                  <span>Efeito parallax na rolagem</span>
                  <Switch label="Efeito parallax na rolagem" checked={d[pageBackgroundParallaxKey(group)]==="true"}
                    onChange={enabled=>change(pageBackgroundParallaxKey(group),String(enabled))} />
                </div>}
              </ImageField>
            }
            if(type==="demoVideoTitle") return <label key={key}>{label}
              <input value={d[key]} onChange={e=>change(key,e.target.value)} />
            </label>
            if(type==="demoPlaylist"){
              const device=stage as DemoDevice
              const {autoplayKey,autoplaySoundKey}=demoVideoSettings[device]
              const playlist=demoDraft[device] ?? getDemoPlaylist(saved,device).map(({loop,...media},index)=>({id:`saved-${index}`,media,loop}))
              return <DemoPlaylistEditor key={`${key}-${version}`} device={device} videos={playlist}
                autoplay={d[autoplayKey]==="true"} onAutoplay={enabled=>change(autoplayKey,String(enabled))}
                autoplaySound={d[autoplaySoundKey]==="true"} onAutoplaySound={enabled=>change(autoplaySoundKey,String(enabled))}
                validate={validVideos} onChange={next=>{
                  notify("")
                  setDemoDraft(old=>({...old,[device]:next}))
                }} onUndo={demoDraft[device] ? ()=>{
                  notify("")
                  setDemoDraft(old=>{const next={...old};delete next[device];return next})
                } : undefined} />
            }
            if(type==="video" || type==="backgroundVideo"){
              const file=files[key]
              const current=d[key]
              const name=file?.name || d["filename."+key] || (current ? heroMediaName(current) : "Sem vídeo")
              const original=current===defaults[key]
              const src=file?previewUrls.get(file):current
              const poster=tourPoster(src)
              return <div className="tour-upload" key={key}>
                <label htmlFor={key}>{type==="backgroundVideo" ? label : "Vídeo " + label} <small>{type==="video" && (label==="Desktop"?"16:9 · ":"9:16 · ")}MP4 até 50 MB</small></label>
                {src && <video aria-label={"Prévia · " + label} key={src} src={src} controls playsInline muted poster={poster} preload={poster?"none":"metadata"}/>}
                <div className="tour-filename">{name}{file?" · Pendente de salvar":""}</div>
                <div className="tour-actions">
                  <label className="select-video">Escolher MP4
                    <input id={key} type="file" accept="video/mp4,.mp4" aria-label={type==="backgroundVideo" ? label : `Vídeo ${label} de ${stage}`} onChange={e=>{
                      const next=e.target.files?.[0]
                      e.target.value=""
                      if(next && validVideos([next]))upload(old=>({...old,[key]:next}))
                    }}/>
                  </label>
                  {file && <button type="button" onClick={()=>discardFile(key)}>Desfazer escolha</button>}
                  {!file && !original && <button type="button" onClick={()=>changeVideoSource(key,defaults[key])}>{type==="backgroundVideo" ? "Remover vídeo" : "Restaurar original"}</button>}
                </div>
              </div>
            }
            return <label key={key}>{label}
          {value.length>55||["head","body","segments"].includes(key)||key.endsWith("Desc")||key.endsWith(".desc")?<textarea rows={group==="scripts"?6:3} value={d[key]} onChange={e=>change(key,e.target.value)}/>:<input value={d[key]} onChange={e=>change(key,e.target.value)}/>}
            </label>
          })}
        </section>
      </details>)}
      {tab===4&&<article><h2>Prévia de busca</h2><strong style={{color:"#2855ad",fontSize:20}}>{d[slug+".meta"]}</strong><p>{d[slug+".desc"]}</p></article>}
      </fieldset>
    </main>
  </div>
 </div>
}


