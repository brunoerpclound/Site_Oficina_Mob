export const videoLimit = 50 * 1024 * 1024

export type VideoFile = { src: string; name: string }

export function heroMediaName(src: string) {
  const filename = src.split("/").pop() ?? ""
  return /^[a-f0-9]{64}(\.mp4)?$/.test(filename) ? "" : filename
}

export function getHeroVideos(data: Record<string, string>): VideoFile[] {
  if (data.heroVideos) return JSON.parse(data.heroVideos)
  return data.heroVideo ? [{ src: data.heroVideo, name: heroMediaName(data.heroVideo) }] : []
}

export function isVideoFile(file: File) {
  return file.type === "video/mp4" || /\.mp4$/i.test(file.name)
}

export function tourPoster(src?: string) {
  return src?.startsWith("/produto/jornada/") ? src.replace(/\.mp4$/, ".webp") : undefined
}
