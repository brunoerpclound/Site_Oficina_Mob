const providers = [
  { label: "ChatGPT", hosts: ["chatgpt.com", "chat.openai.com"], campaign: ["chatgpt", "chatgpt.com"] },
  { label: "Gemini", hosts: ["gemini.google.com"], campaign: ["gemini", "gemini.google.com"] },
  { label: "Claude", hosts: ["claude.ai"], campaign: ["claude", "claude.ai"] },
  { label: "Perplexity", hosts: ["perplexity.ai"], campaign: ["perplexity", "perplexity.ai"] },
  { label: "Microsoft Copilot", hosts: ["copilot.microsoft.com"], campaign: ["copilot", "copilot.microsoft.com"] },
  { label: "Grok", hosts: ["grok.com"], campaign: ["grok", "grok.com"] },
]

function matchingProvider(host: string) {
  return providers.find(provider => provider.hosts.some(domain => host === domain || host.endsWith("." + domain)))
}

export function blogEntrySource(referrer: string, current: URL) {
  const previous = URL.parse(referrer)
  if (previous?.origin === current.origin) return "internal"
  const host = previous?.hostname.replace(/^www\./, "").replace(/\.$/, "") ?? ""
  if (matchingProvider(host)) return host
  const campaign = current.searchParams.get("utm_source")?.trim().toLowerCase()
  return providers.find(provider => campaign && provider.campaign.includes(campaign))?.hosts[0] ?? host
}

export function normalizeBlogSource(value: string) {
  const host = value.toLowerCase().replace(/^www\./, "")
  if (host === "internal") return host
  if (host.length > 253 || !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(host)) {
    return "direct"
  }
  return matchingProvider(host)?.hosts[0] ?? host
}

export function describeBlogSource(source: string) {
  const provider = matchingProvider(source)
  if (provider) return { label: provider.label, channel: "Assistente de IA" }
  if (source === "internal") return { label: "Oficina MOB", channel: "Navegação interna" }
  if (source === "direct") return { label: "Direto ou sem origem identificável", channel: "Origem indisponível" }
  return { label: source, channel: "Site externo" }
}
