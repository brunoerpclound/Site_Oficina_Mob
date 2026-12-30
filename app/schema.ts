import { aboutItemsKey, aboutPhotoKeys, aboutVideoKey } from "./about"
import { steps } from "./journey"
import { palette } from "./palette"
import { demoDevices, demoStepsKey, demoVideoSettings, demoVideoTitleKey } from "./demonstration"
import { pageBackgroundParallaxKey, pageBackgroundKey } from "./page-background"
import sections from "./sections.json"
import {pages,links,features,topics,about,planCriteria,slides} from "./content"

type Group = Record<string,Record<string,string[]>>
export const groups:Record<string,Group> = sections
export const names:Record<string,string> = {inicio:"Início"}
groups.planos={
  "Cabeçalho":{"planos.title":["Título","Planos que cabem no seu bolso"],"planos.description":["Subtítulo","Comece pequeno e cresça conforme sua oficina evoluir."]},
  "Apresentação":{"planos.order":["Ordem","0,1,2,3"],"planos.focus":["Plano em destaque","2"],"planos.badge":["Selo","Mais Vendido"]}
}
for(const slug of links){
  const page=pages[slug]
  const { Cabeçalho: header, ...body } = groups[slug] ?? {}
  names[slug]=page.label
  groups[slug]={
    "Cabeçalho":{
      [slug+".title"]:["Título",page.title],
      [slug+".description"]:["Descrição",page.description],
      ...header,
      ...(slug === "funcionalidades" ? {} : {[pageBackgroundKey(slug)]: ["Imagem de fundo", "", "pageBackground"]}),
    },
    ...body,
  }
}
groups.demonstracao = {
  "Cabeçalho": groups.demonstracao["Cabeçalho"],
  "Vídeo da demonstração": {
    [demoVideoTitleKey]: ["Título para leitores de tela", "Jornada completa do atendimento no Oficina Mob", "demoVideoTitle"],
  },
  Roteiro: {
    ...groups.demonstracao.Roteiro,
    [demoStepsKey]: ["Etapas do roteiro", "", "demoSteps"],
  },
}
for (const device of demoDevices) {
  const { label, playlistKey } = demoVideoSettings[device]
  groups.demonstracao["Vídeo da demonstração"][playlistKey] = [label, "", "demoPlaylist", device]
}
for(const [slug,items] of Object.entries({funcionalidades:features,blog:topics})){
  items.forEach(([title,text],i)=>{
    groups[slug][title]={[slug+"."+i+".title"]:["Título",title],[slug+"."+i+".text"]:["Descrição",text]}
  })
}
groups["quem-somos"]["Cabeçalho"][aboutVideoKey] = ["Vídeo de fundo", "", "backgroundVideo"]
groups["quem-somos"]["Apresentação"] = Object.fromEntries(aboutPhotoKeys.flatMap((key, index) => [
  [key, ["Foto " + (index + 1), "", "aboutPhoto"]],
  [key + ".alt", ["Texto alternativo da foto " + (index + 1), ""]],
]))
groups["quem-somos"]["Tópicos"] = { [aboutItemsKey]: ["Tópicos", "", "aboutItems"] }
const planNames = ["Básico","Pro","Avançado","Personalizado"]
planNames.forEach((n,i)=>{groups.planos[n]={["planos.action"+i]:["Botão",i===3?"Montar meu plano":"Assinar plano"],["planos.icon"+i]:["Ícone",String(i)]}})
groups.inicio["Demonstração do produto"]={}
groups.inicio["Perguntas frequentes"]={
  "faq.image":["Imagem da seção","/produto/perguntas-frequentes.png","portraitImage"],
  "faq.label":["Rótulo","Perguntas frequentes"],
  "faq.heading":["Título","Como podemos ajudar?"],
  "faq.description":["Introdução","Tire suas dúvidas sobre orçamentos, ordens de serviço, acesso pelo celular e planos do Oficina Mob."],
  "faq.items":["Perguntas e respostas","","faqItems"],
}
slides.forEach((s,i)=>{
  const group=groups.inicio["Demonstração do produto"]
  group["tour."+i+".label"]=["Etapa "+(i+1)+" · Título da barra",s.label,"stepLabel"]
  group["tour."+i+".icon"]=["Ícone da etapa "+(i+1),steps[s.video].icon,"stepIcon"]
  group["tour."+i+".title"]=["Título da demonstração",s.title]
  group["tour."+i+".text"]=["Descrição",s.text]
  for(const device of ["desktop","mobile"]) {
    const key="tour."+i+"."+device
    group[key]=[device==="desktop"?"Desktop":"Mobile","/produto/jornada/"+device+"/"+s.video+".mp4","video",s.label]
  }
})
for (const [slug,label] of Object.entries(names)){
  const page=pages[slug as keyof typeof pages]
  groups["seo-"+slug]={
    "Resultados de busca":{
      [slug+".meta"]:["Título SEO",page?label+" | Oficina Mob":"Oficina Mob | Gestão para oficinas mecânicas e auto centers"],
      [slug+".desc"]:["Meta description",page?.description || "Organize clientes, veículos, orçamentos, ordens de serviço, agenda, estoque e financeiro operacional da sua oficina."]
    },
    "Open Graph":{
      [slug+".ogTitle"]:["Título social",""],[slug+".ogDesc"]:["Descrição social",""],[slug+".ogImage"]:["Imagem social • URL HTTPS",""]
    }
  }
}
groups.geo={"Área atendida":{region:["Região • código ISO","BR"],place:["Localidade","Brasil"],audience:["Público","Oficinas mecânicas e centros automotivos"],service:["Descrição da plataforma","Sistema de gestão para oficinas mecânicas."]}}
groups.scripts={"Google e integrações externas":{gtm:["Google Tag Manager",""],ga:["Google Analytics",""],head:["Scripts no cabeçalho",""],body:["Scripts no fim da página",""]}}
export const defaults:Record<string,string>={photo:"/produto/hero.webp",icon:"/icon.png",logo:"/marca/oficina-mob.png",logoBackground:"true",logoSize:"small",menuOrder:"funcionalidades,planos,blog,quem-somos,contato",buttonOrder:"demo,extra",demoStyle:"bright",extraStyle:"outline",extraEnabled:"false",extraText:"",extraUrl:""}
export const contentVideoKeys = new Set(Object.entries(groups.inicio["Demonstração do produto"])
  .filter(([,field])=>field[2]==="video").map(([key])=>key))
