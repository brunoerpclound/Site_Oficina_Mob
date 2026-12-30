"use client";
import { useState, useEffect, useRef } from "react";
import {
  Sun,
  Moon,
  Shield,
  Zap,
  Crown,
  SlidersHorizontal,
  Check,
  ArrowRight,
  Minus,
  Plus,
  Star,
  X,
  ChevronDown,
} from "lucide-react";
import {
  names,
  descriptions,
  features,
  extras,
  empty,
  quote,
  money,
} from "./pricing";
import "./plans.css";
import PageBackgroundParallax from "./page-background-parallax";
import { pageBackgroundKey, pageBackgroundParallaxKey, pageBackgroundStyle } from "./page-background";
const icons = [Shield, Zap, Crown, SlidersHorizontal, Star];
export default function Plans({ d }: { d: Record<string, string> }) {
  const [dark, theme] = useState(false),
    [annual, period] = useState(false),
    [q, set] = useState(empty),
    [open, show] = useState(false),
    [diff, filter] = useState(false),
    [chosen, pick] = useState(0),
    [fold, toggle] = useState<number[]>([]);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    try {
      const s = localStorage.getItem("mobTheme");
      theme(
        s ? s === "dark" : matchMedia("(prefers-color-scheme: dark)").matches,
      );
    } catch {}
  }, []);
  const order = d["planos.order"].split(",").map(Number);
  const plans = names.map((_, i) => quote(i, annual, q));
  const custom = plans[3],
    unit = annual ? "/ano" : "/mês";
  function update(i: number, v: number) {
    const a = [...q];
    a[i] = v;
    if (!a[7]) a[8] = 0;
    set(a);
  }
  function confirm(i: number) {
    pick(i);
    dialog.current?.showModal();
  }
  function action(i: number) {
    return (
      <button
        className="omcta"
        aria-label={d["planos.action" + i] + " · " + names[i]}
        onClick={() => {
          if (i !== 3) return confirm(i);
          show(true);
          requestAnimationFrame(() => {
            const title = document.getElementById("montar");
            title?.focus({ preventScroll: true });
            title?.scrollIntoView({ block: "start" });
          });
        }}
      >
        {d["planos.action" + i]} <ArrowRight size={17} />
      </button>
    );
  }
  function summary(i: number) {
    const p = plans[i];
    return (
      <>
        <div className="omrow">
          <span>{i === 3 ? "Básico" : names[i]}</span>
          {money(p.base)}
        </div>
        {p.lines.map(
          (v, j) =>
            v > 0 && (
              <div className="omrow" key={j}>
                <span>
                  {q[j]} × {extras[j].label}
                </span>
                {money(v)}
              </div>
            ),
        )}
        <strong aria-live="polite" className="omprice">
          {money(p.total)}
          <small>{unit}</small>
        </strong>
        {annual && <p>Equivale a {money(Math.round(p.total / 12))} por mês</p>}
      </>
    );
  }
  const limits = ["Usuários", "Armazenamento", "Ordens de serviço", "Clientes"];
  const rows = [...limits, ...features].map((label, k) => ({
    label,
    values: plans.map((p) =>
      k < 4 ? p.limits[k] : p.included[k - 4] ? "Sim" : "Não",
    ),
  }));
  rows.splice(
    4,
    0,
    { label: "Unidades", values: ["1", "1", "1", "1"] },
    { label: "Mensagens por mês", values: ["—", "100", "250", "—"] },
    { label: "Produtos e serviços", values: ["—", "—", "500", "—"] },
  );
  const title = d["planos.title"];
  const background = d[pageBackgroundKey("planos")];
  const parallax = !!background && d[pageBackgroundParallaxKey("planos")] === "true";
  return (
    <div className={"omplans" + (dark ? " night" : "")}>
      <div className="omwrap">
        <div className="omtop">
          <span>Prévia local · Contratação simulada</span>
          <button
            aria-label="Tema escuro"
            aria-pressed={dark}
            onClick={() => {
              theme(!dark);
              try {
                localStorage.setItem("mobTheme", dark ? "light" : "dark");
              } catch {}
            }}
          >
            {dark ? <Sun size={20} /> : <Moon size={20} />}
          </button>
        </div>
        <div className={`omintro${background ? " page-heading-with-image" : ""}${parallax ? " page-heading-with-parallax" : ""}`}
          style={parallax ? undefined : pageBackgroundStyle(background)}>
          {parallax && <PageBackgroundParallax src={background} />}
          <h1>
            {title.endsWith("seu bolso") ? (
              <>
                {title.slice(0, -9)}
                <span>seu bolso</span>
              </>
            ) : (
              title
            )}
          </h1>
          <p>{d["planos.description"]}</p>
          <div className="omperiod">
            {["Mensal", "Anual"].map((v, i) => (
              <button
                key={v}
                aria-pressed={annual === !!i}
                onClick={() => period(!!i)}
              >
                {v}
                {i === 1 && <b>−20%</b>}
              </button>
            ))}
          </div>
        </div>
        <div className="omcards">
          {order.map((i) => {
            const p = plans[i],
              Icon = icons[Number(d["planos.icon" + i])];
            return (
              <article
                key={i}
                className={d["planos.focus"] === String(i) ? "hot" : ""}
              >
                {d["planos.focus"] === String(i) && (
                  <span className="ombadge">
                    <Star size={14} fill="currentColor" />
                    {d["planos.badge"]}
                  </span>
                )}
                <Icon size={31} />
                <h3>{names[i]}</h3>
                <p>{descriptions[i]}</p>
                <strong className="omprice">
                  {money(p.total)}
                  <small>{unit}</small>
                </strong>
                <div className="omnote">
                  {annual
                    ? "≈ " + money(Math.round(p.total / 12)) + "/mês"
                    : i === 3
                      ? "Base + adicionais"
                      : p.limits[1] + " de armazenamento"}
                </div>
                {action(i)}
                <h4>Limites</h4>
                {[
                  p.limits[0] + " usuários",
                  "1 unidade",
                  ...[
                    ["50 clientes/mês", "50 OS/mês"],
                    ["100 mensagens/mês", "100 clientes"],
                    [
                      "250 mensagens/mês",
                      "500 clientes no total",
                      "500 OS/mês",
                      "500 produtos e serviços",
                    ],
                    [
                      p.limits[1],
                      p.limits[2].replace("/", " OS/"),
                      p.limits[3].replace("/", " clientes/"),
                    ],
                  ][i],
                ].map((s) => (
                  <div className="omitem" key={s}>
                    <Check size={16} />
                    {s}
                  </div>
                ))}
                <h4>Funcionalidades</h4>
                {[
                  features.slice(0, 3),
                  ["Tudo do Básico", ...features.slice(9, 11)],
                  ["Tudo do Pro", ...features.slice(11, 13)],
                  [
                    "Tudo do Básico",
                    q.slice(4).filter(Boolean).length === 1
                      ? "1 módulo selecionado"
                      : q.slice(4).filter(Boolean).length +
                        " módulos selecionados",
                  ],
                ][i].map((s) => (
                  <div className="omitem" key={s}>
                    <Check size={16} />
                    {s}
                  </div>
                ))}
              </article>
            );
          })}
        </div>
        {open && (
          <section className="ombuilder">
            <div>
              <h2 id="montar" tabIndex={-1}>
                Monte seu plano
              </h2>
              <p>Valores ilustrativos dos adicionais</p>
              <button
                className="omquick"
                onClick={() =>
                  document
                    .getElementById("omtotal")
                    ?.scrollIntoView({ block: "center" })
                }
              >
                Ver resumo · {money(custom.total)}
                {unit} ↓
              </button>
              {extras.map((e, i) => (
                <div key={i}>
                  {i === 4 && <h3>Módulos</h3>}
                  <div className="omrow">
                    <div>
                      {e.label}
                      <p>
                        + {money(Math.round(e.cost * (annual ? 9.6 : 1)))}
                        {unit}
                        {i === 8 && !q[7]
                          ? " · Ative o agendamento de serviços"
                          : ""}
                      </p>
                    </div>
                    {i < 4 ? (
                      <div className="omcount">
                        <button
                          disabled={!q[i]}
                          aria-label={"Remover " + e.label}
                          onClick={() => update(i, q[i] - 1)}
                        >
                          <Minus size={16} />
                        </button>
                        {q[i]}
                        <button
                          disabled={q[i] >= e.max}
                          aria-label={"Adicionar " + e.label}
                          onClick={() => update(i, q[i] + 1)}
                        >
                          <Plus size={16} />
                        </button>
                      </div>
                    ) : (
                      <button
                        className="omswitch"
                        role="switch"
                        aria-checked={!!q[i]}
                        disabled={i === 8 && !q[7]}
                        aria-label={e.label}
                        onClick={() => update(i, q[i] ? 0 : 1)}
                      />
                    )}
                  </div>
                </div>
              ))}
            </div>
            <aside id="omtotal">
              <h3>Seu plano</h3>
              {summary(3)}
              <button className="omcta" onClick={() => confirm(3)}>
                Confirmar personalização <ArrowRight size={18} />
              </button>
              <p>Inclui todos os recursos do Básico</p>
              {custom.limits.map((v, i) => (
                <div key={i} className="omitem">
                  <Check size={16} />
                  {limits[i]} · {v}
                </div>
              ))}
            </aside>
          </section>
        )}
        <div className="omcompare">
          <h2>Compare os Planos</h2>
          <label>
            <input
              type="checkbox"
              checked={diff}
              onChange={(e) => filter(e.target.checked)}
            />{" "}
            Mostrar apenas diferenças
          </label>
        </div>
        <p className="omlegend">
          — Limite não informado na oferta de referência.
        </p>
        <div className="omscroll" tabIndex={0}>
          <table>
            <thead>
              <tr>
                <th>Recursos</th>
                {order.map((i) => (
                  <th key={i}>
                    {names[i]}
                    <br />
                    {money(plans[i].total)}
                    {unit}
                  </th>
                ))}
              </tr>
            </thead>
            {["Limites", "Gestão da oficina", "Comunicação e automação"].map(
              (g, j) => {
                const list = rows
                  .slice([0, 7, 16][j], [7, 16, 21][j])
                  .filter((r) => !diff || new Set(r.values).size > 1);
                return (
                  list.length > 0 && (
                    <tbody key={g}>
                      <tr>
                        <th>
                          <button
                            aria-expanded={!fold.includes(j)}
                            onClick={() =>
                              toggle(
                                fold.includes(j)
                                  ? fold.filter((x) => x !== j)
                                  : [...fold, j],
                              )
                            }
                          >
                            {g}
                            <ChevronDown size={16} />
                          </button>
                        </th>
                        <td colSpan={4} />
                      </tr>
                      {!fold.includes(j) &&
                        list.map((r) => (
                          <tr key={r.label}>
                            <th>{r.label}</th>
                            {order.map((i) => (
                              <td
                                key={i}
                                className={
                                  i === 3 && r.values[i] !== r.values[0]
                                    ? "omchanged"
                                    : ""
                                }
                              >
                                {r.values[i]}
                                {i === 3 && r.values[i] !== r.values[0] && " ✓"}
                              </td>
                            ))}
                          </tr>
                        ))}
                    </tbody>
                  )
                );
              },
            )}
            <tfoot>
              <tr>
                <th>Escolher plano</th>
                {order.map((i) => (
                  <td key={i}>{action(i)}</td>
                ))}
              </tr>
            </tfoot>
          </table>
        </div>
        <dialog ref={dialog} aria-label="Resumo da simulação">
          <button
            aria-label="Fechar"
            style={{ float: "right" }}
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
          <h3>
            {names[chosen]} · {annual ? "Anual" : "Mensal"}
          </h3>
          {summary(chosen)}
          <p>Simulação local. Nenhum cadastro ou pagamento será realizado.</p>
          <button className="omcta" onClick={() => dialog.current?.close()}>
            Voltar aos planos
          </button>
        </dialog>
      </div>
    </div>
  );
}
