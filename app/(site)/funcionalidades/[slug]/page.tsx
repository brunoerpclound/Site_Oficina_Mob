import Showcase from "../../../showcase"
import { published } from "../../../catalog-store"
import { base, detail } from "../../../catalog"
import { content } from "../../../store"
import { notFound } from "next/navigation"
type Props = { params: Promise<{ slug: string }> }
async function get({ params }: Props) {
  const { slug } = await params
  const data = published(),
    x = data.items.find((a) => a.slug === slug)
  if (!x) notFound()
  return { data, x: detail(x) }
}
export async function generateMetadata(p: Props) {
  const { x } = await get(p),
    d = content(),
    title = x.meta || x.name + " para oficinas mecânicas",
    description = x.desc || x.banner.text,
    url = base + "/" + x.slug
  return {
    title,
    description,
    alternates: process.env.SITE_URL ? { canonical: url } : undefined,
    openGraph: {
      title: x.ogTitle || title,
      description,
      url,
      images: x.image ? [x.image] : [],
    },
    other: {
      "geo.region": x.region || d.region,
      "geo.placename": x.place || d.place,
    },
  }
}
export default async function Page(p: Props) {
  const { data, x } = await get(p)
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: x.name,
            description: x.service || x.banner.text,
            audience: {
              "@type": "Audience",
              audienceType: x.audience || content().audience,
            },
          }).replace(/</g, "\\u003c"),
        }}
      />
      <Showcase {...data} single={x.id} />
    </>
  )
}
