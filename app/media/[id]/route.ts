import { db } from "../../store"

type MediaContext = { params: Promise<{ id: string }> }

async function serveMedia(request: Request, {params}: MediaContext) {
  const {id}=await params
  const sql=db()
  const row=sql.prepare("SELECT length(image) AS size FROM media WHERE id=?").get(id)
  if (!row) return new Response(null,{status:404})

  const video=id.endsWith(".mp4")
  const size=Number(row.size)
  const headers=new Headers({
    "Content-Type":video ? "video/mp4" : "image/webp",
    "Cache-Control":"public, max-age=31536000, immutable",
    "X-Content-Type-Options":"nosniff",
  })
  if (video) headers.set("Accept-Ranges","bytes")
  const range=video && request.method==="GET" && !request.headers.has("If-Range")
    ? /^bytes=(\d*)-(\d*)$/i.exec(request.headers.get("Range") ?? "")
    : null
  let start=0
  let end=size-1
  let status=200
  if (range && (range[1] || range[2])) {
    if (range[1]) {
      start=Number(range[1])
      if (range[2]) end=Math.min(end,Number(range[2]))
    } else {
      start=Math.max(0,size-Number(range[2]))
    }
    if (start>end) {
      headers.set("Content-Range",`bytes */${size}`)
      return new Response(null,{status:416,headers})
    }
    headers.set("Content-Range",`bytes ${start}-${end}/${size}`)
    status=206
  }
  const length=end-start+1
  headers.set("Content-Length",String(length))
  if (request.method==="HEAD") return new Response(null,{headers})

  const media=status===206
    ? sql.prepare("SELECT substr(image,?,?) AS image FROM media WHERE id=?").get(start+1,length,id)!
    : sql.prepare("SELECT image FROM media WHERE id=?").get(id)!
  return new Response(Buffer.from(media.image as Uint8Array),{status,headers})
}

export const GET=serveMedia
export const HEAD=serveMedia
