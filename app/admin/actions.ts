"use server"

import { cookies, headers } from "next/headers"
import { createHash, randomBytes, timingSafeEqual } from "node:crypto"
import { redirect } from "next/navigation"
import { db, hash, password, session, snapshot } from "../store"
import { icons } from "../journey"
import { contentVideoKeys, defaults, pageBackgroundKeys } from "../schema"
import { palette, normalizeHex } from "../palette"
import { aboutItemsKey, aboutPhotoKeys, aboutVideoKey, parseAboutItems } from "../about"
import { parseFaqItems } from "../faq"
import { demoStepsKey, demoVideoSettings, demoVideoTitleKey, parseDemoPlaylist, parseDemoSteps } from "../demonstration"
import { getHeroVideos, videoLimit, isVideoFile, type VideoFile } from "../hero-media"
import { isMp4Video } from "./mp4"
import { systemButtonUrl } from "../hero-system"
import { encodeCmsImage } from "./cms-image"

const imageSizes: Record<string, number> = {
  photo: 2400, icon: 128, logo: 700, "faq.image": 1600, "contato.image": 1600,
  ...Object.fromEntries(pageBackgroundKeys.map(key => [key, 2400])),
}
const demoPlaylists = new Map<string, string>(Object.values(demoVideoSettings).map(({playlistKey, original}) => [playlistKey, original]))
const autoplayKeys = new Set<string>(["heroAutoplay", "heroLoop", "heroSystemAutoplay", "heroSystemSound", "heroSystemLoop", ...Object.values(demoVideoSettings).flatMap(({autoplayKey, autoplaySoundKey}) => [autoplayKey, autoplaySoundKey])])

export async function login(form:FormData) {
  const now = Date.now()
  const sql = db()
  sql.prepare("DELETE FROM attempts WHERE time<?").run(now-60000)
  if (Number(sql.prepare("SELECT count(*) AS n FROM attempts").get()?.n)>=8) redirect("/admin?erro=espera")
  const key = password()
  if (!key || !timingSafeEqual(hash(String(form.get("password"))),hash(key))) {
    sql.prepare("INSERT INTO attempts VALUES (?)").run(now)
    redirect("/admin?erro=senha")
  }
  const token = randomBytes(32).toString("hex")
  sql.prepare("DELETE FROM sessions WHERE expires<=?").run(now)
  sql.prepare("INSERT INTO sessions VALUES (?,?,?)").run(hash(token).toString("hex"),now+28800000,hash(key).toString("hex"))
  const secure = (await headers()).get("origin")?.startsWith("https://") || process.env.SITE_URL?.startsWith("https://")
  ;(await cookies()).set("mob-admin",token,{httpOnly:true,sameSite:"strict",secure:!!secure,path:"/admin",maxAge:28800})
  redirect("/admin")
}

export async function logout() {
  const jar = await cookies()
  db().prepare("DELETE FROM sessions WHERE token=?").run(hash(jar.get("mob-admin")?.value || "").toString("hex"))
  jar.set("mob-admin","",{path:"/admin",maxAge:0})
  redirect("/admin")
}

export async function uploadVideo(form:FormData) {
  if (!await session()) redirect("/admin")
  const file=form.get("video")
  if (!(file instanceof File) || !file.size || !isVideoFile(file)) return "Escolha um vídeo MP4."
  if (file.size>videoLimit) return "O vídeo MP4 deve ter até 50 MB."
  const bytes=Buffer.from(await file.arrayBuffer())
  if (!isMp4Video(bytes)) return "Escolha um arquivo MP4 válido com uma faixa de vídeo."
  const id=createHash("sha256").update(bytes).digest("hex")+".mp4"
  db().prepare("INSERT OR IGNORE INTO media VALUES (?,?)").run(id,bytes)
  return {src:"/media/"+id,name:file.name}
}

export async function uploadAboutPhoto(form: FormData) {
  if (!await session()) redirect("/admin")
  const file = form.get("photo")
  if (!(file instanceof File) || !file.size) return "Escolha uma imagem que não esteja vazia."
  if (file.size > 10 * 1024 * 1024) return "A imagem deve ter até 10 MB."
  const image = await encodeCmsImage(file, 1600)
  if (typeof image === "string") return image
  db().prepare("INSERT OR IGNORE INTO media VALUES (?,?)").run(image.id, image.bytes)
  return { src: "/media/" + image.id }
}

