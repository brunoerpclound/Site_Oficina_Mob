export const pages = {
  funcionalidades: { label: "Funcionalidades", title: "O trabalho da oficina, em um só fluxo.", description: "Veja como o Oficina Mob organiza clientes, veículos, orçamentos, ordens de serviço, peças, agenda, comunicação e financeiro." },
  planos: { label: "Planos", title: "Encontre o plano para a sua oficina.", description: "Saiba o que comparar ao escolher um plano Oficina Mob para a rotina da sua equipe." },
  demonstracao: { label: "Demonstração", title: "Veja o Oficina Mob na prática.", description: "Conheça o sistema com exemplos da rotina da sua oficina, do orçamento aprovado à entrega do veículo." },
  blog: { label: "Blog", title: "Gestão prática para oficinas.", description: "Acompanhe temas sobre atendimento, ordens de serviço, agenda, estoque e gestão financeira." },
  "quem-somos": { label: "Quem somos", title: "Gestão que acompanha o ritmo da sua oficina.", description: "Conheça a proposta da Oficina Mob e os princípios que orientam a plataforma." },
  contato: { label: "Contato", title: "Fale com a Oficina Mob.", description: "Conte como funciona sua oficina e o que você gostaria de organizar primeiro." },
} as const

export type Slug = keyof typeof pages
export const links = Object.keys(pages) as Slug[]

export const features = [
  ["Clientes e veículos", "Consulte o histórico de atendimento por cliente ou veículo."],
  ["Orçamentos e aprovação", "Monte orçamentos com peças e serviços e compartilhe um link para aprovação."],
  ["Ordens de serviço", "Acompanhe a execução com status, observações, fotos e histórico."],
  ["Estoque, peças e serviços", "Cadastre itens e acompanhe as movimentações de peças usadas na oficina."],
  ["Agenda e agendamento online", "Visualize horários da equipe e receba solicitações pelo link de agendamento."],
  ["Visão 360 da operação", "Veja o que está em andamento e o que precisa de atenção."],
  ["Financeiro operacional", "Registre recebimentos, pagamentos parciais e recibos."],
  ["Relatórios e indicadores", "Acompanhe indicadores da operação e consulte os dados disponíveis em cada área."],
  ["Portal do Cliente", "Compartilhe com o cliente o andamento do serviço e os documentos disponíveis."],
  ["NFS-e e NF-e", "Consulte os requisitos para emitir notas de serviço ou de mercadorias conforme a configuração fiscal da oficina."],
  ["WhatsApp", "Configure mensagens e lembretes para os eventos disponíveis no sistema."],
  ["Documentos e arquivos", "Vincule fotos e documentos ao histórico da operação."],
  ["Usuários e permissões", "Organize os acessos da equipe de acordo com as responsabilidades."],
  ["Modelos e automações", "Configure modelos de documentos e mensagens da oficina."],
  ["Página Bio", "Reúna os links da oficina em uma página para compartilhar com clientes."],
] as const

export const faqs = [
  ["Para quais oficinas o sistema serve?", "O Oficina Mob atende oficinas mecânicas, auto centers, serviços rápidos, funilarias, oficinas especializadas e mecânicos autônomos."],
  ["O cliente pode aprovar um orçamento online?", "Sim. A oficina pode compartilhar um link para que o cliente consulte os detalhes e registre a aprovação."],
  ["O orçamento aprovado pode virar uma ordem de serviço?", "Sim. A equipe pode aproveitar os dados do orçamento para abrir a ordem de serviço e acompanhar a execução."],
  ["Posso acessar pelo celular?", "Sim. A equipe pode acessar os fluxos disponíveis pelo navegador do celular."],
  ["O sistema envia mensagens pelo WhatsApp?", "Sim, quando a oficina configura a integração e habilita os eventos disponíveis na sua oferta."],
  ["Como vejo os preços e recursos de cada plano?", "Consulte a página Planos para comparar a oferta quando ela estiver disponível."],
] as const

export const planCriteria: readonly (readonly [string, string])[] = [
  ["Equipe e agenda", "Confira a quantidade de usuários, as permissões e os recursos de agendamento."],
  ["Comunicação com clientes", "Compare eventos automáticos, volume de mensagens e opções de compartilhamento."],
  ["Estoque e financeiro", "Verifique as funções de registro, acompanhamento e relatórios disponíveis."],
  ["Emissão fiscal", "Confira a disponibilidade de NFS-e e NF-e, os requisitos da oficina e os limites do plano."],
]

export const topics: readonly (readonly [string, string])[] = [
  ["Ordem de serviço", "O que registrar em uma ordem de serviço para manter o histórico do veículo."],
  ["Atendimento", "Como organizar as etapas entre orçamento, aprovação e entrega."],
  ["Estoque", "Como acompanhar o uso de peças e reduzir retrabalho no cadastro."],
  ["Agenda", "Como organizar os horários da equipe e lidar com reagendamentos."],
  ["Financeiro", "Como registrar recebimentos e acompanhar pagamentos parciais."],
  ["Comunicação", "O que informar ao cliente durante a execução do serviço."],
]


export const about = [
        ["Por que existimos", "O Oficina Mob conecta atendimento, serviço, equipe, peças, agenda e recebimento para que a oficina tenha clareza sobre o andamento de cada veículo."],
        ["Nossa missão", "Ajudar oficinas e centros automotivos a organizar a operação, acompanhar os serviços e dar visibilidade ao cliente."],
        ["Nossos princípios", "Praticidade para quem trabalha na oficina, clareza para quem acompanha o serviço e respeito aos dados de clientes e equipes."],
      ] as const
export const slides = [
  { label: "Cadastro", title: "O histórico começa no cadastro.", text: "Registre o cliente e o veículo para manter os próximos atendimentos associados ao mesmo histórico.", video: "cadastro" },
  { label: "Orçamento", title: "Peças e serviços no mesmo orçamento.", text: "Registre itens, valores e observações em um orçamento que a equipe pode consultar.", video: "orcamento" },
  { label: "Aprovação", title: "Compartilhe para o cliente aprovar.", text: "Envie o link do orçamento para o cliente conferir o que está previsto e registrar a aprovação.", video: "aprovacao" },
  { label: "Ordem de serviço", title: "Acompanhe cada serviço em execução.", text: "Converta o orçamento em uma ordem de serviço e mantenha os registros da execução no mesmo lugar.", video: "ordem-de-servico" },
  { label: "Recebimento", title: "Registre o que já foi recebido.", text: "Consulte o financeiro operacional, acompanhe recebimentos e compartilhe o recibo quando disponível.", video: "recebimento" },
] as const

