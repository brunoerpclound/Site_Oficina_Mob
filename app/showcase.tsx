"use client"
import { useState, useEffect, useRef } from "react"
import {
  CarFront,
  PanelsTopLeft,
  PenTool,
  ClipboardList,
  Wallet,
  ChartColumn,
  ChevronRight,
  ChevronLeft,
  Pause,
  Play,
  Search,
  ChevronDown,
} from "lucide-react"
import { base, detail, clean, type Item } from "./catalog"
import PageBackgroundParallax from "./page-background-parallax"
import { pageBackgroundStyle } from "./page-background"
import "./showcase.css"
const count = (i: number, n: number) =>
  String(i).padStart(2, "0") + " / " + String(n).padStart(2, "0")
export default function Showcase({
  items,
  config,
  single,
  start,
  preview = false,
}: {
  items: Item[]
  config: Item
  single?: string
  start?: string
  preview?: boolean
}) {
  const stars = config.order
    .map((id: string) => items.find((x) => x.id === id))
    .filter(Boolean) as Item[]
  const [id, set] = useState(single || start || stars[0]?.id || items[0]?.id),
    [paused, stop] = useState(!!start || !!single || stars.length < 2),
    [q, query] = useState(""),
    [focus, mark] = useState(id),
    [topic, open] = useState<string | null>(null)
  const [small, resize] = useState<boolean | null>(null)
  const rail = useRef<HTMLDivElement>(null),
    top = useRef<HTMLElement>(null),
    last = useRef(-1)
  const hold = useRef(!!start || !!single)
  const ix = stars.findIndex((x) => x.id === id)
  function select(x: Item) {
    if (!x) return
    stop(
      hold.current ||
        stars.length < 2 ||
        !stars.some((star) => star.id === x.id),
    )
    set(x.id)
    mark(x.id)
    open(null)
    query("")
  }
  function move(d: number) {
    select(
      stars[((ix < 0 ? last.current : ix) + d + stars.length) % stars.length],
    )
  }
  useEffect(() => {
    if (ix >= 0) last.current = ix
  }, [ix])
  useEffect(() => {
    const screen = matchMedia("(max-width:780px)")
    function change() {
      resize(screen.matches)
    }
    change()
    screen.addEventListener("change", change)
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      hold.current = true
      stop(true)
    }
    function hash() {
      const h = location.hash.slice(1)
      if (single && h) {
        const el = document.getElementById(h)
        if (el) {
          open(h)
          requestAnimationFrame(() => el.scrollIntoView())
        }
      }
      if (!single && h.startsWith("recurso-")) {
        const dest = (
          {
            1: "cadastros",
            2: "assinatura-digital#envio-do-orcamento",
            3: "ordem-de-servico",
            7: "recebimento",
          } as Item
        )[Number(h.slice(8))]
        if (dest) location.replace(base + "/" + dest)
      }
    }
    hash()
    addEventListener("hashchange", hash)
    return () => {
      removeEventListener("hashchange", hash)
      screen.removeEventListener("change", change)
    }
  }, [single])
  const hits = items.filter((x) =>
    clean(
      [x.name, x.sub, ...x.topics.list.map((t: Item) => t.title)].join(" "),
    ).includes(clean(q.trim())),
  )
  const pos = Math.max(
    0,
    hits.findIndex((x) => x.id === focus),
  )
  useEffect(() => {
    const r = rail.current,
      c = r?.children[pos] as HTMLElement
    if (r && c) {
      const l = c.offsetLeft
      if (l < r.scrollLeft || l + c.offsetWidth > r.scrollLeft + r.clientWidth)
        r.scrollLeft = l < r.scrollLeft ? l : l + c.offsetWidth - r.clientWidth
    }
  }, [pos, q])
  const raw = items.find((x) => x.id === id)
  if (!raw)
    return <div className="wrap section">Em breve, novas funcionalidades.</div>
  const x = single ? detail(raw) : raw,
    b = x.banner,
    v = x.video,
    src = small === null ? undefined : small ? v.mobile : v.src,
    t = x.topics,
    Icon =
      [CarFront, PanelsTopLeft, PenTool, ClipboardList, Wallet, ChartColumn][
        x.icon
      ] || CarFront
  function browse(d: number) {
    mark(hits[(pos + d + hits.length) % hits.length].id)
  }
  const header = single ? b : config
  const background = header.background
  const parallax = !!background && header.backgroundParallax === true
  return (
    <section className={"mobshow " + (single ? "solo" : "")} ref={top}>
      <div className={`mhero${background ? " page-heading-with-image" : ""}${parallax ? " page-heading-with-parallax" : ""}`}
        style={parallax ? undefined : pageBackgroundStyle(background)}>
        {parallax && <PageBackgroundParallax src={background} />}
        <div>
          <div>
            <nav>
              <a href="/">Início</a>　›　<a href={base}>Funcionalidades</a>
              {single && "　›　" + x.name}
            </nav>
            <strong>
              <Icon />
              {x.name}
            </strong>
            <h1>
              {b.title} <span>{b.accent}</span>
            </h1>
            <p>{b.text}</p>
            {!single && (
              <a
                className="button header-cta mlink"
                href={preview ? "?id=" + id + "&single=1" : base + "/" + x.slug}
              >
                {b.button || "Conhecer " + x.name}
              </a>
            )}
          </div>
          <div className="mscreen" key={(src || "") + id}>
            {!src ? (
              preview && small !== null ? (
                <span>
                  Adicione a mídia para {small ? "celular" : "computador"}.
                </span>
              ) : null
            ) : /\.gif($|\?)/i.test(src) ? (
              <img alt={v.alt || x.name} src={src} />
            ) : (
              <video
                aria-label={v.alt || x.name}
                muted
                playsInline
                autoPlay
                loop
                poster={small ? undefined : v.cover}
                ref={(el) => {
                  if (
                    el &&
                    matchMedia("(prefers-reduced-motion: reduce)").matches
                  ) {
                    el.autoplay = false
                    el.pause()
                    el.controls = true
                  }
                }}
              >
                <source src={src} />
              </video>
            )}
          </div>
        </div>
      </div>
      <div className="mbody">
        <div className="mrow">
          <div>
            <h2>
              {t.heading} <span>{t.blue}</span>
            </h2>
            {t.intro}
          </div>
          {!single && stars.length > 1 && (
            <div className="mctrl">
              <div className="mtrack">
                <div
                  key={id}
                  style={{ animationPlayState: paused ? "paused" : "running" }}
                  onAnimationEnd={() => {
                    if (!paused) move(1)
                  }}
                />
              </div>
              <button
                  className="mplay"
                  aria-label={paused ? "Play" : "Pausar"}
                onClick={() => {
                  hold.current = !paused
                  if (ix < 0) move(1)
                  stop(!paused)
                }}
              >
                {paused ? <Play /> : <Pause />}
              </button>
              <b>{ix < 0 ? "Catálogo" : count(ix + 1, stars.length)}</b>
              <button aria-label="Destaque anterior" onClick={() => move(-1)}>
                <ChevronLeft />
              </button>
              <button aria-label="Próximo destaque" onClick={() => move(1)}>
                <ChevronRight />
              </button>
            </div>
          )}
        </div>
        {t.list.map((a: Item) => {
          const on = (topic ?? t.first) === a.id
          return (
            <div key={a.id} id={a.id} className="mtopic">
              <button
                aria-expanded={on}
                onClick={() => {
                  stop(true)
                  open(on ? "" : a.id)
                }}
              >
                {a.title}
                <ChevronDown />
              </button>
              {on && <p>{a.text}</p>}
            </div>
          )
        })}
      </div>
      <div className="mexplore">
        <div className="mrow">
          <h2>{config.heading}</h2>
          <label>
            <Search size={19} />
            <input
              type="search"
              aria-label="Buscar funcionalidade"
              placeholder={config.placeholder}
              value={q}
              onChange={(e) => {
                stop(true)
                query(e.target.value)
                mark("")
              }}
            />
          </label>
          <div className="mctrl">
            <b aria-live="polite">
              {count(hits.length ? pos + 1 : 0, hits.length)}
            </b>
            <button
              disabled={hits.length < 2}
              onKeyDown={(e) => {
                if (e.key === "Enter" && hits[pos]) {
                  e.preventDefault()
                  rail.current?.querySelectorAll("a")[pos]?.click()
                }
              }}
              aria-label="Cartão anterior"
              onClick={() => browse(-1)}
            >
              <ChevronLeft />
            </button>
            <button
              disabled={hits.length < 2}
              onKeyDown={(e) => {
                if (e.key === "Enter" && hits[pos]) {
                  e.preventDefault()
                  rail.current?.querySelectorAll("a")[pos]?.click()
                }
              }}
              aria-label="Próximo cartão"
              onClick={() => browse(1)}
            >
              <ChevronRight />
            </button>
          </div>
        </div>
        <div ref={rail} className="mrail">
          {!hits.length && "Nenhuma funcionalidade encontrada."}
          {hits.map((a, i) => (
            <a
              key={a.id}
              aria-current={i === pos}
              href={base + "/" + a.slug}
              onClick={(e) => {
                if ((!single || preview) && !e.ctrlKey && !e.metaKey) {
                  e.preventDefault()
                  select(a)
                  top.current?.scrollIntoView()
                }
              }}
            >
              <div className="thumb">
                <img
                  loading="lazy"
                  src={a.video.cover || "/marca/oficina-mob.png"}
                  alt=""
                />
              </div>
              <strong>{a.name}</strong>
              {a.sub}
            </a>
          ))}
        </div>
      </div>
    </section>
  )
}
