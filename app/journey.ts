import {
  Wrench, Toolbox, Drill, Hammer, Cog, Nut, Bolt, CarBattery, Fan, Thermometer, Zap, Droplet,
  Car, CarFront, Motorbike, Truck, Van, Bus, Bike, Tractor, KeyRound, Gauge, Fuel, EvCharger,
  UserRoundPlus, MessageCircle, CalendarDays, CalendarCheck, ClipboardList, FileText, CircleCheck, ClipboardClock, ClipboardCheck, ClipboardSignature, ShieldCheck, PackageCheck,
  Calculator, Banknote, CreditCard, HandCoins, BanknoteCheck, Wallet, Coins, ReceiptText, Landmark, QrCode, Barcode, BadgeDollarSign,
} from "lucide-react"
import { slides } from "./content"

export const iconGroups = {
  "Oficina e peças": {
    "Ferramenta": Wrench,
    "Caixa de ferramentas": Toolbox,
    "Furadeira": Drill,
    "Martelo": Hammer,
    "Engrenagem": Cog,
    "Porca": Nut,
    "Parafuso": Bolt,
    "Bateria": CarBattery,
    "Ventoinha": Fan,
    "Temperatura": Thermometer,
    "Elétrica": Zap,
    "Lubrificação": Droplet,
  },
  "Veículos": {
    "Veículo": Car,
    "Carro de frente": CarFront,
    "Moto": Motorbike,
    "Caminhão": Truck,
    "Van": Van,
    "Ônibus": Bus,
    "Bicicleta": Bike,
    "Trator": Tractor,
    "Chave": KeyRound,
    "Velocímetro": Gauge,
    "Combustível": Fuel,
    "Recarga": EvCharger,
  },
  "Atendimento e serviços": {
    "Cliente": UserRoundPlus,
    "Mensagem": MessageCircle,
    "Calendário": CalendarDays,
    "Agendamento": CalendarCheck,
    "Prancheta": ClipboardList,
    "Documento": FileText,
    "Confirmação": CircleCheck,
    "Ordem em andamento": ClipboardClock,
    "Ordem concluída": ClipboardCheck,
    "Assinatura": ClipboardSignature,
    "Garantia": ShieldCheck,
    "Entrega": PackageCheck,
  },
  "Orçamentos e pagamentos": {
    "Calculadora": Calculator,
    "Dinheiro": Banknote,
    "Cartão": CreditCard,
    "Recebimento": HandCoins,
    "Pagamento confirmado": BanknoteCheck,
    "Carteira": Wallet,
    "Moedas": Coins,
    "Recibo": ReceiptText,
    "Banco": Landmark,
    "Código QR": QrCode,
    "Código de barras": Barcode,
    "Preço": BadgeDollarSign,
  },
}

export const icons = new Map(Object.values(iconGroups).flatMap(group => Object.entries(group)))

export const steps = {
  cadastro: { icon: "Cliente", resource: 1 },
  orcamento: { icon: "Calculadora", resource: 2 },
  aprovacao: { icon: "Confirmação", resource: 2 },
  "ordem-de-servico": { icon: "Prancheta", resource: 3 },
  recebimento: { icon: "Dinheiro", resource: 7 },
}

export function getJourney(copy: Record<string,string>) {
  return slides.map(({ label, video }, i) => {
    const { icon, resource } = steps[video]
    return {
      id: video, resource,
      label: copy["tour."+i+".label"]?.trim() || label,
      Icon: icons.get(copy["tour."+i+".icon"]) ?? icons.get(icon)!,
    }
  })
}
