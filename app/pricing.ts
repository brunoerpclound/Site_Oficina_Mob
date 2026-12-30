export const names = ["Básico", "Pro", "Avançado", "Personalizado"];
export const descriptions = [
  "Ideal para quem está começando",
  "Para oficinas em crescimento",
  "Escala e automação",
  "Escolha os recursos da sua oficina",
];
export const features = [
  "Cadastro de clientes",
  "Cadastro de veículos",
  "Dashboard",
  "Painel 360",
  "Financeiro",
  "Cadastro de serviços",
  "Ordens de serviço",
  "Cadastro e venda de peças",
  "Controle de estoque",
  "Notificações WhatsApp",
  "Orçamento automático",
  "Relatórios avançados",
  "Agendamento de serviços",
  "Agendamento pelo cliente",
];
export const extras = [
  { label: "Usuário extra", cost: 1500, max: 10, step: 1 },
  { label: "500 MB de armazenamento", cost: 1000, max: 10, step: 500 },
  { label: "50 ordens de serviço/mês", cost: 1200, max: 10, step: 50 },
  { label: "50 clientes/mês", cost: 1000, max: 10, step: 50 },
  ...features
    .slice(9)
    .map((label, i) => ({
      label,
      cost: [2000, 1200, 1800, 2000, 1000][i],
      max: 1,
      step: 1,
    })),
];
export const empty = extras.map(() => 0);
export function quote(id: number, annual: boolean, selection: number[]) {
  const q = id === 3 ? selection : empty;
  if (
    q.length !== extras.length ||
    extras.some(
      (e, i) => !Number.isInteger(q[i]) || q[i] < 0 || q[i] > e.max,
    ) ||
    (q[8] && !q[7])
  )
    throw Error("Seleção inválida");
  const base = (annual ? [374, 1238, 3744, 374] : [39, 129, 390, 39])[id] * 100;
  const lines = extras.map((e, i) =>
    Math.round(e.cost * q[i] * (annual ? 9.6 : 1)),
  );
  const limits = [
    ["2", "500 MB", "50/mês", "50/mês"],
    ["3", "700 MB", "—", "100"],
    ["6", "900 MB", "500/mês", "500 no total"],
    [
      String(2 + q[0]),
      500 + q[1] * 500 + " MB",
      50 + 50 * q[2] + "/mês",
      50 + 50 * q[3] + "/mês",
    ],
  ][id];
  const included = features.map(
    (_, i) => i < [9, 11, 14, 9][id] || (!!q[i - 5] && i >= 9),
  );
  return {
    id,
    base,
    lines,
    total: base + lines.reduce((a, b) => a + b, 0),
    limits,
    included,
  };
}
export const money = (n: number) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: n % 100 ? 2 : 0,
  }).format(n / 100);
