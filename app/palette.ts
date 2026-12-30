export const palette = [
  { key: "dark", label: "Fundos escuros", initial: "#0C0E0D" },
  { key: "lime", label: "Destaques", initial: "#B0FA39" },
  { key: "green", label: "Botões e ícones", initial: "#007C3A" },
  { key: "navy", label: "Títulos internos", initial: "#043863" },
  { key: "paper", label: "Fundos claros", initial: "#F5F6F3" },
] as const

export function normalizeHex(input: string) {
  const digits = input.trim().replace(/^#/, "")
  return /^[0-9a-f]{6}$/i.test(digits) ? "#" + digits.toUpperCase() : ""
}
