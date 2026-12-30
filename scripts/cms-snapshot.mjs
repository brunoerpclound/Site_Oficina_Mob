import { mkdirSync, realpathSync, statSync } from "node:fs"
import { basename, dirname, join, resolve } from "node:path"
import { backup, DatabaseSync } from "node:sqlite"

const [action, first, second, ...extra] = process.argv.slice(2)
if (extra.length || (action === "backup" ? !first || second : action !== "restore" || !first || !second)) {
  throw new Error("Uso: node scripts/cms-snapshot.mjs backup <nova-pasta> ou restore <backup> <nova-pasta>")
}

const source = resolve(action === "backup" ? process.env.CMS_DATA_DIR?.trim() || ".cms" : first)
const output = resolve(action === "backup" ? first : second)
const destination = join(realpathSync(dirname(output)), basename(output))
const names = ["site.sqlite", "blog.sqlite"]
for (const name of names) {
  if (!statSync(join(source, name)).isFile()) throw new Error(`Arquivo de origem inválido: ${name}`)
}
mkdirSync(destination, { mode: 0o700 })

for (const name of names) {
  const original = new DatabaseSync(join(source, name), { readOnly: true })
  try {
    await backup(original, join(destination, name))
  } finally {
    original.close()
  }
  const copy = new DatabaseSync(join(destination, name))
  try {
    if (copy.prepare("PRAGMA integrity_check").get().integrity_check !== "ok" ||
        copy.prepare("PRAGMA foreign_key_check").get()) {
      throw new Error(`Falha de integridade em ${name}`)
    }
    if (action === "restore" && name === "site.sqlite") {
      copy.exec("DELETE FROM sessions; DELETE FROM attempts;")
    }
  } finally {
    copy.close()
  }
}
console.log(`${action === "backup" ? "Backup verificado" : "Restauração verificada"} em ${destination}`)
