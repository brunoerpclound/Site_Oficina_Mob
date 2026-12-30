import "server-only"
import { randomUUID } from "node:crypto"
import sharp from "sharp"
import { isMp4Video } from "./admin/mp4"
import { blogDb } from "./blog-db"
import { mediaIdPattern } from "./blog-document"
import { visibleBlogArticles } from "./blog-visibility"

export async function saveBlogMedia(file: File, purpose: "image" | "photo" | "video" | "captions") {
  const limit = purpose === "video" ? 50 * 1024 ** 2 : purpose === "captions" ? 256 * 1024 : 10 * 1024 ** 2
  if (!file.size || file.size > limit) return { error: `Escolha um arquivo de até ${purpose === "video" ? "50 MB" : purpose === "captions" ? "256 KB" : "10 MB"}.` }
  let bytes: Buffer = Buffer.from(await file.arrayBuffer())
  let kind: "image" | "video" | "captions"
  let mime: string

  if (purpose === "video") {
    if (!isMp4Video(bytes)) return { error: "Escolha um arquivo MP4 com vídeo." }
    kind = "video"
    mime = "video/mp4"
  } else if (purpose === "captions") {
    const captions = bytes.toString("utf8").replace(/^\uFEFF/, "")
    if (!/^WEBVTT(?:[ \t]|\r?\n|$)/.test(captions)) return { error: "Escolha uma legenda WebVTT (.vtt)." }
    bytes = Buffer.from(captions)
    kind = "captions"
    mime = "text/vtt; charset=utf-8"
  } else {
    try {
      const image = sharp(bytes, { limitInputPixels: 32_000_000 })
      const { format } = await image.metadata()
      if (!["jpg", "jpeg", "png", "webp"].includes(format ?? "")) return { error: "Escolha uma imagem JPEG, PNG ou WebP." }
      const size = purpose === "photo" ? 480 : 1600
      bytes = await image.rotate().resize(size, size, { fit: "inside", withoutEnlargement: true }).webp({ quality: 86 }).toBuffer()
    } catch {
      return { error: "A imagem não pôde ser processada. Escolha outro arquivo." }
    }
    kind = "image"
    mime = "image/webp"
  }
  const id = randomUUID().replaceAll("-", "")
  blogDb().prepare("INSERT INTO blog_media VALUES (?, ?, ?, ?, ?)").run(id, kind, mime, file.name.slice(0, 240), bytes)
  return { id }
}

function readableBlogMedia(id: string, preview: boolean, now: string) {
  if (!mediaIdPattern.test(id)) return undefined
  return blogDb().prepare(`${visibleBlogArticles}
    SELECT kind,mime,length(bytes) AS size FROM blog_media WHERE id = $id
      AND ($preview OR EXISTS (
        SELECT 1 FROM blog_article_media m JOIN visible_blog v ON v.id = m.article_id
        WHERE m.media_id = $id AND m.version = 'live' AND v.mediaVersion = 'live'
      ) OR EXISTS (
        SELECT 1 FROM blog_scheduled_media m JOIN visible_blog v ON v.id = m.article_id
        WHERE m.media_id = $id AND v.mediaVersion = 'scheduled'
      ))
  `).get({ id, preview: Number(preview), now })
}

function blogMediaHeaders() {
  return new Headers({ "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" })
}

export async function serveBlogCover(request: Request, id: string, width: number) {
  const headers = blogMediaHeaders()
  const media = readableBlogMedia(id, false, new Date().toISOString())
  if (media?.kind !== "image") return new Response(null, { status: 404, headers })

  const db = blogDb()
  const variant = db.prepare("SELECT bytes FROM blog_cover_variants WHERE media_id = ? AND width = ?").get(id, width)
  let bytes = variant?.bytes as Uint8Array | undefined
  if (!bytes) {
    const original = db.prepare("SELECT bytes FROM blog_media WHERE id = ?").get(id)?.bytes as Uint8Array
    bytes = await sharp(original).resize({ width, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer()
    if (!readableBlogMedia(id, false, new Date().toISOString())) return new Response(null, { status: 404, headers })
    db.prepare("INSERT OR IGNORE INTO blog_cover_variants VALUES (?, ?, ?)").run(id, width, bytes)
  }
  headers.set("Content-Type", "image/webp")
  headers.set("Content-Length", String(bytes.byteLength))
  return new Response(request.method === "HEAD" ? null : Uint8Array.from(bytes), { headers })
}

export function serveBlogMedia(request: Request, id: string, preview: boolean, now = new Date().toISOString()) {
  const headers = blogMediaHeaders()
  const media = readableBlogMedia(id, preview, now)
  if (!media) return new Response(null, { status: 404, headers })
  const db = blogDb()
  const size = Number(media.size)
  headers.set("Content-Type", String(media.mime))
  const video = media.kind === "video"
  if (video) headers.set("Accept-Ranges", "bytes")
  const range = video && request.method === "GET" && !request.headers.has("If-Range") ? request.headers.get("Range") : null
  let start = 0
  let end = size - 1
  let status = 200
  if (range && !range.includes(",")) {
    const match = /^bytes=(\d*)-(\d*)$/i.exec(range)
    if (match && (match[1] || match[2])) {
      if (match[1]) {
        start = Number(match[1])
        if (match[2]) end = Math.min(end, Number(match[2]))
      } else start = Math.max(0, size - Number(match[2]))
      if (start > end) {
        headers.set("Content-Range", `bytes */${size}`)
        return new Response(null, { status: 416, headers })
      }
      headers.set("Content-Range", `bytes ${start}-${end}/${size}`)
      status = 206
    }
  }
  const length = end - start + 1
  headers.set("Content-Length", String(length))
  if (request.method === "HEAD") return new Response(null, { headers })
  const row = status === 206
    ? db.prepare("SELECT substr(bytes, ?, ?) AS bytes FROM blog_media WHERE id = ?").get(start + 1, length, id)
    : db.prepare("SELECT bytes FROM blog_media WHERE id = ?").get(id)
  return new Response(Uint8Array.from(row.bytes as Uint8Array), { status, headers })
}
