import "server-only"
import sharp from "sharp"
import { hash } from "../store"

export async function encodeCmsImage(file: File, size: number) {
  try {
    const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 32000000 })
    if (!["jpeg", "png", "webp"].includes((await image.metadata()).format)) return "Use PNG, WebP ou JPEG."
    const bytes = await image.rotate().resize(size, size, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 93 }).toBuffer()
    return { id: hash(bytes.toString("base64")).toString("hex"), bytes }
  } catch {
    return "Não foi possível ler a imagem. Escolha outra."
  }
}
