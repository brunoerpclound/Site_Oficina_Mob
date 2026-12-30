import type { ReactNode } from "react"
import { blogMediaPath, blogVideoUrl, type BlogNode } from "./blog-document"
import BlogVideo from "./blog-video"

export default function BlogRichContent({ node, preview }: { node: BlogNode; preview: boolean }) {
  const attrs = node.attrs ?? {}
  const children = node.content?.map((child, index) => <BlogRichContent key={index} node={child} preview={preview} />)
  switch (node.type) {
    case "text":
      return (node.marks ?? []).reduce<ReactNode>((value, mark) => {
        switch (mark.type) {
          case "bold": return <strong>{value}</strong>
          case "italic": return <em>{value}</em>
          case "underline": return <u>{value}</u>
          case "strike": return <s>{value}</s>
          case "code": return <code>{value}</code>
          case "link": return <a href={mark.attrs.href}>{value}</a>
          default: return value
        }
      }, node.text)
    case "heading": return attrs.level === 3 ? <h3>{children}</h3> : <h2>{children}</h2>
    case "paragraph": return children?.length ? <p>{children}</p> : null
    case "blockquote": return <blockquote>{children}</blockquote>
    case "bulletList": return <ul>{children}</ul>
    case "orderedList": return <ol start={Number(attrs.start) || 1}>{children}</ol>
    case "listItem": return <li>{children}</li>
    case "hardBreak": return <br />
    case "horizontalRule": return <hr />
    case "blogImage": return <figure>
      <img src={blogMediaPath(String(attrs.id), preview)} alt={String(attrs.alt ?? "")} loading="lazy" />
      {attrs.caption && <figcaption>{attrs.caption}</figcaption>}
    </figure>
    case "blogVideo": {
      const link = blogVideoUrl(String(attrs.url ?? "")) ?? undefined
      let embed: string | undefined
      if (link) {
        const url = new URL(link)
        const [, id, hash] = url.pathname.split("/")
        embed = url.hostname === "vimeo.com" ? `https://player.vimeo.com/video/${id}?autoplay=1${hash ? `&h=${hash}` : ""}`
          : `https://www.youtube-nocookie.com/embed/${url.searchParams.get("v")}?autoplay=1`
      }
      return <figure>
        <BlogVideo title={String(attrs.title)} embed={embed} link={link}
          source={attrs.id ? blogMediaPath(String(attrs.id), preview) : undefined}
          poster={attrs.poster ? blogMediaPath(String(attrs.poster), preview) : undefined}
          captions={attrs.captions ? blogMediaPath(String(attrs.captions), preview) : undefined} />
        {attrs.caption && <figcaption>{attrs.caption}</figcaption>}
      </figure>
    }
    default: return children
  }
}
