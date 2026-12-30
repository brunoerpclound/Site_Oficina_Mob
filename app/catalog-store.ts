import { db } from "./store"
import { seeds, ids, type Item } from "./catalog"
let ready = false
export function catalog() {
  const s = db()
  if (ready) return s
  s.exec(
    "CREATE TABLE IF NOT EXISTS catalog(id TEXT PRIMARY KEY, rev INTEGER DEFAULT 0, draft TEXT, live TEXT, pending INTEGER DEFAULT 0); CREATE TABLE IF NOT EXISTS clips(id TEXT PRIMARY KEY, bytes BLOB)",
  )
  const add = s.prepare(
    "INSERT OR IGNORE INTO catalog(id,draft,live) VALUES(?,?,?)",
  )
  for (const x of [
    ...seeds,
    {
      id: "central",
      order: ids,
      heading: "Explorar funcionalidades",
      placeholder: "Busca inteligente",
    },
  ])
    add.run(x.id, JSON.stringify(x), JSON.stringify(x))
  ready = true
  return s
}
// Compatibilidade com os registros anteriores ao uso de duas mídias.
function readItem(value: unknown): Item {
  const item = JSON.parse(String(value))
  for (const media of [item.video, item.custom?.video]) {
    if (!media) continue
    if (media.src === "/catalogo/M11-visao-360.mp4") {
      media.mobile ||= media.src
      media.src = "/catalogo/D01-dashboard.mp4"
      if (media.cover === "/produto/demonstracao/mobile/m11-visao-360.webp")
        media.cover = "/produto/demonstracao/desktop/d01-dashboard.webp"
    }
    if (media.src === "/catalogo/D15-fluxo-de-caixa.mp4")
      media.mobile ||= "/catalogo/M13-financeiro.mp4"
  }
  return item
}
export function records(): Item[] {
  return catalog()
    .prepare("SELECT * FROM catalog ORDER BY rowid")
    .all()
    .map((r) => ({
      ...readItem(r.draft),
      rev: r.rev,
      live: !!r.live,
      pending: !!r.pending,
    }))
}
export function published(preview?: string) {
  const rows: Item[] = catalog()
    .prepare("SELECT * FROM catalog ORDER BY rowid")
    .all()
    .flatMap((r) =>
      r.id === preview ? [readItem(r.draft)] : r.live ? [readItem(r.live)] : [],
    )
  return {
    config: rows.find((r) => r.id === "central")!,
    items: rows.filter((r) => r.id !== "central"),
  }
}
