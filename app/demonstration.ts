import { heroMediaName, type VideoFile } from "./hero-media"

export const demoStepsKey = "demonstracao.etapas"
export const demoVideoTitleKey = "demonstracao.video.title"
export const demoDevices = ["desktop", "mobile"] as const
export type DemoDevice = typeof demoDevices[number]
export const demoVideoSettings = {
  desktop: {
    label: "Desktop", ratio: "16:9", legacyKey: "demonstracao.video.desktop",
    playlistKey: "demonstracao.playlist.desktop", autoplayKey: "demonstracao.autoplay.desktop",
    autoplaySoundKey: "demonstracao.autoplaySound.desktop",
    original: "/produto/demonstracao/desktop/jornada-completa.mp4",
  },
  mobile: {
    label: "Celular", ratio: "9:16", legacyKey: "demonstracao.video.mobile",
    playlistKey: "demonstracao.playlist.mobile", autoplayKey: "demonstracao.autoplay.mobile",
    autoplaySoundKey: "demonstracao.autoplaySound.mobile",
    original: "/produto/demonstracao/mobile/jornada-completa.mp4",
  },
} as const

export type DemoVideo = VideoFile & { loop: boolean }
export type DemoStep = { id: string; text: string }

export function originalDemoVideo(device: DemoDevice): DemoVideo {
  const src = demoVideoSettings[device].original
  return { src, name: heroMediaName(src), loop: false }
}

export function parseDemoPlaylist(value: string): DemoVideo[] | null {
  try {
    const list = JSON.parse(value)
    if (!Array.isArray(list) || list.some(video => !video || typeof video.src !== "string" || !video.src
      || typeof video.name !== "string" || video.name.length > 255 || typeof video.loop !== "boolean")) return null
    return list
  } catch {
    return null
  }
}

export function getDemoPlaylist(copy: Record<string, string>, device: DemoDevice): DemoVideo[] {
  const { playlistKey, legacyKey } = demoVideoSettings[device]
  const playlist = parseDemoPlaylist(copy[playlistKey] ?? "")
  if (playlist) return playlist
  const legacy = copy[legacyKey]
  if (legacy === undefined) return [originalDemoVideo(device)]
  return legacy ? [{ src: legacy, name: copy["filename." + legacyKey] || heroMediaName(legacy), loop: false }] : []
}

const originalSteps = [
  "Cadastro do cliente e do veículo",
  "Criação e aprovação de um orçamento",
  "Ordem de serviço e Portal do Cliente",
  "Agenda, estoque e recebimentos",
]

export function parseDemoSteps(value: string): DemoStep[] | null {
  try {
    const steps = JSON.parse(value)
    if (!Array.isArray(steps)) return null
    const ids = new Set<string>()
    for (const step of steps) {
      if (!step || typeof step.id !== "string" || !step.id.trim() || ids.has(step.id)
        || typeof step.text !== "string") return null
      ids.add(step.id)
    }
    return steps
  } catch {
    return null
  }
}

export function getDemoSteps(copy: Record<string, string>): DemoStep[] {
  return parseDemoSteps(copy[demoStepsKey] ?? "") ?? originalSteps.map((text, index) => ({
    id: `original-${index + 1}`,
    text: copy[`demonstracao.Roteiro.${index + 1}`] ?? text,
  }))
}
