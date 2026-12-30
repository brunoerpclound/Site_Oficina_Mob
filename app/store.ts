import "server-only"
import { DatabaseSync } from "node:sqlite"
import { createHash } from "node:crypto"
import { readFileSync, mkdirSync } from "node:fs"
import { cookies } from "next/headers"
import { cache } from "react"
import { defaults } from "./schema"
import { cmsPath } from "./cms-path"

let connection: DatabaseSync
export function db() {
  if (!connection) {
    mkdirSync(cmsPath(""), { recursive: true })
    connection = new DatabaseSync(cmsPath("site.sqlite"))
    connection.exec(`
      PRAGMA busy_timeout=3000;
      CREATE TABLE IF NOT EXISTS settings (id INTEGER PRIMARY KEY, revision INTEGER, data TEXT);
      INSERT OR IGNORE INTO settings VALUES (1,0,'{}');
      CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, expires INTEGER, credential TEXT);
      CREATE TABLE IF NOT EXISTS attempts (time INTEGER);
      CREATE TABLE IF NOT EXISTS media (id TEXT PRIMARY KEY, image BLOB);
    `)
  }
  return connection
}

export function snapshot() {
  const row = db().prepare("SELECT * FROM settings WHERE id=1").get()!
  const saved=JSON.parse(String(row.data))
  if(saved["planos.title"]==="Encontre o plano para a sua oficina.")delete saved["planos.title"]
  for(const key of ["planos.description","planos.desc"])if(saved[key]==="Saiba o que comparar ao escolher um plano Oficina Mob para a rotina da sua equipe.")saved[key]=defaults["planos.description"]
  return { revision: Number(row.revision), data: { ...defaults, ...saved } as Record<string,string> }
}
export const content = cache(() => snapshot().data)
export function hash(value:string) {
  return createHash("sha256").update(value).digest()
}
export function password() {
  return process.env.CMS_PASSWORD || readFileSync(cmsPath("acesso.txt"),"utf8").trim()
}
export async function session() {
  const token = (await cookies()).get("mob-admin")?.value
  return token && db().prepare("SELECT expires FROM sessions WHERE token=? AND expires>? AND credential=?")
    .get(hash(token).toString("hex"), Date.now(), hash(password()).toString("hex"))
}
export function publicCopy(prefix:string){return Object.fromEntries(Object.entries(content()).filter(([key])=>key.startsWith(prefix)))}