export async function save(revision:number, changes:Record<string,string>, files:FormData, videos?:VideoFile[]) {
  if (!await session()) redirect("/admin")
  const saved = snapshot()
  if (saved.revision !== revision) return "Outra edição foi salva. Recarregue a página para revisar."
  const {data} = saved
  const mediaExists = db().prepare("SELECT 1 FROM media WHERE id=?")
  const uploadedVideo = (src:string) => /^\/media\/[a-f0-9]{64}\.mp4$/.test(src) && mediaExists.get(src.slice(7))
  if (videos !== undefined) {
    const existing = new Set(getHeroVideos(data).map(video=>video.src))
    if (!Array.isArray(videos) || videos.some(video=>
      !video || typeof video.name!=="string" || video.name.length>255 || typeof video.src!=="string" ||
      (!existing.has(video.src) && !uploadedVideo(video.src))
    )) return "Lista de vídeos inválida."
  }
  for (const [key,value] of Object.entries(changes)) {
    const originalDemoSource = demoPlaylists.get(key)
    if (originalDemoSource) {
      const playlist = parseDemoPlaylist(value)
      if (!playlist || playlist.some(({src}) => src !== originalDemoSource && !uploadedVideo(src))) {
        return "A lista de vídeos da demonstração é inválida."
      }
      data[key] = JSON.stringify(playlist.map(({src, name, loop}) => ({src, name, loop})))
      continue
    }
    if (key === demoStepsKey) {
      const steps = parseDemoSteps(value)
      if (!steps) return "A lista de etapas da demonstração é inválida."
      const cleaned = steps.map(({id, text}) => ({id, text:text.trim()}))
      const incomplete = cleaned.findIndex(({text}) => !text)
      if (incomplete !== -1) return `Preencha o texto da etapa ${incomplete + 1}.`
      data[key] = JSON.stringify(cleaned)
      continue
    }
    if (key === aboutItemsKey) {
      const items = parseAboutItems(value)
      if (!items) return "A lista de tópicos é inválida."
      const incomplete = items.findIndex(({title, description}) => !title.trim() || !description.trim())
      if (incomplete !== -1) return "Preencha o título e a descrição do tópico " + (incomplete + 1) + "."
      data[key] = JSON.stringify(items.map(({id, title, description, icon}) => ({id, title, description, icon})))
      continue
    }
    if (aboutPhotoKeys.some(photoKey => photoKey === key) && value &&
      (!/^\/media\/[a-f0-9]{64}$/.test(value) || !mediaExists.get(value.slice(7)))) return "Foto da apresentação inválida."
    if (key === aboutVideoKey && value && !uploadedVideo(value)) return "Vídeo de fundo inválido."
    if (key === "faq.items") {
      const items = parseFaqItems(value)
      if (!items) return "A lista de perguntas frequentes é inválida."
      const cleaned = items.map(({id, question, answer}) => ({id, question:question.trim(), answer:answer.trim()}))
      const incomplete = cleaned.findIndex(({question, answer}) => !question || !answer)
      if (incomplete !== -1) return "Preencha a pergunta e a resposta do item " + (incomplete + 1) + "."
      data[key] = JSON.stringify(cleaned)
      continue
    }
    if(key==="planos.order"&&(typeof value!=="string"||value.split(",").sort().join(",")!=="0,1,2,3"))return "Ordem inválida"
    if(key.startsWith("planos.icon")&&!/^[0-4]$/.test(value)||key==="planos.focus"&&!/^[0-3]$/.test(value))return "Opção inválida"
    if(key.startsWith("planos.action")&&!value.trim())return "Informe o texto do botão"
    if (!Object.hasOwn(defaults,key) || typeof value !== "string" || value.length>12000) return "Campo inválido ou muito longo."
    if (/^tour\.\d+\.label$/.test(key) && (!value.trim() || value.length>32)) return "Preencha o título de cada etapa com até 32 caracteres."
    if (/^tour\.\d+\.icon$/.test(key) && !icons.has(value)) return "Ícone de etapa inválido."
    if (key === demoVideoTitleKey && !value.trim()) return "Informe um título para o vídeo da demonstração."
    if (key !== aboutVideoKey && contentVideoKeys.has(key) && value!==defaults[key] && !uploadedVideo(value)) return key==="heroSystemVideo" ? "Vídeo do botão do sistema inválido." : "Vídeo da demonstração inválido."
    if (key.startsWith("filename.") && value.length>255) return "Nome de vídeo muito longo."
    if ((key.startsWith("menuVisible.") || key.startsWith("footerVisible.")) && !["true","false"].includes(value)) return "Visibilidade inválida."
    if ((key === "heroVideoParallax" || key.endsWith(".backgroundParallax")) && !["true", "false"].includes(value)) return "Opção de parallax inválida."
    if ((Object.hasOwn(imageSizes,key) || ["heroVideo","heroVideos","heroPhotoName"].includes(key)) && value!==defaults[key]) return "Mídia inválida."
    if (autoplayKeys.has(key) && !["true","false"].includes(value)) return "Opção de reprodução inválida."
    if (key.endsWith(".ogImage") && value && !/^https:\/\/[^\s]+$/i.test(value)) return "Use uma URL HTTPS para a imagem social."
    if (palette.some(color => color.key === key)) {
      const normalized = normalizeHex(value)
      if (!normalized) return "Cor inválida. Use seis dígitos hexadecimais."
      data[key] = normalized
    } else {
      data[key] = value.trim()
    }
  }
  if (!["link", "video"].includes(data.heroSystemAction) || !["same", "new"].includes(data.heroSystemTab)) {
    return "Escolha uma ação e uma opção de guia válidas para o botão do sistema."
  }
  if (data.heroSystemAction === "link" && !systemButtonUrl(data.heroSystemUrl)) {
    return "Informe uma URL HTTP ou HTTPS, um caminho interno ou uma âncora para o botão do sistema."
  }
  if (data.heroSystemAction === "video" && !uploadedVideo(data.heroSystemVideo)) {
    return "Envie um vídeo MP4 para o botão do sistema."
  }
  if (videos !== undefined) {
    data.heroVideo=videos[0]?.src ?? ""
    data.heroVideos=JSON.stringify(videos.map(({src,name})=>({src,name})))
  } else if (Object.hasOwn(changes,"heroVideo")) {
    data.heroVideos=defaults.heroVideos
  }
  const validOrder = (value:string, expected:string[]) => {
    const items=value.split(",")
    return items.length===expected.length && new Set(items).size===expected.length && items.every(item=>expected.includes(item))
  }
  if (!validOrder(data.menuOrder,["funcionalidades","planos","blog","quem-somos","contato"]) || !validOrder(data.buttonOrder,["demo","extra"])) return "Ordem do menu inválida."
  if (!["large","medium","small"].includes(data.menuButtonSize)) return "Tamanho dos botões inválido."
  if (!["true","false"].includes(data.logoBackground) || !["true","false"].includes(data.extraEnabled) || !["small","medium","large"].includes(data.logoSize) || !["bright","outline"].includes(data.demoStyle) || !["bright","outline"].includes(data.extraStyle)) return "Configuração inválida."
  if (data.extraEnabled === "true") {
    try { const url=new URL(data.extraUrl); if (!["http:","https:"].includes(url.protocol) || !data.extraText.trim()) return "Informe o texto e um link HTTP ou HTTPS para o segundo botão." }
    catch { return "Informe o texto e um link HTTP ou HTTPS para o segundo botão." }
  }
  const uploads: [string,Buffer][]=[]
  let imageBytes=0
  for(const [key,size] of Object.entries(imageSizes)) {
    const file=files.get(key)
    if (!(file instanceof File)) continue
    if (!file.size) return "Escolha um arquivo que não esteja vazio."
    imageBytes+=file.size
    if (imageBytes>10*1024*1024) return "As imagens devem somar até 10 MB por envio."
    const image=await encodeCmsImage(file,size)
    if (typeof image==="string") return image
    uploads.push([image.id,image.bytes])
    data[key]="/media/"+image.id
    if (key==="photo") {
      data.heroPhotoName=file.name
      data.heroVideo=defaults.heroVideo
      data.heroVideos=defaults.heroVideos
    }
  }
  const sql=db()
  sql.exec("BEGIN IMMEDIATE")
  try {
    const result=sql.prepare("UPDATE settings SET revision=revision+1,data=? WHERE id=1 AND revision=?").run(JSON.stringify(data),revision)
    if (!result.changes) {
      sql.exec("ROLLBACK")
      return "Outra edição foi salva. Recarregue a página para revisar."
    }
    for(const [id,bytes] of uploads) sql.prepare("INSERT OR IGNORE INTO media VALUES (?,?)").run(id,bytes)
    sql.exec("COMMIT")
  } catch(error) {sql.exec("ROLLBACK"); throw error}
  return snapshot()
}

