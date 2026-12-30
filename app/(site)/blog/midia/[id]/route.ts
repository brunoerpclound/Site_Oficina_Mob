import { blogCoverWidths } from "../../../../blog-document"
import { serveBlogCover, serveBlogMedia } from "../../../../blog-media-store"

export const dynamic = "force-dynamic"

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const width = Number(new URL(request.url).searchParams.get("largura"))
  return blogCoverWidths.includes(width) ? serveBlogCover(request, id, width) : serveBlogMedia(request, id, false)
}

export const HEAD = GET
