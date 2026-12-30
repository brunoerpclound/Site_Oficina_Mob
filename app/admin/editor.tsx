"use client"
import Switch from "./switch"
import { useState, useEffect, useRef } from "react"
import { blocks, clean, seeds, detail, type Item } from "../catalog"
import ImageField from "./image-field"
const endpoint = "/admin/catalogo"
const state = (x: Item) =>
  x.live
    ? x.pending
      ? "Alterações pendentes"
      : "Publicado"
    : x.pending
      ? "Rascunho"
      : "Despublicado"
async function send(data: Item | FormData) {
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "x-editor": "1" },
    body: data instanceof FormData ? data : JSON.stringify(data),
  })
  const result = await res.json()
  if (!res.ok) throw Error(result.message)
  return result
}
async function check(src: string, mobile: boolean) {
  const format = mobile ? "celular (vertical)" : "computador (horizontal)"
  const valid = (w: number, h: number) => (mobile ? h > w : w > h)
  const wrong = new Error(
    "Verifique a orientação da mídia para " + format + ".",
  )
  if (!src) throw Error("Selecione uma demonstração.")
  if (/\.gif(\?|$)/i.test(src)) {
    const res = await fetch(src)
    if (!res.ok)
      throw Error("Não foi possível verificar o GIF. Envie o arquivo.")
    const bytes = new Uint8Array(await res.arrayBuffer())
    const view = new DataView(bytes.buffer)
    if (
      bytes.length < 10 ||
      !valid(view.getUint16(6, true), view.getUint16(8, true))
    )
      throw wrong
    let duration = 0
    for (let i = 0; i + 7 < bytes.length; i++)
      if (
        bytes[i] === 33 &&
        bytes[i + 1] === 249 &&
        bytes[i + 2] === 4 &&
        bytes[i + 7] === 0
      )
        duration += 10 * (bytes[i + 4] + 256 * bytes[i + 5])
    if (Math.abs(duration - 10000) > 150)
      throw Error("O ciclo do GIF deve durar 10 segundos.")
    return
  }
  const v = document.createElement("video")
  await new Promise<void>((ok, no) => {
    v.onloadedmetadata = () =>
      !valid(v.videoWidth, v.videoHeight)
        ? no(wrong)
        : Math.abs(v.duration - 10) < 0.15
          ? ok()
          : no(Error("O vídeo deve durar 10 segundos."))
    v.onerror = () => no(Error("Não foi possível abrir o vídeo."))
    v.src = src
  })
}
export default function Editor() {
  const [rows, set] = useState<Item[]>([]),
    [old, legacy] = useState<string[][]>([]),
    [tabs, tab] = useState<string[]>([]),
    [id, go] = useState("central"),
    [q, search] = useState(""),
    [filter, filt] = useState(""),
    [busy, wait] = useState(false),
    [msg, note] = useState(""),
    [preview, show] = useState(""),
    [mobile, size] = useState(false)
  const drag = useRef(0)
  useEffect(() => {
    fetch(endpoint)
      .then((r) => r.json())
      .then((d) => {
        set(d.rows)
        legacy(d.old)
      })
      .catch(() => note("Reabra o painel."))
  }, [])
  useEffect(() => {
    function warn(e: BeforeUnloadEvent) {
      if (rows.some((r) => r.dirty)) e.preventDefault()
    }
    addEventListener("beforeunload", warn)
    return () => removeEventListener("beforeunload", warn)
  }, [rows])
  if (!rows.length) return <p>{msg || "Carregando catálogo…"}</p>
  const central = rows.find((a) => a.id === "central")!,
    list = rows.filter((a) => a !== central),
    r = rows.find((a) => a.id === id) || central
  function refresh() {
    r.dirty = true
    set([...rows])
    show("")
    note("Alterações não salvas")
  }
  function open(key: string) {
    if (!["central", "list"].includes(key) && !tabs.includes(key))
      tab([...tabs, key])
    go(key)
    note("")
    show("")
  }
  function create(from?: Item) {
    const a: Item = structuredClone(from || seeds[0])
    Object.assign(a, {
      id: crypto.randomUUID(),
      rev: 0,
      name: from ? from.name + " (cópia)" : "",
      slug: "",
      dirty: true,
      pending: true,
      live: false,
    })
    if (!from) {
      a.banner = { title: "", text: "", background: "" }
      a.sub = ""
      a.video = {}
      a.topics = { list: [] }
    }
    set([...rows, a])
    open(a.id)
  }
  async function run(action: string, view = "") {
    wait(true)
    note("")
    try {
      if (
        action === "hide" &&
        !confirm(
          "Retirar do site e da rotação? Confira os atalhos que usam esta página.",
        )
      )
        return
      if (action === "publish" && r !== central)
        for (const video of new Set([r.video, detail(r).video])) {
          if (!video.mobile)
            throw Error(
              "Adicione a versão vertical para celular antes de publicar.",
            )
          await check(video.src, false)
          await check(video.mobile, true)
        }
      const { dirty, ...row } = r
      const result = await send({ action, row })
      Object.assign(r, result, { dirty: false })
      set([...rows])
      note(
        action === "publish"
          ? "Publicado."
          : action === "hide"
            ? "Despublicado."
            : "Rascunho salvo.",
      )
      show(
        view
          ? "/admin/previa?id=" +
              id +
              (view === "single" ? "&single=1" : "") +
              "&v=" +
              r.rev
          : "",
      )
    } catch (e) {
      note(String(e))
    } finally {
      wait(false)
    }
  }
  function field(o: Item, key: string, label: string, long = false) {
    const props = {
      value: o[key] ?? "",
      onChange: (e: any) => {
        o[key] = e.target.value
        refresh()
      },
    }
    return (
      <label key={key}>
        {label}
        {long ? <textarea rows={3} {...props} /> : <input {...props} />}
      </label>
    )
  }
  function order(arr: any[], i: number, body: React.ReactNode) {
    function move(j: number, k: number) {
      if (k >= 0 && k < arr.length) {
        arr.splice(k, 0, arr.splice(j, 1)[0])
        refresh()
      }
    }
    return (
      <div
        className="tabs"
        key={arr[i].id || arr[i]}
        draggable
        onDragStart={() => (drag.current = i)}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          move(drag.current, i)
        }}
      >
        {body}
        <button onClick={() => move(i, i - 1)}>↑</button>
        <button onClick={() => move(i, i + 1)}>↓</button>
        <button
          onClick={() => {
            arr.splice(i, 1)
            refresh()
          }}
        >
          Remover
        </button>
      </div>
    )
  }
  function backgroundImage(o: Item) {
    return <ImageField label="Imagem de fundo" background src={o.background}
      status={o.background ? "Imagem selecionada" : "Sem imagem de fundo"}
      chooseLabel={o.background ? "Substituir imagem" : "Escolher imagem"}
      onError={note} onSelect={async file => {
        wait(true)
        note("")
        try {
          const form = new FormData()
          form.set("background", file)
          o.background = (await send(form)).url
          refresh()
        } catch (error) {
          note(error instanceof Error ? error.message : "Não foi possível enviar a imagem.")
        } finally {
          wait(false)
        }
      }}
      onReset={o.background ? () => { o.background = ""; refresh() } : undefined}
      resetLabel="Remover imagem"
    >
      <div className="page-background-option">
        <span>Efeito parallax na rolagem</span>
        <Switch label="Efeito parallax na rolagem" checked={o.backgroundParallax === true}
          onChange={enabled => { o.backgroundParallax = enabled; refresh() }} />
      </div>
    </ImageField>
  }

  function edit(key: string, o: Item) {
    if (key === "banner")
      return (
        <>
          {field(o, "title", "Título")}
          {field(o, "accent", "Trecho azul")}
          {field(o, "text", "Descrição", true)}
          {field(o, "button", "Texto do botão")}
          {backgroundImage(o)}
        </>
      )
    if (key === "video")
      return (
        <>
          {["src", "mobile"].map((k) => (
            <div key={k}>
              {field(
                o,
                k,
                k === "src"
                  ? "Computador · horizontal 16:9 · MP4 ou GIF de 10 segundos"
                  : "Celular · vertical 9:16 · MP4 ou GIF de 10 segundos",
              )}
              <input
                type="file"
                accept="video/mp4,image/gif"
                onChange={async (e) => {
                  const f = e.target.files?.[0]
                  if (!f) return
                  wait(true)
                  try {
                    const fd = new FormData()
                    fd.set("file", f)
                    o[k] = (await send(fd)).url
                    refresh()
                  } catch (e) {
                    note(String(e))
                  } finally {
                    wait(false)
                  }
                }}
              />
            </div>
          ))}
          {field(o, "cover", "URL da miniatura")}
          {field(o, "alt", "Descrição da demonstração")}
        </>
      )
    return (
      <>
        {field(o, "heading", "Título da seção")}
        {field(o, "blue", "Destaque")}
        {field(o, "intro", "Resumo")}
        {o.list.map((a: Item, i: number) => (
          <article key={a.id}>
            {order(
              o.list,
              i,
              <button
                aria-pressed={o.first === a.id}
                onClick={() => {
                  o.first = a.id
                  refresh()
                }}
              >
                {o.first === a.id
                  ? "✓ Aberto inicialmente"
                  : "Abrir inicialmente"}
              </button>,
            )}
            {field(a, "title", "Tópico")}
            {field(a, "text", "Conteúdo", true)}
          </article>
        ))}
        <button
          className="shortcut"
          onClick={() => {
            const key = crypto.randomUUID()
            o.list.push({ id: key, title: "", text: "" })
            if (o.list.length === 1) o.first = key
            refresh()
          }}
        >
          + Adicionar tópico
        </button>
      </>
    )
  }
  return (
    <fieldset disabled={busy} className="meditor">
      <div className="tabs">
        {["central", "list", ...tabs].map((k) => {
          const x = rows.find((a) => a.id === k)
          return (
            <span key={k}>
              <button aria-pressed={k === id} onClick={() => open(k)}>
                {k === "central"
                  ? "Central"
                  : k === "list"
                    ? "Catálogo"
                    : x?.name || "Nova funcionalidade"}
                {x?.dirty ? " •" : ""}
              </button>
              {tabs.includes(k) && (
                <button
                  aria-label="Fechar aba"
                  onClick={() => {
                    if (x?.dirty) {
                      alert("Salve o rascunho antes de fechar.")
                      return
                    }
                    tab(tabs.filter((a) => a !== k))
                    if (id === k) open("list")
                  }}
                >
                  ×
                </button>
              )}
            </span>
          )
        })}
      </div>
      {id === "list" ? (
        <>
          <article>
            <div className="tabs">
              <button onClick={() => create()}>+ Nova funcionalidade</button>
              <select value={filter} onChange={(e) => filt(e.target.value)}>
                <option value="">Todos</option>
                {[
                  "Publicado",
                  "Rascunho",
                  "Alterações pendentes",
                  "Despublicado",
                  "Destaque",
                ].map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </select>
            </div>
            <input
              placeholder="Buscar funcionalidade"
              value={q}
              onChange={(e) => search(e.target.value)}
            />
            {list
              .filter(
                (a) =>
                  clean(a.name).includes(clean(q)) &&
                  (!filter ||
                    filter === state(a) ||
                    (filter === "Destaque" && central.order.includes(a.id))),
              )
              .map((a) => (
                <div className="tabs" key={a.id}>
                  <button onClick={() => open(a.id)}>
                    {a.name || "Nova funcionalidade"}
                  </button>
                  {state(a)} · /{a.slug}
                  <button onClick={() => create(a)}>Duplicar</button>
                </div>
              ))}
          </article>
          <details>
            <summary>Conteúdo anterior · {old.length} itens</summary>
            {old.map(([a, b]) => (
              <p key={a}>
                <b>{a}</b> — {b}
              </p>
            ))}
          </details>
        </>
      ) : (
        <div key={id}>
          <article>
            <h2>
              {r.name || "Central"} · {state(r)}
            </h2>
            <div className="tabs">
              <button onClick={() => run("save")}>Salvar rascunho</button>
              <button onClick={() => run("save", "central")}>
                Prévia da central
              </button>
              {r !== central && (
                <button onClick={() => run("save", "single")}>
                  Prévia individual
                </button>
              )}
              <button aria-pressed="true" onClick={() => run("publish")}>
                Publicar
              </button>
              {r.live && r !== central && (
                <button onClick={() => run("hide")}>Despublicar</button>
              )}
            </div>
            <b role="status">{msg}</b>
            {preview && (
              <>
                <button className="shortcut" onClick={() => size(!mobile)}>
                  {mobile ? "Computador" : "Celular"}
                </button>
                <iframe
                  title="Prévia"
                  style={{
                    width: mobile ? 390 : "100%",
                    maxWidth: "100%",
                    height: 620,
                  }}
                  src={preview}
                />
              </>
            )}
          </article>
          {r === central ? (
            <article>
              <details>
                <summary>Cabeçalho</summary>
                <section>{backgroundImage(r)}</section>
              </details>
              {field(r, "heading", "Título do explorador")}
              {field(r, "placeholder", "Instrução de busca")}
              <h2>Destaques · 10 segundos</h2>
              {r.order.map((k: string, i: number) =>
                order(r.order, i, list.find((a) => a.id === k)?.name),
              )}
              <div className="tabs">
                {list
                  .filter((a) => !r.order.includes(a.id))
                  .map((a) => (
                    <button
                      key={a.id}
                      onClick={() => {
                        r.order.push(a.id)
                        refresh()
                      }}
                    >
                      + {a.name}
                    </button>
                  ))}
              </div>
            </article>
          ) : (
            <>
              <article>
                {field(r, "name", "Nome")}
                {field(r, "slug", "Endereço após /funcionalidades/")}
                {field(r, "sub", "Subtítulo do cartão")}
                <label>
                  Ícone
                  <select
                    value={r.icon}
                    onChange={(e) => {
                      r.icon = Number(e.target.value)
                      refresh()
                    }}
                  >
                    {seeds.map((s, i) => (
                      <option value={i} key={i}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </label>
              </article>
              {blocks.map((k, i) => (
                <details key={k}>
                  <summary>
                    {["Cabeçalho", "Demonstração", "Tópicos"][i]}
                  </summary>
                  {edit(k, r[k])}
                </details>
              ))}
              <details>
                <summary>Página individual</summary>
                {blocks.map((k, i) => (
                  <article key={k}>
                    <div className="tabs">
                      {["Cabeçalho", "Demonstração", "Tópicos"][i]}
                      <button
                        onClick={() => {
                          if (r.custom[k]) {
                            if (
                              !confirm(
                                "Descartar personalização e voltar ao conteúdo compartilhado?",
                              )
                            )
                              return
                            delete r.custom[k]
                          } else r.custom[k] = structuredClone(r[k])
                          refresh()
                        }}
                      >
                        {r.custom[k]
                          ? "Voltar a compartilhar"
                          : "Usa a central · Personalizar"}
                      </button>
                    </div>
                    {r.custom[k] && edit(k, r.custom[k])}
                  </article>
                ))}
              </details>
            </>
          )}
          <details>
            <summary>SEO e GEO</summary>
            {Object.entries({
              meta: "Título SEO",
              desc: "Descrição de busca",
              ogTitle: "Título social",
              image: "Imagem social",
              region: "Região",
              place: "Localidade",
              audience: "Público",
              service: "Descrição do recurso",
            }).map(([k, l]) => field(r, k, l))}
          </details>
        </div>
      )}
    </fieldset>
  )
}
