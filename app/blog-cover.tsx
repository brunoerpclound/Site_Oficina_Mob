import { blogCoverWidths, blogMediaPath, type BlogCover as Cover } from "./blog-document"

const sizes = {
  article: "(max-width: 440px) calc(100vw - 44px), (max-width: 1111px) 90vw, 1000px",
  featured: "(max-width: 440px) calc(100vw - 44px), (max-width: 620px) 90vw, (max-width: 1333px) 45vw, 600px",
  card: "(max-width: 620px) clamp(70px, 25vw, 110px), (max-width: 900px) 44vw, (max-width: 1333px) 29vw, 385px",
}

export default function BlogCover({ cover, placement, preview = false, className }: {
  cover: Cover
  placement: keyof typeof sizes
  preview?: boolean
  className?: string
}) {
  const src = blogMediaPath(cover.id, preview)
  const srcSet = preview ? undefined : [
    ...blogCoverWidths.map(width => `${src}?largura=${width} ${width}w`),
    `${src} 1600w`,
  ].join(", ")
  const aboveFold = placement !== "card"
  return <img className={className} src={src} srcSet={srcSet} sizes={preview ? undefined : sizes[placement]}
    alt={cover.alt} width={800} height={400} loading={aboveFold ? "eager" : "lazy"}
    fetchPriority={aboveFold ? "high" : undefined} decoding={aboveFold ? undefined : "async"} />
}