export const pageBackgroundKeys = links.flatMap(slug => Object.entries(groups[slug]["Cabeçalho"])
  .filter(([,field])=>field[2]==="pageBackground").map(([key])=>key))
contentVideoKeys.add("heroSystemVideo")
contentVideoKeys.add(aboutVideoKey)
Object.assign(defaults, {
  heroSystemAction: "link", heroSystemUrl: "#produto", heroSystemTab: "same",
  heroSystemVideo: "", heroSystemAutoplay: "true", heroSystemSound: "true", heroSystemLoop: "false",
})
for (const key of contentVideoKeys) defaults["filename."+key]=""
for (const { autoplayKey, autoplaySoundKey } of Object.values(demoVideoSettings)) {
  defaults[autoplayKey] = "false"
  defaults[autoplaySoundKey] = "false"
}
defaults.heroVideo=""
defaults.heroVideos=""
defaults.heroPhotoName=""
defaults.heroAutoplay="false"
defaults.heroLoop="false"
defaults.heroVideoParallax="false"
groups.inicio = {
  "Cabeçalho": {
    [pageBackgroundParallaxKey("inicio")]: ["Efeito parallax na rolagem", "false", "parallaxSwitch"],
  },
  ...groups.inicio,
}
for (const slug of links) {
  if (slug !== "funcionalidades") defaults[pageBackgroundParallaxKey(slug)] = "false"
}
for(const group of Object.values(groups)) for(const section of Object.values(group)) for(const [key,field] of Object.entries(section)) defaults[key]=field[1]
about.forEach(([title, text], index) => {
  defaults["quem-somos." + index + ".title"] = title
  defaults["quem-somos." + index + ".text"] = text
})
defaults[pageBackgroundParallaxKey("quem-somos")] = "true"
defaults["quem-somos.meta"] = "Quem somos | Oficina Mob, sistema de gestão para oficinas"
defaults["quem-somos.desc"] = "Conheça a missão e os princípios da Oficina Mob e veja como a plataforma ajuda oficinas e centros automotivos a organizar serviços e acompanhar cada veículo."
defaults.menuButtonSize="large"
for(const key of ["lead0","lead1","lead2"])defaults[key]="Novo"
defaults["planos.desc"]=defaults["planos.description"]
for(const key of ["funcionalidades","planos","blog","quem-somos","contato","demo"]) defaults["menuVisible."+key]="true"
for(const key of ["funcionalidades","planos","blog","quem-somos","contato"]) defaults["footerVisible."+key]="true"

for (const { key, initial } of palette) defaults[key] = initial
