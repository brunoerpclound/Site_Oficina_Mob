import { session } from "../../store"
import { published } from "../../catalog-store"
import Showcase from "../../showcase"
import { notFound } from "next/navigation"
export const metadata = { robots: { index: false, follow: false } }
export default async function Preview({
  searchParams,
}: {
  searchParams: Promise<{ id: string; single?: string }>
}) {
  if (!(await session())) notFound()
  const { id, single } = await searchParams
  return (
    <Showcase
      {...published(id)}
      start={id === "central" ? undefined : id}
      single={single ? id : undefined}
      preview
    />
  )
}
