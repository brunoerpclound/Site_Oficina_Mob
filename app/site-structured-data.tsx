import "server-only"

const origin = process.env.SITE_URL
const url = (path: string) => origin ? new URL(path, origin).href : path
const organizationId = url("/#organization")
const softwareId = url("/#software")

export function StructuredData({ data }: { data: object }) {
  return <script type="application/ld+json"
    dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c") }} />
}

export function SoftwareStructuredData({ copy }: { copy: Record<string, string> }) {
  return <StructuredData data={{ "@graph": [
    {
      "@type": "Organization", "@id": organizationId, name: "Oficina Mob", url: url("/"), logo: url(copy.logo),
    },
    {
      "@type": "SoftwareApplication", "@id": softwareId, name: "Oficina Mob",
      applicationCategory: "BusinessApplication", operatingSystem: "Web", description: copy.service,
      areaServed: copy.place, audience: { "@type": "Audience", audienceType: copy.audience },
      publisher: { "@id": organizationId },
    },
  ] }} />
}

export function AboutStructuredData({ copy }: { copy: Record<string, string> }) {
  const aboutUrl = url("/quem-somos")
  const breadcrumbsId = aboutUrl + "#breadcrumb"
  return <StructuredData data={{ "@graph": [
    {
      "@type": "AboutPage", "@id": aboutUrl + "#about", url: aboutUrl, name: "Quem somos | Oficina Mob",
      description: copy["quem-somos.desc"], inLanguage: "pt-BR",
      mainEntity: { "@id": organizationId }, mentions: { "@id": softwareId },
      breadcrumb: { "@id": breadcrumbsId },
    },
    {
      "@type": "BreadcrumbList", "@id": breadcrumbsId, itemListElement: [
        { "@type": "ListItem", position: 1, name: "Início", item: url("/") },
        { "@type": "ListItem", position: 2, name: "Quem somos", item: aboutUrl },
      ],
    },
  ] }} />
}
