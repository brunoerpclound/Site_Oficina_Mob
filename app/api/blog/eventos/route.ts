import { blogSlug } from "../../../blog-document"
import { recordBlogRelatedClick, recordBlogView } from "../../../blog-stats-store"

const crawler = /bot\b|crawl|spider|slurp|headlesschrome|facebookexternalhit|preview/i

export async function POST(request: Request) {
  const reported = new URL(request.url).searchParams
  const origin = URL.parse(request.headers.get("origin") ?? "")
  const referrer = URL.parse(request.headers.get("referer") ?? "")
  const site = request.headers.get("sec-fetch-site")
  const slug = referrer?.pathname.split("/").at(-1) ?? ""
  if (!origin || origin.host !== request.headers.get("host") || referrer?.origin !== origin.origin ||
    (site && site !== "same-origin") || !slug || slug !== blogSlug(slug) || referrer.pathname !== `/blog/${slug}`) {
    return new Response(null, { status: 403 })
  }
  if (crawler.test(request.headers.get("user-agent") ?? "")) return new Response(null, { status: 204 })

  if (reported.get("tipo") === "visualizacao") {
    recordBlogView(slug, reported.get("origem") ?? "")
  } else if (reported.get("tipo") === "relacionada") {
    const destination = reported.get("destino") ?? ""
    if (!destination || destination !== blogSlug(destination)) return new Response(null, { status: 400 })
    recordBlogRelatedClick(slug, destination)
  } else {
    return new Response(null, { status: 400 })
  }
  return new Response(null, { status: 204 })
}
