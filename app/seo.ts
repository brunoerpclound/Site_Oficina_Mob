import type {Metadata} from "next"
import {content} from "./store"
export function seo(slug:string):Metadata {
  const d=content()
  const origin=process.env.SITE_URL
  const route=slug==="inicio"?"/":"/"+slug
  const title=d[slug+".meta"]
  const description=d[slug+".desc"]
  return {
    title:{absolute:title},description,
    icons:{icon:d.icon},
    other:{"geo.region":d.region,"geo.placename":d.place},
    alternates:origin?{canonical:route}:undefined,
    robots:{index:!!origin && slug!=="blog",follow:!!origin},
    openGraph:{title:d[slug+".ogTitle"]||title,description:d[slug+".ogDesc"]||description,siteName:"Oficina Mob",locale:"pt_BR",type:"website",
      url:origin?route:undefined,images:d[slug+".ogImage"] || (origin?d.photo:undefined)}
  }
}
