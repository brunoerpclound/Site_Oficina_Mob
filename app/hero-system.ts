export function systemButtonUrl(value: string): string | null {
  const url = value.trim()
  if (!url || /[\u0000-\u0020\u007f\\]/.test(url)) return null
  if (url.startsWith("#") || (url.startsWith("/") && !url.startsWith("//"))) return url
  if (!/^https?:\/\//i.test(url)) return null
  try {
    const parsed = new URL(url)
    return parsed.hostname ? url : null
  } catch {
    return null
  }
}
