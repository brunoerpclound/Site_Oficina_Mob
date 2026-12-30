import { session } from "../../../store"
import { catalog } from "../../../catalog-store"
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params,
    s = catalog()
  const pub = s
    .prepare("SELECT id FROM catalog WHERE instr(live,?)>0")
    .get("/admin/catalogo/" + id)
  if (!pub && !(await session())) return new Response(null, { status: 404 })
  const row = s.prepare("SELECT bytes FROM clips WHERE id=?").get(id)
  if (!row) return new Response(null, { status: 404 })
  return new Response(new Uint8Array(row.bytes as Uint8Array), {
    headers: {
      "Content-Type": id.endsWith(".gif") ? "image/gif" : "video/mp4",
      "Cache-Control": "private,no-store",
    },
  })
}
