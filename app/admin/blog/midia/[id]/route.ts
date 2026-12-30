import { serveBlogMedia } from "../../../../blog-media-store"
import { session } from "../../../../store"

export const dynamic = "force-dynamic"

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await session())) return new Response(null, { status: 404, headers: { "Cache-Control": "private, no-store" } })
  return serveBlogMedia(request, (await params).id, true)
}

export const HEAD = GET
