export const pageBackgroundKey = (slug: string) => `${slug}.background`
export const pageBackgroundParallaxKey = (slug: string) => `${slug}.backgroundParallax`

export function pageBackgroundStyle(src?: string) {
  if (!src) return undefined
  return {
    backgroundImage: `linear-gradient(90deg, rgb(12 14 13 / .86), rgb(12 14 13 / .64)), url(${JSON.stringify(src)})`,
  }
}
