import SiteFrame from "../site-frame"

export const dynamic="force-dynamic"
export default function Site({children}:{children:React.ReactNode}){
  return <SiteFrame>{children}</SiteFrame>
}
