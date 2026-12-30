export type Item = Record<string, any>
export const base = "/funcionalidades"
export const ids = [
  "cadastros",
  "visao-360",
  "assinatura-digital",
  "ordem-de-servico",
  "recebimento",
  "fluxo-de-caixa",
]
export const clean = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
export const blocks = ["banner", "video", "topics"]
export function detail(x: Item) {
  return { ...x, ...x.custom }
}
export const seeds = [
  [
    "Cadastros",
    "Cliente e veículo",
    "O histórico começa",
    "no cadastro.",
    "Registre o cliente e o veículo para manter os próximos atendimentos associados ao mesmo histórico.",
    "Cadastros inteligentes para",
    "sua oficina",
    "Centralize as informações essenciais da sua operação em um só lugar.",
    "cadastro",
    "Cadastro de clientes|Organize os dados dos seus clientes, mantenha os contatos atualizados e consulte o histórico de atendimentos em um só lugar.",
    "Cadastro de veículos|Associe placa, modelo e quilometragem ao cliente para localizar o veículo no próximo atendimento.",
    "Cadastro de peças|Registre os itens usados nos orçamentos e acompanhe o estoque.",
    "Cadastro de serviços|Organize os serviços da oficina para incluí-los nas ordens de serviço.",
    "Cadastro de usuários|Cadastre a equipe e defina as permissões de cada pessoa.",
  ],
  [
    "Visão 360",
    "Painel da oficina",
    "Toda a oficina",
    "em uma tela.",
    "Veja quais veículos aguardam aprovação e quais já estão prontos para entrega.",
    "Acompanhe cada",
    "etapa",
    "Localize as ordens que precisam de atenção.",
    "D01-dashboard",
    "Ordens por status|Confira os veículos em cada etapa da operação.",
    "Pendências|Identifique as ordens que aguardam uma decisão do cliente.",
    "Histórico da ordem|Abra os detalhes para consultar serviços e observações.",
  ],
  [
    "Assinatura digital",
    "Aprovar pelo celular",
    "Aprovação direto",
    "no celular.",
    "Compartilhe o orçamento para o cliente conferir os itens e registrar a aprovação.",
    "Do orçamento à",
    "aprovação",
    "Acompanhe a decisão do cliente.",
    "aprovacao",
    "Assinatura pelo celular|O cliente confere a proposta e assina na tela do celular.",
    "Envio do orçamento para aprovação|Confira as peças, os serviços e o valor total. Compartilhe o link do orçamento com o cliente pelo WhatsApp para que ele revise a proposta.",
    "Confirmação|Consulte o registro de aprovação antes de iniciar o serviço.",
  ],
  [
    "Ordem de serviço",
    "Converter orçamento",
    "Da aprovação",
    "à execução.",
    "Transforme o orçamento aprovado em uma ordem de serviço e acompanhe o trabalho da equipe.",
    "Organize a",
    "execução",
    "Reúna informações do veículo e do serviço.",
    "ordem-de-servico",
    "Converter orçamento|Aproveite os itens aprovados na abertura da ordem de serviço.",
    "Andamento|Atualize o status conforme a equipe executa o trabalho.",
    "Histórico|Consulte as observações e fotos registradas durante o atendimento.",
  ],
  [
    "Recebimento",
    "Receber pagamento",
    "Cada pagamento",
    "registrado.",
    "Registre pagamentos e confira quanto ainda falta receber em cada ordem de serviço.",
    "Controle os",
    "recebimentos",
    "Consulte os valores por cliente e por ordem.",
    "recebimento",
    "Registro de pagamento|Vincule o valor recebido à ordem de serviço e informe a forma de pagamento.",
    "Pagamento parcial|Registre uma parte do valor e acompanhe o saldo pendente.",
    "Recibo|Compartilhe o link do recibo com o cliente quando disponível.",
  ],
  [
    "Fluxo de caixa",
    "Comparar receitas e despesas",
    "Entradas e saídas",
    "lado a lado.",
    "Compare receitas e despesas para acompanhar o movimento financeiro da oficina.",
    "Entenda o",
    "caixa",
    "Confira os lançamentos da operação.",
    "D15-fluxo-de-caixa",
    "Entradas|Consulte as receitas registradas nos atendimentos.",
    "Saídas|Organize despesas por categoria e data de pagamento.",
    "Comparação|Compare os valores recebidos e pagos no período.",
  ],
].map(
  ([name, sub, title, accent, text, heading, blue, intro, file, ...ts], i) => {
    const path =
      i === 1 || i === 5
        ? "/catalogo/" + file
        : "/produto/jornada/desktop/" + file
    return {
      id: ids[i],
      slug: ids[i],
      name,
      sub,
      icon: i,
      banner: { title, accent, text, button: "Conhecer tudo sobre " + name },
      video: {
        src: path + ".mp4",
        mobile: path.startsWith("/produto")
          ? path.replace("desktop", "mobile") + ".mp4"
          : i === 1
            ? "/catalogo/M11-visao-360.mp4"
            : "/catalogo/M13-financeiro.mp4",
        cover: path.startsWith("/produto")
          ? path + ".webp"
          : "/produto/demonstracao/" +
            "desktop/" +
            file.toLowerCase() +
            ".webp",
      },
      topics: {
        heading,
        blue,
        intro,
        first: "t0",
        list: ts.map((t, j) => ({
          id: i === 2 && j === 1 ? "envio-do-orcamento" : "t" + j,
          title: t.split("|")[0],
          text: t.split("|")[1],
        })),
      },
      custom: {},
    }
  },
)
