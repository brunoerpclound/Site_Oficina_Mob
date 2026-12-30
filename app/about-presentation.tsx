import Image from "next/image"
import { aboutPhotoKeys, getAboutItems } from "./about"
import { aboutIcons } from "./about-icons"
import AboutPhotos from "./about-photos"

export default function AboutPresentation({ copy }: { copy: Record<string, string> }) {
  const photos = aboutPhotoKeys.filter(key => copy[key])
  const items = getAboutItems(copy)
  return <div className={`about-presentation${photos.length && items.length ? " about-presentation-with-photos" : ""}`}>
    {photos.length > 0 && <AboutPhotos pair={photos.length === 2}>
      {photos.map(key => <div className={`about-photo about-photo-${key === aboutPhotoKeys[0] ? "left" : "right"}`} key={key}>
        <Image src={copy[key]} alt={copy[key + ".alt"] || ""} fill sizes="(max-width: 720px) 85vw, 440px" />
      </div>)}
    </AboutPhotos>}
    {items.length > 0 && <ul className="about-topics">
      {items.map(({ id, title, description, icon }) => {
        const Icon = aboutIcons.get(icon)
        return <li key={id}>
          <span className="about-topic-icon">{Icon && <Icon size={38} aria-hidden="true" />}</span>
          <div><h2>{title}</h2><p>{description}</p></div>
        </li>
      })}
    </ul>}
  </div>
}
