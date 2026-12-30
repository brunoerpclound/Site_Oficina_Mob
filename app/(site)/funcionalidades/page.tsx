import Showcase from "../../showcase"
import { published } from "../../catalog-store"
import { seo } from "../../seo"
export function generateMetadata() {
  const { config: c } = published()
  const defaults = seo("funcionalidades")
  return {
    ...defaults,
    other: {
      ...defaults.other,
      ...(c.region ? { "geo.region": c.region } : {}),
      ...(c.place ? { "geo.placename": c.place } : {}),
    },
    openGraph: {
      ...defaults.openGraph,
      ...(c.ogTitle || c.meta ? { title: c.ogTitle || c.meta } : {}),
      ...(c.desc ? { description: c.desc } : {}),
      ...(c.image ? { images: [c.image] } : {}),
    },
    ...(c.meta ? { title: c.meta } : {}),
    ...(c.desc ? { description: c.desc } : {}),
  }
}
export default function Page() {
  const data = published(),
    c = data.config
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: c.meta || "Funcionalidades",
            description: c.service || c.desc,
            audience: c.audience
              ? { "@type": "Audience", audienceType: c.audience }
              : undefined,
          }).replace(/</g, "\\u003c"),
        }}
      />
      <Showcase {...data} />
    </>
  )
}
