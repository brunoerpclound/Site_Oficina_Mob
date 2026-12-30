import sharp from "sharp"
import { isMp4Video } from "../mp4"
import { encodeCmsImage } from "../cms-image"
import { session, content } from "../../store"
import { records, catalog } from "../../catalog-store"
import { type Item, detail } from "../../catalog"
import { features } from "../../content"
import { randomUUID } from "node:crypto"
export async function GET() {
  if (!(await session())) return new Response(null, { status: 403 })
  const d = content()
  return Response.json({
    rows: records(),
    old: features.map((_, i) => [
      d["funcionalidades." + i + ".title"],
      d["funcionalidades." + i + ".text"],
    ]),
  })
}
export async function POST(req: Request) {
  if (!(await session()) || !req.headers.get("x-editor"))
    return new Response(null, { status: 403 })
  const s = catalog(),
    err = (message: string) => Response.json({ message }, { status: 400 })
  if (req.headers.get("content-type")?.includes("multipart")) {
    const form = await req.formData()
    const background = form.get("background")
    if (background !== null) {
      if (!(background instanceof File) || !background.size || background.size > 10 * 1024 * 1024)
        return err("Escolha uma imagem PNG, JPEG ou WebP de até 10 MB.")
      const image = await encodeCmsImage(background, 2400)
      if (typeof image === "string") return err(image)
      s.prepare("INSERT OR IGNORE INTO media VALUES (?,?)").run(image.id, image.bytes)
      return Response.json({ url: "/media/" + image.id })
    }
    const f = form.get("file")
    if (!(f instanceof File) || f.size > 52428800)
      return err("Use um arquivo de até 50 MB.")
    const bytes = Buffer.from(await f.arrayBuffer()),
      ext =
        bytes.toString("ascii", 0, 3) === "GIF"
          ? "gif"
          : bytes.toString("ascii", 4, 8) === "ftyp"
            ? "mp4"
            : ""
    if (!ext) return err("Use MP4 ou GIF.")
    if (ext === "mp4" && !isMp4Video(bytes)) return err("MP4 inválido.")
    if (ext === "gif") {
      try {
        const m = await sharp(bytes, { animated: true }).metadata()
        if (Math.abs((m.delay || []).reduce((a, b) => a + b, 0) - 10000) > 150)
          return err("O ciclo do GIF deve durar 10 segundos.")
      } catch {
        return err("GIF inválido.")
      }
    }
    const id = randomUUID() + "." + ext
    s.prepare("INSERT INTO clips VALUES(?,?)").run(id, bytes)
    return Response.json({ url: "/admin/catalogo/" + id })
  }
  const { row, action } = await req.json(),
    { id, live, pending, rev, ...fields } = row
  if (!/^[a-z0-9-]+$/.test(id) || !["save", "publish", "hide"].includes(action))
    return err("Dados inválidos.")
  const backgrounds = id === "central"
    ? [row.background]
    : [row.banner?.background, row.custom?.banner?.background]
  for (const src of backgrounds) {
    if (src === undefined || src === "") continue
    if (typeof src !== "string" || !/^\/media\/[a-f0-9]{64}$/.test(src)
      || !s.prepare("SELECT 1 FROM media WHERE id=?").get(src.slice(7)))
      return err("Envie uma imagem para o fundo do cabeçalho.")
  }
  if (id !== "central" && action === "publish") {
    for (const x of [row, detail(row)]) {
      if (!x.video?.mobile?.trim() || x.video.mobile === x.video.src)
        return err("Adicione uma versão vertical separada para celular.")
      for (const src of [
        x.video?.src,
        x.video?.mobile,
        x.video?.cover,
        row.image,
      ].filter(Boolean)) {
        if (!/^(https:\/\/|\/(?!\/))/.test(src))
          return err("Use uma URL HTTPS ou arquivo local.")
      }
    }
  }
  const json = JSON.stringify({ id, ...fields })
  if (id !== "central") {
    if (
      !row.name?.trim() ||
      !row.topics?.list ||
      !row.banner ||
      !row.video ||
      !row.custom
    )
      return err("Informe o nome.")
    if (action === "publish") {
      if (
        !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(row.slug) ||
        s
          .prepare(
            "SELECT id FROM catalog WHERE id<>? AND json_extract(live,'$.slug')=?",
          )
          .get(id, row.slug)
      )
        return err("Use uma URL única com letras minúsculas e hífens.")
      for (const x of [row, detail(row)]) {
        if (
          !x.banner.title.trim() ||
          !x.topics.list.some((t: Item) => t.id === x.topics.first) ||
          x.topics.list.some((t: Item) => !t.title.trim() || !t.text.trim())
        )
          return err("Revise título, tópicos e tópico inicial.")
        if (
          id === "assinatura-digital" &&
          !x.topics.list.some((t: Item) => t.id === "envio-do-orcamento")
        )
          return err("Mantenha o tópico usado pelo atalho Orçamento.")
        if (!/^(https:\/\/|\/(?!\/))/.test(x.video.src))
          return err("Informe o arquivo ou uma URL HTTPS da demonstração.")
      }
    }
  } else if (!Array.isArray(row.order)) return err("Ordem inválida.")
  const current = s.prepare("SELECT * FROM catalog WHERE id=?").get(id)
  if ((current?.rev ?? 0) !== rev)
    return err("Versão desatualizada. Reabra o painel.")
  const value =
    action === "hide"
      ? null
      : action === "publish"
        ? json
        : (current?.live ?? null)
  s.prepare(
    "INSERT INTO catalog(id,rev,draft,live,pending) VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET rev=excluded.rev,draft=excluded.draft,live=excluded.live,pending=excluded.pending",
  ).run(id, rev + 1, json, value, Number(action === "save"))
  return Response.json({
    rev: rev + 1,
    live: !!value,
    pending: action === "save",
  })
}
