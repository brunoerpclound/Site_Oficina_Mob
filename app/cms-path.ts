import "server-only"
import { join, resolve } from "node:path"

export function cmsPath(name: string) {
  // The data directory belongs to the running instance and is mounted separately.
  const directory = resolve(/*turbopackIgnore: true*/ process.env.CMS_DATA_DIR?.trim() || ".cms")
  return join(/*turbopackIgnore: true*/ directory, name)
}
